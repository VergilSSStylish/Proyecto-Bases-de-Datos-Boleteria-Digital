-- ============================================================================
-- SISTEMA DE BOLETERÍA DIGITAL (CITYBOX)
-- Archivo 3: Vistas y Consultas (Unificado)
-- ============================================================================

USE Proyecto_basedeDatos;
SET NAMES utf8mb4;

-- ============================================================================
-- 1. VISTAS DE CARTELERA, RECINTOS Y DISPONIBILIDAD
-- ============================================================================

CREATE OR REPLACE VIEW vw_DireccionesRecintos AS
SELECT
    D.Colonia,
    D.Calle,
    D.Referencia,
    M.Nombre AS Municipio,
    DP.NombreDpt AS Departamento,
    R.NombreRecinto,
    R.IDRecinto
FROM Direccion D
INNER JOIN Municipio M ON D.IDMunicipio = M.IDMunicipio
INNER JOIN Departamentos DP ON M.IDDpto = DP.IDDpto
INNER JOIN Recinto R ON D.IDDireccion = R.IDDireccion;

CREATE OR REPLACE VIEW vw_CarteleraEventos AS
SELECT
    E.IDEvento,
    E.Titulo,
    E.Descripcion,
    E.Fecha,
    E.HoraInicio,
    E.HoraFin,
    E.RestriccionXEdad,
    E.RutaImagen,
    C.IDCategoriaEventos,
    C.Nombre AS Categoria,
    DR.IDRecinto,
    DR.NombreRecinto,
    DR.Colonia,
    DR.Calle,
    DR.Municipio,
    DR.Departamento
FROM Evento E
INNER JOIN DetalleCategoria DC ON E.IDEvento = DC.IDEvento
INNER JOIN CategoriaEventos C ON DC.IDCategoriaEventos = C.IDCategoriaEventos
INNER JOIN vw_DireccionesRecintos DR ON E.IDRecinto = DR.IDRecinto
WHERE E.Estado = 1
ORDER BY E.Fecha ASC, E.HoraInicio ASC;

CREATE OR REPLACE VIEW vw_DisponibilidadZonas AS
SELECT
    E.IDEvento,
    E.Titulo AS NombreEvento,
    ZP.IDZonaPrecio,
    Z.IDZonasRecinto,
    Z.NombreZona,
    ZP.Precio,
    ZP.CupoDisponible
FROM Evento E
INNER JOIN EventoxZonaPrecio ZP ON E.IDEvento = ZP.IDEvento
INNER JOIN ZonasRecinto Z ON ZP.IDZonasRecinto = Z.IDZonasRecinto
WHERE E.Estado = 1;

CREATE OR REPLACE VIEW vw_EventosEnVenta AS
SELECT
    e.IDEvento,
    e.Titulo,
    e.Fecha,
    e.HoraInicio,
    e.HoraFin,
    r.NombreRecinto,
    e.PermiteAcompanante,
    e.MaxAcompanantes,
    SUM(zp.CupoDisponible) AS CupoTotal,
    (SUM(zp.CupoDisponible) = 0) AS Agotado
FROM Evento e
JOIN Recinto r ON r.IDRecinto = e.IDRecinto
JOIN EventoxZonaPrecio zp ON zp.IDEvento = e.IDEvento
WHERE e.Estado = 1
  AND NOW() < TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY
GROUP BY
    e.IDEvento, e.Titulo, e.Fecha, e.HoraInicio, e.HoraFin,
    r.NombreRecinto, e.PermiteAcompanante, e.MaxAcompanantes;

-- ============================================================================
-- 2. VISTAS DE BOLETOS, VALIDACIÓN EN PUERTA Y DEVOLUCIONES
-- ============================================================================

