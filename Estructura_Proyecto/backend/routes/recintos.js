const conexion = require('../config/conexion');
const express = require('express');
const router = express.Router();

const recintosQ = require('../queries/recintosQ');

// obtiene todos los recintos con su direccion y capacidad
router.get('/', async (request, response) => {
    try {
        const recintos = await recintosQ.obtenerRecintosConDireccion();

        const capacidades = await recintosQ.obtenerRecintos();

        const resultado = recintos.map(recinto => {
            const capacidad = capacidades.find(
                elemento => elemento.IDRecinto === recinto.IDRecinto
            );

            return {
                ...recinto,
                CapacidadAsignada: capacidad
                    ? capacidad.CapacidadAsignada
                    : 0,
                CantidadZonas: capacidad
                    ? capacidad.CantidadZonas
                    : 0
            };
        });

        response.json(resultado);

    } catch (error) {
        console.error('Error al obtener recintos:', error);

        response.status(500).json({
            mensaje: 'Error al obtener los recintos.'
        });
    }
});

// obtiene departamentos
router.get('/departamentos', async (request, response) => {
    try {
        const departamentos = await recintosQ.obtenerDepartamentos();

        response.json(departamentos);

    } catch (error) {
        console.error('Error al obtener departamentos:', error);

        response.status(500).json({
            mensaje: 'Error al obtener los departamentos.'
        });
    }
});

// Obtener municipios de un departamento
router.get('/municipios/:idDpto', async (request, response) => {
    try {
        const idDpto = Number(request.params.idDpto);

        if (!Number.isInteger(idDpto) || idDpto <= 0) {
            return response.status(400).json({
                mensaje: 'El ID del departamento no es válido.'
            });
        }

        const municipios = await recintosQ.obtenerMunicipios(idDpto);

        response.json(municipios);

    } catch (error) {
        console.error('Error al obtener municipios:', error);

        response.status(500).json({
            mensaje: 'Error al obtener los municipios.'
        });
    }
});

router.post('/', async (request, response) => {
    try {
        const {
            NombreRecinto,
            CapacidadTotal,
            Estado,
            Colonia,
            Calle,
            Referencia,
            IDMunicipio
        } = request.body;
        // valida campos obligatorios
        if (
            !NombreRecinto?.trim() ||
            !Number.isInteger(Number(CapacidadTotal)) ||
            Number(CapacidadTotal) <= 0 ||
            ![0, 1].includes(Number(Estado)) ||
            !Colonia?.trim() ||
            !Calle?.trim() ||
            !Referencia?.trim() ||
            !Number.isInteger(Number(IDMunicipio)) ||
            Number(IDMunicipio) <= 0
        ) {
            return response.status(400).json({
                mensaje: 'Verifica los datos ingresados. Todos los campos obligatorios deben ser válidos.'
            });
        }
        const nuevoRecinto = await recintosQ.crearRecinto({
            NombreRecinto: NombreRecinto.trim(),
            CapacidadTotal: Number(CapacidadTotal),
            Estado: Number(Estado),
            Colonia: Colonia.trim(),
            Calle: Calle.trim(),
            Referencia: Referencia.trim(),
            IDMunicipio: Number(IDMunicipio)
        });
        response.status(201).json({
            exitoso: true,
            mensaje: 'Recinto creado correctamente.',
            recinto: nuevoRecinto
        });
    } catch (error) {
        console.error('Error al crear recinto:', error);
        response.status(500).json({
            mensaje: 'Error al registrar el recinto.'
        });
    }
});

// Actualizar un recinto
router.put('/:idRecinto', async (request, response) => {
    try {
        const idRecinto = Number(request.params.idRecinto);

        if (!Number.isInteger(idRecinto) || idRecinto <= 0) {
            return response.status(400).json({
                mensaje: 'El ID del recinto no es válido.'
            });
        }

        const {
            NombreRecinto,
            CapacidadTotal,
            Estado,
            Colonia,
            Calle,
            Referencia,
            IDMunicipio
        } = request.body;

        if (
            !NombreRecinto?.trim() ||
            !Number.isInteger(Number(CapacidadTotal)) ||
            Number(CapacidadTotal) <= 0 ||
            ![0, 1].includes(Number(Estado)) ||
            !Colonia?.trim() ||
            !Calle?.trim() ||
            !Referencia?.trim() ||
            !Number.isInteger(Number(IDMunicipio)) ||
            Number(IDMunicipio) <= 0
        ) {
            return response.status(400).json({
                mensaje: 'Verifica los datos ingresados.'
            });
        }

        const resultado = await recintosQ.actualizarRecinto(idRecinto, {
            NombreRecinto: NombreRecinto.trim(),
            CapacidadTotal: Number(CapacidadTotal),
            Estado: Number(Estado),
            Colonia: Colonia.trim(),
            Calle: Calle.trim(),
            Referencia: Referencia.trim(),
            IDMunicipio: Number(IDMunicipio)
        });

        response.json({
            exitoso: true,
            mensaje: 'Recinto actualizado correctamente.',
            recinto: resultado
        });

    } catch (error) {
        console.error('Error al actualizar recinto:', error);

        if (error.message === 'El recinto no existe.') {
            return response.status(404).json({
                mensaje: error.message
            });
        }

        response.status(500).json({
            mensaje: 'Error al actualizar el recinto.'
        });
    }
});



