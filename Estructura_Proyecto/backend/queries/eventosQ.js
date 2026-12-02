const conexion = require('../config/conexion');
const obtenerEventos = async () => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM vw_CarteleraEventos
        ORDER BY Fecha ASC, HoraInicio ASC
    `); //no sé si es necesario poner ese order by si en la vista ya tiene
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
// Obtener un evento específico con sus categorías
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
    return {
        ...resultado[0],
        Categorias:categorias
    };
};

// obtener eventos para el administrador según su estado
const obtenerEventosAdmin = async (estado) => {
    // desactivar automáticamente los eventos cuya fecha ya paso
    //hacer vista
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



// Obtener recintos con sus direcciones
const obtenerRecintos = async () => {
    const [resultado] = await conexion.query(`
        SELECT *
        FROM vw_DireccionesRecintos
        ORDER BY NombreRecinto ASC
    `);

    return resultado;
};

// Crear un evento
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

// Reemplazar las categorías de un evento
const actualizarCategorias = async (idEvento, categorias) => {
    await conexion.query(`
        DELETE FROM detallecategoria
        WHERE IDEvento = ?
    `, [idEvento]);

    await asignarCategorias(idEvento, categorias);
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
    obtenerEventoPorId,
    obtenerRecintos,
    crearEvento,
    asignarCategorias,
    actualizarEvento,
    actualizarCategorias,
    eliminarEvento,
    obtenerZonasEvento,
    obtenerZonasRecinto,
    obtenerEventosAdmin
};