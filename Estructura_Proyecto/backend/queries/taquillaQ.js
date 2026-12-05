const conexion = require('../config/conexion');
const crypto = require('crypto');

const redondear = (n) => Math.round(n * 100) / 100;
const codigoBoleto = (idEvento) =>
    `TQ${String(idEvento).padStart(2, '0')}-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

const obtenerEventos = async () => {
    const [resultado] = await conexion.query (
        `SELECT * FROM vw_EventosEnVenta ORDER BY Fecha, HoraInicio`);
    return resultado;
};

const obtenerZonas = async (idEvento) => {
    const [resultado] = await conexion.query(`
        SELECT zp.IDZonaPrecio, z.NombreZona, zp.Precio, zp.CupoDisponible
        FROM EventoxZonaPrecio zp
        INNER JOIN ZonasRecinto z ON z.IDZonasRecinto = zp.IDZonasRecinto
        WHERE zp.IDEvento = ? ORDER BY zp.Precio DESC
    `, [idEvento]);
    return resultado;
};

const obtenerDescuentos = async () => {
    const [resultado] = await conexion.query(`
        SELECT IDTipoDescuento, Nombre, Descuento FROM TipoDescuento ORDER BY IDTipoDescuento`);
    return resultado;
}

const buscarComprador = async (dni) => {
    const [resultado] = await conexion.query(`
        SELECT DNI, Nombre, Telefono, Correo FROM CompradorTaquilla WHERE DNI = ?`, [dni]);
    return resultado[0];
}

const obtenerBoletosOrden = async (idOrden, idUsuario) => {
    const [resultado] = await conexion.query(`
        SELECT p.CodigoAlfanumerico, p.Titulo, p.NombreZona, p.NombreCliente,
            p.EsAcompanante, p.NombreAcompanante, e.Fecha, e.HoraInicio, f.NumeroFactura
        FROM vw_PuertaBoletos p
        INNER JOIN DetalleOrden d ON d.IDBoleto = p.IDBoleto
        INNER JOIN Orden o ON o.IDOrden = d.IDOrden
        INNER JOIN Evento e ON e.IDEvento = p.IDEvento
        LEFT JOIN Factura f ON f.IDOrden = o.IDOrden
        WHERE o.IDOrden = ? AND o.IDUsuario = ?
        ORDER BY p.IDBoleto
    `, [idOrden, idUsuario]);
    return resultado;
}

const obtenerVentasHoy = async (idUsuario) => {
    const [resultado] = await conexion.query(`
        SELECT o.IDOrden, f.IDFactura, TIME(o.FechaCompra) AS Hora,
            ct.Nombre, f.NumeroFactura, f.Total
        FROM Orden o
        JOIN CompradorTaquilla ct ON ct.IDComprador = o.IDComprador
        JOIN Factura f ON f.IDOrden = o.IDOrden
        WHERE o.IDUsuario = ? AND DATE(o.FechaCompra) = CURDATE()
        ORDER BY o.IDOrden DESC
    `, [idUsuario]);
    return resultado;
};

const obtenerCierre = async (idUsuario) => {
    const [resultado] = await conexion.query(`
        SELECT MetodoPago, Ventas, Total FROM vw_CierreTaquilla
        WHERE IDUsuario = ? AND Fecha = CURDATE()
    `, [idUsuario]);
    return resultado;
};

const obtenerSucursalVenta = async (idUsuario) => {
    const [[resultado]] = await conexion.query(`
        SELECT t.Nombre AS Tipo, s.IDSucursal, s.Nombre AS Sucursal, s.Activo
        FROM Usuario u
        JOIN TipoUsuario t   ON t.IDTipoUsuario = u.IDTipoUsuario
        LEFT JOIN Sucursal s ON s.IDSucursal = u.IDSucursal
        WHERE u.IDUsuario = ?
    `, [idUsuario]);
    return resultado;
};

const obtenerSucursalesActivas = async () => {
    const [resultado] = await conexion.query(
        `SELECT IDSucursal, Nombre FROM Sucursal WHERE Activo = 1 ORDER BY Nombre`);
    return resultado;
};

const registrarVenta = async (idUsuario, v) => {
    const conn = await conexion.getConnection(); 
    const fallo = (mensaje) => Object.assign(new Error(mensaje), {mensaje});
    try {
        await conn.beginTransaction();

        const [[sucursal]] = await conn.query(`SELECT Activo FROM Sucursal WHERE IDSucursal = ?`, [v.idSucursal]);
        if (!sucursal || !sucursal.Activo) throw fallo('La sucursal está inactiva o no existe.');
        const [[zona]] = await conn.query(`
            SELECT zp.Precio, ev.Titulo, z.NombreZona,
                ev.PermiteAcompanante, ev.MaxAcompanantes
            FROM EventoxZonaPrecio zp
            INNER JOIN vw_EventosEnVenta ev ON ev.IDEvento = zp.IDEvento
            INNER JOIN ZonasRecinto z ON z.IDZonasRecinto = ZP.IDZonasRecinto
            WHERE zp.IDZonaPrecio = ? AND zp.IDEvento = ?
            `, [v.idZonaPrecio, v.idEvento]);
        if (!zona) throw fallo('El evento ya no esta a la venta.');
        if (v.acompanantes.length && (!zona.PermiteAcompanante || v.acompanantes.length > zona.MaxAcompanantes)) {
            throw fallo(`Este evento perimite ${zona.PermiteAcompanante ? zona.MaxAcompanantes : 0 }  acompañantes.`);
        }

        const total = v.cantidad + v.acompanantes.length;
        await conn.query(`UPDATE EventoxZonaPrecio SET CupoDisponible = CupoDisponible - ? WHERE IDZonaPrecio = ?`,
            [total, v.idZonaPrecio]);


        const c = v.comprador;
        const [comprador] = await conn.query(`
            INSERT INTO CompradorTaquilla (DNI, Nombre, Telefono, Correo) VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE IDComprador = LAST_INSERT_ID(IDComprador),
                Nombre = Values(Nombre), Telefono = VALUES(Telefono), Correo = Values(Correo)
            `, [c.dni, c.nombre, c.telefono || null, c.correo]);

        const [carrito] = await conn.query(`INSERT INTO Carrito (IDUsuario) VALUES (?)`, [idUsuario]);
        const datosOrden = [idUsuario, carrito.insertId, comprador.insertId, v.idSucursal];
        const [orden] = await conn.query(
            `INSERT INTO Orden (IDUsuario, IDEstadoOrden, IDCarrito, IDComprador, IDSucursal) VALUES (?, 2, ?, ?, ?)`,
            datosOrden);
        const idOrden = orden.insertId;

        const [[desc]] = await conn.query(`SELECT Descuento FROM TipoDescuento WHERE IDTipoDescuento = ?`,
            [v.idTipoDescuento]);
        if (!desc) throw fallo ('Descuento no valido.');
        const montoDescuento = redondear(zona.Precio * desc.Descuento / 100);
        const personas = [...Array(v.cantidad).fill(null), ...v.acompanantes];

        const boletosFactura = [];
        let idTitular = null;
        for (const a of personas) {
            const [boleto] = await conn.query(`
                INSERT INTO Boletos (CodigoAlfanumerico, \`EsAcompañante\`, \`NombreAcompañante\`, \`DNIAcompañante\`,
                                     IDZonaPrecio, IDEstadoBoleto, IDBoletoTitular, IDEvento)
                VALUES (?, ?, ?, ?, ?, 2, ?, ?)
            `, [codigoBoleto(v.idEvento), a ? 1 : 0, a?.nombre || null, a?.dni || null,
                v.idZonaPrecio, a ? idTitular : null, v.idEvento]);

            boletosFactura.push(boleto.insertId)

            idTitular ??= boleto.insertId;
            await conn.query(`
                INSERT INTO DetalleOrden (IDBoleto, IDTipoDescuento, IDOrden, MontoDescuento, Subtotal)
                VALUES (?, ?, ?, ?, ?)
            `, [boleto.insertId, v.idTipoDescuento, idOrden, montoDescuento, zona.Precio - montoDescuento]);
        }

        const subtotal = redondear(zona.Precio * total);
        const descuento = redondear(montoDescuento * total);
        const gravado = redondear(subtotal - descuento);
        const isv = redondear(gravado * 0.15);
        const totalPagar = redondear(gravado + isv);
        const pagado = redondear(v.pagos.reduce((s, p) => s + Number(p.monto), 0));
        if (pagado !== totalPagar) throw fallo(`Los pagos suman L ${pagado} y el total es L ${totalPagar}.`);

        const [pago] = await conn.query(
            `INSERT INTO Pago (IDOrden, FechaPago, Monto, EstadoPago) VALUES (?, CURDATE(), ?, 1)`, [idOrden, totalPagar]);
        for (const p of v.pagos) {
            await conn.query(`INSERT INTO DetallePago (IDPago, IDMetodoPago, Monto, Referencia) VALUE (?, ?, ?, ?)`, [pago.insertId, p.metodo, p.monto, p.referencia || null]);
        }

        const [[sar]] = await conn.query(`
            SELECT IDConfigSAR, CorrelativoActual, RangoFinal,
                CONCAT('000-', PuntoEmision, '-', CodigoDocumento, '-', LPAD(CorrelativoActual, 8, '0')) AS Numero
            FROM ConfiguracionSAR
            WHERE Activo = 1 AND IDSucursal = ? AND FechaLimiteEmision >= CURDATE()
            LIMIT 1
            FOR UPDATE
        `, [v.idSucursal]);
        if (!sar) throw fallo('La sucursal no tiene un CAI vigente. Pida al administrador que registre uno.');
        if (sar.CorrelativoActual > sar.RangoFinal) throw fallo('Se agotó el rango de facturas del CAI de esta sucursal.');
        await conn.query(`
            UPDATE ConfiguracionSAR
            SET CorrelativoActual = CorrelativoActual + 1
            WHERE IDConfigSAR = ?
        `, [sar.IDConfigSAR]);

        const [factura] = await conn.query(`
                INSERT INTO Factura (
                    IDUsuario, NumeroFactura, ISV, Estado, SubTotal,
                    TotalDescuento, ImporteGravado15, Total, IDConfigSAR,
                    IDOrden, RTNCliente, RazonSocial
                )
                VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                idUsuario, sar.Numero, isv, subtotal, descuento, gravado,
                totalPagar, sar.IDConfigSAR, idOrden, v.rtn || null,
                v.rtn ? v.razonSocial : null
            ]);

            const idFactura = factura.insertId;
            const subtotalLinea = redondear(zona.Precio - montoDescuento);
            const isvLinea = redondear(subtotalLinea * 0.15);

            for (const idBoleto of boletosFactura) {
                await conn.query(`
                    INSERT INTO DetalleFactura (
                        IDBoleto, IDFactura, Descripcion, PrecioUnitario,
                        Descuento, TasaISV, ISV, Subtotal, TotalDetalle
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                `, [
                    idBoleto, idFactura, `Boleto para ${zona.Titulo} - ${zona.NombreZona}`,
                    zona.Precio, montoDescuento, 0.15,
                    isvLinea, subtotalLinea, redondear(subtotalLinea + isvLinea)
                ]);
            }

            await conn.commit();
            return {
                idOrden, idFactura, numeroFactura: sar.Numero,
                subtotal, descuento, isv,
                total: totalPagar
            };
        }
        catch (error) {
            await conn.rollback();
            if (error.errno === 3819) {
                const m = error.sqlMessage.toLowerCase();
                error.mensaje = m.includes('eventoxzonaprecio') ? 'No hay cupo suficiente en esa zona.'
                    : m.includes('factura') ? 'el Rtn de debe tener 14 digitos.'
                    : 'Revise los datos del comprador (DNI de 13 dígitos, teléfono con código de país, correo válido).';
            }
            throw error;
        } finally {
            conn.release();
        }
};

module.exports = {
    obtenerEventos, obtenerZonas, obtenerDescuentos, buscarComprador, 
    obtenerBoletosOrden, obtenerVentasHoy, obtenerCierre, registrarVenta, obtenerSucursalVenta, obtenerSucursalesActivas};
    