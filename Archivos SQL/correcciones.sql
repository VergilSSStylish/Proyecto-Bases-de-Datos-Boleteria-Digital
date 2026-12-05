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

--Nueva Tabla
USE Proyecto_basedeDatos;

CREATE TABLE EventoxDescuento (
    IDEventoxDescuento INT AUTO_INCREMENT NOT NULL PRIMARY KEY,
    IDEvento INT NOT NULL,
    IDTipoDescuento INT NOT NULL,
    CONSTRAINT fk_EventoxDescuento_Evento
        FOREIGN KEY (IDEvento) REFERENCES Evento(IDEvento),
    CONSTRAINT fk_EventoxDescuento_TipoDescuento
        FOREIGN KEY (IDTipoDescuento) REFERENCES TipoDescuento(IDTipoDescuento),
    CONSTRAINT uq_Evento_TipoDescuento
        UNIQUE (IDEvento, IDTipoDescuento)
) ENGINE=InnoDB;