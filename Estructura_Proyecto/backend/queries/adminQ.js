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

async function obtenerFacturas() {
    const [resultado] = await conexion.query(`
        SELECT
            F.IDFactura, F.NumeroFactura, F.FechaEmision,F.Total,F.Estado,
            CASE
                WHEN f.Estado = 1 THEN 'Emitida'
                WHEN f.Estado = 2 THEN 'Anulada'
                WHEN f.Estado = 3 THEN 'Pendiente'
                ELSE 'Desconocido'
            END AS EstadoTexto,
            CONCAT_WS(' ', u.PNombre, u.SNombre, u.PApellido, u.SApellido) AS Cliente,
            u.RTN
        FROM Factura F
        INNER JOIN Usuario U ON F.IDUsuario = U.IDUsuario
        ORDER BY F.FechaEmision DESC, F.IDFactura DESC
    `);
    return resultado;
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
        SELECT I.IDEvento, I.NombreEvento, E.Estado, I.IngresosTotales
        FROM vw_IngresosPorEvento I
        INNER JOIN Evento E ON E.IDEvento = I.IDEvento
        ORDER BY I.IngresosTotales DESC, I.NombreEvento ASC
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
            E.RutaImagen,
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
        GROUP BY E.IDEvento, E.Titulo, E.RutaImagen
        ORDER BY TotalBoletosVendidos DESC, E.IDEvento ASC
        LIMIT 10
    `);

    return resultado;
}

// CONULTAS PARA DETALLES USUARIO POR LA PARTE DEL ADMIN

//QUERY PARA OBTENER DETALLES DE 
async function obtenerUsuarioDetalle(idUsuario) {
    const [resultado] = await conexion.query(
        `SELECT  CONCAT_WS(' ', u.PNombre, u.SNombre, u.PApellido, u.SApellido) as Nombre,
        u.Telefono, u.Correo, u.Genero, u.FechaReg as FechaReg
        from usuario u 
        INNER JOIN TipoUsuario t on t.IDTipoUsuario = u.IDTipoUsuario
        WHERE u.IDUsuario = ? AND t.Nombre = 'Cliente'
        `, [idUsuario]);
    return resultado[0] || null;
}

//QUERY PARA OBTENER LOS TICKETS DEL USUARIO
async function obtenerTicketsUsuario(idUsuario) {//hacer vista
    const [resultado] = await conexion.query(`
        SELECT 
        b.CodigoAlfanumerico as Codigo,
        e.Titulo as Evento,
        e.Fecha as FechaEvento,
        z.NombreZona as Zona,
        dt.Subtotal as Precio,
        eo.Nombre as EstadoOrden,
        o.FechaCompra
        FROM Orden o
        INNER JOIN EstadoOrden eo ON eo.IDEstadoOrden = o.IDEstadoOrden
        INNER JOIN DetalleOrden dt on dt.IDOrden = o.IDOrden
        INNER JOIN Boletos  b on b.IDBoleto = dt.IDBoleto 
        INNER JOIN Evento e on e.IDEvento = b.IDEvento
        INNER JOIN EventoxZonaPrecio  ez on ez.IDZonaPrecio  = b.IDZonaPrecio 
        INNER JOIN ZonasRecinto z on z.IDZonasRecinto = ez.IDZonasRecinto 
        WHERE o.IDUsuario  = ?
        ORDER BY o.FechaCompra  DESC, b.IDBoleto
        `,[idUsuario] );
        return resultado;
}

//QUERY PARA OBTENER LOS BOLETOS DEVUELTOS EN CASO DE TENERLOS
async function obtenerDevolucionesUsuario(idUsuario) {//hacer vista
    const [resultado] = await conexion.query(`
        SELECT
        b.CodigoAlfanumerico  as Codigo,
        e.Titulo as Evento,
        dv.FechaDevolucion,
        dv.Motivo,
        dv.MontoReembolsado,
        dv.Estado
        FROM Devoluciones dv
        INNER JOIN DetalleOrden dt ON dt.IDDetalleOrden = dv.IDDetalleOrden
        INNER JOIN Orden o ON o.IDOrden = dt.IDOrden
        INNER JOIN Boletos b on b.IDBoleto = dt.IDBoleto
        INNER JOIN Evento e on e.IDEvento = b.IDEvento
        WHERE o.IDUsuario = ?
        ORDER BY dv.FechaDevolucion DESC
        `, [idUsuario]);
        return resultado;
}
//PARA MOSTRAR LOS CLIENTE EN EL CUADRO JUNTO AL BOTON VER
async function obtenerListaClientes() {
    const [resultado] = await conexion.query(`
        SELECT U.IDUsuario,
               CONCAT_WS(' ', U.PNombre, U.SNombre, U.PApellido, U.SApellido) AS Nombre,
               U.Correo
        FROM Usuario U
        INNER JOIN TipoUsuario TU ON TU.IDTipoUsuario = U.IDTipoUsuario
        WHERE TU.Nombre = 'Cliente'
        ORDER BY U.IDUsuario
    `);
    return resultado;
}

//CONSULTAS PARA ENCARGADOS POR LA PARTE DEL ADMIN
const ROLES_ENCARGADOS = ["Taquilla","Validador"]; //porfavor, no se les ocurra meter otro rol (son las 12:16am, solo quiero dormir)
//CONSULTA PARA OBTENER LOS ROLES DE LOS ENCARGADOS

async function obtenerRolesEncargado() {
    const[resultado] = await conexion.query(`
        SELECT IDTipoUsuario, Nombre FROM TipoUsuario WHERE Nombre IN (?) ORDER BY IDTipoUsuario`,
        [ROLES_ENCARGADOS]
    );
    return resultado;
}

// LA FUNCION DE AQUI CARGA LA LISTA DE LOS ENCARGADOS 

async function obtenerListaEncargados() {
    const[resultado] = await conexion.query(`
            SELECT  U.IDUsuario,
               CONCAT_WS(' ', u.PNombre, u.SNombre, u.PApellido, u.SApellido) AS Nombre,
               u.Correo,
               tu.Nombre AS Rol
             FROM Usuario AS u
                    INNER JOIN TipoUsuario as tu on tu.IDTipoUsuario = u.IDTipoUsuario 
                    WHERE tu.Nombre in (?)
                    ORDER BY u.IDUsuario`, [ROLES_ENCARGADOS]
    );
    return resultado;
}

//ESTA FUNCION SIRVE PARA EL MODAL DE LOS DETALLES DE CADA ENCARGADO

async function obtenerEncargadoDetalle(idUsuario) {
    const[resultado] = await conexion.query(`
        SELECT 
             CONCAT_WS(' ', u.PNombre, u.SNombre, u.PApellido, u.SApellido) AS Nombre,
               u.Telefono, u.Correo, u.Genero, u.FechaReg AS FechaReg,
               u.RTN, tu.Nombre AS Rol
        FROM Usuario u
        INNER JOIN TipoUsuario tu on tu.IDTipousuario = u.IDTipousuario
        WHERE u.IDUsuario = ? AND tu.Nombre in (?)`,
        [idUsuario, ROLES_ENCARGADOS]
    );
    return resultado[0] || null;
}

//funcion de insercion, permite crear nuevos encargados por parte del admin (12:31am, quiero dormir)

async function crearEncargado(e) {
    const [resultado] = await conexion.query(`
        INSERT INTO Usuario (PNombre, SNombre, PApellido, SApellido, Telefono, Correo, FechaNac, Genero, RTN, PasswordEncriptado, IDTipoUsuario)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [e.primerNombre, e.segundoNombre || null, e.primerApellido, e.segundoApellido || null,
            e.telefono, e.correo, e.fechaNacimiento, e.genero || null, e.rtn || null, e.passwordhash, e.idTipoUsuario]
    );
    return resultado.insertId;
}


module.exports = {
    obtenerAdministrador,obtenerIngresos,obtenerBoletosVendidos,obtenerEventosActivos,
    obtenerClientes,obtenerFacturas,obtenerProximosEventos,obtenerIngresosPorEvento,obtenerOcupacionPorZona,
    obtenerEventosMasVendidos, obtenerUsuarioDetalle, obtenerTicketsUsuario, obtenerDevolucionesUsuario,
    obtenerListaClientes,obtenerRolesEncargado, obtenerListaEncargados, obtenerEncargadoDetalle, crearEncargado
};