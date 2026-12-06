const conexion = require('../config/conexion');

const actualizarEstado = async (conn, idBoleto) => {
    if (idBoleto === undefined || idBoleto === null) {
        throw new Error('ERROR - Se necesita un boleto para actualizar el estado de su factura');
    }

    await conn.query(`
        WITH FacturaAfectada AS (
            SELECT IDFactura
            FROM DetalleFactura
            WHERE IDBoleto = ?
            LIMIT 1
        ), EstadoBoletos AS (
            SELECT fa.IDFactura,
                CASE
                    WHEN SUM(dv.Estado = 2) > 0 THEN 2
                    WHEN SUM(dv.Estado = 1) > 0 THEN 3
                    ELSE 1
                END AS Estado
            FROM FacturaAfectada fa
            INNER JOIN DetalleFactura df ON df.IDFactura = fa.IDFactura
            INNER JOIN DetalleOrden d ON d.IDBoleto = df.IDBoleto
            LEFT JOIN Devoluciones dv ON dv.IDDetalleOrden = d.IDDetalleOrden
            GROUP BY fa.IDFactura
        )
        UPDATE Factura f
        INNER JOIN EstadoBoletos eb ON eb.IDFactura = f.IDFactura
        SET f.Estado = eb.Estado
    `, [idBoleto]);
};

const consultarFactura = async (idFactura, idUsuario) => {
    const filtroUsuario = idUsuario === undefined ? '' : 'AND f.IDUsuario = ?';
    const parametrosFactura = idUsuario === undefined ? [idFactura] : [idFactura, idUsuario];
    const [facturas] = await conexion.query(`
        SELECT
        f.IDFactura, f.IDOrden, f.NumeroFactura, f.FechaEmision,
        f.ISV, f.Subtotal, f.TotalDescuento,f.ImporteExento,
        f.ImporteExonerado, f.ImporteGravado15, f.ImporteGravado18, f.Total,

        ct.Nombre AS NombreCompradorTaquilla,
        CONCAT_WS(' ', u.PNombre, u.SNombre, u.PApellido, u.SApellido) AS NombreUsuario,
        f.RTNCliente AS RTNTaquilla,
        u.RTN AS RTNUsuario,
        f.RazonSocial AS RazonSocialCliente,
        suc.Nombre AS NombreSucursal,
        CONCAT_WS(', ', sd.Calle, sd.Colonia, sm.Nombre) AS DireccionSucursal,

        empresa.Nombre AS NombreEmpresa,

        empresa.RazonSocial, empresa.RTNEmpresa, empresa.Telefono_Empresa, empresa.Correo_Empresa,
        CONCAT_WS(', ', direccion.Calle, direccion.Colonia, municipio.Nombre, departamento.NombreDpt) AS DireccionEmpresa,
        
        sar.CAI, sar.PuntoEmision, sar.CodigoDocumento, sar.RangoInicial, sar.RangoFinal, sar.FechaLimiteEmision
        FROM Factura f
        
        LEFT JOIN Usuario u ON f.IDUsuario = u.IDUsuario
        LEFT JOIN Orden o ON o.IDOrden = f.IDOrden
        LEFT JOIN CompradorTaquilla ct ON ct.IDComprador = o.IDComprador
        LEFT JOIN Sucursal suc ON suc.IDSucursal = o.IDSucursal
        LEFT JOIN Direccion sd ON sd.IDDireccion = suc.IDDireccion
        LEFT JOIN Municipio sm ON sm.IDMunicipio = sd.IDMunicipio
        INNER JOIN ConfiguracionSAR sar ON f.IDConfigSAR = sar.IDConfigSAR
        INNER JOIN Empresa empresa ON sar.IDEmpresa = empresa.IDEmpresa
        INNER JOIN Direccion direccion ON empresa.IDDireccion = direccion.IDDireccion
        INNER JOIN Municipio municipio ON direccion.IDMunicipio = municipio.IDMunicipio
        INNER JOIN Departamentos departamento ON municipio.IDDpto = departamento.IDDpto
        WHERE f.IDFactura = ? ${filtroUsuario}
    `, parametrosFactura);

    if (facturas.length === 0) {
        return null;
    }

    const {
        NombreCompradorTaquilla,
        NombreUsuario,
        RTNTaquilla,
        RTNUsuario,
        ...datosFactura
    } = facturas[0];
    datosFactura.NombreCliente = NombreCompradorTaquilla || NombreUsuario;
    datosFactura.RTNCliente = RTNTaquilla || RTNUsuario;

    const [detalles] = await conexion.query(`
        SELECT
        Descripcion, PrecioUnitario, Descuento, TasaISV, ISV, Subtotal,TotalDetalle
        FROM DetalleFactura
        WHERE IDFactura = ?
        ORDER BY IDDetalleFactura
    `, [idFactura]);

    return {
        ...datosFactura,
        Detalles: detalles
    };
};

const obtenerFacturaCliente = (idFactura, idUsuario) =>
    consultarFactura(idFactura, idUsuario);

const obtenerFacturasCliente = async (idUsuario) => {
    const [facturas] = await conexion.query(`
        SELECT IDFactura, NumeroFactura, FechaEmision, Total
        FROM Factura
        WHERE IDUsuario = ?
        ORDER BY FechaEmision DESC, IDFactura DESC
    `, [idUsuario]);
    return facturas;
};

const obtenerFacturaAdmin = idFactura =>
    consultarFactura(idFactura);

module.exports = { obtenerFacturaCliente, obtenerFacturasCliente, obtenerFacturaAdmin, actualizarEstado };
