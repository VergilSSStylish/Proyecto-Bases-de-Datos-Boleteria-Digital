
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

// actualiza precio y cupo de las entradas de un evento
router.put('/evento/:idEvento', async (request, response) => {
    const idEvento = Number(request.params.idEvento);
    const { entradas } = request.body;

    if (!Number.isInteger(idEvento) || idEvento <= 0) {
        return response.status(400).json({
            mensaje: 'El ID del evento no es válido.'
        });
    }

    if (!Array.isArray(entradas) || entradas.length === 0) {
        return response.status(400).json({
            mensaje: 'No se recibieron entradas para actualizar.'
        });
    }

    try {
        const capacidad = await entradasQuerie.obtenerCapacidadRecinto(idEvento);

        if (!capacidad) {
            return response.status(404).json({
                mensaje: 'No se encontró la capacidad del recinto.'
            });
        }

        // Verificar que se reciban todas las zonas del evento
        const zonasEvento = await entradasQuerie.obtenerIdsZonasEvento(idEvento);

        if (zonasEvento.length !== entradas.length) {
            return response.status(400).json({
                mensaje: 'Debes enviar todas las zonas del evento.'
            });
        }

        const idsZonasEvento = new Set(
            zonasEvento.map(zona => Number(zona.IDZonaPrecio))
        );

        for (const entrada of entradas) {
            if (!idsZonasEvento.has(Number(entrada.IDZonaPrecio))) {
                return response.status(400).json({
                    mensaje: 'Una de las zonas no pertenece a este evento.'
                });
            }
        }


        let totalAsignado = 0;
        const idsZonas = new Set();

        for (const entrada of entradas) {
            const idZonaPrecio = Number(entrada.IDZonaPrecio);
            const precio = Number(entrada.Precio);
            const cupo = Number(entrada.CupoAsignado);

            if (!Number.isInteger(idZonaPrecio) || idZonaPrecio <= 0 ||
                idsZonas.has(idZonaPrecio)) {
                return response.status(400).json({
                    mensaje: 'Hay una zona inválida o repetida.'
                });
            }

            if (!Number.isFinite(precio) || precio < 0) {
                return response.status(400).json({
                    mensaje: 'Los precios no pueden ser negativos.'
                });
            }

            if (!Number.isInteger(cupo) || cupo < 0) {
                return response.status(400).json({
                    mensaje: 'Los cupos deben ser números enteros no negativos.'
                });
            }

            idsZonas.add(idZonaPrecio);
            totalAsignado += cupo;
        }

        if (totalAsignado > Number(capacidad.CapacidadTotal)) {
            return response.status(400).json({
                mensaje: 'La suma de los boletos asignados supera la capacidad del recinto.'
            });
        }

        await entradasQuerie.actualizarEntradas(idEvento, entradas);

        return response.json({
            exitoso: true,
            mensaje: 'Los precios y cupos se actualizaron correctamente.'
        });

    } catch (error) {
        console.error('Error al actualizar las entradas:', error);

        return response.status(500).json({
            mensaje: 'Error al actualizar los precios y cupos.'
        });
    }
});

module.exports = router;


