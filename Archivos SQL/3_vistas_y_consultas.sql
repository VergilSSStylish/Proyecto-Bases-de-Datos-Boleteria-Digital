USE Proyecto_basedeDatos;
#vista de direcciones para la vista de catalogo
CREATE OR REPLACE VIEW vw_DireccionesRecintos AS 
SELECT D.Colonia,D.Calle,D.Referencia,M.Nombre AS Municipio,
DP.NombreDpt AS Departamento,R.NombreRecinto,R.IDRecinto
FROM Direccion D
INNER JOIN Municipio M ON D.IDMunicipio = M.IDMunicipio
INNER JOIN Departamentos DP ON M.IDDpto = DP.IDDpto
INNER JOIN Recinto R ON D.IDDireccion = R.IDDireccion;
 
#vista de catalogo y evento 
CREATE OR REPLACE VIEW vw_CarteleraEventos AS
SELECT E.IDEvento,E.Titulo, E.Descripcion, E.Fecha, E.HoraInicio, E.HoraFin, E.RestriccionXEdad,
    E.RutaImagen,C.IDCategoriaEventos, C.Nombre AS Categoria,DR.IDRecinto, DR.NombreRecinto,
    DR.Colonia, DR.Calle, DR.Municipio, DR.Departamento
FROM Evento E
INNER JOIN DetalleCategoria DC
    ON E.IDEvento = DC.IDEvento
INNER JOIN CategoriaEventos C
    ON DC.IDCategoriaEventos = C.IDCategoriaEventos 
INNER JOIN vw_DireccionesRecintos DR
    ON E.IDRecinto = DR.IDRecinto
WHERE E.Estado = 1 
ORDER BY E.Fecha ASC, E.HoraInicio ASC;
SELECT * From vw_CarteleraEventos;
 
#vista para disponibilidad por zona
CREATE OR REPLACE VIEW vw_DisponibilidadZonas AS
SELECT E.IDEvento, E.Titulo AS NombreEvento, ZP.IDZonaPrecio,Z.IDZonasRecinto,
    Z.NombreZona, ZP.Precio,ZP.CupoDisponible
FROM Evento E
INNER JOIN EventoxZonaPrecio ZP
    ON E.IDEvento = ZP.IDEvento
INNER JOIN ZonasRecinto Z
    ON ZP.IDZonasRecinto = Z.IDZonasRecinto
WHERE E.Estado = 1;
Select * from vw_disponibilidadZonas;
 
#vista para reportes gerenciales /Ingresos por evento (Dinero)
CREATE OR REPLACE VIEW vw_IngresosPorEvento AS
SELECT E.IDEvento, E.Titulo AS NombreEvento, SUM(DO.Subtotal) AS IngresosTotales
FROM Evento E
INNER JOIN Boletos B ON E.IDEvento = B.IDEvento
INNER JOIN DetalleOrden DO ON B.IDBoleto = DO.IDBoleto
INNER JOIN Orden O ON DO.IDOrden = O.IDOrden
WHERE O.IDEstadoOrden = 2 #Si la orden está pagada (2=Pagado) 
GROUP BY E.IDEvento, E.Titulo;
SELECT * FROM vw_IngresosPorEvento;
 
#vista para reportes gerenciales /porcentaje de ocupacion Por Zona
CREATE OR REPLACE VIEW vw_TaquillaOcupacion AS
SELECT E.Titulo AS NombreEvento,z.NombreZona,
AC.CapacidadAsignada AS CapacidadTotal, zp.CupoDisponible, 
(AC.CapacidadAsignada-zp.CupoDisponible) AS CuposOcupados,
ROUND(((AC.CapacidadAsignada-zp.CupoDisponible)*100/(NULLIF(AC.CapacidadAsignada,0))),2) AS PorcentajeOcupacion
FROM Evento E 
INNER JOIN eventoxzonaprecio zp ON E.IDEvento=zp.IDEvento
INNER JOIN zonasrecinto z ON zp.IDZonasRecinto=z.IDZonasRecinto
INNER JOIN asignacioncapacidad AC ON zp.IDZonasRecinto=AC.IDZonasRecinto and E.IDRecinto=AC.IDRecinto
WHERE AC.CapacidadAsignada>0;
SELECT * FROM vw_TaquillaOcupacion;
 
