
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');

const verificarToken = require('../servicios/auth');
const adminQ = require('../queries/adminQ');
const facturasQ = require('../queries/facturasQ');
const validarTelefono = require('../utils/validarTelefono');


const { clearParserCache } = require('mysql2'); //LA VERDAD NO SE PARA QUE FUNCIONA PERO AHI LO DEJO POR SI ACASO 

//obtiene informacion del dashboard del administrador
router.get('/dashboard', verificarToken, async (req, res) => {
    try {
        // Comprueba que el usuario sea administrador
        const administrador = await adminQ.obtenerAdministrador(req.usuarioId);
        if (!administrador) {
            return res.status(403).json({
                exitoso: false,
                mensaje: 'No tienes permisos para acceder al dashboard.'
            });
        }

        // Obtener las estadísticas del dashboard
        const [
            ingresos,
            boletos,
            eventos,
            clientes,
            proximosEventos,
            ingresosPorEvento,
            ocupacionPorZona,
            eventosMasVendidos
        ] = await Promise.all([
            adminQ.obtenerIngresos(),
            adminQ.obtenerBoletosVendidos(),
            adminQ.obtenerEventosActivos(),
            adminQ.obtenerClientes(),
            adminQ.obtenerProximosEventos(),
            adminQ.obtenerIngresosPorEvento(),
            adminQ.obtenerOcupacionPorZona(),
            adminQ.obtenerEventosMasVendidos()
        ]);

        res.json({
            exitoso: true,
            administrador,
            estadisticas: {
                ingresos,
                boletos,
                eventos,
                clientes
            },
            proximosEventos,
            graficos: {
                ingresosPorEvento,
                ocupacionPorZona,
                eventosMasVendidos
            }
        });

    } catch (error) {
        console.error('Error al cargar dashboard del administrador:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al obtener la información del dashboard.'
        });
    }
});

//DETALLES DE LOS CLIENTES
router.get('/usuarios/:id', verificarToken, async(req,res) => {
    try{
        const administrador = await adminQ.obtenerAdministrador(req.usuarioId);
    if(!administrador){
        return res.status(403).json({exitoso : false, mensaje: 'No tienes Permiso'});
    }

    const id = Number(req.params.id);
    if(!Number.isInteger(id) || id < 1){
        return res.status(400).json({exitoso: false, mensaje: 'Id de usuario inválido.'});
    }

    const usuario =  await adminQ.obtenerUsuarioDetalle(id);
    if(!usuario){
        return res.status(404).json({exitoso: false, mensaje: 'Cliente no encontrado'})
    }

    const [tickets, devoluciones] = await Promise.all([
        adminQ.obtenerTicketsUsuario(id),
        adminQ.obtenerDevolucionesUsuario(id)
    ]);

    res.json({exitoso: true, usuario, tickets, devoluciones});

    }catch(error){
        console.error('Error al obtener detalle de Usuario', error);
        res.status(500).json({exitoso: false, mensaje: 'Error al obtener detalle de Usuario'})
    }
});

