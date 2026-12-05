const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

const verificarToken = require('../servicios/auth');
const cuentaQueries = require('../queries/cuentaQ');
const validarTelefono = require('../utils/validarTelefono');

//valida tarjetas Visa y Mastercard
function detectarMarca(numero) {
    if (/^4/.test(numero)) return 'Visa';
    if (/^(5[1-5]|2[2-7])/.test(numero)) return 'Mastercard';
    return null;
}

//GET | api de get cuenta perfil
router.get('/perfil', verificarToken, async (req, res) => {
    try {
        const usuario = await cuentaQueries.obtenerPerfil(req.usuarioId);
        if (!usuario) {
            return res.status(404).json({ mensaje: 'Usuario no encontrado' });
        }
        res.json(usuario);
    } catch (error) {
        console.error('Error al obtener perfil', error);
        res.status(500).json({ mensaje: 'Error al obtener el perfil' });
    }
});

// PUT | /api/cuenta/perfil para actualizar datos del usuario
router.put('/perfil', verificarToken, async (req, res) => {
    try {
        const { pNombre, pApellido, correo, telefono } = req.body;

        if (!pNombre?.trim() || !pApellido?.trim() || !correo?.trim() || !telefono) {
            return res.status(400).json({ mensaje: 'Todos los campos son obligatorios.' });
        }

        const telefonoValidado = validarTelefono(telefono);

        if (!telefonoValidado) {
            return res.status(400).json({ mensaje: 'Ingrese un número de teléfono válido.' });
        }

        const correoOcupado = await cuentaQueries.verificarCorreo(correo.trim(), req.usuarioId);
        if (correoOcupado) {
            return res.status(400).json({ mensaje: 'Este correo ya está en uso por otra cuenta.' });
        }

        const actualizado = await cuentaQueries.actualizarDatos(
            req.usuarioId,
            pNombre.trim(),
            pApellido.trim(),
            correo.trim(),
            telefonoValidado
        );

        if (!actualizado) {
            return res.status(404).json({ mensaje: 'No se pudo actualizar el perfil.' });
        }

        res.json({ mensaje: 'Datos actualizados correctamente.' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensaje: 'El teléfono o correo ya está en uso por otra cuenta.'
            });
        }

        console.error('Error al actualizar perfil:', error);
        res.status(500).json({ mensaje: 'Error interno al actualizar datos.' });
    }
});

//PUT | /api/cuenta/password para cambiar contraseña
router.put('/password', verificarToken, async (req, res) => {
    try {
        const { passwordActual, passwordNueva } = req.body;

        if (!passwordActual || !passwordNueva) {
            return res.status(400).json({ mensaje: 'Debes completar todos los campos.' });
        }

        if (passwordNueva.length < 8) {
            return res.status(400).json({ mensaje: 'La nueva contraseña debe tener al menos 8 caracteres.' });
        }

        const hashActual = await cuentaQueries.obtenerPasswordActual(req.usuarioId);
        if (!hashActual) {
            return res.status(404).json({ mensaje: 'Usuario no encontrado.' });
        }

        const coincide = await bcrypt.compare(passwordActual, hashActual);
        if (!coincide) {
            return res.status(400).json({ mensaje: 'La contraseña actual es incorrecta.' });
        }

        const nuevoHash = await bcrypt.hash(passwordNueva, 10);
        await cuentaQueries.actualizarPassword(req.usuarioId, nuevoHash);

        res.json({ mensaje: 'Contraseña actualizada correctamente.' });
    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        res.status(500).json({ mensaje: 'Error interno al cambiar la contraseña.' });
    }
});

//POST | /api/cuenta/logout
router.post('/logout', verificarToken, (req, res) => {
    // Con JWT el servidor no guarda sesión; el frontend borra el token
    res.json({ mensaje: 'Sesión cerrada' });
});

// GET /api/cuenta/metodos-pago
router.get('/metodos-pago', verificarToken, async (req, res) => {
    try {
        const tarjetas = await cuentaQueries.obtenerTarjetas(req.usuarioId);
        res.json(tarjetas);
    } catch (error) {
        console.error('Errr al obtejer tarjetas: ', error);
        res.status(500).json({ mensaje: 'Error al obtener los metodos de pago' })
    }
});


