USE Proyecto_basedeDatos;
-- Correccion para importe 
-- ALTER TABLE evento MODIFY TipoImporte CHAR(3) NOT NULL DEFAULT 'G15'; 
-- comando de arriba en caso que le salga que ya existe

ALTER TABLE evento ADD TipoImporte CHAR(3) NOT NULL DEFAULT 'G15';

-- Si no les da la factura del cliente hagan: 
UPDATE ConfiguracionSAR
SET CorrelativoActual = 13  
WHERE IDConfigSAR = 1;

-- O el numero de facturas que hayan  probado y esten fuera de la poblacion