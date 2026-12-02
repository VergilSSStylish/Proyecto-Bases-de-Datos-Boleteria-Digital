
const express = require('express');
const router = express.Router();
const zonasQ = require('../queries/zonasQ');

router.get('/', async (request, response) => {
    try {
        const zonas = await zonasQ.obtenerZonas();
        response.json(zonas);
    } catch (error) {
        console.error('Error al obtener zonas:', error);
        response.status(500).json({
            mensaje: 'Error al obtener las zonas.'
        });
    }
});

router.post('/', async (request, response) => {
    try {
        const { NombreZona, Detalles, RutaImagen, Estado } = request.body;

        if (
            !NombreZona?.trim() ||
            ![0, 1].includes(Number(Estado))
        ) {
            return response.status(400).json({
                mensaje: 'El nombre y el estado de la zona son obligatorios.'
            });
        }

        const idZona = await zonasQ.crearZona({
            NombreZona: NombreZona.trim(),
            Detalles: Detalles?.trim() || null,
            RutaImagen: RutaImagen?.trim() || null,
            Estado: Number(Estado)
        });

        response.status(201).json({
            exitoso: true,
            mensaje: 'Zona creada correctamente.',
            IDZonasRecinto: idZona
        });
    } catch (error) {
        console.error('Error al crear zona:', error);
        response.status(500).json({
            mensaje: 'Error al crear la zona.'
        });
    }
});

router.put('/:idZona', async (request, response) => {
    try {
        const idZona = Number(request.params.idZona);
        const { NombreZona, Detalles, RutaImagen, Estado } = request.body;

        if (
            !Number.isInteger(idZona) ||
            idZona <= 0 ||
            !NombreZona?.trim() ||
            ![0, 1].includes(Number(Estado))
        ) {
            return response.status(400).json({
                mensaje: 'Los datos de la zona no son válidos.'
            });
        }

        const afectadas = await zonasQ.actualizarZona(idZona, {
            NombreZona: NombreZona.trim(),
            Detalles: Detalles?.trim() || null,
            RutaImagen: RutaImagen?.trim() || null,
            Estado: Number(Estado)
        });

        if (afectadas === 0) {
            return response.status(404).json({
                mensaje: 'No se encontró la zona.'
            });
        }

        response.json({
            exitoso: true,
            mensaje: 'Zona actualizada correctamente.'
        });
    } catch (error) {
        console.error('Error al actualizar zona:', error);
        response.status(500).json({
            mensaje: 'Error al actualizar la zona.'
        });
    }
});
router.delete('/:idZona', async (request, response) => {
    try {
        const idZona = Number(request.params.idZona);

        if (!Number.isInteger(idZona) || idZona <= 0) {
            return response.status(400).json({
                mensaje: 'El identificador de la zona no es válido.'
            });
        }

        const eliminadas = await zonasQ.eliminarZona(idZona);

        if (eliminadas === 0) {
            return response.status(404).json({
                mensaje: 'No se encontró la zona.'
            });
        }

        response.json({
            exitoso: true,
            mensaje: 'Zona eliminada correctamente.'
        });

    } catch (error) {
        console.error('Error al eliminar zona:', error);

        response.status(500).json({
            mensaje: 'No se pudo eliminar la zona. Puede estar asignada a un recinto.'
        });
    }
});

module.exports = router;
