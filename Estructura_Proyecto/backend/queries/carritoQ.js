const conexion = require('../config/conexion');
const crypto = require('crypto');

//libera reservas vencidas
const limpiarReservasExpiradas = async (conn = conexion) => {
    const [expiradas] = await conn.query(`
        SELECT r.IDReserva, r.IDBoleto, b.IDZonaPrecio
        FROM Reserva r
        INNER JOIN Boletos b ON r.IDBoleto = b.IDBoleto
        WHERE r.Estado = 1 AND r.FechaExpiracion <= NOW()
    `);

    if (expiradas.length === 0) return;

    const idsReservas = expiradas.map(r => r.IDReserva);
    const idsBoletos = expiradas.map(r => r.IDBoleto);

    await conn.query(
        `UPDATE Reserva SET Estado = 0 WHERE IDReserva IN (?)`,
        [idsReservas]
    );

    await conn.query(
        `UPDATE Boletos SET IDEstadoBoleto = 4 WHERE IDBoleto IN (?) AND IDEstadoBoleto = 5`,
        [idsBoletos]
    );

    const conteoPorZona = {};
    for (const fila of expiradas) {
        conteoPorZona[fila.IDZonaPrecio] = (conteoPorZona[fila.IDZonaPrecio] || 0) + 1;
    }

    for (const [idZonaPrecio, cantidad] of Object.entries(conteoPorZona)) {
        await conn.query(
            `UPDATE EventoxZonaPrecio SET CupoDisponible = CupoDisponible + ? WHERE IDZonaPrecio = ?`,
            [cantidad, Number(idZonaPrecio)]
        );
    }
};

//obtiene o crea un carrito activo para el usuario
const obtenerOCrearCarritoActivo = async (conn, idUsuario) => {
    const [carritos] = await conn.query(`
        SELECT c.IDCarrito
        FROM Carrito c
        LEFT JOIN Orden o ON c.IDCarrito = o.IDCarrito AND o.IDEstadoOrden = 2
        WHERE c.IDUsuario = ? AND o.IDOrden IS NULL
        ORDER BY c.IDCarrito DESC
        LIMIT 1
    `, [idUsuario]);

    if (carritos.length > 0) {
        return carritos[0].IDCarrito;
    }

    const [nuevo] = await conn.query(
        `INSERT INTO Carrito (IDUsuario) VALUES (?)`,
        [idUsuario]
    );
    return nuevo.insertId;
};

//genera código alfanumérico único de hasta 20 caracteres
const generarCodigoBoleto = (idEvento) => {
    const prefijo = `EV${String(idEvento).padStart(2, '0')}`;
    const aleatorio = crypto.randomBytes(5).toString('hex').toUpperCase();
    return `${prefijo}-${aleatorio}`.slice(0, 20);
};

//filtra los descuentos a los que el usuario es elegible según la fechaNac
const obtenerDescuentosElegibles = async (conn, idUsuario) => {
    const[usuarios] = await conn.query(
        `SELECT 
            FechaNac, 
            TIMESTAMPDIFF(YEAR, FechaNac, CURDATE()) AS Edad
        FROM Usuario
        WHERE IDUsuario = ?`,
        [idUsuario]
    );

    const usuario = usuarios[0];
    const edad = usuario && usuario.fechaNac !== null
        ? Number(usuario.Edad)
        : null;

    const [descuentos] = await conn.query(
        `SELECT IDTipoDescuento, Nombre, Descuento
        FROM TipoDescuento
        ORDER BY IDTipoDescuento ASC`
    );

    return descuentos.filter((desc) => {
        const nombre = String(desc.Nombre || '').toLowerCase();

        //"sin descuento" siempre disponible
        if (Number(desc.IDTipoDescuento) === 1 || nombre.includes('sin descuento')) {
            return true;
        }

        //tercera Edad: de 60 a 79 años
        if (nombre.includes('tercera edad')) {
            return edad !== null && edad >= 60 && edad <= 79;
        }

        //cuarta Edad: de 80 años ++
        if (nombre.includes('cuarta edad')) {
            return edad !== null && edad >= 80;
        }

        return false;
    });
};