#vista para reportes gerenciales /eventos mas vendidos
CREATE OR REPLACE VIEW vw_EventosMasVendidos AS
SELECT  E.IDEvento, E.Titulo AS NombreEvento, COUNT(B.IDBoleto) AS TotalBoletosVendidos
FROM Evento E
INNER JOIN Boletos B ON E.IDEvento = B.IDEvento
INNER JOIN DetalleOrden DO ON B.IDBoleto = DO.IDBoleto
INNER JOIN Orden O ON DO.IDOrden = O.IDOrden
WHERE O.IDEstadoOrden = 2 
GROUP BY E.IDEvento, E.Titulo;
SELECT * FROM vw_EventosMasVendidos LIMIT 5;
 
-- =====================================================================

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
 
-- =====================================================================

CREATE OR REPLACE VIEW vw_PuertaBoletos AS
WITH base AS (
    SELECT b.IDBoleto, b.CodigoAlfanumerico, b.IDBoletoTitular, b.IDEvento,
           b.`EsAcompañante` AS EsAcompanante, b.`NombreAcompañante` AS NombreAcompanante,
           b.`DNIAcompañante` AS DNIAcompanante, b.FechaCanje,
           e.Titulo, z.NombreZona, eb.NombreEstado,
           u.IDUsuario, CONCAT_WS(' ', u.PNombre, u.PApellido) AS NombreCliente, u.Correo,
           e.HoraIngreso, e.HoraFin,
           TIMESTAMP(e.Fecha, e.HoraIngreso) AS AperturaPuerta,
           TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY AS FinEvento,
           dv.IDDevoluciones  AS DevolucionPropia,
           dvt.IDDevoluciones AS DevolucionTitular
    FROM Boletos b
    JOIN DetalleOrden d       ON d.IDBoleto = b.IDBoleto
    JOIN Orden o              ON o.IDOrden = d.IDOrden
    JOIN Usuario u            ON u.IDUsuario = o.IDUsuario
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
       EsAcompanante, NombreAcompanante, DNIAcompanante,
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
 
-- 3. Resumen por evento: lista de eventos de hoy y contador de ingresados contra vendidos
CREATE OR REPLACE VIEW vw_ResumenPuerta AS
SELECT e.IDEvento, e.Titulo, e.Fecha, e.HoraIngreso, e.HoraInicio, e.HoraFin, e.Estado, r.NombreRecinto,
       DATE(TIMESTAMP(e.Fecha, e.HoraFin) + INTERVAL (e.HoraFin < e.HoraInicio) DAY) AS FechaFin,
       COUNT(CASE WHEN eb.NombreEstado IN ('Vendido', 'Canjeado') THEN d.IDDetalleOrden END) AS Vendidos,
       COUNT(CASE WHEN eb.NombreEstado = 'Canjeado' THEN d.IDDetalleOrden END) AS Ingresados
FROM Evento e
JOIN Recinto r            ON r.IDRecinto = e.IDRecinto
LEFT JOIN Boletos b       ON b.IDEvento = e.IDEvento
LEFT JOIN DetalleOrden d  ON d.IDBoleto = b.IDBoleto
LEFT JOIN EstadoBoleto eb ON eb.IDEstadoBoleto = b.IDEstadoBoleto
GROUP BY e.IDEvento, e.Titulo, e.Fecha, e.HoraIngreso, e.HoraInicio, e.HoraFin, e.Estado, r.NombreRecinto;
 

-- =====================================================================
-- dónde queda cada boleto de Sofía (Tickets, Historial o Devoluciones)
SELECT Seccion, Titulo, NombreZona, CodigoAlfanumerico, Estado, EstadoDevolucion, PuedeDevolver, PuedeCancelarDevolucion
  FROM vw_MisBoletos
 WHERE IDUsuario = 4
 ORDER BY Seccion, Fecha, IDBoleto;
 
-- situación de cada boleto del evento de prueba en la puerta
SELECT CodigoAlfanumerico, NombreCliente, NombreAcompanante, DNIAcompanante, Situacion
  FROM vw_PuertaBoletos
 WHERE Titulo = 'Prueba de Puerta'
 ORDER BY CodigoAlfanumerico;
 
-- eventos de hoy con su contador (lo que ve el portero en el selector)
SELECT IDEvento, Titulo, NombreRecinto, HoraIngreso, Vendidos, Ingresados
  FROM vw_ResumenPuerta
 WHERE Estado = 1 AND CURDATE() BETWEEN Fecha AND FechaFin;
 
-- quién dejó entrar a cada boleto canjeado
SELECT CodigoAlfanumerico, FechaCanje, IDValidador
  FROM Boletos
 WHERE FechaCanje IS NOT NULL;
 