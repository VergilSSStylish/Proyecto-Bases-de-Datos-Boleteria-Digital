const conexion = require('../config/conexion');

const obtenerEntradas = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT 
            EZP.IDZonaPrecio,
            ZR.IDZonasRecinto,
            ZR.NombreZona,
            ZR.Detalles,
            EZP.CupoDisponible AS CupoAsignado,
            EZP.CupoDisponible,
            EZP.Precio 
        FROM Evento E
        INNER JOIN EventoxZonaPrecio EZP ON E.IDEvento = EZP.IDEvento
        INNER JOIN ZonasRecinto ZR ON EZP.IDZonasRecinto = ZR.IDZonasRecinto 
        WHERE E.IDEvento = ?
          AND E.Estado = 1
          AND ZR.Estado = 1
        ORDER BY EZP.Precio ASC
    `, [idEvento]);

    return resultado;
};

//consulta de admin: trae las zonas configuradas del evento 
const obtenerZonasAdminEvento = async (idEvento) => {
    //consultar si el evento ya tiene zonas guardadas en EventoxZonaPrecio
    const [configuradas] = await conexion.query(`
        SELECT
            EZP.IDZonaPrecio,
            ZR.IDZonasRecinto,
            ZR.NombreZona,
            ZR.Detalles,
            EZP.Precio,
            EZP.CupoDisponible,
            AC.CapacidadAsignada AS CapacidadSugeridaRecinto,
            (
                SELECT COUNT(*)
                FROM Boletos B
                INNER JOIN EstadoBoleto EB ON B.IDEstadoBoleto = EB.IDEstadoBoleto
                WHERE B.IDZonaPrecio = EZP.IDZonaPrecio
                  AND EB.NombreEstado IN ('Vendido', 'Canjeado', 'Reservado')
            ) AS BoletosOcupados
        FROM Evento E
        INNER JOIN EventoxZonaPrecio EZP ON E.IDEvento = EZP.IDEvento
        INNER JOIN ZonasRecinto ZR ON EZP.IDZonasRecinto = ZR.IDZonasRecinto
        LEFT JOIN AsignacionCapacidad AC
            ON AC.IDRecinto = E.IDRecinto
            AND AC.IDZonasRecinto = ZR.IDZonasRecinto
        WHERE E.IDEvento = ?
        ORDER BY EZP.IDZonaPrecio ASC
    `, [idEvento]);

    let zonasEvento = configuradas.map(fila => {
        const ocupados = Number(fila.BoletosOcupados || 0);
        const disponible = Number(fila.CupoDisponible || 0);
        return {
            ...fila,
            BoletosOcupados: ocupados,
            CupoAsignado: disponible + ocupados
        };
    });

    //si es un evento nuevo sin zonas guardadas, precargar las zonas del catálogo 
    if (zonasEvento.length === 0) {
        const [plantillaRecinto] = await conexion.query(`
            SELECT
                NULL AS IDZonaPrecio,
                ZR.IDZonasRecinto,
                ZR.NombreZona,
                ZR.Detalles,
                0 AS Precio,
                0 AS CupoDisponible,
                0 AS CupoAsignado,
                AC.CapacidadAsignada AS CapacidadSugeridaRecinto,
                0 AS BoletosOcupados
            FROM Evento E
            INNER JOIN AsignacionCapacidad AC ON E.IDRecinto = AC.IDRecinto
            INNER JOIN ZonasRecinto ZR ON AC.IDZonasRecinto = ZR.IDZonasRecinto
            WHERE E.IDEvento = ?
              AND ZR.Estado = 1
            ORDER BY ZR.NombreZona ASC
        `, [idEvento]);

        zonasEvento = plantillaRecinto;
    }

    //obtener todas las zonas activas del catálogo ZonasRecinto
    const [catalogoZonas] = await conexion.query(`
        SELECT
            ZR.IDZonasRecinto,
            ZR.NombreZona,
            ZR.Detalles,
            AC.CapacidadAsignada AS CapacidadSugeridaRecinto
        FROM ZonasRecinto ZR
        LEFT JOIN Evento E ON E.IDEvento = ?
        LEFT JOIN AsignacionCapacidad AC
            ON AC.IDRecinto = E.IDRecinto
            AND AC.IDZonasRecinto = ZR.IDZonasRecinto
        WHERE ZR.Estado = 1
        ORDER BY ZR.NombreZona ASC
    `, [idEvento]);

    return {
        zonas: zonasEvento,
        catalogoZonas
    };
};

const obtenerZonasCatalogoActivas = async () => {
    const [resultado] = await conexion.query(`
        SELECT IDZonasRecinto, NombreZona
        FROM ZonasRecinto
        WHERE Estado = 1
    `);
    return resultado;
};

const obtenerResumenEntradas = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT
            R.CapacidadTotal,
            COALESCE(SUM(EZP.CupoDisponible), 0) AS TotalBoletosAsignados,
            (
                SELECT COUNT(*)
                FROM Boletos B
                INNER JOIN EstadoBoleto EB ON B.IDEstadoBoleto = EB.IDEstadoBoleto
                WHERE B.IDEvento = E.IDEvento
                  AND EB.NombreEstado IN ('Vendido', 'Canjeado')
            ) AS BoletosVendidos,
            (
                SELECT COUNT(*)
                FROM Boletos B
                INNER JOIN EstadoBoleto EB ON B.IDEstadoBoleto = EB.IDEstadoBoleto
                WHERE B.IDEvento = E.IDEvento
                  AND EB.NombreEstado = 'Reservado'
            ) AS BoletosReservados
        FROM Evento E
        INNER JOIN Recinto R ON E.IDRecinto = R.IDRecinto
        LEFT JOIN EventoxZonaPrecio EZP ON E.IDEvento = EZP.IDEvento
        WHERE E.IDEvento = ?
        GROUP BY E.IDEvento, R.CapacidadTotal
    `, [idEvento]);

    return resultado[0];
};

