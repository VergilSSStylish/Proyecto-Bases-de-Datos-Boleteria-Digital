
const express = require('express');
const router = express.Router();

const verificarToken = require('../servicios/auth');
const adminQ = require('../queries/adminQ');
const categoriasQ = require('../queries/categoriasQ');

// Comprueba que el usuario sea administrador
async function verificarAdministrador(req, res, next) {
    try {
        const administrador = await adminQ.obtenerAdministrador(req.usuarioId);

        if (!administrador) {
            return res.status(403).json({
                exitoso: false,
                mensaje: 'No tienes permisos para realizar esta operación.'
            });
        }

        next();

    } catch (error) {
        console.error('Error al verificar administrador:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al verificar los permisos.'
        });
    }
}

// Obtener todas las categorías
router.get('/', async (req, res) => {
    try {
        const categorias = await categoriasQ.obtenerTodasLasCategorias();

        res.json({
            exitoso: true,
            categorias
        });

    } catch (error) {
        console.error('Error al obtener categorías:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al obtener las categorías.'
        });
    }
});

// Obtener una categoría por ID
router.get('/:id', async (req, res) => {
    try {
        const idCategoria = Number(req.params.id);

        if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El identificador de la categoría no es válido.'
            });
        }

        const categoria = await categoriasQ.obtenerCategoriaPorId(idCategoria);

        if (!categoria) {
            return res.status(404).json({
                exitoso: false,
                mensaje: 'No se encontró la categoría.'
            });
        }

        res.json({
            exitoso: true,
            categoria
        });

    } catch (error) {
        console.error('Error al obtener categoría:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al obtener la categoría.'
        });
    }
});


// Crear categoría
router.post('/', verificarToken, verificarAdministrador, async (req, res) => {
    try {
        const { nombre, descripcion } = req.body;

        if (!nombre || !nombre.trim()) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El nombre de la categoría es obligatorio.'
            });
        }
        //para que no se creen categorias con el mismo nombre, se verifica si ya existe una categoría con ese nombre
        const nombreLimpio = nombre.trim();
        const categoriaExistente = await categoriasQ.obtenerCategoriaPorNombre(
            nombreLimpio
        );

        if (categoriaExistente) {
            return res.status(409).json({
                exitoso: false,
                mensaje: 'Ya existe una categoría con ese nombre.'
            });
        }

        const idCategoria = await categoriasQ.crearCategoria(
            nombreLimpio,
            descripcion?.trim() || null
        );

        res.status(201).json({
            exitoso: true,
            mensaje: 'Categoría creada correctamente.',
            idCategoria
        });

    } catch (error) {
        console.error('Error al crear categoría:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al crear la categoría.'
        });
    }
});

// Actualizar categoría
router.put('/:id', verificarToken, verificarAdministrador, async (req, res) => {
    try {
        const idCategoria = Number(req.params.id);
        const { nombre, descripcion } = req.body;

        if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El identificador de la categoría no es válido.'
            });
        }

        if (!nombre || !nombre.trim()) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El nombre de la categoría es obligatorio.'
            });
        }

        const resultado = await categoriasQ.actualizarCategoria(
            idCategoria,
            nombre.trim(),
            descripcion?.trim() || null
        );

        res.json({
            exitoso: true,
            actualizado: resultado > 0,
            mensaje: resultado > 0
                ? 'Categoría actualizada correctamente.'
                : 'No se encontró la categoría o no hubo cambios.'
        });

    } catch (error) {
        console.error('Error al actualizar categoría:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al actualizar la categoría.'
        });
    }
});

// Eliminar categoría
router.delete('/:id', verificarToken, verificarAdministrador, async (req, res) => {
    try {
        const idCategoria = Number(req.params.id);

        if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El identificador de la categoría no es válido.'
            });
        }

        const resultado = await categoriasQ.eliminarCategoria(idCategoria);

        if (!resultado.eliminada) {
            return res.status(400).json({
                exitoso: false,
                mensaje: resultado.mensaje
            });
        }

        res.json({
            exitoso: true,
            mensaje: resultado.mensaje
        });

    } catch (error) {
        console.error('Error al eliminar categoría:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al eliminar la categoría.'
        });
    }
});

// Obtener una categoría por ID
router.get('/:id', async (req, res) => {
    try {
        const idCategoria = Number(req.params.id);

        if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
            return res.status(400).json({
                exitoso: false,
                mensaje: 'El identificador de la categoría no es válido.'
            });
        }

        const categoria = await categoriasQ.obtenerCategoriaPorId(idCategoria);

        if (!categoria) {
            return res.status(404).json({
                exitoso: false,
                mensaje: 'No se encontró la categoría.'
            });
        }

        res.json({
            exitoso: true,
            categoria
        });

    } catch (error) {
        console.error('Error al obtener categoría:', error);

        res.status(500).json({
            exitoso: false,
            mensaje: 'Error al obtener la categoría.'
        });
    }
});

module.exports = router;