//POST | /api/cuenta/metodos-pago ATENCIÓN AQUÍ
router.post('/metodos-pago', verificarToken, async (req, res) => {
    try {
        const { titular, numero, expiracion } = req.body;
        // el CVV no se recibe

        //todos estos if son solo verifiaciones al momento que el usuario ingrese datos 
        if (!titular || !numero || !expiracion) {
            return res.status(400).json({ mensaje: 'Faltan datos' });
        }

        const numeroLimpio = String(numero).replace(/\s/g, '');
        if (!/^\d{13,19}$/.test(numeroLimpio)) {
            return res.status(400).json({ mensaje: 'Número de tarjeta inválido' });
        }

        const match = /^(\d{2})\/(\d{2})$/.exec(expiracion);
        if (!match) {
            return res.status(400).json({ mensaje: 'Expiración inválida (MM/AA)' });
        }
        const mes = parseInt(match[1], 10);
        const anio = 2000 + parseInt(match[2], 10);
        if (mes < 1 || mes > 12) {
            return res.status(400).json({ mensaje: 'Mes inválido' });
        }
        const hoy = new Date();
        if (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && mes < hoy.getMonth() + 1)) {
            return res.status(400).json({ mensaje: 'La tarjeta está vencida' });
        }

        const marca = detectarMarca(numeroLimpio);
        if (!marca) {
            return res.status(400).json({ mensaje: 'Solo se aceptan tarjetas Visa o Mastercard' });
        }
        const idTipo = await cuentaQueries.obtenerIdTipoTarjeta(marca);
        if (!idTipo) {
            return res.status(400).json({ mensaje: 'Tipo de tarjeta no soportado' });
        }
        //  aqui terminan las condiciones

        // La BD guarda DATE: usamos el último día del mes de expiración
        const ultimoDia = new Date(anio, mes, 0).getDate();
        const fechaExp = `${anio}-${String(mes).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;

        // Solo se guarda enmascarado: ************4444
        const ultimos4 = numeroLimpio.slice(-4);
        const panEnmascarado = '*'.repeat(numeroLimpio.length - 4) + ultimos4;

        const id = await cuentaQueries.agregarTarjeta(
            req.usuarioId, titular.trim(), panEnmascarado, fechaExp, idTipo
        );

        res.status(201).json({
            IDTarjeta: id,
            Titular: titular.trim(),
            Marca: marca,
            Ultimos4: ultimos4,
            MesExp: mes,
            AnioExp: anio
        });
    } catch (error) {
        console.error('Error al agregar tarjeta:', error);
        res.status(500).json({ mensaje: 'Error al agregar el método de pago' });
    }
});

//DELETE | /api/cuenta/metodos-pago/:id
router.delete('/metodos-pago/:id', verificarToken, async (req, res) => {
    try {
        const filas = await cuentaQueries.eliminarTarjeta(req.params.id, req.usuarioId);
        if (filas == 0) {
            return res.status(404).json({ mensaje: 'Método de pago no encontrado' });
        }
        res.json({ mensaje: 'Método de pago eliminado' });
    } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({ mensaje: 'No se puede eliminar: la tarjeta tiene pagos asociados' });
        }
        console.error('Error al eliminar tarjeta', error);
        res.status(500).json({ mensaje: 'Error al eliminar el método de pago' });
    }
});

//ELIMINACION DE LA CUENTA, PERO PARA CONFIRMAR SE TIENE QUE PONER LA CONTRASENIA
//NO VAYA A SER QUE LA BORREN POR MALDAD


router.delete('/', verificarToken, async (req, res) => {
    try {
        const password = typeof req.body.password === 'string' ? req.body.password : '';
        if (!password) {
            return res.status(400).json({ mensaje: 'Ingresa tu contraseña.' });
            //Validacion por si pone contasenia incorreta
        }

        //TODOS ESTOS IF SON VALIDACIONES
        //creo que los demas roles solo el admin debe poder borrarlos
        const datos = await cuentaQueries.obtenerDatosEliminacion(req.usuarioId);
        if (!datos) {
            return res.status(404).json({ mensaje: 'Cuenta no encontrada.' });
        }
        if (datos.Rol !== 'Cliente') {
            return res.status(403).json({ mensaje: 'Este tipo de cuenta no puede eliminarse aquí.' });
        }

        const valida = await bcrypt.compare(password, datos.PasswordEncriptado);
        if (!valida) {
            //usa el token para validar la contrase;a, bien fumado pero bueno
            return res.status(400).json({ mensaje: 'Contraseña incorrecta.' });
        }

        //ESTA VALIDACION EVITARA QUE SE BORRE LA CUENTA EN CASO QUE TENGA TICKERS CMOMPRADOS ACTIVOS
        const pendientes = await cuentaQueries.contarBoletosFuturos(req.usuarioId);
        if (pendientes > 0) {
            return res.status(409).json({
                mensaje: `Tienes ${pendientes} boleto(s) de eventos próximos. Solicita su devolución antes de eliminar tu cuenta.`
            });
        }
        //AQUI YA SE ELMINA INVOCANDO LA CONSULTAD DE DELETE DEL BACKEND QUERYS
        await cuentaQueries.desactivarCuenta(req.usuarioId);
        res.json({ mensaje: 'Cuenta eliminada' });
    } catch (error) {
        console.error('Error al eliminar cuenta:', error);
        res.status(500).json({ mensaje: 'Error al eliminar la cuenta.' });
    }
});

module.exports = router;
