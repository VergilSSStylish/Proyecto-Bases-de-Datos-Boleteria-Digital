const conexion = require ('../config/conexion');

const obtenerEntradas = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT 
            EZP.IDZonaPrecio, ZR.NombreZona, ZR.Detalles, EZP.CupoDisponible AS CupoAsignado, EZP.CupoDisponible, EZP.Precio 
        FROM evento E
        INNER JOIN EventoxZonaprecio EZP  on E.idEvento = EZP.idEvento
        INNER JOIN zonasrecinto ZR ON EZP.IDZonasRecinto = ZR.IDZonasRecinto 
        WHERE E.IDEvento = ?
            AND E.Estado = 1
            AND ZR.Estado = 1
        ORDER BY ezp.precio`
        , [idEvento]
    );
    
    return resultado;
};

//consulta de admin: trae todas las zonas asignadas por defecto al recinto del evento
const obtenerZonasAdminEvento = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT
            ZR.IDZonasRecinto,
            ZR.NombreZona,
            ZR.Detalles,
            AC.CapacidadAsignada,
            EZP.IDZonaPrecio,
            COALESCE(EZP.Precio, 0) AS Precio,
            COALESCE(EZP.CupoDisponible, 0) AS CupoAsignado,
            COALESCE(EZP.CupoDisponible, 0) AS CupoDisponible,
            (
                SELECT COUNT(*)
                FROM Boletos B
                WHERE B.IDZonaPrecio = EZP.IDZonaPrecio
            ) AS BoletosEmitidos
        FROM Evento E
        INNER JOIN AsignacionCapacidad AC ON E.IDRecinto = AC.IDRecinto
        INNER JOIN ZonasRecinto ZR ON AC.IDZonasRecinto = ZR.IDZonasRecinto
        LEFT JOIN EventoxZonaPrecio EZP ON EZP.IDEvento = E.IDEvento
        AND EZP.IDZonasRecinto = ZR.IDZonasRecinto
        WHERE E.IDEvento = ? AND ZR.Estado = 1
        ORDER BY ZR.NombreZona ASC
        `, [idEvento]);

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

const guardarZonasEvento = async (idEvento, entradas) => {
    const conexionBD = await conexion.getConnection();

    try {
        await conexionBD.beginTransaction();

        const [existentes] = await conexionBD.query(`
            SELECT IDZonaPrecio, IDZonasRecinto
            FROM EventoxZonaPrecio
            WHERE IDEvento = ?
        `, [idEvento]);

        const mapaExistentes = new Map(
            existentes.map(fila => [Number(fila.IDZonasRecinto), Number(fila.IDZonaPrecio)])
        );

        for (const entrada of entradas) {
            const idZonaRecinto = Number(entrada.IDZonasRecinto);
            const precio = Number(entrada.Precio);
            const cupo = Number(entrada.CupoAsignado);
            const idZonaPrecioExistente = mapaExistentes.get(idZonaRecinto);

            if (idZonaPrecioExistente) {
                if (cupo === 0) {
                    const [boletos] = await conexionBD.query(`
                        SELECT COUNT(*) AS total
                        FROM Boletos
                        WHERE IDZonaPrecio = ?
                    `, [idZonaPrecioExistente]);

                    if (Number(boletos[0].total) === 0) {
                        await conexionBD.query(`
                            DELETE FROM EventoxZonaPrecio
                            WHERE IDZonaPrecio = ? AND IDEvento = ?
                        `, [idZonaPrecioExistente, idEvento]);
                    } else {
                        await conexionBD.query(`
                            UPDATE EventoxZonaPrecio
                            SET Precio = ?, CupoDisponible = 0
                            WHERE IDZonaPrecio = ? AND IDEvento = ?
                        `, [precio, idZonaPrecioExistente, idEvento]);
                    }
                } else {
                    await conexionBD.query(`
                        UPDATE EventoxZonaPrecio
                        SET Precio = ?, CupoDisponible = ?
                        WHERE IDZonaPrecio = ? AND IDEvento = ?
                    `, [precio, cupo, idZonaPrecioExistente, idEvento]);
                }
            } else if (cupo > 0) {
                await conexionBD.query(`
                    INSERT INTO EventoxZonaPrecio (
                        IDEvento,
                        IDZonasRecinto,
                        Precio,
                        CupoDisponible
                    )
                    VALUES (?, ?, ?, ?)
                `, [idEvento, idZonaRecinto, precio, cupo]);
            }
        }

        await conexionBD.commit();
    } catch (error) {
        await conexionBD.rollback();
        throw error;
    } finally {
        conexionBD.release();
    }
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

module.exports = {
    obtenerEntradas, 
    obtenerZonasAdminEvento,
    obtenerResumenEntradas,
    obtenerCapacidadRecinto,
    guardarZonasEvento,
    actualizarEntradas,
    obtenerIdsZonasEvento}