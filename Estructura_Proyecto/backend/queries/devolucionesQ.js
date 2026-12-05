const conexion = require('../config/conexion');
const { actualizarEstado } = require('./facturasQ');

const obtenerSolicitudes = async () => {
    const [resultado] = await conexion.query(`
        SELECT * FROM vw_SolicitudesDevolucion
        ORDER BY Estado = 1 DESC, FechaDevolucion DESC
    `);
    return resultado;
};

const obtenerBoletosSolicitud = async (idSolicitud) => {
    const [resultado] = await conexion.query (`
        SELECT IDDevoluciones, IDBoleto, IDZonaPrecio, CodigoAlfanumerico, NombreZona,
        EsAcompanante, NombreAcompanante, MontoSolicitado, MontoReembolsado, Estado
        FROM vw_DevolucionesBoletos
        WHERE IDSolicitud = ?
        ORDER BY EsAcompanante, IDBoleto
        `, [idSolicitud]);
        return resultado;
};

const responderSolicitud = async (idSolicitud, aprobar, monto) => {
    const conn = await conexion.getConnection();
    const fallo = (mensaje) => Object.assign(new Error(mensaje), { mensaje });
    try {
        await conn.beginTransaction();

        const [boletos] = await conn.query (`
            SELECT IDDevoluciones, IDBoleto, IDZonaPrecio, MontoSolicitado
            FROM vw_DevolucionesBoletos WHERE IDSolicitud = ? AND Estado = 1
            `, [idSolicitud]);
        if (!boletos.length) throw fallo('Esta solicitud ya fue respondida o el cliente la canceló.');

        const solicitado = boletos.reduce((s, b) => s + Number(b.MontoSolicitado), 0);
        if (aprobar && !(monto >= 0 && monto <= solicitado)) {
            throw fallo(`El reembolso debe estar entre L 0 y L ${solicitado.toFixed(2)}.`);
        }

        const ids = boletos.map(b => b.IDDevoluciones);
        const [r] = aprobar
            ? await conn.query(`
                UPDATE Devoluciones dv
                JOIN DetalleOrden d ON d.IDDetalleOrden = dv.IDDetalleOrden
                SET dv.Estado = 2, dv.MontoReembolsado = ROUND(d.SubTotal * ? / ?, 2)
                WHERE dv.IDDevoluciones IN (?) AND dv.Estado = 1
            `, [monto, solicitado || 1, ids])
            : await conn.query(`UPDATE Devoluciones SET Estado = 3 WHERE IDDevoluciones IN (?) AND Estado = 1`, [ids]);
        if (r.affectedRows !== boletos.length) throw fallo('El cliente acaba de cancelar la solicitud.');

        if(aprobar) {
            await conn.query(`UPDATE Boletos SET IDEstadoBoleto = 4 WHERE IDBoleto IN (?)`,
                [boletos.map(b => b.IDBoleto)]);
            for (const b of boletos) {
                await conn.query(`UPDATE EventoxZonaPrecio SET CupoDisponible = CupoDisponible + 1 WHERE IDZonaPrecio = ?`, 
                    [b.IDZonaPrecio]);
            }
        }

        await actualizarEstado(conn, boletos[0].IDBoleto);
        await conn.commit();

    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

module.exports = { obtenerSolicitudes, obtenerBoletosSolicitud, responderSolicitud};