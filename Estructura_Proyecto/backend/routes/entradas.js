const express = require('express');
const router = express.Router();
const entradasQuerie = require('../queries/entradasQ');

router.get('/evento/:idEvento', async (request, response) => {
    const idEvento = Number(request.params.idEvento);

    if (!Number.isInteger(idEvento) || idEvento <= 0) {
        return response.status(400).json({
            mensaje: 'El ID del Evento no es válido.'
        });
    }

    try {
        const resultado = await entradasQuerie.obtenerEntradas(idEvento);
        response.json(resultado);
    } catch (error) {
        console.error('Error al obtener las entradas:', error);
        response.status(500).json({
            mensaje: 'Error al obtener las entradas.'
        });
    }
});

//admin: obtener zonas del evento y catálogo de zonas
router.get('/admin/evento/:idEvento', async (request, response) => {
    const idEvento = Number(request.params.idEvento);

    if (!Number.isInteger(idEvento) || idEvento <= 0) {
        return response.status(400).json({
            mensaje: 'El ID del evento no es válido.'
        });
    }

    try {
        const resultado = await entradasQuerie.obtenerZonasAdminEvento(idEvento);
        response.json(resultado);
    } catch (error) {
        console.error('Error al obtener zonas del evento para admin:', error);
        response.status(500).json({
            mensaje: 'Error al obtener las zonas del evento.'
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

//guardar distribución personalizada de zonas, precios y cupos por evento
router.put('/admin/evento/:idEvento', async (request, response) => {
    const idEvento = Number(request.params.idEvento);
    const { entradas } = request.body;

    if (!Number.isInteger(idEvento) || idEvento <= 0) {
        return response.status(400).json({
            mensaje: 'El ID del evento no es válido.'
        });
    }

    if (!Array.isArray(entradas) || entradas.length === 0) {
        return response.status(400).json({
            mensaje: 'Debes configurar al menos una zona para el evento.'
        });
    }

    try {
        const capacidad = await entradasQuerie.obtenerCapacidadRecinto(idEvento);

        if (!capacidad) {
            return response.status(404).json({
                mensaje: 'No se encontró la capacidad del recinto.'
            });
        }

        const catalogoActivo = await entradasQuerie.obtenerZonasCatalogoActivas();
        const idsCatalogoValidos = new Set(
            catalogoActivo.map(z => Number(z.IDZonasRecinto))
        );

        let totalAsignado = 0;
        const idsProcesados = new Set();

        for (const entrada of entradas) {
            const idZonaRecinto = Number(entrada.IDZonasRecinto);
            const precio = Number(entrada.Precio);
            const cupoAsignado = Number(entrada.CupoAsignado);

            if (!Number.isInteger(idZonaRecinto) || idZonaRecinto <= 0 || idsProcesados.has(idZonaRecinto)) {
                return response.status(400).json({
                    mensaje: 'Hay una zona inválida o duplicada en la configuración.'
                });
            }

            if (!idsCatalogoValidos.has(idZonaRecinto)) {
                return response.status(400).json({
                    mensaje: 'Una de las zonas seleccionadas no existe o está inactiva en el catálogo.'
                });
            }

            if (!Number.isFinite(precio) || precio < 0) {
                return response.status(400).json({
                    mensaje: 'Los precios no pueden ser negativos.'
                });
            }

            if (!Number.isInteger(cupoAsignado) || cupoAsignado <= 0) {
                return response.status(400).json({
                    mensaje: 'Todas las zonas activas del evento deben tener al menos 1 boleto asignado (quita las zonas que no usarás).'
                });
            }

            idsProcesados.add(idZonaRecinto);
            totalAsignado += cupoAsignado;
        }

        if (totalAsignado > Number(capacidad.CapacidadTotal)) {
            return response.status(400).json({
                mensaje: `La suma de boletos (${totalAsignado}) supera la capacidad total del recinto (${capacidad.CapacidadTotal}).`
            });
        }

        await entradasQuerie.guardarZonasEvento(idEvento, entradas);

        return response.json({
            exitoso: true,
            mensaje: 'La distribución de zonas, precios y cupos se guardó correctamente.'
        });
    } catch (error) {
        console.error('Error al guardar las entradas:', error);
        const status = error.statusCode || 500;
        return response.status(status).json({
            mensaje: error.message || 'Error al guardar los precios y cupos.'
        });
    }
});

module.exports = router;