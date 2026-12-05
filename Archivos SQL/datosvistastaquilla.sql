USE proyecto_basededatos;


INSERT INTO Evento (Titulo, Descripcion, RestriccionXEdad, Estado, Fecha, HoraInicio, HoraFin, HoraIngreso,
                    IDRecinto, codVestimenta, RutaImagen, PermiteAcompanante, MaxAcompanantes)
VALUES ('Prueba Todo el Día', 'Evento de hoy habilitado de 00:00 a 23:59 para probar taquilla y puerta',
        'Todo público', 1, CURDATE(), '00:00:00', '23:59:00', '00:00:00',
        1, NULL, '/assets/poster prueba.jpg', 1, 2);
SET @eventoDia = LAST_INSERT_ID();


INSERT INTO EventoxZonaPrecio (IDEvento, IDZonasRecinto, Precio, CupoDisponible) VALUES
    (@eventoDia, 1, 1500, 50),
    (@eventoDia, 2, 800, 100),
    (@eventoDia, 3, 400, 200);


CREATE TABLE CompradorTaquilla (
    IDComprador INT AUTO_INCREMENT NOT NULL PRIMARY KEY,
    DNI VARCHAR(13) NOT NULL UNIQUE CHECK (DNI REGEXP '^[0-9]{13}$'),
    Nombre VARCHAR(120) NOT NULL,
    Telefono VARCHAR(20) NULL,
    Correo VARCHAR(100) NOT NULL CHECK (Correo LIKE '%_@_%._%'),
    -- Teléfono en formato internacional: + código de país y número (ej. +50499887766)
    CONSTRAINT checkTelefonoComprador CHECK (Telefono REGEXP '^\\+[0-9]{8,15}$')
) ENGINE=InnoDB;


ALTER TABLE Orden
    ADD IDComprador INT NULL AFTER IDCarrito,
    ADD CONSTRAINT fk_Orden_Comprador FOREIGN KEY (IDComprador) REFERENCES CompradorTaquilla(IDComprador);


ALTER TABLE EventoxZonaPrecio
    ADD CHECK (CupoDisponible >= 0);


ALTER TABLE Factura
    ADD RTNCliente VARCHAR(14) NULL CHECK (RTNCliente REGEXP '^[0-9]{14}$') AFTER IDOrden,
    ADD RazonSocial VARCHAR(150) NULL AFTER RTNCliente;



CREATE OR REPLACE VIEW vw_MisBoletos AS
WITH base AS (
    SELECT o.IDUsuario, o.IDOrden, d.IDDetalleOrden, d.Subtotal,
           b.IDBoleto, b.CodigoAlfanumerico, b.IDBoletoTitular, b.IDZonaPrecio,
           b.`EsAcompañante` AS EsAcompanante, b.`NombreAcompañante` AS NombreAcompanante,
           z.NombreZona, e.IDEvento, e.Titulo, e.Fecha, e.HoraInicio, e.HoraFin, r.NombreRecinto,
           eb.NombreEstado,
           TIMESTAMP(e.Fecha, e.HoraInicio) AS InicioEvento,
           TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY + INTERVAL 1 HOUR AS CierreEvento,
           dv.IDDevoluciones, dv.Estado AS EstadoDevolucion, dv.FechaDevolucion, dv.MontoReembolsado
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
      AND o.IDComprador IS NULL   -- P05: las ventas de taquilla no van a Mis tickets del taquillero
)
SELECT IDUsuario, IDOrden, IDDetalleOrden, Subtotal,
       IDBoleto, CodigoAlfanumerico, IDBoletoTitular, IDZonaPrecio,
       EsAcompanante, NombreAcompanante,
       NombreZona, IDEvento, Titulo, Fecha, HoraInicio, HoraFin, NombreRecinto,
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
       EstadoDevolucion, FechaDevolucion, MontoReembolsado,
       (NombreEstado = 'Vendido'
        AND TIMESTAMPDIFF(HOUR, NOW(), InicioEvento) >= 48
        AND IDDevoluciones IS NULL) AS PuedeDevolver,
       (NombreEstado = 'Vendido' AND EstadoDevolucion = 1) AS PuedeCancelarDevolucion
FROM base;


