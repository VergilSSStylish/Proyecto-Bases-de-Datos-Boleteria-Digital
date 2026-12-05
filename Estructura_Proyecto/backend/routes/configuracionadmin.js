const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

const verificarToken = require('../servicios/auth');
const adminCuentaQueries = require('../queries/configadminQ');
const validarTelefono = require('../utils/validarTelefono');

router.get('/perfil', verificarToken, async (req, res) => {
    try {
        const usuario = await adminCuentaQueries.obtenerPerfil(req.usuarioId);
        if (!usuario) {
            return res.status(404).json ({
                mensaje: 'Usuario no encontrado.'
            })
        }
        res.json(usuario);
    } catch (error) {
        console.error ('Error al obtener perfil: ', error);
        res.status(500).json ({                
            mensaje: 'Error al obtener el perfil'
        })
    }
});

router.post('/logout', verificarToken, async (req, res) => {
    res.json({
        mensaje: 'Sesión cerrada correctamente.'
    });
});

router.put('/perfil', verificarToken, async (req, res) => {
    try {
        const {pNombre, pApellido, correo, telefono} = req.body;

        if (!pNombre?.trim() || !pApellido?.trim() || !correo?.trim() || !telefono) {
            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios.'
        });
        }

        const telefonoValidado = validarTelefono(telefono);
        if (!telefonoValidado) {
            return res.status(400).json({
                mensaje: 'Ingrese un número de teléfono válido.'
            });
        }

        const correoOcupado = await adminCuentaQueries.verificarCorreo(correo.trim(), req.usuarioId);
        if (correoOcupado) {
            return res.status(400).json({
                mensaje: 'Este correo ya está en uso.'
            })
        }

        const actualizado = await adminCuentaQueries.actualizarDatos (
            req.usuarioId,
            pNombre.trim(),
            pApellido.trim(),
            correo.trim(),
            telefonoValidado
        );

        if (!actualizado) {
            return res.status(404).json({
                mensaje: 'No se pudo actualizar el usuario.'
            });
        }

        res.json({
            mensaje: 'Datos actualizados correctamente.'
        });

    } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            mensaje: 'El teléfono o correo ya está en uso por otra cuenta.'
        });
    }

    console.error('Error al actualizar el perfil: ', error);
    res.status(500).json({
        mensaje: 'Error interno al actualizar datos.'
    });
}
});

router.put('/password', verificarToken, async (req, res) => {
    try {
        const {passwordActual, passwordNueva} = req.body;
        if (!passwordActual || !passwordNueva) {
            return res.status(400).json({
                mensaje: 'Debes completar todos los campos'
            });
        } 

        if (passwordNueva.length < 8) {
            return res.status(400).json({
                mensaje: 'La nueva contraseña debe tener al menos 8 caracteres.'
            });
        }

        const hashActual = await adminCuentaQueries.obtenerPasswordActual (req.usuarioId);
        if(!hashActual) {
            return res.status(400).json({
                mensaje: 'Usuario no encontrado.'
            });
        }

        const coincide = await bcrypt.compare(passwordActual, hashActual);
        if (!coincide) {
            return res.status(400).json({
                mensaje: 'La contraseña actual es incorrecta.'
            })
        }

        const nuevoHash = await bcrypt.hash(passwordNueva, 10);
        await adminCuentaQueries.actualizarPassword(req.usuarioId, nuevoHash);

        res.json({
            mensaje: 'Contraseña actualizada correctamente.'
        });
    } catch (error) {
        console.error('Error al cambiar contraseña: ', error);
        res.status(400).json({
            mensaje: 'Error interno al cambiar la contraseña.'
        });
    }
});

module.exports = router;