const obtenerCapacidadRecinto = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT R.IDRecinto, R.CapacidadTotal
        FROM Evento E
        INNER JOIN Recinto R ON E.IDRecinto = R.IDRecinto
        WHERE E.IDEvento = ?
    `, [idEvento]);

    return resultado[0] || null;
};

//guarda la distribución personalizada de zonas, precios y cupos en EventoxZonaPrecio
const guardarZonasEvento = async (idEvento, entradas) => {
    const conexionBD = await conexion.getConnection();

    try {
        await conexionBD.beginTransaction();

        const [existentes] = await conexionBD.query(`
            SELECT
                EZP.IDZonaPrecio,
                EZP.IDZonasRecinto,
                ZR.NombreZona,
                (
                    SELECT COUNT(*)
                    FROM Boletos B
                    INNER JOIN EstadoBoleto EB ON B.IDEstadoBoleto = EB.IDEstadoBoleto
                    WHERE B.IDZonaPrecio = EZP.IDZonaPrecio
                      AND EB.NombreEstado IN ('Vendido', 'Canjeado', 'Reservado')
                ) AS BoletosOcupados,
                (
                    SELECT COUNT(*)
                    FROM Boletos B
                    WHERE B.IDZonaPrecio = EZP.IDZonaPrecio
                ) AS BoletosTotalesHistorial
            FROM EventoxZonaPrecio EZP
            INNER JOIN ZonasRecinto ZR ON EZP.IDZonasRecinto = ZR.IDZonasRecinto
            WHERE EZP.IDEvento = ?
        `, [idEvento]);

        const mapaExistentes = new Map(
            existentes.map(fila => [Number(fila.IDZonasRecinto), fila])
        );
        const idsNuevos = new Set(entradas.map(e => Number(e.IDZonasRecinto)));

        for (const [idZonaRecinto, filaExistente] of mapaExistentes.entries()) {
            if (!idsNuevos.has(idZonaRecinto)) {
                if (Number(filaExistente.BoletosTotalesHistorial) > 0) {
                    const err = new Error(
                        `No se puede quitar la zona "${filaExistente.NombreZona}" porque ya tiene boletos emitidos.`
                    );
                    err.statusCode = 400;
                    throw err;
                }

                await conexionBD.query(`
                    DELETE FROM EventoxZonaPrecio
                    WHERE IDZonaPrecio = ? AND IDEvento = ?
                `, [filaExistente.IDZonaPrecio, idEvento]);
            }
        }

        for (const entrada of entradas) {
            const idZonaRecinto = Number(entrada.IDZonasRecinto);
            const precio = Number(entrada.Precio);
            const cupoAsignado = Number(entrada.CupoAsignado);
            const existente = mapaExistentes.get(idZonaRecinto);

            if (existente) {
                const ocupados = Number(existente.BoletosOcupados);
                if (cupoAsignado < ocupados) {
                    const err = new Error(
                        `La zona "${existente.NombreZona}" ya tiene ${ocupados} boletos vendidos/reservados; su cupo no puede ser menor.`
                    );
                    err.statusCode = 400;
                    throw err;
                }

                const nuevoCupoDisponible = cupoAsignado - ocupados;

                await conexionBD.query(`
                    UPDATE EventoxZonaPrecio
                    SET Precio = ?, CupoDisponible = ?
                    WHERE IDZonaPrecio = ? AND IDEvento = ?
                `, [precio, nuevoCupoDisponible, existente.IDZonaPrecio, idEvento]);
            } else {
                await conexionBD.query(`
                    INSERT INTO EventoxZonaPrecio (
                        IDEvento,
                        IDZonasRecinto,
                        Precio,
                        CupoDisponible
                    )
                    VALUES (?, ?, ?, ?)
                `, [idEvento, idZonaRecinto, precio, cupoAsignado]);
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

module.exports = {
    obtenerEntradas,
    obtenerZonasAdminEvento,
    obtenerZonasCatalogoActivas,
    obtenerResumenEntradas,
    obtenerCapacidadRecinto,
    guardarZonasEvento
};