CREATE OR REPLACE VIEW vw_PuertaBoletos AS
WITH base AS (
    SELECT b.IDBoleto, b.CodigoAlfanumerico, b.IDBoletoTitular, b.IDEvento,
           b.`EsAcompañante` AS EsAcompanante, b.`NombreAcompañante` AS NombreAcompanante,
           b.`DNIAcompañante` AS DNIAcompanante, b.FechaCanje,
           e.Titulo, z.NombreZona, eb.NombreEstado,
           u.IDUsuario,
           COALESCE(ct.Nombre, CONCAT_WS(' ', u.PNombre, u.PApellido)) AS NombreCliente,
           CASE WHEN o.IDComprador IS NULL THEN u.Correo END AS Correo,
           ct.DNI AS DNIClienteTaquilla,
           e.HoraIngreso, e.HoraFin,
           TIMESTAMP(e.Fecha, e.HoraIngreso) AS AperturaPuerta,
           TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY AS FinEvento,
           dv.IDDevoluciones  AS DevolucionPropia,
           dvt.IDDevoluciones AS DevolucionTitular
    FROM Boletos b
    JOIN DetalleOrden d       ON d.IDBoleto = b.IDBoleto
    JOIN Orden o              ON o.IDOrden = d.IDOrden
    JOIN Usuario u            ON u.IDUsuario = o.IDUsuario
    LEFT JOIN CompradorTaquilla ct ON ct.IDComprador = o.IDComprador
    JOIN EstadoBoleto eb      ON eb.IDEstadoBoleto = b.IDEstadoBoleto
    JOIN EventoxZonaPrecio zp ON zp.IDZonaPrecio = b.IDZonaPrecio
    JOIN ZonasRecinto z       ON z.IDZonasRecinto = zp.IDZonasRecinto
    JOIN Evento e             ON e.IDEvento = b.IDEvento
    LEFT JOIN Devoluciones dv  ON dv.IDDetalleOrden = d.IDDetalleOrden AND dv.Estado = 1
    LEFT JOIN DetalleOrden dt  ON dt.IDBoleto = b.IDBoletoTitular
    LEFT JOIN Devoluciones dvt ON dvt.IDDetalleOrden = dt.IDDetalleOrden AND dvt.Estado = 1
    WHERE eb.NombreEstado IN ('Vendido', 'Canjeado', 'Anulado')
)
SELECT IDBoleto, CodigoAlfanumerico, IDBoletoTitular, IDEvento, Titulo, NombreZona,
       EsAcompanante, NombreAcompanante, DNIAcompanante, DNIClienteTaquilla,
       IDUsuario, NombreCliente, Correo, FechaCanje, HoraIngreso, HoraFin,
       CASE
           WHEN NombreEstado = 'Canjeado' THEN 'Utilizado'
           WHEN NombreEstado = 'Anulado' THEN 'Cancelado'
           WHEN DevolucionTitular IS NOT NULL THEN 'DevolucionTitular'
           WHEN DevolucionPropia IS NOT NULL THEN 'DevolucionPendiente'
           WHEN NOW() < AperturaPuerta OR NOW() > FinEvento THEN 'FueraHorario'
           ELSE 'Valido'
       END AS Situacion
FROM base;


CREATE OR REPLACE VIEW vw_EventosEnVenta AS
SELECT e.IDEvento, e.Titulo, e.Fecha, e.HoraInicio, e.HoraFin, r.NombreRecinto,
       e.PermiteAcompanante, e.MaxAcompanantes,
       SUM(zp.CupoDisponible) AS CupoTotal,
       (SUM(zp.CupoDisponible) = 0) AS Agotado
FROM Evento e
JOIN Recinto r            ON r.IDRecinto = e.IDRecinto
JOIN EventoxZonaPrecio zp ON zp.IDEvento = e.IDEvento
WHERE e.Estado = 1
  AND NOW() < TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY
GROUP BY e.IDEvento, e.Titulo, e.Fecha, e.HoraInicio, e.HoraFin, r.NombreRecinto,
         e.PermiteAcompanante, e.MaxAcompanantes;


CREATE OR REPLACE VIEW vw_CierreTaquilla AS
SELECT o.IDUsuario, DATE(o.FechaCompra) AS Fecha, mp.Nombre AS MetodoPago,
       COUNT(DISTINCT o.IDOrden) AS Ventas, SUM(dp.Monto) AS Total
FROM Orden o
JOIN Pago p         ON p.IDOrden = o.IDOrden
JOIN DetallePago dp ON dp.IDPago = p.IDPago
JOIN MetodoPago mp  ON mp.IDMetodoPago = dp.IDMetodoPago
WHERE o.IDComprador IS NOT NULL
GROUP BY o.IDUsuario, DATE(o.FechaCompra), mp.Nombre;


USE proyecto_basededatos;
CREATE OR REPLACE VIEW vw_DevolucionesBoletos AS
SELECT dv.IDDevoluciones, dv.FechaDevolucion, dv.Motivo, dv.MontoReembolsado, dv.Estado,
       COALESCE(dvt.IDDevoluciones, dv.IDDevoluciones) AS IDSolicitud,
       d.Subtotal AS MontoSolicitado,
       b.IDBoleto, b.CodigoAlfanumerico, b.IDZonaPrecio,
       b.`EsAcompañante` AS EsAcompanante, b.`NombreAcompañante` AS NombreAcompanante,
       e.Titulo, e.Fecha, z.NombreZona,
       CONCAT_WS(' ', u.PNombre, u.PApellido) AS NombreCliente, u.Correo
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
SELECT IDSolicitud, MIN(FechaDevolucion) AS FechaDevolucion, MIN(Motivo) AS Motivo,
       MIN(NombreCliente) AS NombreCliente, MIN(Correo) AS Correo,
       MIN(Titulo) AS Titulo, MIN(Fecha) AS FechaEvento,
       COUNT(*) AS Boletos, SUM(MontoSolicitado) AS MontoSolicitado,
       SUM(CASE WHEN Estado = 2 THEN MontoReembolsado ELSE 0 END) AS MontoReembolsado,
       MIN(Estado) AS Estado,
       CASE MIN(Estado) WHEN 1 THEN 'Pendiente' WHEN 2 THEN 'Aprobada' ELSE 'Rechazada' END AS NombreEstado
