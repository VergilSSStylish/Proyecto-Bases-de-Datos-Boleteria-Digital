const conexion = require('../config/conexion');

//perfil y seguridad
const obtenerPerfil = async (idUsuario) => {
    const [resultado] = await conexion.query(
        `SELECT 
            u.IDUsuario,
            u.PNombre,
            u.PApellido,
            CONCAT_WS(' ', u.PNombre, u.PApellido) AS Nombre,
            u.Correo,
            u.Telefono,
            tu.Nombre AS Rol
        FROM Usuario u
        INNER JOIN TipoUsuario tu
            ON u.IDTipoUsuario = tu.IDTipoUsuario
        WHERE u.IDUsuario = ?`,
        [idUsuario]
    );
    return resultado[0];
};

const verificarCorreo = async (correo, idUsuario) => {
    const [resultado] = await conexion.query (
        `SELECT IDUsuario FROM Usuario WHERE Correo = ? AND IDUsuario != ?`,
        [correo, idUsuario]
    );
    return resultado.length > 0;
}

const actualizarDatos = async (idUsuario, pNombre, pApellido, correo, telefono) => {
    const [resultado] = await conexion.query (
        `UPDATE Usuario
        SET PNombre = ?, PApellido = ?, Correo = ?, Telefono = ?
        WHERE IDUsuario = ?`,
        [pNombre, pApellido, correo, telefono, idUsuario]
    );
    return resultado.affectedRows > 0;
}

const obtenerPasswordActual = async (idUsuario) => {
    const [resultado] = await conexion.query (
        `SELECT PasswordEncriptado FROM Usuario WHERE IDUsuario = ?`,
        [idUsuario]
    );
    return resultado[0]?.PasswordEncriptado || null;
}

const actualizarPassword = async (idUsuario, nuevoPasswordEncriptado) => {
    const [resultado] = await conexion.query (
        `UPDATE Usuario
        SET PasswordEncriptado = ?
        WHERE IDUsuario = ?`,
        [nuevoPasswordEncriptado, idUsuario]
    );
    return resultado.affectedRows > 0;
}

//autenticación
const obtenerUsuarioPorCorreo = async (correo) => {
    const [resultado] = await conexion.query(//el estado de usuario debe incluirse si se considera necesario, pero no esta en la base de datos
        `SELECT u.IDUsuario, u.PNombre,u.PApellido,
            u.Correo, u.PasswordEncriptado, u.IDTipoUsuario,
            t.Nombre AS TipoUsuario
            FROM Usuario u
        INNER JOIN TipoUsuario t ON t.IDTipoUsuario = u.IDTipoUsuario
            WHERE u.Correo = ?`,
        [correo]
    );
    return resultado[0];
};

