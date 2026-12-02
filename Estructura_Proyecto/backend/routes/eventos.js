const express = require('express');
const router = express.Router();
const eventosQueries = require('../queries/eventosQ');
const validareventos = require('../servicios/validareventos');
const cargaImagenes = require('multer');
const ruta = require('path');
const { randomUUID: generarID } = require('crypto');

// ubicacion de las imagenes
const carpetaImagenes = ruta.join(
    __dirname, '../../frontend/assets'
);

// almacenamiento de las imagenes
const almacenamiento = cargaImagenes.diskStorage({
    destination: (req, file, cb) => {
        cb(null, carpetaImagenes);
    },
    filename: (req, file, cb) => {
        const extension = ruta.extname(file.originalname).toLowerCase();
        cb(null, 'evento-' + generarID() + extension);
    }
});

// configuracion para subir imagenes
const subirImagen = cargaImagenes({
    storage: almacenamiento,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const tipos = ['image/jpeg', 'image/png'];
        const extensiones = ['.jpg', '.jpeg', '.png'];

        if (
            tipos.includes(file.mimetype) &&
            extensiones.includes(ruta.extname(file.originalname).toLowerCase())
        ) {
            cb(null, true);
        } else {
            cb(new Error('Formato de imagen no permitido'));
        }
    }
});

router.get('/', async (req, res) => {
    try {
        const resultado = await eventosQueries.obtenerEventos();
        const eventosAgrupados = {};
        resultado.forEach(fila => {
            const id = fila.IDEvento;
            if (!eventosAgrupados[id]) {
//Importante esta condición comprueba si el evento ya existe en el objeto
//si no existe, lo crea y si ya existe, no vuelve a crear otro evento.
                eventosAgrupados[id] = {
                    IDEvento: fila.IDEvento,
                    Titulo: fila.Titulo,
                    Descripcion: fila.Descripcion,
                    Fecha: fila.Fecha,
                    HoraInicio: fila.HoraInicio,
                    HoraFin: fila.HoraFin,
                    RestriccionXEdad: fila.RestriccionXEdad,
                    RutaImagen: fila.RutaImagen,
                    IDRecinto: fila.IDRecinto,
                    NombreRecinto: fila.NombreRecinto,
                    Colonia: fila.Colonia,
                    Calle: fila.Calle,
                    Municipio: fila.Municipio,
                    Departamento: fila.Departamento,
                    Categorias: []
                };
            }
            if (
// Agrega las categorias al mismo evento 
                fila.Categoria &&
                !eventosAgrupados[id].Categorias.includes(fila.Categoria)
            ) {
                eventosAgrupados[id].Categorias.push(fila.Categoria);
            }
        });
        res.json(Object.values(eventosAgrupados));
    } catch (error) {
        console.error('Error al obtener eventos:', error);
        res.status(500).json({
            mensaje: 'Error al obtener los eventos'
        });
    }
});


router.get('/admin', async (req, res) => {
    try {
        const { estado } = req.query;

        // valida el estado recibido
        if (estado !== undefined && estado !== '0' && estado !== '1') {
            return res.status(400).json({
                mensaje: 'El estado debe ser 0 o 1'
            });
        }

        const resultado = await eventosQueries.obtenerEventosAdmin(estado);

        const eventosAgrupados = {};

        resultado.forEach(fila => {
            const id = fila.IDEvento;

            if (!eventosAgrupados[id]) {
                eventosAgrupados[id] = {
                    IDEvento: fila.IDEvento,
                    Titulo: fila.Titulo,
                    Descripcion: fila.Descripcion,
                    RestriccionXEdad: fila.RestriccionXEdad,
                    Estado: fila.Estado,
                    Fecha: fila.Fecha,
                    HoraInicio: fila.HoraInicio,
                    HoraFin: fila.HoraFin,
                    IDRecinto: fila.IDRecinto,
                    NombreRecinto: fila.NombreRecinto,
                    Colonia: fila.Colonia,
                    Calle: fila.Calle,
                    Municipio: fila.Municipio,
                    Departamento: fila.Departamento,
                    codVestimenta: fila.codVestimenta,
                    RutaImagen: fila.RutaImagen,
                    CapacidadTotal: fila.CapacidadTotal,
                    PermiteAcompanante: fila.PermiteAcompanante,
                    MaxAcompanantes: fila.MaxAcompanantes,
                    Categorias: []
                };
            }

            if (
                fila.IDCategoriaEventos !== null &&
                !eventosAgrupados[id].Categorias.some(
                    categoria => categoria.IDCategoriaEventos === fila.IDCategoriaEventos
                )
            ) {
                eventosAgrupados[id].Categorias.push({
                    IDCategoriaEventos: fila.IDCategoriaEventos,
                    Nombre: fila.Categoria
                });
            }
        });

        res.json(Object.values(eventosAgrupados));

    } catch (error) {
        console.error('Error al obtener eventos del administrador:', error);
        res.status(500).json({
            mensaje: 'Error al obtener los eventos del administrador'
        });
    }
});




// obtiene recintos disponibles para crear o editar eventos
router.get('/recintos', async (req, res) => {
    try {
        const resultado = await eventosQueries.obtenerRecintos();
        res.json(resultado);
    } catch (error) {
        console.error('Error al obtener recintos:', error);
        res.status(500).json({
            mensaje: 'Error al obtener los recintos'
        });
    }
});



router.get('/categorias', async (req, res) => {
    try {
        const resultado = await eventosQueries.obtenerCategorias();
        res.json(resultado);
    } catch (error) {
        console.error('Error al obtener categorías:', error);
        res.status(500).json({
            mensaje: 'Error al obtener las categorías'
        });
    }
});


