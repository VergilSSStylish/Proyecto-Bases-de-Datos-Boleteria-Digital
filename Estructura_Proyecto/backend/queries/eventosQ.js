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

// Obtener catálogo de descuentos con conteo de eventos asociados (excluyendo "Sin descuento" ID = 1)
const obtenerTiposDescuento = async () => {
    const [resultado] = await conexion.query(`
        SELECT
            td.IDTipoDescuento,
            td.Nombre,
            td.Descuento,
            ce.NombreRango,
            ce.EdadMinima,
            ce.EdadMaxima,
            COUNT(ed.IDEvento) AS TotalEventos
        FROM TipoDescuento td
        INNER JOIN ConfiguracionEdades ce
            ON td.IdConfiguracionEdades = ce.IDConfiguracionEdades
        LEFT JOIN EventoxDescuento ed
            ON td.IDTipoDescuento = ed.IDTipoDescuento
        WHERE td.IDTipoDescuento <> 1
        GROUP BY
            td.IDTipoDescuento,
            td.Nombre,
            td.Descuento,
            ce.NombreRango,
            ce.EdadMinima,
            ce.EdadMaxima
        ORDER BY td.IDTipoDescuento ASC
    `);
    return resultado;
};

// Obtener un tipo de descuento por su ID
const obtenerTipoDescuentoPorId = async (idTipoDescuento) => {
    const [resultado] = await conexion.query(`
        SELECT
            td.IDTipoDescuento,
            td.Nombre,
            td.Descuento,
            ce.NombreRango
        FROM TipoDescuento td
        INNER JOIN ConfiguracionEdades ce
            ON td.IdConfiguracionEdades = ce.IDConfiguracionEdades
        WHERE td.IDTipoDescuento = ?
          AND td.IDTipoDescuento <> 1
    `, [idTipoDescuento]);

    return resultado[0] || null;
};

// Verificar si ya existe un descuento con el mismo nombre
const obtenerTipoDescuentoPorNombre = async (nombre, idExcluir = null) => {
    let consulta = `
        SELECT IDTipoDescuento, Nombre
        FROM TipoDescuento
        WHERE LOWER(TRIM(Nombre)) = LOWER(TRIM(?))
    `;
    const parametros = [nombre];

    if (idExcluir !== null) {
        consulta += ` AND IDTipoDescuento <> ?`;
        parametros.push(idExcluir);
    }

    consulta += ` LIMIT 1`;

    const [resultado] = await conexion.query(consulta, parametros);
    return resultado[0] || null;
};

// Crear una nueva promoción o tipo de descuento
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

// Actualizar un tipo de descuento existente
const actualizarTipoDescuento = async (idTipoDescuento, nombre, descuento) => {
    const [resultado] = await conexion.query(`
        UPDATE TipoDescuento
        SET Nombre = ?, Descuento = ?
        WHERE IDTipoDescuento = ?
          AND IDTipoDescuento <> 1
    `, [nombre, descuento, idTipoDescuento]);

    return resultado.affectedRows;
};

// Eliminar un tipo de descuento si no tiene eventos ni órdenes asociadas
const eliminarTipoDescuento = async (idTipoDescuento) => {
    if (Number(idTipoDescuento) === 1) {
        return {
            eliminado: false,
            mensaje: 'No se puede eliminar el tipo de descuento base.'
        };
    }

    const [eventos] = await conexion.query(`
        SELECT COUNT(*) AS Total
        FROM EventoxDescuento
        WHERE IDTipoDescuento = ?
    `, [idTipoDescuento]);

    if (eventos[0].Total > 0) {
        return {
            eliminado: false,
            mensaje: 'No se puede eliminar este descuento porque tiene eventos asociados.'
        };
    }

    const [ordenes] = await conexion.query(`
        SELECT COUNT(*) AS Total
        FROM DetalleOrden
        WHERE IDTipoDescuento = ?
    `, [idTipoDescuento]);

    if (ordenes[0].Total > 0) {
        return {
            eliminado: false,
            mensaje: 'No se puede eliminar este descuento porque ya fue aplicado en órdenes registradas.'
        };
    }

    const [resultado] = await conexion.query(`
        DELETE FROM TipoDescuento
        WHERE IDTipoDescuento = ?
          AND IDTipoDescuento <> 1
    `, [idTipoDescuento]);

    return {
        eliminado: resultado.affectedRows > 0,
        mensaje: resultado.affectedRows > 0
            ? 'Descuento eliminado correctamente.'
            : 'El descuento no existe.'
    };
};

