USE proyecto_basededatos;

CREATE TABLE Sucursal (
    IDSucursal INT AUTO_INCREMENT NOT NULL PRIMARY KEY,
    Nombre VARCHAR(80) NOT NULL UNIQUE,
    IDDireccion INT NOT NULL,
    Telefono VARCHAR(8) NOT NULL CHECK (Telefono REGEXP '^[0-9]{8}$'),
    HoraApertura TIME NOT NULL,
    HoraCierre TIME NOT NULL,
    IDRecinto INT NULL,
    Activo BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_Sucursal_Direccion FOREIGN KEY (IDDireccion) REFERENCES Direccion(IDDireccion),
    CONSTRAINT fk_Sucursal_Recinto FOREIGN KEY (IDRecinto) REFERENCES Recinto(IDRecinto),
    CONSTRAINT checkHorarioSucursal CHECK (HoraApertura < HoraCierre)
) ENGINE=InnoDB;

ALTER TABLE Usuario
    ADD IDSucursal INT NULL,
    ADD CONSTRAINT fk_Usuario_Sucursal FOREIGN KEY (IDSucursal) REFERENCES Sucursal(IDSucursal);


ALTER TABLE Orden
    ADD IDSucursal INT NULL,
    ADD CONSTRAINT fk_Orden_Sucursal FOREIGN KEY (IDSucursal) REFERENCES Sucursal(IDSucursal);

ALTER TABLE ConfiguracionSAR
    ADD IDSucursal INT NULL,
    ADD CONSTRAINT fk_ConfigSAR_Sucursal FOREIGN KEY (IDSucursal) REFERENCES Sucursal(IDSucursal);


CREATE OR REPLACE VIEW vw_Sucursales AS
SELECT s.IDSucursal, s.Nombre, s.Telefono, s.HoraApertura, s.HoraCierre, s.Activo,
       s.IDRecinto, r.NombreRecinto,
       d.IDDireccion, d.Colonia, d.Calle, d.Referencia,
       m.IDMunicipio, m.Nombre AS Municipio, dp.IDDpto, dp.NombreDpt AS Departamento,
       sar.IDConfigSAR, sar.CAI, sar.PuntoEmision, sar.RangoInicial, sar.RangoFinal,
       sar.CorrelativoActual, sar.FechaLimiteEmision,
       (SELECT COUNT(*) FROM Usuario u WHERE u.IDSucursal = s.IDSucursal) AS Taquilleros,
       (SELECT COALESCE(SUM(f.Total), 0)
          FROM Orden o JOIN Factura f ON f.IDOrden = o.IDOrden
         WHERE o.IDSucursal = s.IDSucursal AND DATE(o.FechaCompra) = CURDATE()) AS VentasHoy
FROM Sucursal s
JOIN Direccion d     ON d.IDDireccion = s.IDDireccion
JOIN Municipio m     ON m.IDMunicipio = d.IDMunicipio
JOIN Departamentos dp ON dp.IDDpto = m.IDDpto
LEFT JOIN Recinto r  ON r.IDRecinto = s.IDRecinto
LEFT JOIN ConfiguracionSAR sar ON sar.IDSucursal = s.IDSucursal AND sar.Activo = 1;

CREATE OR REPLACE VIEW vw_VentasPorSucursal AS
SELECT s.IDSucursal, s.Nombre AS Sucursal, DATE(o.FechaCompra) AS Fecha, mp.Nombre AS MetodoPago,
       COUNT(DISTINCT o.IDOrden) AS Ventas, SUM(dp.Monto) AS Total
FROM Orden o
JOIN Sucursal s     ON s.IDSucursal = o.IDSucursal
JOIN Pago p         ON p.IDOrden = o.IDOrden
JOIN DetallePago dp ON dp.IDPago = p.IDPago
JOIN MetodoPago mp  ON mp.IDMetodoPago = dp.IDMetodoPago
GROUP BY s.IDSucursal, s.Nombre, DATE(o.FechaCompra), mp.Nombre;

CREATE OR REPLACE VIEW vw_CierreTaquilla AS
SELECT o.IDUsuario, o.IDSucursal, DATE(o.FechaCompra) AS Fecha, mp.Nombre AS MetodoPago,
       COUNT(DISTINCT o.IDOrden) AS Ventas, SUM(dp.Monto) AS Total
FROM Orden o
JOIN Pago p         ON p.IDOrden = o.IDOrden
JOIN DetallePago dp ON dp.IDPago = p.IDPago
JOIN MetodoPago mp  ON mp.IDMetodoPago = dp.IDMetodoPago
WHERE o.IDComprador IS NOT NULL
GROUP BY o.IDUsuario, o.IDSucursal, DATE(o.FechaCompra), mp.Nombre;


INSERT INTO Sucursal (Nombre, IDDireccion, Telefono, HoraApertura, HoraCierre, IDRecinto)
SELECT 'Taquilla Arena Central', IDDireccion, '22301010', '09:00:00', '22:00:00', IDRecinto
FROM Recinto WHERE NombreRecinto = 'Arena Central';
SET @suc1 = LAST_INSERT_ID();

INSERT INTO Direccion (Colonia, Calle, Referencia, RutaImagen, IDMunicipio)
VALUES ('Colonia Lomas del Guijarro', 'Boulevard Juan Pablo II', 'Centro comercial, segundo nivel', NULL, 1);
INSERT INTO Sucursal (Nombre, IDDireccion, Telefono, HoraApertura, HoraCierre)
VALUES ('CityBox Tegucigalpa Centro', LAST_INSERT_ID(), '22302020', '10:00:00', '20:00:00');
SET @suc2 = LAST_INSERT_ID();

INSERT INTO Direccion (Colonia, Calle, Referencia, RutaImagen, IDMunicipio)
VALUES ('Barrio Los Andes', '3 Avenida', 'Frente al parque central', NULL, 4);
INSERT INTO Sucursal (Nombre, IDDireccion, Telefono, HoraApertura, HoraCierre)
VALUES ('CityBox San Pedro Sula', LAST_INSERT_ID(), '25503030', '10:00:00', '20:00:00');
SET @suc3 = LAST_INSERT_ID();

INSERT INTO ConfiguracionSAR (IDMunicipio, IDEmpresa, CAI, TipoDocumento, CodigoDocumento, PuntoEmision,
                              RangoInicial, RangoFinal, CorrelativoActual, FechaLimiteEmision, FechaAutorizacion, Activo, IDSucursal)
VALUES (1, 1, 'CAI-2026-0000000000000000000000000002', 'Factura', '01', '002', 1, 99999999, 1, '2027-12-31', '2026-12-01', 1, @suc1),
       (1, 1, 'CAI-2026-0000000000000000000000000003', 'Factura', '01', '003', 1, 99999999, 1, '2027-12-31', '2026-12-01', 1, @suc2),
       (4, 1, 'CAI-2026-0000000000000000000000000004', 'Factura', '01', '004', 1, 99999999, 1, '2027-12-31', '2026-12-01', 1, @suc3);

UPDATE Usuario SET IDSucursal = @suc1 WHERE IDUsuario = 2;

UPDATE Orden SET IDSucursal = @suc1 WHERE IDComprador IS NOT NULL AND IDSucursal IS NULL;


SELECT IDSucursal, Nombre, Municipio, NombreRecinto, PuntoEmision, CorrelativoActual, Taquilleros, VentasHoy
FROM vw_Sucursales ORDER BY Nombre;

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