-- ============================================================================
-- SISTEMA DE BOLETERÍA DIGITAL (CITYBOX)
-- Archivo 2: Población de Base de Datos (DML Unificado)
-- ============================================================================

USE Proyecto_basedeDatos;
SET NAMES utf8mb4;

/* -- OPCIONAL: Descomentar si desea vaciar los datos existentes antes de poblar
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE Devoluciones;
TRUNCATE TABLE DetalleFactura;
TRUNCATE TABLE Factura;
TRUNCATE TABLE DetallePago;
TRUNCATE TABLE Pago;
TRUNCATE TABLE DetalleOrden;
TRUNCATE TABLE Reserva;
TRUNCATE TABLE Boletos;
TRUNCATE TABLE Orden;
TRUNCATE TABLE Carrito;
TRUNCATE TABLE Tarjeta;
TRUNCATE TABLE EventoxDescuento;
TRUNCATE TABLE EventoxZonaPrecio;
TRUNCATE TABLE DetalleCategoria;
TRUNCATE TABLE AsignacionCapacidad;
TRUNCATE TABLE Evento;
TRUNCATE TABLE ConfiguracionSAR;
TRUNCATE TABLE Usuario;
TRUNCATE TABLE Sucursal;
TRUNCATE TABLE Recinto;
TRUNCATE TABLE Empresa;
TRUNCATE TABLE Direccion;
TRUNCATE TABLE TipoDescuento;
TRUNCATE TABLE Municipio;
TRUNCATE TABLE CompradorTaquilla;
TRUNCATE TABLE ConfiguracionEdades;
TRUNCATE TABLE TiposTarjetas;
TRUNCATE TABLE MetodoPago;
TRUNCATE TABLE EstadoOrden;
TRUNCATE TABLE EstadoBoleto;
TRUNCATE TABLE ZonasRecinto;
TRUNCATE TABLE CategoriaEventos;
TRUNCATE TABLE Departamentos;
TRUNCATE TABLE TipoUsuario;
SET FOREIGN_KEY_CHECKS = 1;
*/

-- ============================================================================
-- 1. CATÁLOGOS
-- ============================================================================

INSERT INTO TipoUsuario (Nombre, Descripcion) VALUES
    ('Administrador', 'Administra la plataforma y sus catálogos'),
    ('Taquilla', 'Gestiona ventas presenciales'),
    ('Validador', 'Valida boletos en los accesos'),
    ('Cliente', 'Compra y consulta boletos');

INSERT INTO CategoriaEventos (Nombre, Descripcion) VALUES
    ('Música', 'Conciertos y presentaciones musicales'),
    ('Teatro', 'Obras y presentaciones escénicas'),
    ('Deportes', 'Competencias deportivas'),
    ('Comedia', 'Espectáculos de humor'),
    ('Familiar', 'Actividades para toda la familia'),
    ('Cultura', 'Actividades culturales'),
    ('Danza', 'Presentaciones de danza'),
    ('Conferencia', 'Charlas y encuentros'),
    ('Gaming', 'Torneos de videojuegos');

INSERT INTO ZonasRecinto (NombreZona, Detalles, RutaImagen, Estado) VALUES
    ('VIP', 'Asientos preferenciales cercanos al escenario', '/img/zonas/vip.jpg', 1),
    ('Preferencial', 'Zona intermedia con buena visibilidad', '/img/zonas/preferencial.jpg', 1),
    ('General', 'Acceso general', '/img/zonas/general.jpg', 1);

INSERT INTO EstadoBoleto (NombreEstado) VALUES
    ('Disponible'),
    ('Vendido'),
    ('Canjeado'),
    ('Anulado'),
    ('Reservado');

INSERT INTO EstadoOrden (Nombre) VALUES
    ('Pendiente'),
    ('Pagado'),
    ('Cancelado'),
    ('Reembolsado');

INSERT INTO MetodoPago (Nombre, Descripcion) VALUES
    ('Efectivo', 'Pago en efectivo'),
    ('Tarjeta', 'Tarjeta de crédito o débito'),
    ('Transferencia', 'Transferencia bancaria');

INSERT INTO TiposTarjetas (NombreTipo, Descripcion) VALUES
    ('Visa', 'Tarjeta de prueba Visa'),
    ('Mastercard', 'Tarjeta de prueba Mastercard');

INSERT INTO ConfiguracionEdades (NombreRango, EdadMinima, EdadMaxima) VALUES
    ('Todo público', 0, NULL),
    ('Mayores de 12', 12, NULL),
    ('Mayores de 18', 18, NULL),
    ('Tercera Edad', 60, 79),
    ('Cuarta Edad', 80, NULL);

INSERT INTO TipoDescuento (Nombre, Descuento, IdConfiguracionEdades) VALUES
    ('Sin descuento', 0, 1),
    ('Estudiante', 10, 1),
    ('Adulto mayor - Tercera Edad', 25, 4),
    ('Adulto mayor - Cuarta Edad', 35, 5),
    ('Promoción especial', 5, 1);

-- ============================================================================
-- 2. DEPARTAMENTOS Y MUNICIPIOS (HONDURAS)
-- ============================================================================

INSERT INTO Departamentos (NombreDpt) VALUES
    ('Francisco Morazán'),
    ('Cortés'),
    ('Atlántida'),
    ('Comayagua'),
    ('Copán'),
    ('Choluteca'),
    ('Colón'),
    ('El Paraíso'),
    ('Gracias a Dios'),
    ('Intibucá'),
    ('Islas de la Bahía'),
    ('La Paz'),
    ('Lempira'),
    ('Ocotepeque'),
    ('Olancho'),
    ('Santa Bárbara'),
    ('Valle'),
    ('Yoro');

INSERT INTO Municipio (Nombre, IDDpto) VALUES
    ('Distrito Central', 1),
    ('Valle de Ángeles', 1),
    ('Santa Lucía', 1),
    ('Ojojona', 1),
    ('San Pedro Sula', 2),
    ('Choloma', 2),
    ('Puerto Cortés', 2),
    ('Omoa', 2),
    ('La Ceiba', 3),
    ('Tela', 3),
    ('Jutiapa', 3),
    ('Comayagua', 4),
    ('Siguatepeque', 4),
    ('Santa Cruz de Yojoa', 4),
    ('Santa Rosa de Copán', 5),
    ('Copán Ruinas', 5),
    ('La Unión', 5),
    ('Choluteca', 6),
    ('San Marcos de Colón', 6),
    ('Marcovia', 6),
    ('Trujillo', 7),
    ('Tocoa', 7),
    ('Sabá', 7),
    ('Yuscarán', 8),
    ('Danlí', 8),
    ('El Paraíso', 8),
    ('Puerto Lempira', 9),
    ('Brus Laguna', 9),
    ('Ahuas', 9),
    ('La Esperanza', 10),
    ('Intibucá', 10),
    ('Jesús de Otoro', 10),
    ('Roatán', 11),
    ('Utila', 11),
    ('Guanaja', 11),
    ('La Paz', 12),
    ('Marcala', 12),
    ('Santa Elena', 12),
    ('Gracias', 13),
    ('La Campa', 13),
    ('Erandique', 13),
    ('Ocotepeque', 14),
    ('Belén Gualcho', 14),
    ('San Marcos', 14),
    ('Juticalpa', 15),
    ('Catacamas', 15),
    ('Campamento', 15),
    ('Santa Bárbara', 16),
    ('Quimistán', 16),
    ('Las Vegas', 16),
    ('Nacaome', 17),
    ('San Lorenzo', 17),
    ('Amapala', 17),
    ('El Progreso', 18),
    ('Yoro', 18),
    ('Olanchito', 18);