CREATE OR REPLACE VIEW vw_MisBoletos AS
WITH base AS (
    SELECT
        o.IDUsuario,
        o.IDOrden,
        d.IDDetalleOrden,
        d.Subtotal,
        b.IDBoleto,
        b.CodigoAlfanumerico,
        b.IDBoletoTitular,
        b.IDZonaPrecio,
        b.`EsAcompañante` AS EsAcompanante,
        b.`NombreAcompañante` AS NombreAcompanante,
        z.NombreZona,
        e.IDEvento,
        e.Titulo,
        e.Fecha,
        e.HoraInicio,
        e.HoraFin,
        r.NombreRecinto,
        eb.NombreEstado,
        TIMESTAMP(e.Fecha, e.HoraInicio) AS InicioEvento,
        TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY + INTERVAL 1 HOUR AS CierreEvento,
        dv.IDDevoluciones,
        dv.Estado AS EstadoDevolucion,
        dv.FechaDevolucion,
        dv.MontoReembolsado
    FROM Boletos b
    JOIN DetalleOrden d       ON d.IDBoleto = b.IDBoleto
    JOIN Orden o              ON o.IDOrden = d.IDOrden
    JOIN EstadoBoleto eb      ON eb.IDEstadoBoleto = b.IDEstadoBoleto
    JOIN EventoxZonaPrecio zp ON zp.IDZonaPrecio = b.IDZonaPrecio
    JOIN ZonasRecinto z       ON z.IDZonasRecinto = zp.IDZonasRecinto
    JOIN Evento e             ON e.IDEvento = b.IDEvento
    JOIN Recinto r            ON r.IDRecinto = e.IDRecinto
    LEFT JOIN Devoluciones dv ON dv.IDDetalleOrden = d.IDDetalleOrden
    WHERE eb.NombreEstado IN ('Vendido', 'Canjeado', 'Anulado')
      AND o.IDComprador IS NULL
)
SELECT
    IDUsuario,
    IDOrden,
    IDDetalleOrden,
    Subtotal,
    IDBoleto,
    CodigoAlfanumerico,
    IDBoletoTitular,
    IDZonaPrecio,
    EsAcompanante,
    NombreAcompanante,
    NombreZona,
    IDEvento,
    Titulo,
    Fecha,
    HoraInicio,
    HoraFin,
    NombreRecinto,
    CASE
        WHEN NombreEstado = 'Canjeado' THEN 'Utilizado'
        WHEN NombreEstado = 'Anulado' THEN 'Cancelado'
        WHEN NOW() < CierreEvento THEN 'Activo'
        ELSE 'No utilizado'
    END AS Estado,
    CASE
        WHEN NombreEstado = 'Anulado' THEN 'Devoluciones'
        WHEN NOW() < CierreEvento THEN 'Tickets'
        ELSE 'Historial'
    END AS Seccion,
    EstadoDevolucion,
    FechaDevolucion,
    MontoReembolsado,
    (NombreEstado = 'Vendido'
     AND TIMESTAMPDIFF(HOUR, NOW(), InicioEvento) >= 48
     AND IDDevoluciones IS NULL) AS PuedeDevolver,
    (NombreEstado = 'Vendido' AND EstadoDevolucion = 1) AS PuedeCancelarDevolucion
FROM base;

