const express = require('express');
const router = express.Router();
const QRCode = require('qrcode');

const verificarToken = require('../servicios/auth');
const requiereTipo = require('../servicios/requiereTipo');

const {obtenerEventos, obtenerZonas, obtenerDescuentos, buscarComprador, obtenerBoletosOrden, obtenerVentasHoy, obtenerCierre, registrarVenta
} = require ('../queries/taquillaQ');

router.use(verificarToken, requiereTipo ('Taquilla', 'Administrador'));

const manejar = (fn, texto) => async (req, res) => {
    try {
        await fn(req, res);
    } catch (error) {
        if (error.mensaje) return res.status(400).json({ exitoso: false, mensaje: error.mensaje});
        console.error(`Error al ${texto}:`, error);
        res.status(500).json({ exitoso: false, mensaje: `Error al ${texto}.` })
    }
};

const conQR = async (boletos) => Promise.all(boletos.map(async b =>
    ({...b, qr: await QRCode.toDataURL(b.CodigoAlfanumerico) })));

router.get('/eventos', manejar(async (req, res) => {
    res.json({ exitoso: true, eventos: await obtenerEventos(), descuentos: await obtenerDescuentos() });
}, 'obtener los eventos'));

router.get('/eventos/:id/zonas', manejar(async (req, res) => {
    res.json({ exitoso: true, zonas: await obtenerZonas(req.params.id) });
}, 'obtener las zonas'));

router.get('/comprador/:dni', manejar(async (req, res) => {
    res.json({ exitoso: true, comprador: await buscarComprador(req.params.dni) || null});
}, 'buscar al comprador'));

router.post('/ventas', manejar(async (req, res) => {
    const b = req.body;
    const venta = {
        idEvento: Number(b.idEvento), idZonaPrecio: Number(b.idZonaPrecio),
        idTipoDescuento: Number(b.idTipoDescuento) || 1,
        cantidad: Number(b.cantidad) || 0,
        acompanantes: (b.acompanantes || []).map (a => ({ nombre: String(a.nombre || '').trim(), dni: String(a.dni || '').trim() })),
        comprador: b.comprador || {},
        rtn: String(b.rtn || '').trim(), razonSocial: String(b.razonSocial || '').trim(),
        pagos: b.pagos || []
    };
    if (venta.cantidad < 1 || venta.cantidad > 10) {
        return res.status(400).json({ exitoso: false, mensaje: 'Venda entre 1 y 10 boletos de comprador.' });
    }
    if (venta.acompanantes.some(a => !a.nombre || !/^[0-9]{13}$/.test(a.dni))) {
        return res.status(400).json({ exitoso: false, mensaje: 'Cada acompañante necesita nombre y DNI de 13 digitos.'});
    }
    if (venta.rtn && !venta.razonSocial) {
        return res.status(400).json({ exitoso: false, mensaje: 'Con RTN escriba tambien la razon Social.'});
    }
    if (!venta.pagos.length || venta.pagos.some( p => ![1, 2, 3].includes(Number(p.metodo)) || !(Number(p.monto) > 0)
    || (Number(p.metodo) !== 1 && !p.referencia))) {
    return res.status(400).json({ exitoso: false, mensaje: 'Revise los pagos: tarjeta y transferencia llevan referencia.'});
    }

    const resultado = await registrarVenta(req.usuarioId, venta);
    const boletos = await conQR(await obtenerBoletosOrden(resultado.idOrden, req.usuarioId));
    res.status(201).json({ exitoso: true, ...resultado, boletos });
}, 'registrar la venta'));

router.get('/ventas', manejar(async (req, res) => {
    res.json({ exitoso: true, ventas: await obtenerVentasHoy(req.usuarioId) });
}, 'obtener las ventas'));

router.get('/ventas/:id/boletos', manejar(async (req, res) => {
    const boletos = await obtenerBoletosOrden(req.params.id, req.usuarioId);
    if (!boletos.length) return res.status(404).json({ exitoso: false, mensaje: 'Esa venta no es tuya. '});
    res.json({ exitoso: true, boletos: await conQR(boletos) });  
},'obtener los boletos'));

router.get('/cierre', manejar(async (req, res) => {
    res.json({ exitoso : true, cierre: await obtenerCierre(req.usuarioId) });
}, 'obtener el cierre de turno'));

module.exports = router;