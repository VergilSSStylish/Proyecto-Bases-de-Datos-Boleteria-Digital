
const conexion = require('../config/conexion');

async function obtenerAdministrador(idUsuario) {//info del admin, crear vista 
    const [resultado] = await conexion.query(`
        SELECT
            U.IDUsuario,
            CONCAT_WS(' ',
                U.PNombre,
                U.SNombre,
                U.PApellido,
                U.SApellido
            ) AS Nombre,
            U.Correo,
            TU.Nombre AS TipoUsuario
        FROM Usuario U
        INNER JOIN TipoUsuario TU
            ON U.IDTipoUsuario = TU.IDTipoUsuario
        WHERE U.IDUsuario = ?
          AND TU.Nombre = 'Administrador'
    `, [idUsuario]);

    return resultado[0] || null;
}

async function obtenerIngresos() {
    const [resultado] = await conexion.query(`
        SELECT
            COALESCE(SUM(IngresosTotales), 0) AS Total
        FROM vw_IngresosPorEvento
    `);

    return resultado[0].Total;
}

async function obtenerBoletosVendidos() {
    const [resultado] = await conexion.query(`
        SELECT
            COALESCE(SUM(TotalBoletosVendidos), 0) AS Total
        FROM vw_EventosMasVendidos
    `);
    return resultado[0].Total;
}


async function obtenerEventosActivos() {
    const [resultado] = await conexion.query(`
        SELECT
            COUNT(DISTINCT IDEvento) AS Total
        FROM vw_CarteleraEventos
    `);
    return resultado[0].Total;
}

async function obtenerClientes() {//mostrar usuarios que son clientes totales registrados
    const [resultado] = await conexion.query(`
        SELECT
            COUNT(U.IDUsuario) AS Total
        FROM Usuario U
        INNER JOIN TipoUsuario TU
            ON U.IDTipoUsuario = TU.IDTipoUsuario
        WHERE TU.Nombre = 'Cliente'
    `);
    return resultado[0].Total;
}

async function obtenerProximosEventos() {
    const [resultado] = await conexion.query(`
        SELECT DISTINCT
            IDEvento,
            Titulo,
            Fecha,
            HoraInicio,
            NombreRecinto,
            Municipio
        FROM vw_CarteleraEventos
        WHERE Fecha >= CURDATE()
        ORDER BY Fecha ASC, HoraInicio ASC
        LIMIT 5
    `);
    return resultado;
}


async function obtenerIngresosPorEvento() {//actualizar vista, por eso no la puse usar aqui
    const [resultado] = await conexion.query(`
SELECT
    E.IDEvento,
    E.Titulo AS NombreEvento,
    COALESCE(SUM(DO.Subtotal), 0) AS IngresosTotales
FROM Evento E
INNER JOIN Boletos B
    ON E.IDEvento = B.IDEvento
INNER JOIN DetalleOrden DO
    ON B.IDBoleto = DO.IDBoleto
INNER JOIN Orden O
    ON DO.IDOrden = O.IDOrden
INNER JOIN EstadoBoleto EB
    ON B.IDEstadoBoleto = EB.IDEstadoBoleto
WHERE O.IDEstadoOrden = 2
  AND EB.NombreEstado = 'Vendido'
GROUP BY E.IDEvento, E.Titulo
        ORDER BY IngresosTotales DESC;
    `);

    return resultado;
}

async function obtenerOcupacionPorZona() {
    const [resultado] = await conexion.query(`
        SELECT
            NombreEvento,
            NombreZona,
            CapacidadTotal,
            CupoDisponible,
            CuposOcupados,
            PorcentajeOcupacion
        FROM vw_TaquillaOcupacion
        ORDER BY NombreEvento, NombreZona
    `);
    return resultado;
}

async function obtenerEventosMasVendidos() {//actualizar la vista pq no la pude usar 
    const [resultado] = await conexion.query(`
        SELECT
            E.IDEvento,
            E.Titulo AS NombreEvento,
            COUNT(DISTINCT B.IDBoleto) AS TotalBoletosVendidos
        FROM Evento E
        INNER JOIN Boletos B
            ON E.IDEvento = B.IDEvento
        INNER JOIN DetalleOrden DO
            ON B.IDBoleto = DO.IDBoleto
        INNER JOIN Orden O
            ON DO.IDOrden = O.IDOrden
        INNER JOIN EstadoBoleto EB
            ON B.IDEstadoBoleto = EB.IDEstadoBoleto
        WHERE O.IDEstadoOrden = 2
          AND EB.NombreEstado = 'Vendido'
        GROUP BY E.IDEvento, E.Titulo
        ORDER BY TotalBoletosVendidos DESC, E.IDEvento ASC
        LIMIT 10
    `);

    return resultado;
}

module.exports = {
    obtenerAdministrador,obtenerIngresos,obtenerBoletosVendidos,obtenerEventosActivos,
    obtenerClientes,obtenerProximosEventos,obtenerIngresosPorEvento,obtenerOcupacionPorZona,
    obtenerEventosMasVendidos
};