router.get('/:idRecinto/zonas', async (request, response) => {
    try {
        const idRecinto = Number(request.params.idRecinto);

        if (!Number.isInteger(idRecinto) || idRecinto <= 0) {
            return response.status(400).json({
                mensaje: 'El ID del recinto no es válido.'
            });
        }

        const zonas = await recintosQ.obtenerZonasRecinto(idRecinto);
        response.json(zonas);
    } catch (error) {
        console.error('Error al obtener zonas del recinto:', error);
        response.status(500).json({
            mensaje: 'Error al obtener las zonas del recinto.'
        });
    }
});


router.post('/:idRecinto/zonas', async (request, response) => {
    try {
        const idRecinto = Number(request.params.idRecinto);
        const { IDZonasRecinto, CapacidadAsignada } = request.body;

        if (
            !Number.isInteger(idRecinto) ||
            idRecinto <= 0 ||
            !Number.isInteger(Number(IDZonasRecinto)) ||
            Number(IDZonasRecinto) <= 0 ||
            !Number.isInteger(Number(CapacidadAsignada)) ||
            Number(CapacidadAsignada) <= 0
        ) {
            return response.status(400).json({
                mensaje: 'Los datos de la asignación no son válidos.'
            });
        }

        const zonas = await recintosQ.obtenerZonasRecinto(idRecinto);

        if (zonas.some(zona => Number(zona.IDZonasRecinto) === Number(IDZonasRecinto))) {
            return response.status(409).json({
                mensaje: 'Esta zona ya está asignada al recinto.'
            });
        }

        const conexion = require('../config/conexion');
const conexionBD = await conexion.getConnection();

let asignacion;

try {
    await conexionBD.beginTransaction();

    const [recintos] = await conexionBD.query(
        'SELECT CapacidadTotal FROM recinto WHERE IDRecinto = ? FOR UPDATE',
        [idRecinto]
    );

    if (recintos.length === 0) {
        throw new Error('El recinto no existe.');
    }

    const [zonas] = await conexionBD.query(
        'SELECT IDZonasRecinto FROM zonasrecinto WHERE IDZonasRecinto = ? AND Estado = 1',
        [Number(IDZonasRecinto)]
    );

    if (zonas.length === 0) {
        throw new Error('La zona no existe o está inactiva.');
    }

    const [capacidad] = await conexionBD.query(
        'SELECT COALESCE(SUM(CapacidadAsignada), 0) AS Utilizada FROM asignacioncapacidad WHERE IDRecinto = ?',
        [idRecinto]
    );

    const disponible =
        Number(recintos[0].CapacidadTotal) -
        Number(capacidad[0].Utilizada);

    if (Number(CapacidadAsignada) > disponible) {
        throw new Error(`La capacidad disponible es de ${disponible} personas.`);
    }

    const [resultado] = await conexionBD.query(
        'INSERT INTO asignacioncapacidad (CapacidadAsignada, IDRecinto, IDZonasRecinto) VALUES (?, ?, ?)',
        [Number(CapacidadAsignada), idRecinto, Number(IDZonasRecinto)]
    );

    await conexionBD.commit();

    asignacion = {
        IDAsignacion: resultado.insertId,
        IDRecinto: idRecinto,
        IDZonasRecinto: Number(IDZonasRecinto),
        CapacidadAsignada: Number(CapacidadAsignada)
    };

} catch (error) {
    await conexionBD.rollback();
    throw error;
} finally {
    conexionBD.release();
}
        response.status(201).json({
            exitoso: true,
            mensaje: 'Zona asignada correctamente.',
            asignacion
        });
    } catch (error) {
    console.error('Error al asignar zona:', error);
    response.status(500).json({
        mensaje: error.message
        });
    }
});

router.get('/zonas/disponibles', async (request, response) => {
    try {
        const zonas = await recintosQ.obtenerZonasDisponibles();
        response.json(zonas);
    } catch (error) {
        console.error('Error al obtener zonas disponibles:', error);
        response.status(500).json({
            mensaje: 'Error al obtener las zonas disponibles.'
        });
    }
});

router.put('/:idRecinto/zonas/capacidades', async (request, response) => {
    try {
        const idRecinto = Number(request.params.idRecinto);
        const { asignaciones } = request.body;

        if (
            !Number.isInteger(idRecinto) ||
            idRecinto <= 0 ||
            !Array.isArray(asignaciones)
        ) {
            return response.status(400).json({
                mensaje: 'Los datos enviados no son válidos.'
            });
        }

        await recintosQ.actualizarCapacidadesZonasRecinto(
            idRecinto,
            asignaciones
        );

        response.json({
            exitoso: true,
            mensaje: 'Capacidades actualizadas correctamente.'
        });

    } catch (error) {
        console.error('Error al actualizar capacidades:', error);

        response.status(400).json({
            mensaje: error.message
        });
    }
});

module.exports = router;