CREATE OR REPLACE VIEW vw_PuertaBoletos AS
WITH base AS (
    SELECT
        b.IDBoleto,
        b.CodigoAlfanumerico,
        b.IDBoletoTitular,
        b.IDEvento,
        b.`EsAcompañante` AS EsAcompanante,
        b.`NombreAcompañante` AS NombreAcompanante,
        b.`DNIAcompañante` AS DNIAcompanante,
        b.FechaCanje,
        e.Titulo,
        z.NombreZona,
        eb.NombreEstado,
        u.IDUsuario,
        COALESCE(ct.Nombre, CONCAT_WS(' ', u.PNombre, u.PApellido)) AS NombreCliente,
        CASE WHEN o.IDComprador IS NULL THEN u.Correo END AS Correo,
        ct.DNI AS DNIClienteTaquilla,
        e.HoraIngreso,
        e.HoraFin,
        TIMESTAMP(e.Fecha, e.HoraIngreso) AS AperturaPuerta,
        TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY AS FinEvento,
        dv.IDDevoluciones  AS DevolucionPropia,
        dvt.IDDevoluciones AS DevolucionTitular
    FROM Boletos b
    JOIN DetalleOrden d           ON d.IDBoleto = b.IDBoleto
    JOIN Orden o                  ON o.IDOrden = d.IDOrden
    JOIN Usuario u                ON u.IDUsuario = o.IDUsuario
    LEFT JOIN CompradorTaquilla ct ON ct.IDComprador = o.IDComprador
    JOIN EstadoBoleto eb          ON eb.IDEstadoBoleto = b.IDEstadoBoleto
    JOIN EventoxZonaPrecio zp     ON zp.IDZonaPrecio = b.IDZonaPrecio
    JOIN ZonasRecinto z           ON z.IDZonasRecinto = zp.IDZonasRecinto
    JOIN Evento e                 ON e.IDEvento = b.IDEvento
    LEFT JOIN Devoluciones dv      ON dv.IDDetalleOrden = d.IDDetalleOrden AND dv.Estado = 1
    LEFT JOIN DetalleOrden dt      ON dt.IDBoleto = b.IDBoletoTitular
    LEFT JOIN Devoluciones dvt     ON dvt.IDDetalleOrden = dt.IDDetalleOrden AND dvt.Estado = 1
    WHERE eb.NombreEstado IN ('Vendido', 'Canjeado', 'Anulado')
)
SELECT
    IDBoleto,
    CodigoAlfanumerico,
    IDBoletoTitular,
    IDEvento,
    Titulo,
    NombreZona,
    EsAcompanante,
    NombreAcompanante,
    DNIAcompanante,
    DNIClienteTaquilla,
    IDUsuario,
    NombreCliente,
    Correo,
    FechaCanje,
    HoraIngreso,
    HoraFin,
    CASE
        WHEN NombreEstado = 'Canjeado' THEN 'Utilizado'
        WHEN NombreEstado = 'Anulado' THEN 'Cancelado'
        WHEN DevolucionTitular IS NOT NULL THEN 'DevolucionTitular'
        WHEN DevolucionPropia IS NOT NULL THEN 'DevolucionPendiente'
        WHEN NOW() < AperturaPuerta OR NOW() > FinEvento THEN 'FueraHorario'
        ELSE 'Valido'
    END AS Situacion
FROM base;

CREATE OR REPLACE VIEW vw_ResumenPuerta AS
SELECT
    e.IDEvento,
    e.Titulo,
    e.Fecha,
    e.HoraIngreso,
    e.HoraInicio,
    e.HoraFin,
    e.Estado,
    r.NombreRecinto,
    DATE(TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY) AS FechaFin,
    COUNT(CASE WHEN eb.NombreEstado IN ('Vendido', 'Canjeado') THEN d.IDDetalleOrden END) AS Vendidos,
    COUNT(CASE WHEN eb.NombreEstado = 'Canjeado' THEN d.IDDetalleOrden END) AS Ingresados
FROM Evento e
JOIN Recinto r            ON r.IDRecinto = e.IDRecinto
LEFT JOIN Boletos b       ON b.IDEvento = e.IDEvento
LEFT JOIN DetalleOrden d  ON d.IDBoleto = b.IDBoleto
LEFT JOIN EstadoBoleto eb ON eb.IDEstadoBoleto = b.IDEstadoBoleto
GROUP BY
    e.IDEvento, e.Titulo, e.Fecha, e.HoraIngreso,
    e.HoraInicio, e.HoraFin, e.Estado, r.NombreRecinto;

