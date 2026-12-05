const express = require('express');
const router = express.Router();

const verificarToken = require('../servicios/auth');
const requiereTipo = require('../servicios/requiereTipo');
const sucursalesQ = require('../queries/sucursalesQ');

router.use(verificarToken, requiereTipo('Administrador'));

const responderError = (res, error, texto) => {
    if (error.mensaje) return res.status(400).json({ exitoso: false, mensaje: error.mensaje });
    if (error.code === 'ER_DUP_ENTRY') return res.status(400).json({ exitoso: false, mensaje: 'Ya existe una sucursal con ese nombre.' });
    if (error.errno === 3819) return res.status(400).json({ exitoso: false, mensaje: 'Revisa el telefono (8 digitos) y que la apertura sea antes del cierre.' });
    console.error(`Error al ${texto}:`, error);
    res.status(500).json({ exitoso: false, mensaje: `Error al ${texto}.` });
};

const leerSucursal = (b) => ({
    nombre: String(b.nombre || '').trim(), telefono: String(b.telefono || '').trim(),
    horaApertura: b.horaApertura, horaCierre: b.horaCierre, idRecinto: Number(b.idRecinto) || null,
    idMunicipio: Number(b.idMunicipio), colonia: String(b.colonia || '').trim(),
    calle: String(b.calle || '').trim(), referencia: String(b.referencia || '').trim()
});

const leerCAI = (b) => ({
    cai: String(b.cai || '').trim(), puntoEmision: String(b.puntoEmision || '').trim(),
    rangoInicial: Number(b.rangoInicial), rangoFinal: Number(b.rangoFinal), fechaLimite: b.fechaLimite 
});

const faltaSucursal = (d) => !d.nombre || !d.idMunicipio || !d.colonia || !d.calle || !d.referencia || !d.horaApertura || !d.horaCierre;
const faltaCAI = (c) => !c.cai || !/^[0-9]{3}$/.test(c.puntoEmision) || !(c.rangoInicial >= 1) || !(c.rangoFinal >= c.rangoInicial) || !c.fechaLimite;

router.get('/', async (req, res) => {
    try {
        res.json({ exitoso: true, sucursales: await sucursalesQ.obtenerSucursales() });
    } catch (error) { responderError(res, error, 'obtener las sucursales'); }
});

router.get('/taquilleros', async (req, res) => {
    try {
        res.json({ exitoso: true, taquilleros: await sucursalesQ.obtenerTaquilleros() });
    } catch (error) { responderError(res, error, 'obtener los taquilleros'); }
});

router.get('/ventas', async (req, res) => {
    const { desde, hasta } = req.query;
    if (!desde || !hasta) return res.status(400).json({ exitoso: false, mensaje: 'Indica el rango de fecha.' });
    try {
        res.json({ exitoso: true, ventas: await sucursalesQ.obtenerVentas(desde, hasta) });
    } catch (error) { responderError(res, error, 'obtener las ventas'); }
});

router.get('/:id', async (req, res) => {
    try {
        const sucursal = await sucursalesQ.obtenerSucursal(req.params.id);
        if (!sucursal) return res.status(404).json({ exitoso: false, mensaje: 'Sucursal no encontrada.' });
        res.json({ exitoso: true, sucursal});
    } catch (error) { responderError(res, error, 'obtener la sucursales'); }
});

router.post('/', async (req, res) => {
    const d = {...leerSucursal(req.body), ...leerCAI(req.body) };
    if (faltaSucursal(d)) return res.status(400).json({ exitoso: false, mensaje: 'Complete los datos y la direccion de la sucursal' });
    if (faltaCAI(d)) return res.status(400).json({ exitoso: false, mensaje: 'Revise los datos SAR: CAI, punto de emisio de 3 digitos, rango y fecha limite.'});
    try {
        const id = await sucursalesQ.crearSucursal(d);
        res.status(201).json({ exitoso: true, mensaje: 'Sucursal creada.', idSucursal: id });
    } catch (error) { responderError(res, error, 'crear la sucursal'); }
});

router.put('/:id', async (req, res) => {
    const d = leerSucursal(req.body);
    if (faltaSucursal(d)) return res.status(400).json({ exitoso: false, mensaje: 'Complete los datos y la direccion de la sucursal.'});
    try {
        if (!await sucursalesQ.actualizarSucursal(req.params.id, d)) {
            return res.status(404).json({ exitoso: false, mensaje: 'Sucursal no encontrada.' });
        }
        res.json({ exitoso: true, mensaje: 'Sucursal actualizada.' });
    } catch (error) { responderError(res, error, 'actualizar la sucursal'); }
});


router.put('/:id/sar', async (req, res) => {
    const c = leerCAI(req.body);
    if (faltaCAI(c)) return res.status(400).json({ exitoso: false, mensaje: 'Revise los datos SAR: CAI, punto de emision de 3 digitos, rango y fecha limite.' });
    try {
        await sucursalesQ.nuevoCAI(req.params.id, c);
        res.json({ exitoso: true, mensaje: 'Nuevo CAI registrado.' });
    } catch (error) { responderError(res, error, 'registrar el CAI'); }
});

router.patch('/:id/estado', async (req, res) => {
    try {
        if (!await sucursalesQ.cambiarEstado(req.params.id, req.body.activo)) {
            return res.status(404).json({ exitoso: false, mensaje: 'Sucursal no encontrada.' });
        }
        res.json({ exitoso: true, mensaje: req.body.activo ? 'Sucursal activa.' : 'Sucursal desactivada.' });
    } catch (error) { responderError(res, error, 'cambiar el estado'); }
});

router.put('/taquilleros/:idUsuario', async (req, res) => {
    try {
        const idSucursal = Number(req.body.idSucursal) || null;
        if (!await sucursalesQ.asignarTaquillero(req.params.idUsuario, idSucursal)) {
            return res.status(400).json({ exitoso: false, mensaje: 'Solo se asignan taquilleros a sucursales activas.' });
        }
        res.json({ exitoso: true, mensaje: 'Asignacion guardada.' });
    } catch (error) { responderError(res, error, 'asignar el taquillero'); }
});

module.exports = router; 