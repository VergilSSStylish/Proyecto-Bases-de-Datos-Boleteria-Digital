USE Proyecto_basedeDatos;
-- Correccion para importe 
ALTER TABLE evento ADD TipoImporte CHAR(3) NOT NULL DEFAULT 'G15';