CREATE OR REPLACE VIEW vw_DevolucionesBoletos AS
SELECT
    dv.IDDevoluciones,
    dv.FechaDevolucion,
    dv.Motivo,
    dv.MontoReembolsado,
    dv.Estado,
    COALESCE(dvt.IDDevoluciones, dv.IDDevoluciones) AS IDSolicitud,
    d.Subtotal AS MontoSolicitado,
    b.IDBoleto,
    b.CodigoAlfanumerico,
    b.IDZonaPrecio,
    b.`EsAcompañante` AS EsAcompanante,
    b.`NombreAcompañante` AS NombreAcompanante,
    e.Titulo,
    e.Fecha,
    z.NombreZona,
    CONCAT_WS(' ', u.PNombre, u.PApellido) AS NombreCliente,
    u.Correo
FROM Devoluciones dv
JOIN DetalleOrden d       ON d.IDDetalleOrden = dv.IDDetalleOrden
JOIN Orden o              ON o.IDOrden = d.IDOrden
JOIN Usuario u            ON u.IDUsuario = o.IDUsuario
JOIN Boletos b            ON b.IDBoleto = d.IDBoleto
JOIN Evento e             ON e.IDEvento = b.IDEvento
JOIN EventoxZonaPrecio zp ON zp.IDZonaPrecio = b.IDZonaPrecio
JOIN ZonasRecinto z       ON z.IDZonasRecinto = zp.IDZonasRecinto
LEFT JOIN DetalleOrden dt  ON dt.IDBoleto = b.IDBoletoTitular
LEFT JOIN Devoluciones dvt ON dvt.IDDetalleOrden = dt.IDDetalleOrden;

CREATE OR REPLACE VIEW vw_SolicitudesDevolucion AS
SELECT
    IDSolicitud,
    MIN(FechaDevolucion) AS FechaDevolucion,
    MIN(Motivo) AS Motivo,
    MIN(NombreCliente) AS NombreCliente,
    MIN(Correo) AS Correo,
    MIN(Titulo) AS Titulo,
    MIN(Fecha) AS FechaEvento,
    COUNT(*) AS Boletos,
    SUM(MontoSolicitado) AS MontoSolicitado,
    SUM(CASE WHEN Estado = 2 THEN MontoReembolsado ELSE 0 END) AS MontoReembolsado,
    MIN(Estado) AS Estado,
    CASE MIN(Estado)
        WHEN 1 THEN 'Pendiente'
        WHEN 2 THEN 'Aprobada'
        ELSE 'Rechazada'
    END AS NombreEstado
FROM vw_DevolucionesBoletos
GROUP BY IDSolicitud;

-- ============================================================================
-- 3. VISTAS DE SUCURSALES, TAQUILLA Y REPORTES GERENCIALES
-- ============================================================================

CREATE OR REPLACE VIEW vw_Sucursales AS
SELECT
    s.IDSucursal,
    s.Nombre,
    s.Telefono,
    s.HoraApertura,
    s.HoraCierre,
    s.Activo,
    s.IDRecinto,
    r.NombreRecinto,
    d.IDDireccion,
    d.Colonia,
    d.Calle,
    d.Referencia,
    m.IDMunicipio,
    m.Nombre AS Municipio,
    dp.IDDpto,
    dp.NombreDpt AS Departamento,
    sar.IDConfigSAR,
    sar.CAI,
    sar.PuntoEmision,
    sar.RangoInicial,
    sar.RangoFinal,
    sar.CorrelativoActual,
    sar.FechaLimiteEmision,
    (SELECT COUNT(*) FROM Usuario u WHERE u.IDSucursal = s.IDSucursal) AS Taquilleros,
    (SELECT COALESCE(SUM(f.Total), 0)
       FROM Orden o
       JOIN Factura f ON f.IDOrden = o.IDOrden
      WHERE o.IDSucursal = s.IDSucursal
        AND DATE(o.FechaCompra) = CURDATE()) AS VentasHoy
FROM Sucursal s
JOIN Direccion d      ON d.IDDireccion = s.IDDireccion
JOIN Municipio m      ON m.IDMunicipio = d.IDMunicipio
JOIN Departamentos dp ON dp.IDDpto = m.IDDpto
LEFT JOIN Recinto r   ON r.IDRecinto = s.IDRecinto
LEFT JOIN ConfiguracionSAR sar ON sar.IDSucursal = s.IDSucursal AND sar.Activo = 1;

