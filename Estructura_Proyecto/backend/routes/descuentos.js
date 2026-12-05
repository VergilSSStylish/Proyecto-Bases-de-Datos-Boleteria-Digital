const express = require('express');
const router = express.Router();
const verificarToken = require('../servicios/auth');
const descuentosQueries = require('../queries/descuentosQ');

router.get('/disponibles', verificarToken, async (req, res) => {
    try {
        const descuentos = await descuentosQueries.obtenerDescuentosElegibles(req.usuarioId);
        res.json(descuentos);
    } catch (error) {
        console.error('Error al obtener descuentos disponibles: ', error);
        res.status(500).json({
            mensaje: 'Error al cargar los descuentos disponibles.'
        });
    }
});

module.exports = router;