FROM vw_DevolucionesBoletos
GROUP BY IDSolicitud;

SELECT IDSolicitud, NombreCliente, Titulo, Boletos, MontoSolicitado, NombreEstado
FROM vw_SolicitudesDevolucion
ORDER BY Estado = 1 DESC, FechaDevolucion DESC;



UPDATE ConfiguracionSAR SET CorrelativoActual = 13 WHERE IDConfigSAR = 1;


SET @evento = (SELECT IDEvento FROM Evento WHERE Titulo = 'Prueba de Puerta');
SET @zona = (SELECT IDZonaPrecio FROM EventoxZonaPrecio WHERE IDEvento = @evento LIMIT 1);
INSERT INTO CompradorTaquilla (DNI, Nombre, Telefono, Correo)
VALUES ('0801199033333', 'Pedro Martínez', '+50499887766', 'pedro.martinez@ejemplo.test');
SET @comprador = LAST_INSERT_ID();
INSERT INTO Carrito (IDUsuario, FechaCreacion) VALUES (2, NOW());
INSERT INTO Orden (IDUsuario, FechaCompra, IDEstadoOrden, IDCarrito, IDComprador) VALUES (2, NOW(), 2, LAST_INSERT_ID(), @comprador);
SET @orden = LAST_INSERT_ID();

INSERT INTO Boletos (CodigoAlfanumerico, `EsAcompañante`, `NombreAcompañante`, `DNIAcompañante`, IDZonaPrecio, IDEstadoBoleto, IDBoletoTitular, IDEvento)
VALUES ('PTTQ-PRUEBA1', 0, NULL, NULL, @zona, 2, NULL, @evento);
SET @titular = LAST_INSERT_ID();
INSERT INTO DetalleOrden (IDBoleto, IDTipoDescuento, IDOrden, MontoDescuento, Subtotal) VALUES (@titular, 1, @orden, 0, 1200);

INSERT INTO Boletos (CodigoAlfanumerico, `EsAcompañante`, `NombreAcompañante`, `DNIAcompañante`, IDZonaPrecio, IDEstadoBoleto, IDBoletoTitular, IDEvento)
VALUES ('PTTQ-PRUEBA2', 1, 'Laura Martínez', '0801199544444', @zona, 2, @titular, @evento);
INSERT INTO DetalleOrden (IDBoleto, IDTipoDescuento, IDOrden, MontoDescuento, Subtotal) VALUES (LAST_INSERT_ID(), 1, @orden, 0, 1200);
UPDATE EventoxZonaPrecio SET CupoDisponible = CupoDisponible - 2 WHERE IDZonaPrecio = @zona;


INSERT INTO Pago (IDOrden, FechaPago, Monto, EstadoPago) VALUES (@orden, CURDATE(), 2760, 1);
INSERT INTO DetallePago (IDTarjeta, IDPago, IDMetodoPago, Monto, Referencia) VALUES (NULL, LAST_INSERT_ID(), 1, 2760, NULL);


UPDATE ConfiguracionSAR SET CorrelativoActual = CorrelativoActual + 1 WHERE IDConfigSAR = 1;
INSERT INTO Factura (IDUsuario, NumeroFactura, ISV, Estado, Subtotal, ImporteGravado15, Total, IDConfigSAR, IDOrden, RTNCliente, RazonSocial)
SELECT 2, CONCAT('000-', PuntoEmision, '-', CodigoDocumento, '-', LPAD(CorrelativoActual, 8, '0')),
       360, 1, 2400, 2400, 2760, IDConfigSAR, @orden, NULL, NULL
FROM ConfiguracionSAR WHERE IDConfigSAR = 1;



SELECT IDEvento, Titulo, Fecha, NombreRecinto, CupoTotal, Agotado FROM vw_EventosEnVenta ORDER BY Fecha;


SELECT o.IDOrden, CONCAT_WS(' ', u.PNombre, u.PApellido) AS Vendio, ct.Nombre AS Comprador, ct.DNI
  FROM Orden o
  JOIN Usuario u ON u.IDUsuario = o.IDUsuario
  JOIN CompradorTaquilla ct ON ct.IDComprador = o.IDComprador;

SELECT CodigoAlfanumerico, NombreCliente, DNIClienteTaquilla, NombreAcompanante, DNIAcompanante, Situacion
  FROM vw_PuertaBoletos
 WHERE DNIClienteTaquilla = '0801199033333';


SELECT MetodoPago, Ventas, Total FROM vw_CierreTaquilla WHERE IDUsuario = 2 AND Fecha = CURDATE();


SELECT NumeroFactura, Subtotal, ISV, Total, RTNCliente FROM Factura ORDER BY IDFactura DESC LIMIT 1;