CREATE OR REPLACE VIEW vw_VentasPorSucursal AS
SELECT
    s.IDSucursal,
    s.Nombre AS Sucursal,
    DATE(o.FechaCompra) AS Fecha,
    mp.Nombre AS MetodoPago,
    COUNT(DISTINCT o.IDOrden) AS Ventas,
    SUM(dp.Monto) AS Total
FROM Orden o
JOIN Sucursal s     ON s.IDSucursal = o.IDSucursal
JOIN Pago p         ON p.IDOrden = o.IDOrden
JOIN DetallePago dp ON dp.IDPago = p.IDPago
JOIN MetodoPago mp  ON mp.IDMetodoPago = dp.IDMetodoPago
GROUP BY s.IDSucursal, s.Nombre, DATE(o.FechaCompra), mp.Nombre;

CREATE OR REPLACE VIEW vw_CierreTaquilla AS
SELECT
    o.IDUsuario,
    o.IDSucursal,
    DATE(o.FechaCompra) AS Fecha,
    mp.Nombre AS MetodoPago,
    COUNT(DISTINCT o.IDOrden) AS Ventas,
    SUM(dp.Monto) AS Total
FROM Orden o
JOIN Pago p         ON p.IDOrden = o.IDOrden
JOIN DetallePago dp ON dp.IDPago = p.IDPago
JOIN MetodoPago mp  ON mp.IDMetodoPago = dp.IDMetodoPago
WHERE o.IDComprador IS NOT NULL
GROUP BY o.IDUsuario, o.IDSucursal, DATE(o.FechaCompra), mp.Nombre;

CREATE OR REPLACE VIEW vw_IngresosPorEvento AS
SELECT
    E.IDEvento,
    E.Titulo AS NombreEvento,
    SUM(DO.Subtotal) AS IngresosTotales
FROM Evento E
INNER JOIN Boletos B ON E.IDEvento = B.IDEvento
INNER JOIN DetalleOrden DO ON B.IDBoleto = DO.IDBoleto
INNER JOIN Orden O ON DO.IDOrden = O.IDOrden
WHERE O.IDEstadoOrden = 2
GROUP BY E.IDEvento, E.Titulo;

CREATE OR REPLACE VIEW vw_TaquillaOcupacion AS
SELECT
    E.Titulo AS NombreEvento,
    z.NombreZona,
    AC.CapacidadAsignada AS CapacidadTotal,
    zp.CupoDisponible,
    (AC.CapacidadAsignada - zp.CupoDisponible) AS CuposOcupados,
    ROUND(((AC.CapacidadAsignada - zp.CupoDisponible) * 100 / NULLIF(AC.CapacidadAsignada, 0)), 2) AS PorcentajeOcupacion
FROM Evento E
INNER JOIN EventoxZonaPrecio zp ON E.IDEvento = zp.IDEvento
INNER JOIN ZonasRecinto z ON zp.IDZonasRecinto = z.IDZonasRecinto
INNER JOIN AsignacionCapacidad AC ON zp.IDZonasRecinto = AC.IDZonasRecinto AND E.IDRecinto = AC.IDRecinto
WHERE AC.CapacidadAsignada > 0;

CREATE OR REPLACE VIEW vw_EventosMasVendidos AS
SELECT
    E.IDEvento,
    E.Titulo AS NombreEvento,
    COUNT(B.IDBoleto) AS TotalBoletosVendidos
FROM Evento E
INNER JOIN Boletos B ON E.IDEvento = B.IDEvento
INNER JOIN DetalleOrden DO ON B.IDBoleto = DO.IDBoleto
INNER JOIN Orden O ON DO.IDOrden = O.IDOrden
WHERE O.IDEstadoOrden = 2
GROUP BY E.IDEvento, E.Titulo;