//reserva boletos desde la selección de entradas.html
const reservarEntradas = async (idUsuario, idEvento, items) => {
    const conn = await conexion.getConnection();
    try {
        await conn.beginTransaction();
        await limpiarReservasExpiradas(conn);

        const idCarrito = await obtenerOCrearCarritoActivo(conn, idUsuario);

        //si ya existían reservas activas en este carrito, las liberamos para reemplazar por la nueva selección
        // (o si prefieres acumular de varios eventos, comenta este bloque)
        const [reservasPrevias] = await conn.query(`
            SELECT r.IDReserva, r.IDBoleto, b.IDZonaPrecio
            FROM Reserva r
            INNER JOIN Boletos b ON r.IDBoleto = b.IDBoleto
            WHERE r.IDCarrito = ? AND r.Estado = 1 AND b.IDEvento = ?
        `, [idCarrito, idEvento]);

        if (reservasPrevias.length > 0) {
            await conn.query(
                `UPDATE Reserva SET Estado = 0 WHERE IDReserva IN (?)`,
                [reservasPrevias.map(r => r.IDReserva)]
            );
            await conn.query(
                `UPDATE Boletos SET IDEstadoBoleto = 4 WHERE IDBoleto IN (?)`,
                [reservasPrevias.map(r => r.IDBoleto)]
            );
            const devolver = {};
            for (const r of reservasPrevias) {
                devolver[r.IDZonaPrecio] = (devolver[r.IDZonaPrecio] || 0) + 1;
            }
            for (const [idZP, cant] of Object.entries(devolver)) {
                await conn.query(
                    `UPDATE EventoxZonaPrecio SET CupoDisponible = CupoDisponible + ? WHERE IDZonaPrecio = ?`,
                    [cant, Number(idZP)]
                );
            }
        }

        //verificar si está disponible y crear boletos y reservas por cada zona 
        for (const item of items) {
            const idZonaPrecio = Number(item.IDZonaPrecio);
            const cantidad = Number(item.cantidad);

            if (!Number.isInteger(idZonaPrecio) || !Number.isInteger(cantidad) || cantidad <= 0) {
                continue;
            }

            const [zonas] = await conn.query(`
                SELECT IDZonaPrecio, IDEvento, Precio, CupoDisponible
                FROM EventoxZonaPrecio
                WHERE IDZonaPrecio = ? AND IDEvento = ?
                FOR UPDATE
            `, [idZonaPrecio, idEvento]);

            if (zonas.length === 0) {
                throw new Error('Una de las localidades seleccionadas no existe.');
            }

            if (zonas[0].CupoDisponible < cantidad) {
                throw new Error(`Cupo insuficiente para la localidad seleccionada (disponibles: ${zonas[0].CupoDisponible}).`);
            }

            await conn.query(
                `UPDATE EventoxZonaPrecio SET CupoDisponible = CupoDisponible - ? WHERE IDZonaPrecio = ?`,
                [cantidad, idZonaPrecio]
            );

            for (let i = 0; i < cantidad; i++) {
                const codigo = generarCodigoBoleto(idEvento);
                //IDEstadoBoleto = 5 reservado
                const [resBoleto] = await conn.query(`
                    INSERT INTO Boletos (CodigoAlfanumerico, EsAcompañante, NombreAcompañante, DNIAcompañante, IDZonaPrecio, IDEstadoBoleto, IDBoletoTitular, IDEvento)
                    VALUES (?, 0, NULL, NULL, ?, 5, NULL, ?)
                `, [codigo, idZonaPrecio, idEvento]);

                await conn.query(`
                    INSERT INTO Reserva (FechaReserva, FechaExpiracion, Estado, IDCarrito, IDBoleto)
                    VALUES (NOW(), DATE_ADD(NOW(), INTERVAL 10 MINUTE), 1, ?, ?)
                `, [idCarrito, resBoleto.insertId]);
            }
        }

        await conn.commit();
        return idCarrito;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

//consulta los ítems del carrito activo del usuario, descuentos y tiempo restante
const obtenerCarritoUsuario = async (idUsuario) => {//hacer vista pmuy larga
    await limpiarReservasExpiradas();
    const [items] = await conexion.query(`
        SELECT 
            c.IDCarrito,
            e.IDEvento,
            e.Titulo AS NombreEvento,
            e.TipoImporte,
            e.Fecha AS FechaEvento,
            e.HoraInicio,
            rec.NombreRecinto,
            ezp.IDZonaPrecio,
            zr.NombreZona,
            ezp.Precio AS PrecioUnitario,
            COUNT(r.IDReserva) AS Cantidad,
            SUM(ezp.Precio) AS Subtotal,
            MIN(r.FechaExpiracion) AS FechaExpiracion,
            GREATEST(0, TIMESTAMPDIFF(SECOND, NOW(), MIN(r.FechaExpiracion))) AS SegundosRestantes
        FROM Carrito c
        INNER JOIN Reserva r ON c.IDCarrito = r.IDCarrito AND r.Estado = 1 AND r.FechaExpiracion > NOW()
        INNER JOIN Boletos b ON r.IDBoleto = b.IDBoleto AND b.IDEstadoBoleto = 5
        INNER JOIN EventoxZonaPrecio ezp ON b.IDZonaPrecio = ezp.IDZonaPrecio
        INNER JOIN ZonasRecinto zr ON ezp.IDZonasRecinto = zr.IDZonasRecinto
        INNER JOIN Evento e ON b.IDEvento = e.IDEvento
        INNER JOIN Recinto rec ON e.IDRecinto = rec.IDRecinto
        WHERE c.IDUsuario = ?
        GROUP BY c.IDCarrito, e.IDEvento, e.Titulo, e.Fecha, e.HoraInicio, rec.NombreRecinto, ezp.IDZonaPrecio, zr.NombreZona, ezp.Precio, e.TipoImporte
        ORDER BY e.Fecha ASC, ezp.Precio DESC
    `, [idUsuario]);

    const descuentos = await obtenerDescuentosElegibles(conexion, idUsuario);

    const segundosRestantes = items.length > 0
        ? Math.min(...items.map(i => Number(i.SegundosRestantes)))
        : 0;

    return {
        items,
        descuentos,
        segundosRestantes
    };
};

//elimina una localidad cuando todos los boletos reservados de esa IDZonaPrecio están en el carrito activo
const eliminarLocalidadCarrito = async (idUsuario, idZonaPrecio) => {
    const conn = await conexion.getConnection();
    try {
        await conn.beginTransaction();

        const [reservas] = await conn.query(`
            SELECT r.IDReserva, r.IDBoleto
            FROM Reserva r
            INNER JOIN Carrito c ON r.IDCarrito = c.IDCarrito
            INNER JOIN Boletos b ON r.IDBoleto = b.IDBoleto
            WHERE c.IDUsuario = ? AND r.Estado = 1 AND b.IDZonaPrecio = ?
        `, [idUsuario, idZonaPrecio]);

        if (reservas.length === 0) {
            await conn.commit();
            return 0;
        }

        await conn.query(
            `UPDATE Reserva SET Estado = 0 WHERE IDReserva IN (?)`,
            [reservas.map(r => r.IDReserva)]
        );

        await conn.query(
            `UPDATE Boletos SET IDEstadoBoleto = 4 WHERE IDBoleto IN (?)`,
            [reservas.map(r => r.IDBoleto)]
        );

        await conn.query(
            `UPDATE EventoxZonaPrecio SET CupoDisponible = CupoDisponible + ? WHERE IDZonaPrecio = ?`,
            [reservas.length, idZonaPrecio]
        );

        await conn.commit();
        return reservas.length;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

//confirma la compra
const confirmarCompra = async (idUsuario, idTipoDescuento, idTarjeta) => {
    const conn = await conexion.getConnection();
    const redondear = monto => Number(Number(monto).toFixed(2));
    try {
        await conn.beginTransaction();
        await limpiarReservasExpiradas(conn);

        const [boletosReservados] = await conn.query(`
            SELECT 
                c.IDCarrito,
                r.IDReserva,
                b.IDBoleto,
                ezp.Precio,
                e.TipoImporte,
                e.Titulo,
                e.Fecha,
                zr.NombreZona
            FROM Carrito c
            INNER JOIN Reserva r ON c.IDCarrito = r.IDCarrito AND r.Estado = 1 AND r.FechaExpiracion > NOW()
            INNER JOIN Boletos b ON r.IDBoleto = b.IDBoleto AND b.IDEstadoBoleto = 5
            INNER JOIN EventoxZonaPrecio ezp ON b.IDZonaPrecio = ezp.IDZonaPrecio
            INNER JOIN Evento e ON b.IDEvento = e.IDEvento
            INNER JOIN ZonasRecinto zr ON ezp.IDZonasRecinto = zr.IDZonasRecinto
            WHERE c.IDUsuario = ?
            FOR UPDATE
        `, [idUsuario]);

        if (boletosReservados.length === 0) {
            throw new Error('Reserva Expirada o carrito vacío');
        }

        //revalidar que el usuario cuimpla los requisitos del descuento
        const idSolicitado = Number(idTipoDescuento || 1);
        const descuentosValidos = await obtenerDescuentosElegibles(conn, idUsuario);
        const tipoDesc = descuentosValidos.find(
            d => Number(d.IDTipoDescuento) === idSolicitado
        );

        if (!tipoDesc) {
            throw new Error('No cumples con los requisitos de edad para el descuento seleccionado.');
        }

        const porcentajeDesc = Number(tipoDesc.Descuento) / 100;
        const esDescuentoTitular = Number(tipoDesc.IDTipoDescuento) !== 1 && porcentajeDesc > 0;
        let descuentoTitularAplicado = false;

        //validar tarjeta
        let tarjetaValidaId = null;
        let idMetodoPago = 1; // 1 = efectivo, 2 = tarjeta
        if (idTarjeta) {
            const [tarjetas] = await conn.query(
                `SELECT IDTarjeta FROM Tarjeta WHERE IDTarjeta = ? AND IDUsuario = ?`,
                [idTarjeta, idUsuario]
            );
            if (tarjetas.length === 0) {
                throw new Error('Metodo de pago no valido');
            }
            tarjetaValidaId = tarjetas[0].IDTarjeta;
            idMetodoPago = 2; // 'Tarjeta'
        }

        const idCarrito = boletosReservados[0].IDCarrito;

        //crear orden
        const [resOrden] = await conn.query(`
            INSERT INTO Orden (IDUsuario, FechaCompra, IDEstadoOrden, IDCarrito)
            VALUES (?, NOW(), 2, ?)
        `, [idUsuario, idCarrito]);
        const idOrden = resOrden.insertId;

        //insertar el detalle y calcular el ISV despues del descuento por boleto
        const importesFactura = {
            subtotal: 0,
            descuento: 0,
            gravado15: 0,
            exento: 0,
        };

        const detallesFactura = [];

        for (const boleto of boletosReservados) {
            const precio = Number(boleto.Precio);
            if (!Number.isFinite(precio) || precio < 0) {
                throw new Error('Error con el precio de un boleto.');
            }

            if (!['G15', 'EXE'].includes(boleto.TipoImporte)) {
                throw new Error('El tipo de importe de evento no valido');
            }

            const descuentoLinea = redondear(precio * porcentajeDesc);
            const importeLinea = redondear(precio - descuentoLinea);

            importesFactura.subtotal += precio;
            importesFactura.descuento += descuentoLinea;

            if (boleto.TipoImporte === 'G15') {
                importesFactura.gravado15 += importeLinea;
            } else {
                importesFactura.exento += importeLinea;
            }

            detallesFactura.push({
                IDBoleto: boleto.IDBoleto,
                Descripcion: `ID: ${boleto.IDBoleto} - ${boleto.Titulo} - Zona ${boleto.NombreZona}`,
                PrecioUnitario: precio,
                Descuento: descuentoLinea,
                TipoImporte: boleto.TipoImporte,
                subtotal: importeLinea
            });

            await conn.query(`INSERT INTO DetalleOrden
            (IDBoleto, IDTipoDescuento, IDOrden, MontoDescuento, Subtotal)
            VALUES (?,?,?,?,?)
                `, [
                    boleto.IDBoleto,
                    tipoDesc.IDTipoDescuento,
                    idOrden,
                    descuentoLinea,
                    importeLinea
                ]);
        }

        importesFactura.subtotal = redondear(importesFactura.subtotal);
        importesFactura.descuento = redondear(importesFactura.descuento);
        importesFactura.gravado15 = redondear(importesFactura.gravado15);
        importesFactura.exento = redondear(importesFactura.exento);

        const isvTotal = redondear(importesFactura.gravado15 * 0.15);
        const totalOrden = redondear(importesFactura.gravado15
            + importesFactura.exento
            + isvTotal);

        const [configuracionesSAR] = await conn.query(`
            SELECT IDConfigSAR, CodigoDocumento, PuntoEmision,
                RangoInicial, RangoFinal, CorrelativoActual
            FROM ConfiguracionSAR
            WHERE Activo = 1
              AND TipoDocumento = 'Factura'
              AND FechaLimiteEmision >= CURDATE()
        `);

        if (configuracionesSAR.length === 0) {
            throw new Error('Sin configuración SAR activa o vigente.');
        }

        const configSAR = configuracionesSAR[0];
        const correlativo = Number(configSAR.CorrelativoActual);
        const rangoInicial = Number(configSAR.RangoInicial);
        const rangoFinal = Number(configSAR.RangoFinal);

        if (
            !Number.isSafeInteger(correlativo) ||
            correlativo < rangoInicial ||
            correlativo > rangoFinal
        ) {
            throw new Error('Correlativo SAR fuera de rango.');
        }

        const numeroFactura =
            `000-${configSAR.PuntoEmision}-${configSAR.CodigoDocumento}-${String(correlativo).padStart(8, '0')}`;

        const [resFactura] = await conn.query(`INSERT INTO Factura (
            IDUsuario, NumeroFactura,FechaEmision,ISV,
            Estado,Subtotal,TotalDescuento,ImporteExento,
            ImporteExonerado, ImporteGravado15, ImporteGravado18,Total,
            IDConfigSAR, IDOrden) VALUES (
            ?,?, NOW() , ? ,
            1 , ? ,?, ? ,
            0, ? , 0,?, ? ,
            ?
            )`, [
            idUsuario,numeroFactura,
            isvTotal, importesFactura.subtotal,
            importesFactura.descuento,
            importesFactura.exento,
            importesFactura.gravado15,
            totalOrden,
            configSAR.IDConfigSAR, idOrden
        ]);

        const idFactura = resFactura.insertId;

        await conn.query(`UPDATE ConfiguracionSAR
            SET CorrelativoActual = ?
            WHERE IDConfigSAR = ?`, [correlativo + 1, configSAR.IDConfigSAR]);

        for (const detalle of detallesFactura) {
            const tasaISV = detalle.TipoImporte === 'G15' ? 0.15 : 0;
            const isvLinea = redondear(detalle.subtotal * tasaISV);
            const totalDetalle = redondear(detalle.subtotal + isvLinea);

            await conn.query(`INSERT INTO DetalleFactura (
                IDBoleto, IDFactura, Descripcion, PrecioUnitario,
                Descuento, TasaISV, ISV, Subtotal, TotalDetalle
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?, ?, ?
            )`, [
                detalle.IDBoleto,
                idFactura,
                detalle.Descripcion,
                detalle.PrecioUnitario,
                detalle.Descuento,
                tasaISV,
                isvLinea,
                detalle.subtotal,
                totalDetalle
            ]);
        }

        const [resPago] = await conn.query(`
            INSERT INTO Pago (IDOrden, FechaPago, Monto, EstadoPago)
            VALUES (?, CURDATE(), ?, 1)
        `, [idOrden, totalOrden]);

        const referencia = `CBX-${Date.now()}-${idOrden}`;

        await conn.query(`
            INSERT INTO DetallePago (IDTarjeta, IDPago, IDMetodoPago, Monto, Referencia, FechaTransaccion)
            VALUES (?, ?, ?, ?, ?, NOW())
        `, [tarjetaValidaId, resPago.insertId, idMetodoPago, totalOrden, referencia]);

        const idsBoletos = boletosReservados.map(boleto => boleto.IDBoleto);
        const idsReservas = boletosReservados.map(boleto => boleto.IDReserva);

        await conn.query(
            `UPDATE Boletos SET IDEstadoBoleto = 2 
            WHERE IDBoleto IN (?)`,
            [idsBoletos]
        );

        await conn.query(
            `UPDATE Reserva SET Estado = 0 
            WHERE IDReserva IN (?)`,
            [idsReservas]
        );

        await conn.commit();

        return {
            idOrden,
            idFactura,
            numeroFactura,
            totalPagado: totalOrden,
            isvTotal,
            cantidadBoletos: idsBoletos.length,
            referencia
        };
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
};

module.exports = {
    reservarEntradas,
    obtenerCarritoUsuario,
    eliminarLocalidadCarrito,
    confirmarCompra
};