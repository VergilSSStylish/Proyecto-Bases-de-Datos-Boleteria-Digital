const conexion = require('../config/conexion');

const obtenerEventos = async () => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM vw_CarteleraEventos
        ORDER BY Fecha ASC, HoraInicio ASC
    `);
    return resultado;
};

const obtenerCategorias = async () => {
    const [resultado] = await conexion.query(`
        SELECT IDCategoriaEventos, Nombre
        FROM categoriaeventos
        ORDER BY Nombre ASC
    `);
    return resultado;
};

//obtener catálogo de descuentos, excluyendo "sin descuento" id = 1)
const obtenerTiposDescuento = async () => {
    const [resultado] = await conexion.query(`
        SELECT
            td.IDTipoDescuento,
            td.Nombre,
            td.Descuento,
            ce.NombreRango,
            ce.EdadMinima,
            ce.EdadMaxima
        FROM TipoDescuento td
        INNER JOIN ConfiguracionEdades ce
            ON td.IdConfiguracionEdades = ce.IDConfiguracionEdades
        WHERE td.IDTipoDescuento <> 1
        ORDER BY td.IDTipoDescuento ASC
    `);
    return resultado;
};

//crear una nueva promoción o tipo de descuento 
const crearTipoDescuento = async (nombre, descuento) => {
    const [rangosGenerales] = await conexion.query(`
        SELECT IDConfiguracionEdades
        FROM ConfiguracionEdades
        WHERE EdadMinima = 0 AND (EdadMaxima IS NULL OR EdadMaxima >= 100)
        ORDER BY IDConfiguracionEdades ASC
        LIMIT 1
    `);

    let idConfigEdades;
    if (rangosGenerales.length > 0) {
        idConfigEdades = rangosGenerales[0].IDConfiguracionEdades;
    } else {
        const [nuevoRango] = await conexion.query(`
            INSERT INTO ConfiguracionEdades (NombreRango, EdadMinima, EdadMaxima)
            VALUES ('Todo público', 0, NULL)
        `);
        idConfigEdades = nuevoRango.insertId;
    }

    const [resultado] = await conexion.query(`
        INSERT INTO TipoDescuento (Nombre, Descuento, IdConfiguracionEdades)
        VALUES (?, ?, ?)
    `, [nombre, descuento, idConfigEdades]);

    return resultado.insertId;
};

//obtener un evento específico con sus categorías y descuentos habilitados
const obtenerEventoPorId = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM evento
        WHERE IDEvento = ?
    `, [idEvento]);

    if (resultado.length === 0) {
        return null;
    }

    const [categorias] = await conexion.query(`
        SELECT C.IDCategoriaEventos, C.Nombre
        FROM detallecategoria DC
        INNER JOIN categoriaeventos C
            ON DC.IDCategoriaEventos = C.IDCategoriaEventos
        WHERE DC.IDEvento = ?
        ORDER BY C.Nombre ASC
    `, [idEvento]);

    const [descuentos] = await conexion.query(`
        SELECT TD.IDTipoDescuento, TD.Nombre, TD.Descuento
        FROM EventoxDescuento ED
        INNER JOIN TipoDescuento TD
            ON ED.IDTipoDescuento = TD.IDTipoDescuento
        WHERE ED.IDEvento = ?
        ORDER BY TD.IDTipoDescuento ASC
    `, [idEvento]);

    return {
        ...resultado[0],
        Categorias: categorias,
        Descuentos: descuentos
    };
};

//obtener eventos para el administrador según su estado
const obtenerEventosAdmin = async (estado) => {
    await conexion.query(`
        UPDATE evento
        SET Estado = 0
        WHERE Fecha < CURDATE()
          AND Estado <> 0
    `);

    let consulta = `
        SELECT
            E.IDEvento,
            E.Titulo,
            E.Descripcion,
            E.RestriccionXEdad,
            E.Estado,
            E.Fecha,
            E.HoraInicio,
            E.HoraFin,
            E.IDRecinto,
            E.codVestimenta,
            E.RutaImagen,
            E.PermiteAcompanante,
            E.MaxAcompanantes,
            DR.NombreRecinto,
            DR.Colonia,
            DR.Calle,
            DR.Municipio,
            DR.Departamento,
            C.IDCategoriaEventos,
            C.Nombre AS Categoria,
            R.CapacidadTotal
        FROM evento E
        INNER JOIN vw_DireccionesRecintos DR
            ON E.IDRecinto = DR.IDRecinto
        INNER JOIN recinto R
            ON E.IDRecinto = R.IDRecinto
        LEFT JOIN detallecategoria DC
            ON E.IDEvento = DC.IDEvento
        LEFT JOIN categoriaeventos C
            ON DC.IDCategoriaEventos = C.IDCategoriaEventos
    `;

    const parametros = [];

    if (estado !== undefined && estado !== null && estado !== '') {
        consulta += ` WHERE E.Estado = ?`;
        parametros.push(estado);
    }

    consulta += ` ORDER BY E.Fecha ASC, E.HoraInicio ASC`;

    const [resultado] = await conexion.query(consulta, parametros);
    return resultado;
};

//obtener descuentos asociados a una lista de eventos 
const obtenerDescuentosPorEventos = async (idsEventos) => {
    if (!idsEventos || idsEventos.length === 0) return [];

    const [resultado] = await conexion.query(`
        SELECT
            ED.IDEvento,
            TD.IDTipoDescuento,
            TD.Nombre,
            TD.Descuento
        FROM EventoxDescuento ED
        INNER JOIN TipoDescuento TD
            ON ED.IDTipoDescuento = TD.IDTipoDescuento
        WHERE ED.IDEvento IN (?)
        ORDER BY TD.IDTipoDescuento ASC
    `, [idsEventos]);

    return resultado;
};