const insertarUsuario = async (usuario) => {
    const [resultado] = await conexion.query(
        `INSERT INTO Usuario (
            PNombre,SNombre, PApellido, SApellido,Telefono,
            Correo, FechaNac,Genero, RTN,PasswordEncriptado,IDTipoUsuario
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            usuario.primerNombre,
            usuario.segundoNombre || null,
            usuario.primerApellido,
            usuario.segundoApellido || null,
            usuario.telefono,
            usuario.correo,
            usuario.fechaNacimiento,
            usuario.genero || null,
            usuario.rtn || null,
            usuario.password,
            usuario.IDTipoUsuario
        ]
    );
    return resultado.insertId;
};

//tarjetas 
const obtenerTarjetas = async (idUsuario) => {
    const [resultado] = await conexion.query(
        `SELECT
        t.IDTarjeta AS IDTarjeta,
        t.NombreTitular as Titular,
        tt.NombreTipo  AS Marca,
        RIGHT(t.PAN,4) as Ultimos4,
        MONTH(t.FechaExp) AS MesExp,
        YEAR(t.FechaExp) AS AnioExp
        FROM Tarjeta t 
        INNER JOIN TiposTarjetas tt on tt.IDTiposTarjetas = t.IDTiposTarjetas
        WHERE t.IDUsuario = ?
        ORDER BY t.IDTarjeta DESC`,
        [idUsuario]
    );
    return resultado;
}

const obtenerIdTipoTarjeta = async (nombreTipo) =>{
    const [resultado] = await conexion.query(
        'SELECT IDTiposTarjetas FROM TiposTarjetas WHERE NombreTipo = ? LIMIT 1',
        [nombreTipo]
    );
    return resultado.length ? resultado[0].IDTiposTarjetas : null;
};

const agregarTarjeta = async (idUsuario, titular, panEnmascarado, fechaExp, idTipoTarjeta) =>{
    const [resultado] = await conexion.query(
        `
        INSERT INTO Tarjeta(PAN, NombreTitular, CVV, FechaExp, IDTiposTarjetas, IDUsuario)
        VALUES (?,?,'000', ?, ?, ?)
        `,
        [panEnmascarado, titular, fechaExp, idTipoTarjeta, idUsuario]
    );
    return resultado.insertId
};

const eliminarTarjeta = async (idTarjeta, idUsuario) => {
    const [resultado] = await conexion.query(
         'DELETE FROM Tarjeta WHERE IDTarjeta = ? AND IDUsuario = ?',
        [idTarjeta, idUsuario] // el AND IDUsuario evita borrar tarjetas de otros
    );
    return resultado.affectedRows;
};


// AQUI VAN TODAS LAS CONSULTAS COMO DELETE PARA INHABILITAR UN USUARIO
//ASI COMO ME SALE EL PERFIL DE IG DE ELLA, "User not found"
const obtenerDatosEliminacion = async (idUsuario) => {
    const [resultado] = await conexion.query(
        `SELECT u.PasswordEncriptado, tu.Nombre AS Rol
         FROM Usuario u
         INNER JOIN TipoUsuario tu ON tu.IDTipoUsuario = u.IDTipoUsuario
         WHERE u.IDUsuario = ? AND u.Activo = 1`,
        [idUsuario]
    );
    return resultado[0] || null;
};

// Boletos de eventos futuros con orden pendiente o pagada y sin devolución procesada 
// PORQUE NO PUEDE CANCELAR UNA CUENTA SI YA TIENE PAGOS FUTUROS
const contarBoletosFuturos = async (idUsuario) => {
    const [resultado] = await conexion.query(
        `SELECT COUNT(*) AS Total
         FROM Orden o
         INNER JOIN EstadoOrden eo ON eo.IDEstadoOrden = o.IDEstadoOrden
         INNER JOIN DetalleOrden dt ON dt.IDOrden = o.IDOrden
         INNER JOIN Boletos b ON b.IDBoleto = dt.IDBoleto
         INNER JOIN Evento e ON e.IDEvento = b.IDEvento
         WHERE o.IDUsuario = ?
           AND eo.Nombre IN ('Pendiente', 'Pagado')
           AND e.Fecha >= CURDATE()
           AND NOT EXISTS (
               SELECT 1 FROM Devoluciones dv
               WHERE dv.IDDetalleOrden = dt.IDDetalleOrden AND dv.Estado = 1
           )`,
        [idUsuario]
    );
    return resultado[0].Total;
};

// Borra las tarjetas sin pagos y desactiva la cuenta, en una transacción
const desactivarCuenta = async (idUsuario) => {
    const cx = await conexion.getConnection();
    try {
        await cx.beginTransaction();
        await cx.query(
            `DELETE FROM Tarjeta
             WHERE IDUsuario = ?
               AND IDTarjeta NOT IN (
                   SELECT IDTarjeta FROM DetallePago WHERE IDTarjeta IS NOT NULL
               )`,
            [idUsuario]
        );
        await cx.query('UPDATE Usuario SET Activo = 0 WHERE IDUsuario = ?', [idUsuario]);
        await cx.commit();
    } catch (error) {
        await cx.rollback();
        throw error;
    } finally {
        cx.release();
    }
};
module.exports = {
    obtenerPerfil,
    verificarCorreo,
    actualizarDatos,
    obtenerPasswordActual,
    actualizarPassword,
    obtenerUsuarioPorCorreo,
    insertarUsuario,
    obtenerTarjetas,
    obtenerIdTipoTarjeta,
    agregarTarjeta,
    eliminarTarjeta,
    obtenerDatosEliminacion,
    contarBoletosFuturos,
    desactivarCuenta
};