-- ============================================================================
-- 4. CONSULTAS DE VERIFICACIÓN Y REPORTES
-- ============================================================================

-- Cartelera y disponibilidad por zona
SELECT * FROM vw_CarteleraEventos;
SELECT * FROM vw_DisponibilidadZonas;
SELECT IDEvento, Titulo, Fecha, NombreRecinto, CupoTotal, Agotado FROM vw_EventosEnVenta ORDER BY Fecha;

-- Reportes gerenciales
SELECT * FROM vw_IngresosPorEvento;
SELECT * FROM vw_TaquillaOcupacion;
SELECT * FROM vw_EventosMasVendidos ORDER BY TotalBoletosVendidos DESC LIMIT 5;

-- Boletos de Sofía (IDUsuario = 4) clasificados por sección
SELECT Seccion, Titulo, NombreZona, CodigoAlfanumerico, Estado, EstadoDevolucion, PuedeDevolver, PuedeCancelarDevolucion
FROM vw_MisBoletos
WHERE IDUsuario = 4
ORDER BY Seccion, Fecha, IDBoleto;

-- Validación en puerta del evento 'Noche de Rock' y boletos canjeados
SELECT CodigoAlfanumerico, NombreCliente, NombreAcompanante, DNIAcompanante, Situacion
FROM vw_PuertaBoletos
WHERE Titulo = 'Noche de Rock'
ORDER BY CodigoAlfanumerico;

SELECT IDEvento, Titulo, NombreRecinto, HoraIngreso, Vendidos, Ingresados
FROM vw_ResumenPuerta
WHERE Estado = 1 AND CURDATE() BETWEEN Fecha AND FechaFin;

SELECT CodigoAlfanumerico, FechaCanje, IDValidador
FROM Boletos
WHERE FechaCanje IS NOT NULL;

-- Devoluciones
SELECT IDSolicitud, NombreCliente, Titulo, Boletos, MontoSolicitado, NombreEstado
FROM vw_SolicitudesDevolucion
ORDER BY Estado = 1 DESC, FechaDevolucion DESC;

-- Sucursales, ventas en taquilla y cierre diario
SELECT IDSucursal, Nombre, Municipio, NombreRecinto, PuntoEmision, CorrelativoActual, Taquilleros, VentasHoy
FROM vw_Sucursales
ORDER BY Nombre;

SELECT Sucursal, SUM(Ventas) AS Ventas, SUM(Total) AS Total
FROM vw_VentasPorSucursal
WHERE Fecha >= CURDATE() - INTERVAL 30 DAY
GROUP BY Sucursal
HAVING SUM(Total) > 1000
ORDER BY Total DESC;

SELECT u.IDUsuario, CONCAT_WS(' ', u.PNombre, u.PApellido) AS Taquillero, s.Nombre AS Sucursal
FROM Usuario u
JOIN TipoUsuario t ON t.IDTipoUsuario = u.IDTipoUsuario
LEFT JOIN Sucursal s ON s.IDSucursal = u.IDSucursal
WHERE t.Nombre = 'Taquilla';

SELECT o.IDOrden, CONCAT_WS(' ', u.PNombre, u.PApellido) AS Vendio, ct.Nombre AS Comprador, ct.DNI
FROM Orden o
JOIN Usuario u ON u.IDUsuario = o.IDUsuario
JOIN CompradorTaquilla ct ON ct.IDComprador = o.IDComprador;

SELECT CodigoAlfanumerico, NombreCliente, DNIClienteTaquilla, NombreAcompanante, DNIAcompanante, Situacion
FROM vw_PuertaBoletos
WHERE DNIClienteTaquilla = '0801199033333';

SELECT MetodoPago, Ventas, Total
FROM vw_CierreTaquilla
WHERE IDUsuario = 2 AND Fecha = '2026-12-05';

SELECT NumeroFactura, Subtotal, ISV, Total, RTNCliente
FROM Factura
ORDER BY IDFactura DESC
LIMIT 1;
