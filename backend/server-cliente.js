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

// --- CONFIGURACIÓN DE CARPETAS ---
// 1. Servir frontend (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, '../frontend')));

// 2. Servir carpeta de IMÁGENES (desde la raíz del proyecto)
app.use('/imagenes', express.static(path.join(__dirname, '../imagenes')));

// 3. Servir carpeta de uploads (comprobantes de pago)
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
app.use('/uploads', express.static(uploadDir));

// --- BASE DE DATOS ---
const db = new sqlite3.Database('./luiggi.db', (err) => {
    if (err) console.error("Error BD:", err.message);
    else console.log('✓ BD Conectada correctamente - SERVIDOR CLIENTE');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS clientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        nombre TEXT, 
        celular TEXT UNIQUE, 
        direccion TEXT, 
        password TEXT, 
        sector TEXT
    )`);
    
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
    
    // Crear usuario de prueba
    db.run(`INSERT OR IGNORE INTO clientes (nombre, celular, password, sector) 
            VALUES (?, ?, ?, ?)`,
        ['Elvis García', '0991234567', '12345678', 'Napo'],
        (err) => {
            if(!err) console.log('✓ Usuario prueba creado: 0991234567 / 12345678');
        }
    );
});

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage: storage });

// --- API CLIENTE ---

// 1. REGISTRO
app.post('/api/cliente/registro', (req, res) => {
    const { nombre, celular, direccion, password, sector } = req.body;
    db.run(`INSERT INTO clientes (nombre, celular, direccion, password, sector) VALUES (?,?,?,?,?)`, 
        [nombre, celular, direccion, password, sector], 
        function(err) {
            if (err) {
                res.json({ success: false, error: err.message });
            } else {
                res.json({ success: true, cliente_id: this.lastID });
            }
        }
    );
});

// 2. LOGIN
app.post('/api/cliente/login', (req, res) => {
    const { celular, password } = req.body;
    db.get(`SELECT * FROM clientes WHERE celular = ? AND password = ?`, [celular, password], (err, row) => {
        if (row) {
            res.json({ success: true, cliente: row });
        } else {
            res.json({ success: false });
        }
    });
});

// 3. CREAR PEDIDO
app.post('/api/cliente/pedido', upload.single('comprobante'), (req, res) => {
    const { cliente_id, cliente_nombre, subtotal, productos, sector, direccion } = req.body;
    const img = req.file ? '/uploads/' + req.file.filename : null;
    const tarifas = { 'Napo': 1.00, 'Sur': 2.00, 'Centro': 3.00, 'Norte': 5.00 };
    const costo = tarifas[sector] || 0;
    const total = parseFloat(subtotal) + costo;

    // Validaciones
    if (!cliente_id || !cliente_nombre || !subtotal || !productos || !sector) {
        return res.json({ success: false, error: "Datos incompletos" });
    }

    db.run(`INSERT INTO pedidos_web 
        (cliente_id, cliente_nombre, subtotal, costo_envio, total, productos, comprobante_img, sector_entrega, estado, fecha) 
        VALUES (?,?,?,?,?,?,?,?,?,datetime('now','localtime'))`, 
        [cliente_id, cliente_nombre, subtotal, costo, total, productos, img, sector, 'Verificando Pago'], 
        function(err) {
            if(err) {
                console.error('Error al crear pedido:', err);
                res.json({ success: false, error: err.message });
            } else {
                console.log(`✓ Pedido creado: #${this.lastID} - Cliente ${cliente_nombre}`);
                res.json({ success: true, pedido_id: this.lastID });
            }
        }
    );
});

// 4. VER PEDIDOS DEL CLIENTE
app.get('/api/cliente/pedidos/:cliente_id', (req, res) => {
    const { cliente_id } = req.params;
    db.all(`SELECT * FROM pedidos_web WHERE cliente_id = ? ORDER BY id DESC`, [cliente_id], (err, rows) => {
        res.json(rows || []);
    });
});

// --- PUERTO: 3000 ---
const PORT_CLIENTE = 3000;
app.listen(PORT_CLIENTE, () => {
    console.log(`\n========================================`);
    console.log(`🛍️  SERVIDOR CLIENTE ACTIVO`);
    console.log(`📍 Puerto: ${PORT_CLIENTE}`);
    console.log(`🌐 Acceso: http://localhost:${PORT_CLIENTE}`);
    console.log(`========================================\n`);
});