// Crear un nuevo evento
router.post('/', subirImagen.single('imagen'), async (req, res) => {
    try {
        // Validar los datos recibidos
        const datosRecibidos = req.body.datos
            ? JSON.parse(req.body.datos)
            : req.body;

        const resultado = await validareventos(datosRecibidos);

        // Si hay errores, responder con el mensaje
        if (typeof resultado === 'string') {
            return res.status(400).json({
                exitoso: false,
                mensaje: resultado
            });
        }

        // Obtener los datos validados
        const {
            Categorias,
            ...datosEvento
        } = resultado.datos;

        // guardar la ruta de la imagen
        datosEvento.RutaImagen = req.file
            ? 'assets/' + req.file.filename
            : 'assets/poster prueba.jpg';

        // Crear el evento
        const idEvento = await eventosQueries.crearEvento(datosEvento);

        // Asignar las categorías seleccionadas
        await eventosQueries.asignarCategorias(idEvento, Categorias);

        res.status(201).json({
            exitoso: true,
            mensaje: 'Evento creado correctamente.',
            idEvento
        });

    } catch (error) {
        console.error('Error al crear evento:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al crear el evento.'
        });
    }
});

// obtiene un evento por su ID
router.get('/:id', async (req, res) => {
    try {
        const idEvento = Number(req.params.id);

        if (!Number.isInteger(idEvento) || idEvento <= 0) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El ID del evento no es válido.'
            });
        }

        const evento = await eventosQueries.obtenerEventoPorId(idEvento);

        if (!evento) {
            return res.status(404).json({
                exitoso: false,
                mensaje: 'No se encontró el evento.'
            });
        }

        res.json(evento);

    } catch (error) {
        console.error('Error al obtener evento:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al consultar el evento.'
        });
    }
});


// Actualizar un evento existente
router.put('/:id', subirImagen.single('imagen'), async (req, res) => {
    try {
        const idEvento = Number(req.params.id);

        if (!Number.isInteger(idEvento) || idEvento <= 0) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El ID del evento no es válido.'
            });
        }

        // Comprobar que el evento exista
        const eventoExistente = await eventosQueries.obtenerEventoPorId(idEvento);

        if (!eventoExistente) {
            return res.status(404).json({
                exitoso: false,
                mensaje: 'No se encontró el evento.'
            });
        }

        // Si un campo llega vacío, se conserva el valor que ya tiene el evento
        const datosRecibidos = req.body.datos
            ? JSON.parse(req.body.datos)
            : { ...req.body };

        [
            'Titulo', 'Descripcion', 'RestriccionXEdad', 'Estado', 'Fecha',
            'HoraInicio', 'HoraFin', 'IDRecinto', 'codVestimenta',
            'PermiteAcompanante', 'MaxAcompanantes'
        ].forEach(campo => {
            const valor = datosRecibidos[campo];

            if (valor === undefined || valor === null || valor === '') {
                datosRecibidos[campo] = eventoExistente[campo];
            }
        });

        // Si no se marcó ninguna categoría, se conservan las actuales
        if (!Array.isArray(datosRecibidos.Categorias) || datosRecibidos.Categorias.length === 0) {
            datosRecibidos.Categorias = eventoExistente.Categorias.map(
                categoria => categoria.IDCategoriaEventos
            );
        }

        // Validar los datos ya completos (se envía la fecha guardada
        // para permitir editar eventos pasados sin cambiarles la fecha)
        const resultado = await validareventos(datosRecibidos, eventoExistente.Fecha);

        if (typeof resultado === 'string') {
            return res.status(400).json({
                exitoso: false,
                mensaje: resultado
            });
        }

        const {
            Categorias,
            ...datosEvento
        } = resultado.datos;

        // Actualizar los datos generales
        // cambiar la imagen si se selecciono una nueva
        datosEvento.RutaImagen = req.file
            ? 'assets/' + req.file.filename
            : eventoExistente.RutaImagen;

        // actualizar los datos generales
        await eventosQueries.actualizarEvento(idEvento, datosEvento);

        // Actualizar las categorías
        await eventosQueries.actualizarCategorias(idEvento, Categorias);

        res.json({
            exitoso: true,
            mensaje: 'Evento actualizado correctamente.'
        });

    } catch (error) {
        console.error('Error al actualizar evento:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al actualizar el evento.'
        });
    }
});

// aun no se puede eliminar eventos directamente pero aqui está la ruta 
//cuando se necesite si se decide agregarla
router.delete('/:id', async (req, res) => {
    try {
        const idEvento = Number(req.params.id);

        if (!Number.isInteger(idEvento) || idEvento <= 0) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El ID del evento no es válido.'
            });
        }

        // Comprobar que el evento exista
        const evento = await eventosQueries.obtenerEventoPorId(idEvento);

        if (!evento) {
            return res.status(404).json({
                exitoso: false,
                mensaje: 'No se encontró el evento.'
            });
        }

        // Eliminar evento
        await eventosQueries.eliminarEvento(idEvento);

        res.json({
            exitoso: true,
            mensaje: 'Evento desactivado correctamente.'
        });

    } catch (error) {
        console.error('Error al eliminar evento:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'No se pudo eliminar el evento. Puede tener boletos u otros registros asociados.'
        });
    }
});

// manejo de errores al subir imagenes
router.use((error, req, res, next) => {
    if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
            exitoso: false,
            mensaje: 'La imagen no puede superar los 5 MB.'
        });
    }

    if (error.message === 'Formato de imagen no permitido') {
        return res.status(400).json({
            exitoso: false,
            mensaje: 'Solo se permiten imagenes JPG, JPEG y PNG.'
        });
    }

    next(error);
});

module.exports = router;