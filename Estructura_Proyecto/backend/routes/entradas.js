
const express = require('express');
const router = express.Router();
const entradasQuerie = require('../queries/entradasQ');


//obtener entradas de un evento (públicas)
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

//admin: obtener zonas del recinto y configuración actual de precios y cupos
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

//admin: crear o actualizar precios y cupos por zona de un evento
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
            mensaje: 'No se recibieron zonas para configurar.'
        });
    }

    try {
        const capacidad = await entradasQuerie.obtenerCapacidadRecinto(idEvento);

        if (!capacidad) {
            return response.status(404).json({
                mensaje: 'No se encontró la capacidad del recinto.'
            });
        }

        //consultar las zonas válidas asignadas al recinto del evento
        const zonasRecinto = await entradasQuerie.obtenerZonasAdminEvento(idEvento);
        const mapaCapacidadesZona = new Map(
            zonasRecinto.map(z => [Number(z.IDZonasRecinto), Number(z.CapacidadAsignada)])
        );

        let totalAsignado = 0;
        const idsZonasProcesadas = new Set();

        for (const entrada of entradas) {
            const idZonaRecinto = Number(entrada.IDZonasRecinto);
            const precio = Number(entrada.Precio);
            const cupo = Number(entrada.CupoAsignado);

            if (!Number.isInteger(idZonaRecinto) || idZonaRecinto <= 0 || idsZonasProcesadas.has(idZonaRecinto)) {
                return response.status(400).json({
                    mensaje: 'Hay una zona inválida o repetida.'
                });
            }

            if (!mapaCapacidadesZona.has(idZonaRecinto)) {
                return response.status(400).json({
                    mensaje: 'Una de las zonas seleccionadas no pertenece al recinto del evento.'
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

            const capacidadMaxZona = mapaCapacidadesZona.get(idZonaRecinto);
            if (cupo > capacidadMaxZona) {
                return response.status(400).json({
                    mensaje: `El cupo asignado (${cupo}) supera la capacidad máxima de la zona (${capacidadMaxZona}).`
                });
            }

            idsZonasProcesadas.add(idZonaRecinto);
            totalAsignado += cupo;
        }

        if (totalAsignado > Number(capacidad.CapacidadTotal)) {
            return response.status(400).json({
                mensaje: 'La suma de los boletos asignados supera la capacidad total del recinto.'
            });
        }

        if (totalAsignado === 0) {
            return response.status(400).json({
                mensaje: 'Debes asignar al menos 1 boleto en alguna de las zonas del evento.'
            });
        }

        await entradasQuerie.guardarZonasEvento(idEvento, entradas);

        return response.json({
            exitoso: true,
            mensaje: 'Los precios y cupos se guardaron correctamente.'
        });
    } catch (error) {
        console.error('Error al guardar las entradas:', error);
        return response.status(500).json({
            mensaje: 'Error al guardar los precios y cupos.'
        });
    }
});

module.exports = router;
