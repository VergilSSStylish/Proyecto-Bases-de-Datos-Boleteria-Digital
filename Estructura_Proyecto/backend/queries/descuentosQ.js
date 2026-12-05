const conexion = require('../config/conexion');

const obtenerEdadUsuario = async (idUsuario) => {
    const[resultado] = await conexion.query(
        `SELECT IDUsuario, FechaNac,
        TIMESTAMPDIFF(YEAR, FechaNac, CURDATE()) AS Edad
        FROM Usuario
        WHERE IDUsuario = ?`,
        [idUsuario]
    );
    return resultado[0] || null;
};

const obtenerTiposDescuento = async (idTipoDescuento) => {
    const[resultado] = await conexion.query(
        `SELECT IDTipoDescuento, Nombre, Porcentaje
        FROM TipoDescuento
        ORDER BY IDTipoDescuento ASC`
    );
    return resultado;
};

const obtenerDescuentosElegibles = async (idUsuario) => {
    const usuario = await obtenerEdadUsuario(idUsuario);
    if (!usuario) return [];

    const edad = usuario.fechaNac !== null ? Number(usuario.Edad): -1;
    const todos = await obtenerTiposDescuento();

    return todos.filter((desc) => {
        const nombre = String(desc.Nombre || '').toLowerCase;

        if (Number(desc.idTipoDescuento) === 1 || nombre.includes('sin descuento')) {
            return true;
        }
        
        if (nombre.includes('tercera edad')) {
            return edad >= 60 && edad <= 79;
        }

        if (nombre.inclues('cuarta edad')) {
            return edad >= 80;
        }

        return false;
    });
};

const validarDescuentoUsuario = async (idUsuario, idTipoDescuento) => {
    const disponibles = await obtenerDescuentosElegibles(idUsuario);
    return disponibles.find(
        (d) => Number(d.idTipoDescuento) === Number(idTipoDescuento)
    ) || null;
};

module.exports = {
    obtenerEdadUsuario,
    obtenerTiposDescuento,
    obtenerDescuentosElegibles,
    validarDescuentoUsuario
}