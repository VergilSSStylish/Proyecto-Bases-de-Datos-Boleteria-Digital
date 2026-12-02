const conexion = require('../config/conexion');

const consultarFactura = async (idFactura, idUsuario) => {
    const filtroUsuario = idUsuario === undefined ? '' : 'AND f.IDUsuario = ?';
    const parametrosFactura = idUsuario === undefined ? [idFactura] : [idFactura, idUsuario];
    const [facturas] = await conexion.query(`
        SELECT
        f.IDFactura, f.IDOrden, f.NumeroFactura, f.FechaEmision,
        f.ISV, f.Subtotal, f.TotalDescuento,f.ImporteExento,
        f.ImporteExonerado, f.ImporteGravado15, f.ImporteGravado18, f.Total,

        CONCAT_WS(' ', u.PNombre, u.SNombre, u.PApellido, u.SApellido) AS NombreCliente,
        u.RTN AS RTNCliente, 

        empresa.Nombre AS NombreEmpresa,

        empresa.RazonSocial, empresa.RTNEmpresa, empresa.Telefono_Empresa, empresa.Correo_Empresa,
        CONCAT_WS(', ', direccion.Calle, direccion.Colonia, municipio.Nombre, departamento.NombreDpt) AS DireccionEmpresa,
        
        sar.CAI, sar.PuntoEmision, sar.CodigoDocumento, sar.RangoInicial, sar.RangoFinal, sar.FechaLimiteEmision
        FROM Factura f
        
        INNER JOIN Usuario u ON f.IDUsuario = u.IDUsuario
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

    const [detalles] = await conexion.query(`
        SELECT
        Descripcion, PrecioUnitario, Descuento, TasaISV, ISV, Subtotal,TotalDetalle
        FROM DetalleFactura
        WHERE IDFactura = ?
        ORDER BY IDDetalleFactura
    `, [idFactura]);

    return {
        ...facturas[0],
        Detalles: detalles
    };
};

const obtenerFacturaCliente = (idFactura, idUsuario) =>
    consultarFactura(idFactura, idUsuario);

const obtenerFacturaAdmin = idFactura =>
    consultarFactura(idFactura);

module.exports = { obtenerFacturaCliente, obtenerFacturaAdmin };
