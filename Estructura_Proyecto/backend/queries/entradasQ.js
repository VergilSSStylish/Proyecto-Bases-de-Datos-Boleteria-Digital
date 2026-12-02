const conexion = require ('../config/conexion');

const obtenerEntradas = async (idEvento) => {
    const [resultado] = await conexion.query(`SELECT 
    EZP.IDZonaPrecio, ZR.NombreZona, ZR.Detalles, EZP.CupoDisponible AS CupoAsignado, EZP.CupoDisponible, EZP.Precio 
    FROM evento E
    INNER JOIN EventoxZonaprecio EZP  on E.idEvento = EZP.idEvento
    INNER JOIN zonasrecinto ZR ON EZP.IDZonasRecinto = ZR.IDZonasRecinto 
    WHERE E.IDEvento = ?
    AND E.Estado = 1
    AND ZR.Estado = 1
    ORDER BY ezp.precio`
        , [idEvento]);
        return resultado;
};

// Obtener el resumen de entradas de un evento
const obtenerResumenEntradas = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT
            R.CapacidadTotal,
            COALESCE(SUM(EZP.CupoDisponible), 0) AS TotalBoletosAsignados,
            (
                SELECT COUNT(*)
                FROM boletos B
                INNER JOIN estadoboleto EB
                    ON B.IDEstadoBoleto = EB.IDEstadoBoleto
                WHERE B.IDEvento = E.IDEvento
                  AND EB.NombreEstado IN ('Vendido', 'Canjeado')
            ) AS BoletosVendidos,
            (
                SELECT COUNT(*)
                FROM boletos B
                INNER JOIN estadoboleto EB
                    ON B.IDEstadoBoleto = EB.IDEstadoBoleto
                WHERE B.IDEvento = E.IDEvento
                  AND EB.NombreEstado = 'Reservado'
            ) AS BoletosReservados
        FROM evento E
        INNER JOIN recinto R
            ON E.IDRecinto = R.IDRecinto
        LEFT JOIN eventoxzonaprecio EZP
            ON E.IDEvento = EZP.IDEvento
        WHERE E.IDEvento = ?
        GROUP BY E.IDEvento, R.CapacidadTotal
    `, [idEvento]);
    return resultado[0];
};
const obtenerCapacidadRecinto = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT R.CapacidadTotal
        FROM evento E
        INNER JOIN recinto R
            ON E.IDRecinto = R.IDRecinto
        WHERE E.IDEvento = ?
    `, [idEvento]);

    return resultado[0] || null;
};

const actualizarEntradas = async (idEvento, entradas) => {
    const conexionBD = await conexion.getConnection();

    try {
        await conexionBD.beginTransaction();

        for (const entrada of entradas) {
            await conexionBD.query(`
                UPDATE EventoXZonaPrecio
                SET Precio = ?, CupoDisponible = ?
                WHERE IDZonaPrecio = ?
                  AND IDEvento = ?
            `, [
                entrada.Precio,
                entrada.CupoAsignado,
                entrada.IDZonaPrecio,
                idEvento
            ]);
        }

        await conexionBD.commit();

    } catch (error) {
        await conexionBD.rollback();
        throw error;

    } finally {
        conexionBD.release();
    }
};

// Obtener los identificadores de las zonas de un evento
const obtenerIdsZonasEvento = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT IDZonaPrecio
        FROM EventoXZonaPrecio
        WHERE IDEvento = ?
    `, [idEvento]);

    return resultado;
};

module.exports = {obtenerEntradas, obtenerResumenEntradas,obtenerCapacidadRecinto,actualizarEntradas,obtenerIdsZonasEvento}