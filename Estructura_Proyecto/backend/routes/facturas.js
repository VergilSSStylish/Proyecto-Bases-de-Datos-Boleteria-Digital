const express = require('express');
const router = express.Router();
const verificarToken = require('../servicios/auth');
const facturasQ = require('../queries/facturasQ');

router.get('/', verificarToken, async (req, res) => {
    try {
        const facturas = await facturasQ.obtenerFacturasCliente(req.usuarioId);
        res.json({ exitoso: true, facturas });
    } catch (error) {
        console.error('Error al obtener facturas del cliente:', error);
        res.status(500).json({
            exitoso: false,
            mensaje: 'No se pudieron cargar las facturas'
        });
    }
});

router.get('/:idFactura', verificarToken, async (req, res) => {
    const idFactura = Number(req.params.idFactura);

    if (!Number.isSafeInteger(idFactura) || idFactura <= 0) {
        return res.status(400).json({
            exitoso: false, mensaje: 'ID de factura invalido'
        });
    }

    try {
        const factura = await facturasQ.obtenerFacturaCliente(idFactura, req.usuarioId);

        if (!factura) {
            return res.status(404).json({
                exitoso: false, mensaje: 'Factura no encontrada'
            })
        }

        res.json({ exitoso: true, factura });
    } catch (error) {
        console.error('Error al obtener factura:', error);
        res.status(500).json({
            exitoso: false, mensaje: 'No se pudo cargar la factura'
        });
    }
});

module.exports = router;
