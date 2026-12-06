const conexion = require('../config/conexion');

const obtenerDetalleEvento = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT
            E.IDEvento,
            E.RestriccionXEdad,
            E.codVestimenta,
            E.PermiteAcompanante,
            E.MaxAcompanantes,
            D.RutaImagen AS RutaImagenRecinto
        FROM Evento E
        INNER JOIN Recinto R
            ON R.IDRecinto = E.IDRecinto
        INNER JOIN Direccion D
            ON D.IDDireccion = R.IDDireccion
        WHERE E.IDEvento = ?
          AND E.Estado = 1
    `, [idEvento]);

    return resultado[0];
};

module.exports = { obtenerDetalleEvento };