// Obtener un evento específico con sus categorías y descuentos habilitados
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

// Obtener eventos para el administrador según su estado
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

// Obtener descuentos asociados a una lista de eventos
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

// Obtener recintos con sus direcciones
const obtenerRecintos = async () => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM vw_DireccionesRecintos
        ORDER BY NombreRecinto ASC
    `);
    return resultado;
};

// Buscar eventos cuyo horario reservado se cruce con el horario propuesto.
const obtenerEventoEnHorarioRecinto = async ({
    Fecha,
    HoraIngreso,
    HoraFin,
    IDRecinto,
    IDEventoExcluir = null
}) => {
    let consulta = `
        SELECT IDEvento, Titulo
        FROM evento
        WHERE IDRecinto = ?
          AND Fecha BETWEEN DATE_SUB(?, INTERVAL 1 DAY)
                        AND DATE_ADD(?, INTERVAL 1 DAY)
          AND TIMESTAMP(Fecha, HoraIngreso) <
              DATE_ADD(TIMESTAMP(?, ?), INTERVAL 1 HOUR)
          AND DATE_ADD(TIMESTAMP(Fecha, HoraFin), INTERVAL 1 HOUR) >
              TIMESTAMP(?, ?)
    `;
    const parametros = [
        IDRecinto,
        Fecha,
        Fecha,
        Fecha,
        HoraFin,
        Fecha,
        HoraIngreso
    ];

    if (IDEventoExcluir !== null) {
        consulta += ` AND IDEvento <> ?`;
        parametros.push(IDEventoExcluir);
    }

    consulta += ` LIMIT 1`;

    const [resultado] = await conexion.query(consulta, parametros);
    return resultado[0] || null;
};

// Crear un evento nuevo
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
            HoraIngreso,
            IDRecinto,
            codVestimenta,
            RutaImagen,
            PermiteAcompanante,
            MaxAcompanantes,
            TipoImporte
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
        datos.Titulo,
        datos.Descripcion,
        datos.RestriccionXEdad,
        datos.Estado,
        datos.Fecha,
        datos.HoraInicio,
        datos.HoraFin,
        datos.HoraIngreso,
        datos.IDRecinto,
        datos.codVestimenta,
        datos.RutaImagen,
        datos.PermiteAcompanante,
        datos.MaxAcompanantes,
        datos.TipoImporte
    ]);

    return resultado.insertId;
};

// Asignar categorías a un evento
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

// Asignar descuentos habilitados a un evento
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

// Obtener las zonas, precios y cupos disponibles de un evento
const obtenerZonasEvento = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM vw_DisponibilidadZonas
        WHERE IDEvento = ?
        ORDER BY NombreZona ASC
    `, [idEvento]);
    return resultado;
};

// Actualizar los datos de un evento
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
            HoraIngreso = COALESCE(?, HoraIngreso),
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
        datos.HoraIngreso ?? null,
        datos.IDRecinto ?? null,
        datos.codVestimenta ?? null,
        datos.RutaImagen ?? null,
        datos.PermiteAcompanante ?? null,
        datos.MaxAcompanantes ?? null,
        idEvento
    ]);

    return resultado;
};

// Reemplazar las categorías de un evento
const actualizarCategorias = async (idEvento, categorias) => {
    await conexion.query(`
        DELETE FROM detallecategoria
        WHERE IDEvento = ?
    `, [idEvento]);

    await asignarCategorias(idEvento, categorias);
};

// Reemplazar los descuentos habilitados de un evento
const actualizarDescuentos = async (idEvento, descuentos) => {
    await conexion.query(`
        DELETE FROM EventoxDescuento
        WHERE IDEvento = ?
    `, [idEvento]);

    await asignarDescuentos(idEvento, descuentos);
};

// Desactivar un evento
const eliminarEvento = async (idEvento) => {
    const [resultado] = await conexion.query(`
        UPDATE evento
        SET Estado = 0
        WHERE IDEvento = ?
    `, [idEvento]);

    return resultado;
};

// Obtener las zonas y capacidades asignadas a un recinto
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
    obtenerTipoDescuentoPorId,
    obtenerTipoDescuentoPorNombre,
    crearTipoDescuento,
    actualizarTipoDescuento,
    eliminarTipoDescuento,
    obtenerEventoPorId,
    obtenerRecintos,
    obtenerEventoEnHorarioRecinto,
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