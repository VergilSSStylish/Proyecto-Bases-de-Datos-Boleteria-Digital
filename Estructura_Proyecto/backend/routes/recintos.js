const conexion = require('../config/conexion');
const express = require('express');
const router = express.Router();
const multer = require('multer');
const fs = require('fs').promises;
const path = require('path');
const { createHash } = require('crypto');
const recintosQ = require('../queries/recintosQ');

//Todo este bloque es para la carga de imágenes
const carpetaAssets = path.join(__dirname, '../../frontend/assets');
const carpetaImagenesRecintos = path.join(
    __dirname,
    '../../frontend/assets/recintos'
);
const extensionesImagenRecinto = new Set(['.jpg', '.jpeg', '.png']);

const subirImagen = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (request, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const tipos = ['image/jpeg', 'image/png'];

        if (
            tipos.includes(file.mimetype) &&
            extensionesImagenRecinto.has(extension)
        ) {
            callback(null, true);
        } else {
            callback(new Error('Formato de imagen no permitido.'));
        }
    }
});

const buscarImagenRecintoDuplicada = async (hashImagen) => {
    const directorios = [
        { carpeta: carpetaImagenesRecintos, prefijo: 'assets/recintos/' },
        { carpeta: carpetaAssets, prefijo: 'assets/' }
    ];
    const archivosCandidatos = [];

    for (const directorio of directorios) {
        const archivos = await fs.readdir(directorio.carpeta, {
            withFileTypes: true
        });

        archivos
            .filter(archivo =>
                archivo.isFile() &&
                extensionesImagenRecinto.has(
                    path.extname(archivo.name).toLowerCase()
                )
            )
            .forEach(archivo => {
                archivosCandidatos.push({
                    nombre: archivo.name,
                    ruta: path.join(directorio.carpeta, archivo.name),
                    rutaPublica: `${directorio.prefijo}${archivo.name}`
                });
            });
    }

    for (const archivo of archivosCandidatos) {
        const contenido = await fs.readFile(archivo.ruta);
        const hash = createHash('sha256').update(contenido).digest('hex');

        if (hash === hashImagen) {
            return archivo.rutaPublica;
        }
    }

    return null;
};

const guardarImagenRecinto = async (archivo) => {
    const hashImagen = createHash('sha256')
        .update(archivo.buffer)
        .digest('hex');
    const rutaExistente = await buscarImagenRecintoDuplicada(hashImagen);

    if (rutaExistente) {
        return rutaExistente;
    }

    const extension = archivo.mimetype === 'image/jpeg' ? '.jpg' : '.png';
    const nombreArchivo = `recinto-${hashImagen}${extension}`;
    const rutaArchivo = path.join(carpetaImagenesRecintos, nombreArchivo);

    try {
        await fs.writeFile(rutaArchivo, archivo.buffer, { flag: 'wx' });
    } catch (error) {
        if (error.code !== 'EEXIST') {
            throw error;
        }
    }

    return `assets/recintos/${nombreArchivo}`;
};

const manejarCargaImagen = (request, response, next) => {
    subirImagen.single('imagen')(request, response, error => {
        if (!error) {
            return next();
        }

        const mensaje = error.code === 'LIMIT_FILE_SIZE'
            ? 'La imagen no puede superar 5 MB.'
            : error.message;

        return response.status(400).json({ mensaje });
    });
};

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

router.post('/', manejarCargaImagen, async (request, response) => {
    try {
        const datos = request.body.datos
            ? JSON.parse(request.body.datos)
            : request.body;
        const {
            NombreRecinto,
            CapacidadTotal,
            Estado,
            Colonia,
            Calle,
            Referencia,
            IDMunicipio
        } = datos;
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
            RutaImagen: request.file
                ? await guardarImagenRecinto(request.file)
                : null,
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
router.put('/:idRecinto', manejarCargaImagen, async (request, response) => {
    try {
        const idRecinto = Number(request.params.idRecinto);

        if (!Number.isInteger(idRecinto) || idRecinto <= 0) {
            return response.status(400).json({
                mensaje: 'El ID del recinto no es válido.'
            });
        }

        const datos = request.body.datos
            ? JSON.parse(request.body.datos)
            : request.body;
        const {
            NombreRecinto,
            CapacidadTotal,
            Estado,
            Colonia,
            Calle,
            Referencia,
            IDMunicipio
        } = datos;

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
            RutaImagen: request.file
                ? await guardarImagenRecinto(request.file)
                : null,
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
        const { IDZonasRecinto } = request.body;

        if (
            !Number.isInteger(idRecinto) ||
            idRecinto <= 0 ||
            !Number.isInteger(Number(IDZonasRecinto)) ||
            Number(IDZonasRecinto) <= 0
        ) {
            return response.status(400).json({
                mensaje: 'Los datos de la asignación no son válidos.'
            });
        }

        const asignacion = await recintosQ.asignarZonaRecinto(
            idRecinto,
            Number(IDZonasRecinto),
            0
        );

        response.status(201).json({
            exitoso: true,
            mensaje: 'Zona asignada correctamente.',
            asignacion
        });
    } catch (error) {
        console.error('Error al asignar zona:', error);
        response.status(error.statusCode || 500).json({
            mensaje: error.message || 'Error al asignar la zona.'
        });
    }
});

router.delete('/:idRecinto/zonas/:idZona', async (request, response) => {
    const idRecinto = Number(request.params.idRecinto);
    const idZona = Number(request.params.idZona);

    if (
        !Number.isInteger(idRecinto) ||
        idRecinto <= 0 ||
        !Number.isInteger(idZona) ||
        idZona <= 0
    ) {
        return response.status(400).json({
            mensaje: 'Los datos de la asignación no son válidos.'
        });
    }

    try {
        await recintosQ.eliminarZonaRecinto(idRecinto, idZona);

        response.json({
            exitoso: true,
            mensaje: 'Zona eliminada del recinto correctamente.'
        });
    } catch (error) {
        console.error('Error al quitar zona del recinto:', error);
        response.status(error.statusCode || 500).json({
            mensaje: error.message || 'Error al quitar la zona del recinto.'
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