-- ============================================================================
-- 3. DIRECCIONES, EMPRESA, RECINTOS Y SUCURSALES
-- ============================================================================

INSERT INTO Direccion (Colonia, Calle, Referencia, RutaImagen, IDMunicipio) VALUES
    ('Colonia Palmira', 'Avenida República', 'Frente a la plaza', NULL, 1),
    ('Colonia Kennedy', 'Boulevard Kennedy', 'Cerca del mercado', NULL, 1),
    ('Barrio Río de Piedras', 'Avenida Circunvalación', 'Frente al centro comercial', NULL, 5),
    ('Barrio La Isla', 'Avenida San Isidro', 'Cerca del muelle', NULL, 9),
    ('Barrio El Centro', 'Calle del comercio', 'Frente a la municipalidad', NULL, 12),
    ('Barrio El Calvario', 'Avenida Central', 'Cerca del parque central', NULL, 15),
    ('Barrio Morazán', 'Boulevard Suyapa', 'Complejo deportivo del Estadio Nacional', 'assets/recintos/chelatoucles.jpg', 1),
    ('Villa Olímpica', 'Boulevard Suyapa', 'Dentro de la Villa Olímpica', 'assets/recintos/chochi-sosa.jpg', 1),
    ('Sector Anillo Periférico', 'Anillo Periférico', 'Instalaciones del Colegio de Ingenieros', 'assets/recintos/coliseum1.jpg', 1),
    ('Villa Olímpica', 'Boulevard Suyapa', 'Dentro de la Villa Olímpica', NULL, 1),
    ('Sector Villa Olímpica', 'Salida a La Lima', 'Complejo Olímpico Metropolitano', 'assets/recintos/olimpico.jpg', 5),
    ('Barrio Guamilito', 'Tercera Calle', 'Zona central de la ciudad', NULL, 5),
    ('Sector Expocentro', 'Avenida Junior', 'Recinto ferial de San Pedro Sula', NULL, 5),
    ('Colonia Los Arcos', 'Boulevard del Sur', 'Junto al Hotel Copantl', NULL, 5),
    ('Sector Centro Cultural Sampedrano', 'Tercera Calle', 'Teatro del Círculo Teatral Sampedrano', 'assets/recintos/teatro1.png', 5),
    ('Barrio El Centro', 'Calle al Estadio', 'Estadio municipal de Puerto Cortés', NULL, 7),
    ('Barrio El Estadio', 'Calle al Estadio', 'Conocido como Estadio Ceibeño', NULL, 9),
    ('Barrio Arriba', 'Calle al Estadio', 'Estadio municipal de Comayagua', NULL, 12),
    ('Barrio El Estadio', 'Calle principal', 'Estadio municipal de Juticalpa', NULL, 45),
    ('Barrio El Estadio', 'Calle principal', 'Estadio municipal de Choluteca', NULL, 18),
    ('Barrio El Centro', 'Calle principal', 'Estadio municipal de La Paz', NULL, 36),
    ('Barrio El Centro', 'Calle principal', 'Sede del grupo Teatro La Fragua', NULL, 54),
    ('Colonia Lomas del Guijarro', 'Boulevard Juan Pablo II', 'Centro comercial, segundo nivel', NULL, 1),
    ('Barrio Los Andes', '3 Avenida', 'Frente al parque central', NULL, 5);

INSERT INTO Empresa (Nombre, RazonSocial, RTNEmpresa, IDDireccion, Telefono_Empresa, Correo_Empresa) VALUES
    ('Eventos Honduras', 'Eventos Honduras S. de R.L.', '08011999123456', 1, '22340001', 'contacto@eventoshonduras.test');

INSERT INTO Recinto (IDDireccion, NombreRecinto, CapacidadTotal, Estado) VALUES
    (2, 'Arena Central', 5000, 1),
    (3, 'Centro de Eventos del Norte', 3500, 1),
    (4, 'Anfiteatro del Caribe', 2200, 1),
    (5, 'Polideportivo Comayagua', 4000, 1),
    (6, 'Teatro Copán', 900, 1),
    (7, 'Estadio Nacional Chelato Uclés', 36000, 1),
    (8, 'Estadio Chochi Sosa', 12000, 1),
    (9, 'Coliseum Nacional de Ingenieros', 8000, 1),
    (10, 'Gimnasio Nacional Rubén Callejas Valentine', 6000, 1),
    (11, 'Estadio Olímpico Metropolitano', 37325, 1),
    (12, 'Estadio General Francisco Morazán', 18000, 1),
    (13, 'Expocentro', 5000, 1),
    (14, 'Centro de Convenciones Copantl', 3000, 1),
    (15, 'Teatro José Francisco Saybe', 600, 1),
    (16, 'Estadio Excélsior', 7910, 1),
    (17, 'Estadio Nilmo Edwards', 15000, 1),
    (18, 'Estadio Carlos Miranda', 10000, 1),
    (19, 'Estadio Juan Ramón Brevé Vargas', 20000, 1),
    (20, 'Estadio Emilio Williams Agasse', 8000, 1),
    (21, 'Estadio Roberto Suazo Córdoba', 8000, 1),
    (22, 'Teatro La Fragua', 350, 1);

INSERT INTO Sucursal (Nombre, IDDireccion, Telefono, HoraApertura, HoraCierre, IDRecinto, Activo) VALUES
    ('Taquilla Arena Central', 2, '22301010', '09:00:00', '22:00:00', 1, 1),
    ('CityBox Tegucigalpa Centro', 23, '22302020', '10:00:00', '20:00:00', NULL, 1),
    ('CityBox San Pedro Sula', 24, '25503030', '10:00:00', '20:00:00', NULL, 1);

-- ============================================================================
-- 4. USUARIOS, TARJETAS Y COMPRADORES DE TAQUILLA
-- ============================================================================

