const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');

const app = express();

const eventosRoutes = require('./backend/routes/eventos.js');
const entradasRoutes = require('./backend/routes/entradas.js');
const recintosRoutes = require('./backend/routes/recintos.js');
const detalleeventoRoutes = require('./backend/routes/detalleevento.js');
const usuariosRoutes = require('./backend/routes/usuarios.js');
const cuentasRoutes = require('./backend/routes/cuenta.js');
const ticketsRoutes = require('./backend/routes/tickets.js');
const carritoRoutes = require('./backend/routes/carrito.js');
const adminRoutes = require('./backend/routes/admin.js');
const configAdminRouter = require('./backend/routes/configuracionadmin.js');
const puertaRouter = require('./backend/routes/puerta.js');
const categoriasRoutes = require('./backend/routes/categorias.js');
const taquillaRoutes = require('./backend/routes/taquilla.js');
const facturasRoutes = require('./backend/routes/facturas.js');
const zonasRoutes = require('./backend/routes/zonas');
const devolucionesRoutes = require('./backend/routes/devoluciones.js');
const descuentosRoutes = require('./backend/routes/descuentos.js');
const sucursalesRoutes = require('./backend/routes/sucursales.js');

app.use(cors({
    origin: [
        'http://127.0.0.1:5500',
        'http://127.0.0.1:5501',
        'http://localhost:5500',
        'http://localhost:5501'
    ],
    credentials: true
}));

app.use(express.json());


app.use('/vendor/intl-tel-input', express.static(path.join(__dirname, 'node_modules', 'intl-tel-input', 'dist')));
app.use(express.static(path.join(__dirname, 'frontend')));
app.use(express.static(path.join(__dirname, 'frontend', 'pantallas')));

// Registrar rutas
app.use('/api/eventos', eventosRoutes);
app.use('/api/entradas', entradasRoutes);
app.use('/api/recintos', recintosRoutes);
app.use('/api/detalleevento', detalleeventoRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/cuenta', cuentasRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/carrito', carritoRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/puerta', puertaRouter);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/taquilla', taquillaRoutes);
app.use('/api/facturas', facturasRoutes);
app.use('/api/administrador/cuenta', configAdminRouter);
app.use('/api/zonas', zonasRoutes);
app.use('/api/devoluciones/', devolucionesRoutes);
app.use('/api/descuentos', descuentosRoutes);
app.use('/api/sucursales', sucursalesRoutes);

const PORT = 3000;

const servidor = app.listen(PORT, '127.0.0.1', () => {
    console.log(`Servidor funcionando en http://127.0.0.1:${PORT}`);
});

servidor.on('close', () => {
    console.log('El servidor se ha cerrado');
});

servidor.on('error', (error) => {
    console.error('Error del servidor:', error);
});