// LISTA DE CLIENTES 
router.get('/usuarios', verificarToken, async (req, res) => {
    try {
        const administrador = await adminQ.obtenerAdministrador(req.usuarioId);
        if (!administrador) {
            return res.status(403).json({ exitoso: false, mensaje: 'No tienes permisos.' });
        }
        const clientes = await adminQ.obtenerListaClientes();
        res.json({ exitoso: true, clientes });
    } catch (error) {
        console.error('Error al listar clientes:', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al obtener los clientes.' });
    }
});


//ENCARGADO
async function soloAdmin(req,res) {
    const admin = await adminQ.obtenerAdministrador(req.usuarioId);
    if(!admin){
        res.status(403).json({ exitoso: false, mensaje: 'No tienes permisos'});
        return false;
    }
    return true;
}

router.get('/facturas', verificarToken, async (req, res) => {
    try {
        if (!(await soloAdmin(req, res))) return;
        const facturas = await adminQ.obtenerFacturas();
        res.json({ exitoso: true, facturas });
    } catch (error) {
        console.error('Error listando facturas', error);
        res.status(500).json({
            exitoso: false,
            mensaje: 'Error obteniendo las facturas'
        });
    }
});

router.get('/facturas/:idFactura', verificarToken, async (req, res) => {
    const idFactura = Number(req.params.idFactura);

    if (!Number.isSafeInteger(idFactura) || idFactura <= 0) {
        return res.status(400).json({
            exitoso: false,
            mensaje: 'ID Factura invalido'
        });
    }

    try {
        if (!(await soloAdmin(req, res))) return;
        const factura = await facturasQ.obtenerFacturaAdmin(idFactura);
        if (!factura) {
            return res.status(404).json({
                exitoso: false, mensaje: 'Factura no encontrada'
            });
        }

        res.json({ exitoso: true, factura });
    } catch (error) {
        console.error('Error modo admin - obteniendo factura', error);
        res.status(500).json({
            exitoso: false, mensaje: 'No se pudo cargar la factura'
        });
    }
});

//LISTA DE ENCARGADOS Y ROLES DISPONIBLES PARA EL FORMULARIO
router.get('/encargados', verificarToken, async (req,res) => {
    try{
        if(!(await soloAdmin(req,res))) return;
        const [encargados, roles] = await Promise.all([
            adminQ.obtenerListaEncargados(),
            adminQ.obtenerRolesEncargado()
        ]);
        res.json({exitoso: true, encargados, roles});
    }catch (error){
        console.error('Error al listar Encargados: ', error);
        res.status(500).json({exitoso: false, mensaje: 'Error al obtener los encargados.'})
    }
});

// detalles para el modal del encargado
router.get('/encargados/:id', verificarToken, async (req, res) => {
    try{
        if(!(await soloAdmin(req, res))) return;
        const id = Number(req.params.id);
        if(!Number.isInteger(id) || id<1){
            return res.status(400).json({exitoso: false, mensaje: 'Id Invalido'})
        }
        const encargado = await adminQ.obtenerEncargadoDetalle(id);
        if(!encargado){
            return res.status(404).json({ exitoso: false, mensaje: 'Encargado no encontrado'})
        }
        res.json({exitoso: true, encargado});
    }catch (error){
        console.error('Error al obtener encargado', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al obtener el encargado.' });
    }
});

//CREAR ENCARGADO, no chicos, este si esta feo
router.post('/encargados', verificarToken, async (req, res) => {
    try{
        if (!(await soloAdmin(req,res))) return; //si no es admin pues chinguese compa

        const b =req.body;
        const texto = v => (typeof v === 'string' ? v.trim() : '')

        const datos = {
            primerNombre: texto(b.primerNombre),
            segundoNombre: texto(b.segundoNombre),
            primerApellido:  texto(b.primerApellido),
            segundoApellido: texto(b.segundoApellido),
            telefono: texto(b.telefono),
            correo: texto(b.correo).toLowerCase(),
            fechaNacimiento: texto(b.fechaNacimiento),
            genero: texto(b.genero).toUpperCase(),
            rtn: texto(b.rtn),
            idTipoUsuario: Number(b.idTipoUsuario)
        };

        const password = typeof b.password === 'string' ? b.password : '';

        const error = (mensaje) => res.status(400).json({exitoso: false, mensaje});

        //VALIDACIONES DE LLENADO DE DATOS
         if (!datos.primerNombre || !datos.primerApellido) return error('Nombre y apellido son obligatorios.');
        const telefonoValidado = validarTelefono(datos.telefono);
        if (!telefonoValidado) {
        return error('Ingrese un número de teléfono válido.');
        }
        datos.telefono = telefonoValidado;
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo)) return error('Correo inválido.');
        if (datos.genero && !['F', 'M'].includes(datos.genero)) return error('Género inválido.');
        if (datos.rtn && !/^\d{14}$/.test(datos.rtn)) return error('El RTN debe tener 14 dígitos.');
        if (password.length < 8) return error('La contraseña debe tener al menos 8 caracteres.');

        //VALIDACIONES DE EDAD
        const nacimiento = new Date(datos.fechaNacimiento);  //a la variable nacimiento se le asiga la fecha en formato date
        if (Number.isNaN(nacimiento.getTime())) return error('Fecha de nacimiento inválida.'); //valida si la fecha es un formato valido o fecha valida
        const hoy = new Date();
        let edad = hoy.getFullYear() - nacimiento.getFullYear(); //aqui se calcula la edad año que estamos menos el año de nacimiento
        if (hoy < new Date(hoy.getFullYear(), nacimiento.getMonth(), nacimiento.getDate())) edad--; //ajusta la edad por si el encargado no ha cumplido anios, para cass para exactos
        if (edad < 18) return error('El encargado debe ser mayor de edad.'); //validacionn por si es menor
        if (edad >= 110) return error('El encargado debe tener menos de 110 años.');


        //VALIDAD QUE EL ROL EXISTA EN LA BD
         const roles = await adminQ.obtenerRolesEncargado();
        if (!roles.some(r => r.IDTipoUsuario === datos.idTipoUsuario)) {
            return error('Rol no permitido.');
        }

        //ahora si a pasar a la craecion
        datos.passwordhash = await bcrypt.hash(password, 10);
        const id = await adminQ.crearEncargado(datos);

        res.status(201).json({exitoso: true, mensaje: 'Encargado creado Correctamente'});
    }catch(error) {
        if(error.code === 'ER_DUP_ENTRY'){
            return res.status(409).json({exitoso: false, mensaje: 'El correo, teléfono o RTN ya está registrado.'});
        }
        console.error('Error al crear encargado', error);
        res.status(500).json({exitoso: false, mensaje: 'Error al crear el encargado.'});

    }
})

module.exports = router;



