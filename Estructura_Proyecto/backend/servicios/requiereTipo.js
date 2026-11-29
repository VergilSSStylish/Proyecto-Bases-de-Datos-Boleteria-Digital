const conexion = require('../config/conexion');

module.exports = (...tipo) => async (req, res, next) => {
    try {
        const [resultado] = await conexion.query(`
            SELECT t.Nombre FROM Usuario u
            JOIN TipoUsuario t ON t.IDTipoUsuario = u.IDTipoUsuario
            WHERE u.IDUsuario = ?
        `,[req.usuarioId]);
    if (!resultado.length || !tipo.includes(resultado[0].Nombre)) {
        return res.status(403).json({ exitoso: false, mensaje: 'No tiene permiso para usar esta pantalla' });
    }
    next();
    } catch (error) {
        console.error('Error al revisar el tipo de usuario:', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al revisar los permisos.' });
    }
};