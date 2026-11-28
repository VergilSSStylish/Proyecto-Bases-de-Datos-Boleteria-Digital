
const express = require('express');
const router = express.Router();

const verificarToken = require('../servicios/auth');
const adminQ = require('../queries/adminQ');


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

module.exports = router;
