const express = require('express');
const router = express.Router();

const verificarToken = require('../servicios/auth');
const requiereTipo = require('../servicios/requiereTipo');
const { obtenerSolicitudes, obtenerBoletosSolicitud, responderSolicitud} = require('../queries/devolucionesQ');

router.use(verificarToken, requiereTipo('Administrador'));

router.get('/', async (req, res) => {
    try {
        res.json({ exitoso: true, solicitudes: await obtenerSolicitudes() });
    } catch (error) {
        console.error('Error al obtener devoluciones:', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al obtener las devoluciones.' });
    }
});


router.get('/:id', async (req, res) => {
    try {
        res.json({ exitoso: true, boletos: await obtenerBoletosSolicitud(req.params.id) });
    } catch (error) {
        console.error('Error al obtener la solicitud:', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al obtener la solicitud.' });
    }
});

router.put('/:id/:accion', async (req, res) => {
    const { accion } = req.params;
    if (!['aprobar', 'rechazar'].includes(accion)) {
        return res.status(400).json({ exitoso: false, mensaje: 'Acción no válida.' });
    }
    try {
        await responderSolicitud(Number(req.params.id), accion === 'aprobar', Number(req.body.monto));
        res.json({ exitoso: true, mensaje: accion === 'aprobar' ? 'Devolución aprobada.' : 'Devolución rechazada.'});
    } catch (error) {
        if (error.mensaje) return res.status(400).json({ exitoso: false, mensaje: error.mensaje });
        console.error('Error al responder la devolución:', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al responder la devolución.'});
    }
});

module.exports = router;