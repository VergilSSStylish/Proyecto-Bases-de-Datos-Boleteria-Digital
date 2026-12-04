
const conexion = require('../config/conexion');

async function obtenerTodasLasCategorias() {//crear vista 
    const [resultado] = await conexion.query(`
        SELECT
            c.IDCategoriaEventos,
            c.Nombre,
            c.Descripcion,
            COUNT(dc.IDEvento) AS TotalEventos
        FROM CategoriaEventos c
        LEFT JOIN DetalleCategoria dc
            ON c.IDCategoriaEventos = dc.IDCategoriaEventos
        GROUP BY
            c.IDCategoriaEventos,
            c.Nombre,
            c.Descripcion
        ORDER BY c.Nombre ASC
    `);

    return resultado;
}

async function obtenerCategoriaPorId(idCategoria) {
    const [resultado] = await conexion.query(`
        SELECT
            IDCategoriaEventos,
            Nombre,
            Descripcion
        FROM CategoriaEventos
        WHERE IDCategoriaEventos = ?
    `, [idCategoria]);

    return resultado[0] || null;
}

async function obtenerCategoriaPorNombre(nombre) {
    const [resultado] = await conexion.query(`
        SELECT IDCategoriaEventos, Nombre
        FROM CategoriaEventos
        WHERE LOWER(TRIM(Nombre)) = LOWER(TRIM(?))
        LIMIT 1
    `, [nombre]);

    return resultado[0] || null;
}

async function crearCategoria(nombre, descripcion) {
    const [resultado] = await conexion.query(`
        INSERT INTO CategoriaEventos (Nombre, Descripcion)
        VALUES (?, ?)
    `, [nombre, descripcion]);

    return resultado.insertId;
}

async function actualizarCategoria(idCategoria, nombre, descripcion) {
    const [resultado] = await conexion.query(`
        UPDATE CategoriaEventos
        SET Nombre = ?, Descripcion = ?
        WHERE IDCategoriaEventos = ?
    `, [nombre, descripcion, idCategoria]);

    return resultado.affectedRows;
}


async function eliminarCategoria(idCategoria) {
    // Comprobar si la categoría tiene eventos asociados
    const [eventos] = await conexion.query(`
        SELECT COUNT(*) AS Total
        FROM DetalleCategoria
        WHERE IDCategoriaEventos = ?
    `, [idCategoria]);

    if (eventos[0].Total > 0) {
        return {
            eliminada: false,
            mensaje: 'No se puede eliminar esta categoría porque tiene eventos asociados.'
        };
    }

    // Eliminar la categoría si no tiene eventos
    const [resultado] = await conexion.query(`
        DELETE FROM CategoriaEventos
        WHERE IDCategoriaEventos = ?
    `, [idCategoria]);

    return {
        eliminada: resultado.affectedRows > 0,
        mensaje: resultado.affectedRows > 0
            ? 'Categoría eliminada correctamente.'
            : 'La categoría no existe.'
    };
}


module.exports = {
    obtenerTodasLasCategorias,
    obtenerCategoriaPorId,
    obtenerCategoriaPorNombre,
    crearCategoria,
    actualizarCategoria,
    eliminarCategoria
}