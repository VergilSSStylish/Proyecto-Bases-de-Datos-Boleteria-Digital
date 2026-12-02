
const conexion = require('../config/conexion');

const obtenerZonas = async () => {
    const [resultado] = await conexion.query(`
        SELECT
            IDZonasRecinto,
            NombreZona,
            Detalles,
            RutaImagen,
            Estado
        FROM zonasrecinto
        ORDER BY IDZonasRecinto DESC
    `);

    return resultado;
};

const crearZona = async (datos) => {
    const [resultado] = await conexion.query(`
        INSERT INTO zonasrecinto (
            NombreZona,
            Detalles,
            RutaImagen,
            Estado
        )
        VALUES (?, ?, ?, ?)
    `, [
        datos.NombreZona,
        datos.Detalles,
        datos.RutaImagen,
        datos.Estado
    ]);

    return resultado.insertId;
};

const actualizarZona = async (idZona, datos) => {
    const [resultado] = await conexion.query(`
        UPDATE zonasrecinto
        SET
            NombreZona = ?,
            Detalles = ?,
            RutaImagen = ?,
            Estado = ?
        WHERE IDZonasRecinto = ?
    `, [
        datos.NombreZona,
        datos.Detalles,
        datos.RutaImagen,
        datos.Estado,
        idZona
    ]);

    return resultado.affectedRows;
};
const eliminarZona = async (idZona) => {
    const [resultado] = await conexion.query(`
        DELETE FROM zonasrecinto
        WHERE IDZonasRecinto = ?
    `, [idZona]);

    return resultado.affectedRows;
};
module.exports = {
    obtenerZonas,
    crearZona,
    actualizarZona,eliminarZona
};
