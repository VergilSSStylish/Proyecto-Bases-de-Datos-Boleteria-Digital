const conexion = require('../config/conexion');

const obtenerSucursales = async () => {
    const [resultado] = await conexion.query(`SELECT * FROM vw_Sucursales ORDER BY Activo DESC, Nombre`);
    return resultado;
};

const obtenerSucursal = async (idSucursal) => {
    const [resultado] = await conexion.query(`SELECT * FROM vw_Sucursales WHERE IDSucursal = ?`, [idSucursal]);
    return resultado[0];
};

const puntoEmisionOcupado = async (conn, puntoEmision, idSucursal) => {
    const [resultado] = await conn.query (`
        SELECT IDConfigSAR FROM ConfiguracionSAR
        WHERE Activo = 1 AND PuntoEmision = ? AND NOT (IDSucursal <=> ?)
        `, [puntoEmision, idSucursal]);
        return resultado.length > 0;
};

const insertarCAI = async (conn, idSucursal, idMunicipio, d) => {
    if (await puntoEmisionOcupado(conn, d.puntoEmision, idSucursal)) {
        throw Object.assign(new Error(), { mensaje: `El punto de emision ${d.puntoEmision} ya lo usa otro CAI activo.` });
    }
    await conn.query( ` 
        INSERT INTO ConfiguracionSAR (IDMunicipio, IDEmpresa, CAI, TipoDocumento, CodigoDocumento, PuntoEmision,
                                      RangoInicial, RangoFinal, CorrelativoActual, FechaLimiteEmision,
                                      FechaAutorizacion, Activo, IDSucursal)
        SELECT ?, IDEmpresa, ?, 'Factura', '01', ?, ?, ?, ?, ?, CURDATE(), 1, ?
        FROM ConfiguracionSAR WHERE IDSucursal IS NULL LIMIT 1
        `, [idMunicipio, d.cai, d.puntoEmision, d.rangoInicial, d.rangoFinal, d.rangoInicial, d.fechaLimite, idSucursal]);
};

const crearSucursal = async (d) => {
    const conn = await conexion.getConnection();
    try {
        await conn.beginTransaction();
        const [direccion] = await conn.query(`
            INSERT INTO Direccion (Colonia, Calle, Referencia, IDMunicipio) VALUES (?, ?, ?, ?)
        `, [d.colonia, d.calle, d.referencia, d.idMunicipio]);
        const [sucursal] = await conn.query(`
            INSERT INTO Sucursal (Nombre, IDDireccion, Telefono, HoraApertura, HoraCierre, IDRecinto)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [d.nombre, direccion.insertId, d.telefono, d.horaApertura, d.horaCierre, d.idRecinto || null]);
        await insertarCAI(conn, sucursal.insertId, d.idMunicipio, d);
        await conn.commit();
        return sucursal.insertId;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};


const actualizarSucursal = async (idSucursal, d) => {
    const [r] = await conexion.query( `
        UPDATE Sucursal s
        JOIN Direccion d ON d.IDDireccion = s.IDDireccion
        SET s.Nombre = ?, s.Telefono = ?, s.HoraApertura = ?, s.HoraCierre = ?, s.IDRecinto = ?,
            d.Colonia = ?, d.Calle = ?, d.Referencia = ?, d.IDMunicipio = ?
        WHERE s.IDSucursal = ?
    `, [d.nombre, d.telefono, d.horaApertura, d.horaCierre, d.idRecinto || null,
            d.colonia, d.calle, d.referencia, d.idMunicipio, idSucursal]);
    return r.affectedRows > 0;
};

const nuevoCAI = async (idSucursal, d) => {
    const conn = await conexion.getConnection();
    try {
        await conn.beginTransaction();
        const [[sucursal]] = await conn.query(`
            SELECT d.IDMunicipio FROM Sucursal s JOIN Direccion d ON d.IDDireccion = s.IDDireccion
            WHERE s.IDSucursal = ?
            `, [idSucursal]);
            if (!sucursal) throw Object.assign(new Error(), { mensaje: 'La sucursal no existe.' });
            await conn.query(`UPDATE ConfiguracionSAR SET Activo = 0 WHERE IDSucursal = ?`, [idSucursal]);
            await insertarCAI(conn, idSucursal, sucursal.IDMunicipio, d);
            await conn.commit();
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

const cambiarEstado = async (idSucursal, activo) => {
    const [r] = await conexion.query(`UPDATE Sucursal SET Activo = ? WHERE IDSucursal = ?`, [activo ? 1 : 0, idSucursal]);
    return r.affectedRows > 0;
};

const obtenerTaquilleros = async () => {
    const [resultado] = await conexion.query(`
        SELECT u.IDUsuario, CONCAT_WS(' ', u.PNombre, u.PApellido) AS Nombre, u.Correo,
            u.IDSucursal, s.Nombre AS Sucursal
        FROM Usuario u
        INNER JOIN TipoUsuario t ON t.IDTipoUsuario = u.IDTipoUsuario
        LEFT JOIN Sucursal s ON s.IDSucursal = u.IDSucursal
        WHERE t.Nombre = 'Taquilla'
        ORDER BY Nombre
        `);
    return resultado;
};

const asignarTaquillero = async (idUsuario, idSucursal) => {
    const [r] = await conexion.query(`
        UPDATE Usuario u
        INNER JOIN TipoUsuario t ON t.IDTipoUsuario = u.IDTipoUsuario
        SET u.IDSucursal = ?
        WHERE u.IDUsuario = ? AND t.nombre = 'Taquilla'
          AND (? IS NULL OR EXISTS (SELECT 1 FROM Sucursal s WHERE s.IDSucursal = ? AND s.Activo = 1))
        `, [idSucursal, idUsuario, idSucursal, idSucursal]);
        return r.affectedRows > 0;
};

const obtenerVentas = async (desde, hasta) => {
    const [resultado] = await conexion.query(`
        SELECT IDSucursal, Sucursal, MetodoPago, SUM(Ventas) AS Ventas, SUM(Total) AS Total
        FROM vw_VentasPorSucursal
        WHERE Fecha BETWEEN ? AND ?
        GROUP BY IDSucursal, Sucursal, MetodoPago
        ORDER BY Sucursal, MetodoPago
        `, [desde, hasta]);
        return resultado;
};

module.exports = {
    obtenerSucursal, obtenerSucursales, crearSucursal, actualizarSucursal, nuevoCAI, cambiarEstado, obtenerTaquilleros, asignarTaquillero, obtenerVentas
};