const express = require('express')
const router = express.Router();

const verificarToken = require('../servicios/auth');
const requiereTipo = require('../servicios/requiereTipo');
const {
    obtenerEventosHoy,
    obtenerResumen,
    buscarPorCodigo,
    canjearBoleto,
    buscarBoletos,
} = require('../queries/puertaQ');

router.use(verificarToken, requiereTipo('Validador', 'Administrador'));

const hora = (fecha) => String(fecha).slice(11, 16);

// lo que verá el portero
const RESULTADOS = {
    Utilizado: ['rojo', 'Ya Utilizado', b => `Ingreso a las ${hora(b.FechaCanje)}.`],
    Cancelado: ['rojo', 'Boleto cancelado', () => 'Se aprobo su devolucion.'],
    DevolucionTitular: ['rojo', 'El titular solicito la devolucion de este boleto', () => 'El acompañante no puede entrar mientras siga en proceso'],
    DevolucionPendiente: ['naranja', 'Devoluciones en proceso', () => 'El titular debe cancelar desde mis tickets para entrar.'],
    FueraHorario: ['rojo', 'Fuera del horario de ingreso', b => `La puerta abre de ${b.HoraIngreso.slice(0, 5)} a ${b.HoraFin.slice(0, 5)}.`]
};


// carga los eventos de hoy
router.get('/eventos', async (req, res) => {
    try {
        res.json({ exitoso: true, eventos: await obtenerEventosHoy() });
    } catch (error) {
        console.error('Error al obtener eventos de hoy:', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al obtener los eventos.' });
    }
});


//validad y canjear codigo
router.post('/validar', async (req, res) =>  {
    try{
        const idEvento = Number(req.body.idEvento);
        const codigo = String(req.body.codigo || '').trim().toUpperCase();
        const b = await buscarPorCodigo(codigo);
        const persona = b && (b.EsAcompanante
            ? `Acompañante: ${b.NombreAcompanante} · DNI ${b.DNIAcompanante}`
            : `Titular: ${b.NombreCliente}`);
        const responder = (color, titulo, detalle) => res.json({
            exitoso: color === 'verde', color, titulo, detalle, persona,
            zona: b && b.NombreZona, codigo
        });

        if (!b) return responder('rojo', 'Boleto no valido', 'El codigo no corresponde a un boleto pagado.');
        if (b.IDEvento !== idEvento) return responder('rojo', 'Este boleto es de otro evento', b.Titulo);
        if (RESULTADOS[b.Situacion]) {
            const [color, titulo, detalle] = RESULTADOS[b.Situacion];
            return responder(color, titulo, detalle(b));
        }

        if (await canjearBoleto(b.IDBoleto, req.usuarioId) === 0) {
            return responder('rojo', 'Ya utilizado', 'Se acaba de canjear en otra puerta.');
        }

        const resumen = await obtenerResumen(idEvento);
        res.json({
            exitoso: true, color: 'verde', titulo: "Puede entrar", detalle: b.Titulo,
            persona, zona: b.NombreZona, codigo, resumen
        });
    } catch (error) {
        console.error('Error al validar boleto:', error);
        res.status(500).json({exitoso: false, mensaje: 'Error al validar el boleto.'});
    }
});


router.get('/boletos', async (req, res) => {
    try {
        const { idEvento, correo, dni, dniTaquilla} = req.query;
        if (!correo && !dni && !dniTaquilla) {
            return res.status(400).json({ exitoso: false, mensaje: 'Escriba un correo o un DNI.' });
        }
        const boletos = await buscarBoletos(idEvento, correo?.trim() || null, dni?.trim() || null, dniTaquilla?.trim() || null);
        res.json({ exitoso: true, boletos });
    } catch (error) {
        console.error('Error al buscar boletos:', error);
        res.status(500).json({ exitoso: false, mensaje: 'Error al buscar los boletos.' });
    }
});


module.exports = router;