//obtener recintos con sus direcciones
const obtenerRecintos = async () => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM vw_DireccionesRecintos
        ORDER BY NombreRecinto ASC
    `);
    return resultado;
};

//crear un evento nuevo
const crearEvento = async (datos) => {
    const [resultado] = await conexion.query(`
        INSERT INTO evento (
            Titulo,
            Descripcion,
            RestriccionXEdad,
            Estado,
            Fecha,
            HoraInicio,
            HoraFin,
            IDRecinto,
            codVestimenta,
            RutaImagen,
            PermiteAcompanante,
            MaxAcompanantes,
            TipoImporte
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        datos.Titulo,
        datos.Descripcion,
        datos.RestriccionXEdad,
        datos.Estado,
        datos.Fecha,
        datos.HoraInicio,
        datos.HoraFin,
        datos.IDRecinto,
        datos.codVestimenta,
        datos.RutaImagen,
        datos.PermiteAcompanante,
        datos.MaxAcompanantes,
        datos.TipoImporte
    ]);

    return resultado.insertId;
};

//asignar categorías a un evento
const asignarCategorias = async (idEvento, categorias) => {
    if (!categorias || categorias.length === 0) {
        return;
    }

    const valores = categorias.map(idCategoria => [
        idCategoria,
        idEvento
    ]);

    await conexion.query(`
        INSERT INTO detallecategoria (
            IDCategoriaEventos,
            IDEvento
        )
        VALUES ?
    `, [valores]);
};

//asignar descuentos habilitados a un evento
const asignarDescuentos = async (idEvento, descuentos) => {
    if (!descuentos || descuentos.length === 0) {
        return;
    }

    const idsUnicos = [...new Set(
        descuentos
            .map(Number)
            .filter(id => Number.isInteger(id) && id > 1)
    )];

    if (idsUnicos.length === 0) return;

    const valores = idsUnicos.map(idTipoDescuento => [
        idEvento,
        idTipoDescuento
    ]);

    await conexion.query(`
        INSERT IGNORE INTO EventoxDescuento (
            IDEvento,
            IDTipoDescuento
        )
        VALUES ?
    `, [valores]);
};

//obtener las zonas, precios y cupos disponibles de un evento
const obtenerZonasEvento = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM vw_DisponibilidadZonas
        WHERE IDEvento = ?
        ORDER BY NombreZona ASC
    `, [idEvento]);
    return resultado;
};

//actualizar los datos de un evento
const actualizarEvento = async (idEvento, datos) => {
    const [resultado] = await conexion.query(`
        UPDATE evento
        SET
            Titulo = COALESCE(?, Titulo),
            Descripcion = COALESCE(?, Descripcion),
            RestriccionXEdad = COALESCE(?, RestriccionXEdad),
            Estado = COALESCE(?, Estado),
            Fecha = COALESCE(?, Fecha),
            HoraInicio = COALESCE(?, HoraInicio),
            HoraFin = COALESCE(?, HoraFin),
            IDRecinto = COALESCE(?, IDRecinto),
            codVestimenta = COALESCE(?, codVestimenta),
            RutaImagen = COALESCE(?, RutaImagen),
            PermiteAcompanante = COALESCE(?, PermiteAcompanante),
            MaxAcompanantes = ?
        WHERE IDEvento = ?
    `, [
        datos.Titulo ?? null,
        datos.Descripcion ?? null,
        datos.RestriccionXEdad ?? null,
        datos.Estado ?? null,
        datos.Fecha ?? null,
        datos.HoraInicio ?? null,
        datos.HoraFin ?? null,
        datos.IDRecinto ?? null,
        datos.codVestimenta ?? null,
        datos.RutaImagen ?? null,
        datos.PermiteAcompanante ?? null,
        datos.MaxAcompanantes ?? null,
        idEvento
    ]);

    return resultado;
};

//reemplazar las categorías de un evento
const actualizarCategorias = async (idEvento, categorias) => {
    await conexion.query(`
        DELETE FROM detallecategoria
        WHERE IDEvento = ?
    `, [idEvento]);

    await asignarCategorias(idEvento, categorias);
};

//reemplazar los descuentos habilitados de un evento
const actualizarDescuentos = async (idEvento, descuentos) => {
    await conexion.query(`
        DELETE FROM EventoxDescuento
        WHERE IDEvento = ?
    `, [idEvento]);

    await asignarDescuentos(idEvento, descuentos);
};

//desactivar un evento
const eliminarEvento = async (idEvento) => {
    const [resultado] = await conexion.query(`
        UPDATE evento
        SET Estado = 0
        WHERE IDEvento = ?
    `, [idEvento]);

    return resultado;
};

//obtener las zonas y capacidades asignadas a un recinto
const obtenerZonasRecinto = async (idRecinto) => {
    const [resultado] = await conexion.query(`
        SELECT
            AC.IDAsignacion,
            AC.IDRecinto,
            AC.IDZonasRecinto,
            AC.CapacidadAsignada
        FROM asignacioncapacidad AC
        WHERE AC.IDRecinto = ?
        ORDER BY AC.IDZonasRecinto ASC
    `, [idRecinto]);

    return resultado;
};

module.exports = {
    obtenerEventos,
    obtenerCategorias,
    obtenerTiposDescuento,
    crearTipoDescuento,
    obtenerEventoPorId,
    obtenerRecintos,
    crearEvento,
    asignarCategorias,
    asignarDescuentos,
    actualizarEvento,
    actualizarCategorias,
    actualizarDescuentos,
    eliminarEvento,
    obtenerZonasEvento,
    obtenerZonasRecinto,
    obtenerEventosAdmin,
    obtenerDescuentosPorEventos
};