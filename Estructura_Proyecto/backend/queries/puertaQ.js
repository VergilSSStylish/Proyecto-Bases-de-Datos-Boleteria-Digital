const conexion = require ('../config/conexion');

const obtenerEventosHoy = async () => {
    const [resultado] = await conexion.query(`
        SELECT IDEvento, Titulo, NombreRecinto, HoraIngreso, HoraInicio, HoraFin, Vendidos, Ingresados
        FROM vw_ResumenPuerta
        WHERE Estado = 1 AND CURDATE() BETWEEN Fecha AND FechaFin
        ORDER BY HoraIngreso
    `);
    return resultado;
};

const obtenerResumen = async (idEvento) => {
    const [resultado] = await conexion.query(
        `SELECT Vendidos, Ingresados FROM vw_ResumenPuerta WHERE IDEvento = ?`, [idEvento]);
    return resultado[0];
};

const buscarPorCodigo = async (codigo) => {
    const [resultado] = await conexion.query(
        `SELECT * FROM vw_PuertaBoletos WHERE CodigoAlfanumerico = ?`, [codigo]);
    return resultado[0];
};

const canjearBoleto = async (idBoleto, idValidador) => {
    const [resultado] = await conexion.query(`
        UPDATE Boletos SET IDEstadoBoleto = 3, FechaCanje = NOW(), IDValidador = ?
        WHERE IDBoleto = ? AND IDEstadoBoleto = 2;
    `, [idValidador, idBoleto]);
    return resultado.affectedRows;    
};

const buscarBoletos = async (idEvento, correo, dni, dniTaquilla) => {
    const [resultado] = await conexion.query (`
        SELECT IDBoleto, CodigoAlfanumerico, NombreZona, EsAcompanante, NombreAcompanante, 
               DNIAcompanante, NombreCliente, FechaCanje, Situacion
        FROM vw_PuertaBoletos
        WHERE IDEvento = ? AND (Correo = ? OR DNIAcompanante = ? OR DNIClienteTaquilla = ?)
        ORDER BY IDBoleto
    `, [idEvento, correo, dni, dniTaquilla]);
    return resultado;
};

module.exports = { obtenerEventosHoy, obtenerResumen, buscarPorCodigo, canjearBoleto, buscarBoletos};