
const express = require('express');
const router = express.Router();
const entradasQuerie = require('../queries/entradasQ');


// Obtener entradas de un evento
router.get('/evento/:idEvento', async (request, response) => {
    const idEvento = Number(request.params.idEvento);

    if (!Number.isInteger(idEvento) || idEvento <= 0) {
        return response.status(400).json({
            mensaje: 'El ID del Evento no es válido'
        });
    }

    try {
        const resultado = await entradasQuerie.obtenerEntradas(idEvento);
        response.json(resultado);
    } catch (error) {
        console.error('Error al obtener las entradas', error);
        response.status(500).json({
            mensaje: 'Error al obtener las entradas'
        });
    }
});


router.get('/capacidad/:idEvento', async (request, response) => {
    const idEvento = Number(request.params.idEvento);

    if (!Number.isInteger(idEvento) || idEvento <= 0) {
        return response.status(400).json({
            mensaje: 'El ID del evento no es válido.'
        });
    }

    try {
        const resultado = await entradasQuerie.obtenerCapacidadRecinto(idEvento);

        if (!resultado) {
            return response.status(404).json({
                mensaje: 'No se encontró la capacidad del recinto.'
            });
        }

        response.json(resultado);

    } catch (error) {
        console.error('Error al obtener la capacidad:', error);

        response.status(500).json({
            mensaje: 'Error al consultar la capacidad del recinto.'
        });
    }
});

module.exports = router;


