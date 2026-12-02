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
    eliminarTarjeta
};