INSERT INTO Usuario (PNombre, SNombre, PApellido, SApellido, Telefono, Correo, FechaNac, Genero, RTN, FechaReg, PasswordEncriptado, IDTipoUsuario, IDSucursal) VALUES
    ('Ana', NULL, 'López', 'Hernández', '999100001', 'analopez123@gmail.com', '1992-02-15', 'F', NULL, '2025-12-01', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 1, NULL),
    ('Carlos', NULL, 'Méndez', 'García', '999100002', 'carlosmendez12@gmail.com', '1993-03-15', 'M', NULL, '2025-12-02', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 2, 1),
    ('María', NULL, 'Pineda', 'Hernández', '999100003', 'mariapineda1@gmail.com', '1994-04-15', 'F', NULL, '2025-12-03', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 3, NULL),
    ('Sofía', NULL, 'Reyes', 'García', '999100004', 'sofia1456@gmail.com', '1995-05-15', 'M', NULL, '2025-12-04', '$2b$10$gm3n/NArxwQXf11JtPVbxe1mDFZCE9a3LGKXqgin3EvspJlXyoSHu', 4, NULL),
    ('Daniel', NULL, 'Castillo', 'Hernández', '999100005', 'danielcastilo01@gmail.com', '1996-06-15', 'F', NULL, '2025-12-05', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Valeria', NULL, 'Flores', 'García', '999100006', 'valeria6@gamil.com', '1997-07-15', 'M', NULL, '2025-12-06', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('José', NULL, 'Mejía', 'Hernández', '999100007', 'jose7@gmail.com', '1998-08-15', 'F', NULL, '2025-12-07', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Camila', NULL, 'Cruz', 'García', '999100008', 'camila8@gmail.com', '1999-09-15', 'M', NULL, '2025-12-08', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Andrés', NULL, 'Rivera', 'Hernández', '999100009', 'andres9@gmail.com', '1991-01-15', 'F', NULL, '2025-12-09', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Lucía', NULL, 'Paz', 'García', '999100010', 'lucia10@gmail.com', '1992-02-15', 'M', NULL, '2025-12-10', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Mateo', NULL, 'Molina', 'Hernández', '999100011', 'mateo11@egmail.com', '1993-03-15', 'F', NULL, '2025-12-11', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Isabella', NULL, 'Vargas', 'García', '999100012', 'isa12@gmail.com', '1994-04-15', 'M', NULL, '2025-12-12', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('David', NULL, 'Díaz', 'Hernández', '999100013', 'david13@gmail.com', '1995-05-15', 'F', NULL, '2025-12-13', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Gabriela', NULL, 'Ramos', 'García', '999100014', 'gabriela14@gmail.com', '1996-06-15', 'M', NULL, '2025-12-14', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Samuel', NULL, 'Aguilar', 'Hernández', '999100015', 'samuel15@gmail.com', '1997-07-15', 'F', NULL, '2025-12-15', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Emilio', NULL, 'Navarro', 'Sánchez', '999100016', 'emilionavarro@gmail.com', '1998-08-15', 'M', NULL, '2025-12-16', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Daniela', NULL, 'Ortiz', 'Mendoza', '999100017', 'danielaortiz@gmail.com', '1999-09-15', 'F', NULL, '2025-12-17', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Ricardo', NULL, 'Santos', 'López', '999100018', 'ricardosantos@gmail.com', '1991-01-15', 'M', NULL, '2025-12-18', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Fernanda', NULL, 'Castro', 'Flores', '999100019', 'fernandacastro@gmail.com', '1992-02-15', 'F', NULL, '2025-12-19', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL),
    ('Alejandro', NULL, 'Rojas', 'Martínez', '999100020', 'alejandrorojas@gmail.com', '1993-03-15', 'M', NULL, '2025-12-20', '$2b$10$8cKvl3ZeChTsQlF1eD5ifODRAg7lkqdZBd0obaJrDZl8wcWqczUxi', 4, NULL);

INSERT INTO Tarjeta (PAN, NombreTitular, CVV, FechaExp, IDTiposTarjetas, IDUsuario) VALUES
    ('4111111111110001', 'SOFIA REYES GARCIA', '000', '2030-12-31', 1, 4),
    ('4111111111110002', 'DANIEL CASTILLO HERNANDEZ', '000', '2030-12-31', 1, 5),
    ('4111111111110003', 'VALERIA FLORES GARCIA', '000', '2030-12-31', 1, 6),
    ('4111111111110004', 'JOSE MEJIA HERNANDEZ', '000', '2030-12-31', 1, 7),
    ('4111111111110005', 'CAMILA CRUZ GARCIA', '000', '2030-12-31', 1, 8),
    ('4111111111110006', 'ANDRES RIVERA HERNANDEZ', '000', '2030-12-31', 1, 9),
    ('4111111111110007', 'LUCIA PAZ GARCIA', '000', '2030-12-31', 1, 10),
    ('4111111111110008', 'MATEO MOLINA HERNANDEZ', '000', '2030-12-31', 1, 11),
    ('4111111111110009', 'ISABELLA VARGAS GARCIA', '000', '2030-12-31', 1, 12),
    ('4111111111110010', 'DAVID DIAZ HERNANDEZ', '000', '2030-12-31', 1, 13),
    ('4111111111110011', 'GABRIELA RAMOS GARCIA', '000', '2030-12-31', 1, 14),
    ('4111111111110012', 'SAMUEL AGUILAR HERNANDEZ', '000', '2030-12-31', 1, 15),
    ('4111111111110013', 'EMILIO NAVARRO SANCHEZ', '000', '2030-12-31', 1, 16),
    ('4111111111110014', 'DANIELA ORTIZ MENDOZA', '000', '2030-12-31', 1, 17),
    ('4111111111110015', 'RICARDO SANTOS LOPEZ', '000', '2030-12-31', 1, 18),
    ('4111111111110016', 'FERNANDA CASTRO FLORES', '000', '2030-12-31', 1, 19),
    ('4111111111110017', 'ALEJANDRO ROJAS MARTINEZ', '000', '2030-12-31', 1, 20);

INSERT INTO CompradorTaquilla (DNI, Nombre, Telefono, Correo) VALUES
    ('0801199033333', 'Pedro Martínez', '+50499887766', 'pedro.martinez@ejemplo.test');

-- ============================================================================
-- 5. AFOROS, EVENTOS, CATEGORÍAS, ZONAS Y DESCUENTOS
-- ============================================================================

INSERT INTO AsignacionCapacidad (CapacidadAsignada, IDRecinto, IDZonasRecinto) VALUES
    (500, 1, 1), (1500, 1, 2), (3000, 1, 3),
    (350, 2, 1), (1050, 2, 2), (2100, 2, 3),
    (220, 3, 1), (660, 3, 2), (1320, 3, 3),
    (400, 4, 1), (1200, 4, 2), (2400, 4, 3),
    (90, 5, 1), (270, 5, 2), (540, 5, 3),
    (3600, 6, 1), (10800, 6, 2), (21600, 6, 3),
    (1200, 7, 1), (3600, 7, 2), (7200, 7, 3),
    (800, 8, 1), (2400, 8, 2), (4800, 8, 3),
    (600, 9, 1), (1800, 9, 2), (3600, 9, 3),
    (3732, 10, 1), (11198, 10, 2), (22395, 10, 3),
    (1800, 11, 1), (5400, 11, 2), (10800, 11, 3),
    (500, 12, 1), (1500, 12, 2), (3000, 12, 3),
    (300, 13, 1), (900, 13, 2), (1800, 13, 3),
    (60, 14, 1), (180, 14, 2), (360, 14, 3),
    (791, 15, 1), (2373, 15, 2), (4746, 15, 3),
    (1500, 16, 1), (4500, 16, 2), (9000, 16, 3),
    (1000, 17, 1), (3000, 17, 2), (6000, 17, 3),
    (2000, 18, 1), (6000, 18, 2), (12000, 18, 3),
    (800, 19, 1), (2400, 19, 2), (4800, 19, 3),
    (800, 20, 1), (2400, 20, 2), (4800, 20, 3),
    (35, 21, 1), (105, 21, 2), (210, 21, 3);

INSERT INTO Evento (Titulo, Descripcion, RestriccionXEdad, Estado, Fecha, HoraInicio, HoraFin, HoraIngreso, IDRecinto, codVestimenta, RutaImagen, PermiteAcompanante, MaxAcompanantes, TipoImporte) VALUES
    ('Metallica en Concierto', 'Los reyes del heavy metal con un repaso por sus himnos más grandes.', 'Mayores de 15 años', 1, '2027-05-20', '18:00:00', '22:00:00', '16:00:00', 7, NULL, 'assets/metallica_poster.jpg', 1, 2, 'G15'),
    ('Iron Maiden en Concierto', 'Heavy metal clásico con una de las producciones más épicas del género.', 'Mayores de 15 años', 1, '2027-05-01', '18:00:00', '22:00:00', '16:00:00', 10, NULL, 'assets/iron_miden_poster.jpg', 0, 0, 'G15'),
    ('Linkin Park en Concierto', 'Rock alternativo y nu metal con los éxitos que marcaron una generación.', 'Mayores de 15 años', 1, '2027-05-01', '20:00:00', '23:00:00', '18:00:00', 6, NULL, 'assets/evento24linkinpark.jpg', 0, NULL, 'G15'),
    ('Campeonato de Baloncesto', 'Jornada deportiva regional', 'Todo público', 1, '2027-01-09', '18:00:00', '22:00:00', '16:00:00', 9, NULL, 'assets/evento5.png', 0, 0, 'G15'),
    ('Danza de Honduras', 'Presentación de danza tradicional', 'Todo público', 1, '2027-01-23', '18:00:00', '22:00:00', '16:00:00', 14, NULL, 'assets/danzahonduras.jpg', 0, 0, 'G15'),
    ('Encuentro Cultural', 'Muestra de arte y cultura', 'Todo público', 1, '2027-01-30', '18:00:00', '22:00:00', '16:00:00', 21, NULL, 'assets/culturahonduras.jpg', 0, 0, 'G15'),
    ('Neonverse: Gaming Experience', 'Festival Tecnológico, torneos de videojuegos.', 'Mayores de 18', 1, '2027-02-06', '18:00:00', '22:00:00', '16:00:00', 8, NULL, 'assets/eventogaming.jpg', 0, 0, 'G15'),
    ('Charlas de Innovación', 'Conferencias y tecnología', 'Todo público', 1, '2027-03-06', '18:00:00', '22:00:00', '16:00:00', 13, NULL, 'assets/conferencia.jpg', 0, 0, 'G15'),
    ('Noche de Rock', 'Noche inolvidable llena de energía y adrenalina.', 'Todo público', 1, '2026-10-10', '20:00:00', '23:59:00', '00:00:00', 7, NULL, 'assets/poster prueba.jpg', 1, 2, 'G15'),
    ('Juan Luis Guerra', 'Noche inolvidable llena de música y romanticismo.', 'Todo público', 1, '2026-12-20', '00:00:00', '23:59:00', '00:00:00', 8, NULL, 'assets/evento10conciertojuanluisguerra.png', 1, 2, 'G15'),
    ('Queen: We Will Rock You', 'Tributo musical a los grandes éxitos de Queen.', 'Mayores de 15 años', 1, '2027-01-09', '19:00:00', '22:00:00', '17:00:00', 8, NULL, 'assets/evento1Queen.jpg', 0, NULL, 'G15'),
    ('Barney: Un Día de Diversión', 'Espectáculo infantil con música, baile y actividades para toda la familia.', 'Todo público', 1, '2027-01-10', '15:00:00', '17:00:00', '14:00:00', 12, NULL, 'assets/evento2Barney.webp', 0, NULL, 'G15'),
    ('Torneo de Pádel', 'Competencia deportiva de pádel con participación de jugadores locales.', 'Mayores de 12 años', 1, '2027-01-16', '09:00:00', '18:00:00', '08:00:00', 9, NULL, 'assets/evento3torneopadel.jpg', 0, NULL, 'G15'),
    ('Capital Run Fest', 'Jornada deportiva de carrera recreativa para diferentes categorías.', 'Todo público', 1, '2027-01-17', '06:00:00', '11:00:00', '05:00:00', 6, NULL, 'assets/evento4marathon.jpg', 0, NULL, 'G15'),
    ('Clásico de Fútbol: Proyección Especial', 'Proyección en pantalla gigante de un encuentro clásico de fútbol.', 'Todo público', 1, '2027-01-23', '17:00:00', '20:00:00', '16:00:00', 11, NULL, 'assets/evento5clasicodefutbolproyeccion.jpg', 0, NULL, 'G15'),
    ('Pinocho: La Obra', 'Presentación teatral familiar inspirada en la historia de Pinocho.', 'Todo público', 1, '2027-01-24', '16:00:00', '18:00:00', '15:00:00', 14, NULL, 'assets/evento6obrafamiliarPinocho.jpg', 0, NULL, 'G15'),
    ('Show de Ballet', 'Presentación artística de ballet con coreografías clásicas y contemporáneas.', 'Todo público', 1, '2027-01-30', '19:00:00', '21:00:00', '18:00:00', 14, NULL, 'assets/evento7showdeballet.jpg', 0, NULL, 'G15'),
    ('Franco Escamilla: Por la Anécdota', 'Show de comedia en vivo con rutinas y anécdotas del comediante.', 'Mayores de 18 años', 1, '2027-02-14', '20:00:00', '22:00:00', '19:00:00', 8, NULL, 'assets/evento11showcomediafrancoescamilla.png', 0, NULL, 'G15'),
    ('Lucho Mellera: Show de Comedia', 'Presentación de stand-up con historias y situaciones cotidianas.', 'Mayores de 16 años', 1, '2027-02-20', '19:00:00', '21:00:00', '18:00:00', 14, NULL, 'assets/evento12showcomedialuchomellera.jpg', 0, NULL, 'G15'),
    ('Rauw Alejandro en Concierto', 'Concierto de música urbana con espectáculo de luces y puesta en escena.', 'Mayores de 18 años', 1, '2027-02-21', '20:00:00', '23:00:00', '18:00:00', 6, NULL, 'assets/evento13conciertorauwalejandro.webp', 0, NULL, 'G15'),
    ('El Cascanueces', 'Presentación de ballet basada en la obra clásica El Cascanueces.', 'Todo público', 1, '2027-02-27', '18:00:00', '20:30:00', '17:00:00', 14, NULL, 'assets/evento14elcascanueces.png', 0, NULL, 'G15'),
    ('Daddy Yankee en Concierto', 'Espectáculo musical con éxitos del reguetón y música urbana.', 'Mayores de 18 años', 1, '2027-03-06', '20:00:00', '23:00:00', '18:00:00', 10, NULL, 'assets/evento15conciertodaddyyankee.png', 0, NULL, 'G15'),
    ('Bad Bunny: DeBí TiRAR MáS FOToS', 'Concierto temático de música urbana con producción audiovisual.', 'Mayores de 18 años', 1, '2027-03-07', '20:00:00', '23:00:00', '18:00:00', 6, NULL, 'assets/evento16conciertobadbunny.webp', 0, NULL, 'G15'),
    ('Fiesta Neón', 'Evento recreativo nocturno con música, iluminación y ambiente fluorescente.', 'Mayores de 16 años', 1, '2027-03-13', '19:00:00', '23:00:00', '18:00:00', 12, NULL, 'assets/evento17fiestaneon.png', 0, NULL, 'G15'),
    ('Conferencia con Ismael Cala', 'Encuentro de desarrollo personal y comunicación con Ismael Cala.', 'Mayores de 15 años', 1, '2027-03-14', '17:00:00', '19:00:00', '16:00:00', 13, NULL, 'assets/evento18conferenciaismaelcala.png', 0, NULL, 'G15'),
    ('Conferencia con Daniel Habif', 'Conferencia motivacional sobre crecimiento personal y superación.', 'Mayores de 15 años', 1, '2027-03-20', '18:00:00', '20:00:00', '17:00:00', 8, NULL, 'assets/evento19conferenciadanielhabif.png', 0, NULL, 'G15'),
    ('Fuerza Regida: Stadium Tour', 'Concierto en vivo de música regional mexicana y repertorio del grupo.', 'Mayores de 18 años', 1, '2027-03-27', '20:00:00', '23:00:00', '18:00:00', 7, NULL, 'assets/evento20conciertofuerzaregida.webp', 0, NULL, 'G15');

INSERT INTO DetalleCategoria (IDCategoriaEventos, IDEvento) VALUES
    (1, 1), (1, 2), (1, 3), (3, 4), (7, 5), (6, 6), (9, 7), (6, 5), (8, 8),
    (1, 11), (5, 12), (3, 13), (3, 14), (3, 15), (2, 16), (5, 16), (7, 17),
    (4, 18), (4, 19), (1, 20), (7, 21), (1, 22), (1, 23), (1, 24), (8, 25),
    (8, 26), (1, 27), (5, 9), (5, 10);

INSERT INTO EventoxZonaPrecio (IDEvento, IDZonasRecinto, Precio, CupoDisponible) VALUES
    (1, 1, 1200.00, 1196), (1, 2, 750.00, 3599), (1, 3, 350.00, 7200),
    (2, 1, 1200.00, 3731), (2, 2, 750.00, 11197), (2, 3, 350.00, 22395),
    (3, 1, 1200.00, 3598), (3, 2, 750.00, 10798), (3, 3, 350.00, 21600),
    (4, 1, 1200.00, 600), (4, 2, 750.00, 1800), (4, 3, 350.00, 3599),
    (5, 1, 1200.00, 60), (5, 2, 750.00, 180), (5, 3, 350.00, 360),
    (6, 1, 1200.00, 35), (6, 2, 750.00, 105), (6, 3, 350.00, 210),
    (7, 1, 1200.00, 800), (7, 2, 750.00, 2400), (7, 3, 350.00, 4800),
    (8, 1, 1200.00, 300), (8, 2, 750.00, 900), (8, 3, 350.00, 1800),
    (9, 1, 1200.00, 1193), (9, 2, 750.00, 3600), (9, 3, 350.00, 7200),
    (10, 1, 1500.00, 50), (10, 2, 800.00, 100), (10, 3, 400.00, 200),
    (11, 1, 900.00, 800), (11, 2, 600.00, 2400), (11, 3, 350.00, 4800),
    (12, 1, 500.00, 500), (12, 2, 350.00, 1500), (12, 3, 200.00, 3000),
    (13, 1, 300.00, 600), (13, 2, 200.00, 1800), (13, 3, 100.00, 3600),
    (14, 1, 700.00, 3600), (14, 2, 500.00, 10800), (14, 3, 350.00, 21600),
    (15, 1, 400.00, 1800), (15, 2, 250.00, 5400), (15, 3, 150.00, 10800),
    (16, 1, 400.00, 60), (16, 2, 280.00, 180), (16, 3, 180.00, 360),
    (17, 1, 800.00, 60), (17, 2, 550.00, 179), (17, 3, 300.00, 360),
    (18, 1, 1500.00, 800), (18, 2, 950.00, 2400), (18, 3, 550.00, 4799),
    (19, 1, 1000.00, 60), (19, 2, 700.00, 180), (19, 3, 400.00, 360),
    (20, 1, 3500.00, 3600), (20, 2, 2200.00, 10798), (20, 3, 1200.00, 21600),
    (21, 1, 900.00, 60), (21, 2, 600.00, 180), (21, 3, 350.00, 360),
    (22, 1, 4000.00, 3732), (22, 2, 2500.00, 11198), (22, 3, 1400.00, 22393),
    (23, 1, 4500.00, 3596), (23, 2, 2800.00, 10800), (23, 3, 1500.00, 21600),
    (24, 1, 700.00, 499), (24, 2, 500.00, 1500), (24, 3, 300.00, 3000),
    (25, 1, 1500.00, 300), (25, 2, 1000.00, 900), (25, 3, 600.00, 1800),
    (26, 1, 1800.00, 800), (26, 2, 1200.00, 2400), (26, 3, 700.00, 4800),
    (27, 1, 3000.00, 1200), (27, 2, 1900.00, 3598), (27, 3, 1000.00, 7200);

INSERT INTO EventoxDescuento (IDEvento, IDTipoDescuento) VALUES
    (1, 1), (1, 3), (1, 4), (1, 5),
    (2, 1), (2, 3), (2, 4), (2, 5),
    (3, 1), (3, 3), (3, 4), (3, 5),
    (4, 1), (4, 2), (4, 3), (4, 4),
    (5, 1), (5, 2), (5, 3), (5, 4),
    (6, 1), (6, 2), (6, 3), (6, 4),
    (7, 1), (7, 2), (7, 3), (7, 4),
    (8, 1), (8, 2), (8, 3), (8, 4),
    (9, 1), (9, 2), (9, 3), (9, 4),
    (10, 1), (10, 2), (10, 3), (10, 4),
    (11, 1), (11, 3), (11, 4), (11, 5),
    (12, 1), (12, 2), (12, 3), (12, 4),
    (13, 1), (13, 2), (13, 3), (13, 4),
    (14, 1), (14, 2), (14, 3), (14, 4),
    (15, 1), (15, 2), (15, 3), (15, 4),
    (16, 1), (16, 2), (16, 3), (16, 4),
    (17, 1), (17, 2), (17, 3), (17, 4),
    (18, 1), (18, 3), (18, 4), (18, 5),
    (19, 1), (19, 3), (19, 4), (19, 5),
    (20, 1), (20, 3), (20, 4), (20, 5),
    (21, 1), (21, 2), (21, 3), (21, 4),
    (22, 1), (22, 3), (22, 4), (22, 5),
    (23, 1), (23, 3), (23, 4), (23, 5),
    (24, 1), (24, 3), (24, 4), (24, 5),
    (25, 1), (25, 2), (25, 3), (25, 4),
    (26, 1), (26, 2), (26, 3), (26, 4),
    (27, 1), (27, 3), (27, 4), (27, 5);

-- ============================================================================
-- 6. CONFIGURACIÓN SAR
-- ============================================================================

INSERT INTO ConfiguracionSAR (IDMunicipio, IDEmpresa, CAI, TipoDocumento, CodigoDocumento, PuntoEmision, RangoInicial, RangoFinal, CorrelativoActual, FechaLimiteEmision, FechaAutorizacion, Activo, IDSucursal) VALUES
    (1, 1, 'CAI-2026-0000000000000000000000000000', 'Factura', '01', '001', 1, 99999999999999, 16, '2027-12-31', '2026-01-15', 1, NULL),
    (1, 1, 'CAI-2026-0000000000000000000000000002', 'Factura', '01', '002', 1, 99999999, 2, '2027-12-31', '2026-12-01', 1, 1),
    (1, 1, 'CAI-2026-0000000000000000000000000003', 'Factura', '01', '003', 1, 99999999, 1, '2027-12-31', '2026-12-01', 1, 2),
    (5, 1, 'CAI-2026-0000000000000000000000000004', 'Factura', '01', '004', 1, 99999999, 1, '2027-12-31', '2026-12-01', 1, 3);

-- ============================================================================
-- 7. FLUJO TRANSACCIONAL: CARRITOS, ÓRDENES, BOLETOS, PAGOS, FACTURAS Y DEVOLUCIONES
-- ============================================================================

INSERT INTO Carrito (IDUsuario, FechaCreacion) VALUES
    (4, '2026-11-02 11:50:00'),
    (5, '2026-11-05 11:50:00'),
    (7, '2026-11-10 11:50:00'),
    (4, '2026-11-12 11:50:00'),
    (9, '2026-11-15 11:50:00'),
    (4, '2026-11-18 11:50:00'),
    (4, '2026-12-04 19:50:00'),
    (5, '2026-11-20 10:00:00'),
    (10, '2026-11-21 10:50:00'),
    (8, '2026-11-25 14:50:00'),
    (11, '2026-11-28 16:50:00'),
    (4, '2026-11-30 20:50:00'),
    (6, '2026-11-30 20:50:00'),
    (2, '2026-12-05 20:50:00'),
    (12, '2026-12-01 17:40:00'),
    (13, '2026-12-02 12:20:00'),
    (14, '2026-12-03 15:10:00'),
    (15, '2026-12-04 18:00:00');

INSERT INTO Orden (IDUsuario, FechaCompra, IDEstadoOrden, IDCarrito, IDComprador, IDSucursal) VALUES
    (4, '2026-11-02 12:00:00', 2, 1, NULL, NULL),
    (5, '2026-11-05 12:00:00', 2, 2, NULL, NULL),
    (7, '2026-11-10 12:00:00', 2, 3, NULL, NULL),
    (4, '2026-11-12 12:00:00', 2, 4, NULL, NULL),
    (9, '2026-11-15 12:00:00', 2, 5, NULL, NULL),
    (4, '2026-11-18 12:00:00', 2, 6, NULL, NULL),
    (4, '2026-12-04 20:00:00', 1, 7, NULL, NULL),
    (5, '2026-11-20 10:10:00', 3, 8, NULL, NULL),
    (10, '2026-11-21 11:00:00', 2, 9, NULL, NULL),
    (8, '2026-11-25 15:00:00', 2, 10, NULL, NULL),
    (11, '2026-11-28 17:00:00', 2, 11, NULL, NULL),
    (4, '2026-11-30 21:00:00', 2, 12, NULL, NULL),
    (6, '2026-11-30 21:00:00', 2, 13, NULL, NULL),
    (2, '2026-12-05 21:00:00', 2, 14, 1, 1),
    (12, '2026-12-01 17:50:00', 2, 15, NULL, NULL),
    (13, '2026-12-02 12:30:00', 2, 16, NULL, NULL),
    (14, '2026-12-03 15:20:00', 2, 17, NULL, NULL),
    (15, '2026-12-04 18:10:00', 2, 18, NULL, NULL);

INSERT INTO Boletos (CodigoAlfanumerico, `EsAcompañante`, `NombreAcompañante`, `DNIAcompañante`, IDZonaPrecio, IDEstadoBoleto, IDBoletoTitular, IDEvento, FechaCanje, IDValidador) VALUES
    ('EV01TK001', 0, NULL, NULL, 1, 2, NULL, 1, NULL, NULL),
    ('EV01TK002', 1, 'María López', '0801199912345', 1, 2, 1, 1, NULL, NULL),
    ('EV01TK003', 0, NULL, NULL, 2, 2, NULL, 1, NULL, NULL),
    ('EV01TK004', 0, NULL, NULL, 3, 4, NULL, 1, NULL, NULL),
    ('EV02TK005', 0, NULL, NULL, 4, 2, NULL, 2, NULL, NULL),
    ('EV02TK006', 0, NULL, NULL, 5, 2, NULL, 2, NULL, NULL),
    ('EV22TK007', 0, NULL, NULL, 66, 2, NULL, 22, NULL, NULL),
    ('EV22TK008', 0, NULL, NULL, 66, 2, NULL, 22, NULL, NULL),
    ('EV04TK009', 0, NULL, NULL, 12, 2, NULL, 4, NULL, NULL),
    ('EV20TK010', 0, NULL, NULL, 59, 2, NULL, 20, NULL, NULL),
    ('EV20TK011', 0, NULL, NULL, 59, 2, NULL, 20, NULL, NULL),
    ('EV03TK012', 0, NULL, NULL, 8, 2, NULL, 3, NULL, NULL),
    ('EV03TK013', 0, NULL, NULL, 8, 2, NULL, 3, NULL, NULL),
    ('EV24TK014', 0, NULL, NULL, 70, 5, NULL, 24, NULL, NULL),
    ('EV25TK015', 0, NULL, NULL, 75, 1, NULL, 25, NULL, NULL),
    ('EV17TK016', 0, NULL, NULL, 50, 2, NULL, 17, NULL, NULL),
    ('EV23TK017', 0, NULL, NULL, 67, 2, NULL, 23, NULL, NULL),
    ('EV23TK018', 0, NULL, NULL, 67, 2, NULL, 23, NULL, NULL),
    ('EV18TK019', 0, NULL, NULL, 54, 2, NULL, 18, NULL, NULL),
    ('EV09TK020', 0, NULL, NULL, 25, 2, NULL, 9, NULL, NULL),
    ('EV09TK021', 1, 'Ana Reyes', '0801200011111', 25, 2, 20, 9, NULL, NULL),
    ('EV09TK022', 0, NULL, NULL, 25, 3, NULL, 9, '2026-11-30 20:30:00', 3),
    ('EV09TK023', 0, NULL, NULL, 25, 2, NULL, 9, NULL, NULL),
    ('EV09TK024', 1, 'Carlos Flores', '0801199922222', 25, 2, 23, 9, NULL, NULL),
    ('EV09TK025', 0, NULL, NULL, 25, 2, NULL, 9, NULL, NULL),
    ('EV09TK026', 1, 'Laura Martínez', '0801199544444', 25, 2, 25, 9, NULL, NULL),
    ('EV23TK027', 0, NULL, NULL, 67, 2, NULL, 23, NULL, NULL),
    ('EV23TK028', 0, NULL, NULL, 67, 2, NULL, 23, NULL, NULL),
    ('EV01TK029', 0, NULL, NULL, 1, 2, NULL, 1, NULL, NULL),
    ('EV01TK030', 0, NULL, NULL, 1, 2, NULL, 1, NULL, NULL),
    ('EV27TK031', 0, NULL, NULL, 80, 2, NULL, 27, NULL, NULL),
    ('EV27TK032', 0, NULL, NULL, 80, 2, NULL, 27, NULL, NULL),
    ('EV03TK033', 0, NULL, NULL, 7, 2, NULL, 3, NULL, NULL),
    ('EV03TK034', 0, NULL, NULL, 7, 2, NULL, 3, NULL, NULL);

INSERT INTO Reserva (FechaReserva, FechaExpiracion, Estado, IDCarrito, IDBoleto) VALUES
    ('2026-11-02 11:55:00', '2026-11-04 12:00:00', 1, 1, 1),
    ('2026-11-02 11:55:00', '2026-11-04 12:00:00', 1, 1, 2),
    ('2026-11-02 11:55:00', '2026-11-04 12:00:00', 1, 1, 3),
    ('2026-11-02 11:55:00', '2026-11-04 12:00:00', 1, 1, 4),
    ('2026-11-05 11:55:00', '2026-11-07 12:00:00', 1, 2, 5),
    ('2026-11-05 11:55:00', '2026-11-07 12:00:00', 1, 2, 6),
    ('2026-11-10 11:55:00', '2026-11-12 12:00:00', 1, 3, 7),
    ('2026-11-10 11:55:00', '2026-11-12 12:00:00', 1, 3, 8),
    ('2026-11-12 11:55:00', '2026-11-14 12:00:00', 1, 4, 9),
    ('2026-11-15 11:55:00', '2026-11-17 12:00:00', 1, 5, 10),
    ('2026-11-15 11:55:00', '2026-11-17 12:00:00', 1, 5, 11),
    ('2026-11-18 11:55:00', '2026-11-20 12:00:00', 1, 6, 12),
    ('2026-11-18 11:55:00', '2026-11-20 12:00:00', 1, 6, 13),
    ('2026-12-04 19:55:00', '2026-12-06 20:00:00', 1, 7, 14),
    ('2026-11-20 10:05:00', '2026-11-22 10:10:00', 0, 8, 15),
    ('2026-11-21 10:55:00', '2026-11-23 11:00:00', 1, 9, 16),
    ('2026-11-25 14:55:00', '2026-11-27 15:00:00', 1, 10, 17),
    ('2026-11-25 14:55:00', '2026-11-27 15:00:00', 1, 10, 18),
    ('2026-11-28 16:55:00', '2026-11-30 17:00:00', 1, 11, 19),
    ('2026-11-30 20:55:00', '2026-12-02 21:00:00', 1, 12, 20),
    ('2026-11-30 20:55:00', '2026-12-02 21:00:00', 1, 12, 21),
    ('2026-11-30 20:55:00', '2026-12-02 21:00:00', 1, 12, 22),
    ('2026-11-30 20:55:00', '2026-12-02 21:00:00', 1, 13, 23),
    ('2026-11-30 20:55:00', '2026-12-02 21:00:00', 1, 13, 24),
    ('2026-12-01 17:45:00', '2026-12-03 17:50:00', 1, 15, 27),
    ('2026-12-01 17:45:00', '2026-12-03 17:50:00', 1, 15, 28),
    ('2026-12-02 12:25:00', '2026-12-04 12:30:00', 1, 16, 29),
    ('2026-12-02 12:25:00', '2026-12-04 12:30:00', 1, 16, 30),
    ('2026-12-03 15:15:00', '2026-12-05 15:20:00', 1, 17, 31),
    ('2026-12-03 15:15:00', '2026-12-05 15:20:00', 1, 17, 32),
    ('2026-12-04 18:05:00', '2026-12-06 18:10:00', 1, 18, 33),
    ('2026-12-04 18:05:00', '2026-12-06 18:10:00', 1, 18, 34);

INSERT INTO DetalleOrden (IDBoleto, IDTipoDescuento, IDOrden, MontoDescuento, Subtotal) VALUES
    (1, 1, 1, 0.00, 1200.00),
    (2, 1, 1, 0.00, 1200.00),
    (3, 1, 1, 0.00, 750.00),
    (4, 1, 1, 0.00, 350.00),
    (5, 1, 2, 0.00, 1200.00),
    (6, 5, 2, 37.50, 712.50),
    (7, 1, 3, 0.00, 1400.00),
    (8, 1, 3, 0.00, 1400.00),
    (9, 1, 4, 0.00, 350.00),
    (10, 1, 5, 0.00, 2200.00),
    (11, 1, 5, 0.00, 2200.00),
    (12, 1, 6, 0.00, 750.00),
    (13, 1, 6, 0.00, 750.00),
    (14, 1, 7, 0.00, 700.00),
    (15, 1, 8, 0.00, 600.00),
    (16, 2, 9, 55.00, 495.00),
    (17, 1, 10, 0.00, 4500.00),
    (18, 1, 10, 0.00, 4500.00),
    (19, 5, 11, 27.50, 522.50),
    (20, 1, 12, 0.00, 1200.00),
    (21, 1, 12, 0.00, 1200.00),
    (22, 1, 12, 0.00, 1200.00),
    (23, 1, 13, 0.00, 1200.00),
    (24, 1, 13, 0.00, 1200.00),
    (25, 1, 14, 0.00, 1200.00),
    (26, 1, 14, 0.00, 1200.00),
    (27, 1, 15, 0.00, 4500.00),
    (28, 1, 15, 0.00, 4500.00),
    (29, 1, 16, 0.00, 1200.00),
    (30, 1, 16, 0.00, 1200.00),
    (31, 1, 17, 0.00, 1900.00),
    (32, 1, 17, 0.00, 1900.00),
    (33, 1, 18, 0.00, 1200.00),
    (34, 1, 18, 0.00, 1200.00);

INSERT INTO Devoluciones (IDDetalleOrden, FechaDevolucion, Motivo, MontoReembolsado, Estado) VALUES
    (3, '2026-11-16 10:00:00', 'Prueba de devolución rechazada', 750.00, 3),
    (4, '2026-11-15 10:00:00', 'Prueba de devolución aprobada', 350.00, 2),
    (23, '2026-11-29 21:00:00', 'Prueba de devolución pendiente', 1200.00, 1),
    (24, '2026-11-29 21:00:00', 'Prueba de devolución pendiente', 1200.00, 1);

INSERT INTO Pago (IDOrden, FechaPago, Monto, EstadoPago) VALUES
    (1, '2026-11-02', 4025.00, 1),
    (2, '2026-11-05', 2199.38, 1),
    (3, '2026-11-10', 3220.00, 1),
    (4, '2026-11-12', 402.50, 1),
    (5, '2026-11-15', 5060.00, 1),
    (6, '2026-11-18', 1725.00, 1),
    (9, '2026-11-21', 569.25, 1),
    (10, '2026-11-25', 10350.00, 1),
    (11, '2026-11-28', 600.88, 1),
    (12, '2026-11-30', 4140.00, 1),
    (13, '2026-11-30', 2760.00, 1),
    (14, '2026-12-05', 2760.00, 1),
    (15, '2026-12-01', 10350.00, 1),
    (16, '2026-12-02', 2760.00, 1),
    (17, '2026-12-03', 4370.00, 1),
    (18, '2026-12-04', 2760.00, 1);

INSERT INTO DetallePago (IDTarjeta, IDPago, IDMetodoPago, Monto, Referencia, FechaTransaccion) VALUES
    (1, 1, 2, 4025.00, 'REF-000001', '2026-11-02 12:05:00'),
    (2, 2, 2, 2199.38, 'REF-000002', '2026-11-05 12:05:00'),
    (4, 3, 2, 3220.00, 'REF-000003', '2026-11-10 12:05:00'),
    (1, 4, 2, 402.50, 'REF-000004', '2026-11-12 12:05:00'),
    (6, 5, 2, 5060.00, 'REF-000005', '2026-11-15 12:05:00'),
    (1, 6, 2, 1725.00, 'REF-000006', '2026-11-18 12:05:00'),
    (7, 7, 2, 569.25, 'REF-000009', '2026-11-21 11:05:00'),
    (5, 8, 2, 10350.00, 'REF-000010', '2026-11-25 15:05:00'),
    (8, 9, 2, 600.88, 'REF-000011', '2026-11-28 17:05:00'),
    (1, 10, 2, 4140.00, 'REF-000012', '2026-11-30 21:05:00'),
    (3, 11, 2, 2760.00, 'REF-000013', '2026-11-30 21:05:00'),
    (NULL, 12, 1, 2760.00, NULL, '2026-12-05 21:05:00'),
    (9, 13, 2, 10350.00, 'REF-000015', '2026-12-01 17:55:00'),
    (10, 14, 2, 2760.00, 'REF-000016', '2026-12-02 12:35:00'),
    (11, 15, 2, 4370.00, 'REF-000017', '2026-12-03 15:25:00'),
    (12, 16, 2, 2760.00, 'REF-000018', '2026-12-04 18:15:00');

INSERT INTO Factura (IDUsuario, NumeroFactura, FechaEmision, ISV, Estado, Subtotal, TotalDescuento, ImporteExento, ImporteExonerado, ImporteGravado15, ImporteGravado18, Total, IDConfigSAR, IDOrden, RTNCliente, RazonSocial) VALUES
    (4, '000-001-01-00000001', '2026-11-02 12:10:00', 525.00, 1, 3500.00, 0.00, 0, 0, 3500.00, 0, 4025.00, 1, 1, NULL, NULL),
    (5, '000-001-01-00000002', '2026-11-05 12:10:00', 286.88, 1, 1912.50, 37.50, 0, 0, 1912.50, 0, 2199.38, 1, 2, NULL, NULL),
    (7, '000-001-01-00000003', '2026-11-10 12:10:00', 420.00, 1, 2800.00, 0.00, 0, 0, 2800.00, 0, 3220.00, 1, 3, NULL, NULL),
    (4, '000-001-01-00000004', '2026-11-12 12:10:00', 52.50, 1, 350.00, 0.00, 0, 0, 350.00, 0, 402.50, 1, 4, NULL, NULL),
    (9, '000-001-01-00000005', '2026-11-15 12:10:00', 660.00, 1, 4400.00, 0.00, 0, 0, 4400.00, 0, 5060.00, 1, 5, NULL, NULL),
    (4, '000-001-01-00000006', '2026-11-18 12:10:00', 225.00, 1, 1500.00, 0.00, 0, 0, 1500.00, 0, 1725.00, 1, 6, NULL, NULL),
    (10, '000-001-01-00000007', '2026-11-21 11:10:00', 74.25, 1, 495.00, 55.00, 0, 0, 495.00, 0, 569.25, 1, 9, NULL, NULL),
    (8, '000-001-01-00000008', '2026-11-25 15:10:00', 1350.00, 1, 9000.00, 0.00, 0, 0, 9000.00, 0, 10350.00, 1, 10, NULL, NULL),
    (11, '000-001-01-00000009', '2026-11-28 17:10:00', 78.38, 1, 522.50, 27.50, 0, 0, 522.50, 0, 600.88, 1, 11, NULL, NULL),
    (4, '000-001-01-00000010', '2026-11-30 21:10:00', 540.00, 1, 3600.00, 0.00, 0, 0, 3600.00, 0, 4140.00, 1, 12, NULL, NULL),
    (6, '000-001-01-00000011', '2026-11-30 21:10:00', 360.00, 1, 2400.00, 0.00, 0, 0, 2400.00, 0, 2760.00, 1, 13, NULL, NULL),
    (2, '000-002-01-00000001', '2026-12-05 21:10:00', 360.00, 1, 2400.00, 0.00, 0, 0, 2400.00, 0, 2760.00, 2, 14, NULL, NULL),
    (12, '000-001-01-00000012', '2026-12-01 18:00:00', 1350.00, 1, 9000.00, 0.00, 0, 0, 9000.00, 0, 10350.00, 1, 15, NULL, NULL),
    (13, '000-001-01-00000013', '2026-12-02 12:40:00', 360.00, 1, 2400.00, 0.00, 0, 0, 2400.00, 0, 2760.00, 1, 16, NULL, NULL),
    (14, '000-001-01-00000014', '2026-12-03 15:30:00', 570.00, 1, 3800.00, 0.00, 0, 0, 3800.00, 0, 4370.00, 1, 17, NULL, NULL),
    (15, '000-001-01-00000015', '2026-12-04 18:20:00', 360.00, 1, 2400.00, 0.00, 0, 0, 2400.00, 0, 2760.00, 1, 18, NULL, NULL);

INSERT INTO DetalleFactura (IDBoleto, IDFactura, Descripcion, PrecioUnitario, Descuento, TasaISV, ISV, Subtotal, TotalDetalle) VALUES
    (1, 1, 'Boleto para Metallica en Concierto', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (2, 1, 'Boleto para Metallica en Concierto', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (3, 1, 'Boleto para Metallica en Concierto', 750.00, 0.00, 0.15, 112.50, 750.00, 862.50),
    (4, 1, 'Boleto para Metallica en Concierto', 350.00, 0.00, 0.15, 52.50, 350.00, 402.50),
    (5, 2, 'Boleto para Iron Maiden en Concierto', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (6, 2, 'Boleto para Iron Maiden en Concierto', 750.00, 37.50, 0.15, 106.88, 712.50, 819.38),
    (7, 3, 'Boleto para Daddy Yankee en Concierto', 1400.00, 0.00, 0.15, 210.00, 1400.00, 1610.00),
    (8, 3, 'Boleto para Daddy Yankee en Concierto', 1400.00, 0.00, 0.15, 210.00, 1400.00, 1610.00),
    (9, 4, 'Boleto para Campeonato de Baloncesto', 350.00, 0.00, 0.15, 52.50, 350.00, 402.50),
    (10, 5, 'Boleto para Rauw Alejandro en Concierto', 2200.00, 0.00, 0.15, 330.00, 2200.00, 2530.00),
    (11, 5, 'Boleto para Rauw Alejandro en Concierto', 2200.00, 0.00, 0.15, 330.00, 2200.00, 2530.00),
    (12, 6, 'Boleto para Linkin Park en Concierto', 750.00, 0.00, 0.15, 112.50, 750.00, 862.50),
    (13, 6, 'Boleto para Linkin Park en Concierto', 750.00, 0.00, 0.15, 112.50, 750.00, 862.50),
    (16, 7, 'Boleto para Show de Ballet', 550.00, 55.00, 0.15, 74.25, 495.00, 569.25),
    (17, 8, 'Boleto para Bad Bunny: DeBí TiRAR MáS FOToS', 4500.00, 0.00, 0.15, 675.00, 4500.00, 5175.00),
    (18, 8, 'Boleto para Bad Bunny: DeBí TiRAR MáS FOToS', 4500.00, 0.00, 0.15, 675.00, 4500.00, 5175.00),
    (19, 9, 'Boleto para Franco Escamilla: Por la Anécdota', 550.00, 27.50, 0.15, 78.38, 522.50, 600.88),
    (20, 10, 'Boleto para Prueba de Puerta', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (21, 10, 'Boleto para Prueba de Puerta', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (22, 10, 'Boleto para Prueba de Puerta', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (23, 11, 'Boleto para Prueba de Puerta', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (24, 11, 'Boleto para Prueba de Puerta', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (25, 12, 'Boleto para Prueba de Puerta', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (26, 12, 'Boleto para Prueba de Puerta', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (27, 13, 'Boleto para Bad Bunny: DeBí TiRAR MáS FOToS', 4500.00, 0.00, 0.15, 675.00, 4500.00, 5175.00),
    (28, 13, 'Boleto para Bad Bunny: DeBí TiRAR MáS FOToS', 4500.00, 0.00, 0.15, 675.00, 4500.00, 5175.00),
    (29, 14, 'Boleto para Metallica en Concierto', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (30, 14, 'Boleto para Metallica en Concierto', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (31, 15, 'Boleto para Fuerza Regida: Stadium Tour', 1900.00, 0.00, 0.15, 285.00, 1900.00, 2185.00),
    (32, 15, 'Boleto para Fuerza Regida: Stadium Tour', 1900.00, 0.00, 0.15, 285.00, 1900.00, 2185.00),
    (33, 16, 'Boleto para Linkin Park en Concierto', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00),
    (34, 16, 'Boleto para Linkin Park en Concierto', 1200.00, 0.00, 0.15, 180.00, 1200.00, 1380.00);
    