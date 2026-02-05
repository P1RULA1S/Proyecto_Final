const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// --- CONFIGURACIÓN DE CARPETAS (CRÍTICO) ---
// 1. Servir todo el frontend (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, '../frontend')));

// 2. Servir ESPECÍFICAMENTE la carpeta 'imagenes'
// Esto asegura que http://localhost:3000/imagenes/foto.jpg funcione
app.use('/imagenes', express.static(path.join(__dirname, '../frontend/imagenes')));

// 3. Servir carpeta de uploads (comprobantes de pago)
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use('/uploads', express.static(uploadDir));

// --- BASE DE DATOS ---
const db = new sqlite3.Database('./luiggi.db', (err) => {
    if (err) console.error("Error BD:", err.message);
    else console.log('>>> BD Conectada correctamente.');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS clientes (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT, celular TEXT UNIQUE, direccion TEXT, password TEXT, sector TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS pedidos_web (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        cliente_id INTEGER, 
        cliente_nombre TEXT, 
        productos TEXT, 
        subtotal REAL,
        costo_envio REAL,
        total REAL, 
        comprobante_img TEXT, 
        estado TEXT DEFAULT 'Verificando Pago', 
        token_seguridad TEXT, 
        sector_entrega TEXT, 
        tiempo_estimado TEXT,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage: storage });

// --- LOGIN ADMIN ---
app.post('/api/admin/login', (req, res) => {
    const { u, p } = req.body;
    console.log(`Intento Login Admin: ${u} / ${p}`); // Para depuración
    if (u === 'admin' && p === 'admin') {
        res.json({ success: true });
    } else {
        res.json({ success: false });
    }
});

// --- API CLIENTES ---
app.post('/api/cliente/registro', (req, res) => {
    const { nombre, celular, direccion, password, sector } = req.body;
    db.run(`INSERT INTO clientes (nombre, celular, direccion, password, sector) VALUES (?,?,?,?,?)`, 
        [nombre, celular, direccion, password, sector], 
        (err) => res.json({ success: !err })
    );
});

app.post('/api/cliente/login', (req, res) => {
    const { celular, password } = req.body;
    db.get(`SELECT * FROM clientes WHERE celular = ? AND password = ?`, [celular, password], (err, row) => {
        if (row) res.json({ success: true, cliente: row });
        else res.json({ success: false });
    });
});

app.post('/api/cliente/pedido', upload.single('comprobante'), (req, res) => {
    const { cliente_id, cliente_nombre, subtotal, productos, sector } = req.body;
    const img = req.file ? '/uploads/' + req.file.filename : null;
    const tarifas = { 'Napo': 1.00, 'Sur': 2.00, 'Centro': 3.00, 'Norte': 5.00 };
    const costo = tarifas[sector] || 0;
    const total = parseFloat(subtotal) + costo;

    db.run(`INSERT INTO pedidos_web (cliente_id, cliente_nombre, subtotal, costo_envio, total, productos, comprobante_img, sector_entrega) VALUES (?,?,?,?,?,?,?,?)`, 
        [cliente_id, cliente_nombre, subtotal, costo, total, productos, img, sector], 
        (err) => res.json({ success: !err })
    );
});

app.get('/api/admin/pedidos', (req, res) => {
    db.all(`SELECT * FROM pedidos_web ORDER BY id DESC`, [], (err, rows) => res.json(rows));
});

app.listen(3000, () => console.log('>>> SERVIDOR LISTO EN http://localhost:3000'));