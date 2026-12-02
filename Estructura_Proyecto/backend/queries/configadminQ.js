const conexion = require('../config/conexion');

const obtenerPerfil = async (idUsuario) => {
    const [resultado] = await conexion.query (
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
        WHERE u.IDUsuario = ?
        `,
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

module.exports = {
    obtenerPerfil,
    verificarCorreo,
    actualizarDatos,
    obtenerPasswordActual,
    actualizarPassword
};