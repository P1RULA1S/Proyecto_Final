const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// --- CONFIGURACIÓN DE CARPETAS ---
app.use(express.static(path.join(__dirname, '../frontend')));
app.use('/imagenes', express.static(path.join(__dirname, '../imagenes')));

// Crear carpetas si no existen
const uploadsDir = path.join(__dirname, '../uploads');
const productosDir = path.join(__dirname, '../uploads/productos');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
if (!fs.existsSync(productosDir)) fs.mkdirSync(productosDir);

app.use('/uploads', express.static(uploadsDir));

// --- CONFIGURACIÓN MULTER (Carga de archivos) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const folder = req.originalUrl.includes('/producto') ? productosDir : uploadsDir;
        cb(null, folder);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

// --- BASE DE DATOS ---
const db = new sqlite3.Database('./luiggi.db', (err) => {
    if (err) console.error("Error BD:", err.message);
    else console.log('✓ BD Conectada correctamente - SERVIDOR PRINCIPAL');
});

// Crear tablas si no existen
db.serialize(() => {
    // Tabla de clientes
    db.run(`CREATE TABLE IF NOT EXISTS clientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT,
        celular TEXT UNIQUE,
        direccion TEXT,
        password TEXT,
        sector TEXT
    )`);
    
    // Tabla de pedidos web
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
    
    // Tabla de ventas rápidas (local)
    db.run(`CREATE TABLE IF NOT EXISTS ventas_rapidas (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        monto REAL NOT NULL,
        rubro TEXT NOT NULL,
        fecha DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    // Tabla de inventario
    db.run(`CREATE TABLE IF NOT EXISTS inventario (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nombre TEXT NOT NULL UNIQUE,
        precio REAL NOT NULL,
        stock INTEGER NOT NULL,
        imagen TEXT,
        categoria TEXT DEFAULT 'General',
        fecha_agregado DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (!err) {
            // Insertar productos de prueba si la tabla está vacía
            db.get(`SELECT COUNT(*) as count FROM inventario`, (err, row) => {
                if (row.count === 0) {
                    console.log('📦 Insertando productos de prueba...');
                    const productosDemo = [
                        ['Cuaderno Universitario', 1.50, 50, '/imagenes/cuaderno.jpg', 'Papelería'],
                        ['Pack Esferos (5u)', 2.00, 30, '/imagenes/esferos.jpg', 'Papelería'],
                        ['Tijera Escolar', 1.25, 15, '/imagenes/tijera.jpg', 'Papelería'],
                        ['Resma Papel A4', 4.50, 100, '/imagenes/resma.jpg', 'Papelería'],
                        ['Perfume Floral 100ml', 12.00, 8, '/imagenes/perfume.jpg', 'Bazar'],
                        ['Pañales (20u)', 6.50, 25, '/imagenes/panales.jpg', 'Aseo']
                    ];
                    productosDemo.forEach(p => {
                        db.run(`INSERT INTO inventario (nombre, precio, stock, imagen, categoria) VALUES (?,?,?,?,?)`, p);
                    });
                } else {
                    // Actualizar productos existentes sin imagen
                    console.log('🔄 Actualizando imágenes de productos...');
                    const updates = [
                        ['Cuaderno Universitario', '/imagenes/cuaderno.jpg'],
                        ['Pack Esferos (5u)', '/imagenes/esferos.jpg'],
                        ['Tijera Escolar', '/imagenes/tijera.jpg'],
                        ['Resma Papel A4', '/imagenes/resma.jpg'],
                        ['Perfume Floral 100ml', '/imagenes/perfume.jpg'],
                        ['Pañales (20u)', '/imagenes/panales.jpg']
                    ];
                    updates.forEach(([nombre, imagen]) => {
                        db.run(`UPDATE inventario SET imagen = ? WHERE nombre = ? AND imagen IS NULL`, [imagen, nombre]);
                    });
                }
            });
        }
    });
    
    // Usuario de prueba
    db.run(`INSERT OR IGNORE INTO clientes (nombre, celular, password, sector) VALUES (?,?,?,?)`,
        ['Elvis García', '0991234567', '12345678', 'Napo'],
        (err) => {
            if(!err) console.log('✓ Usuario prueba: 0991234567 / 12345678');
        }
    );
});


// ═════════════════════════════════════════════════════════════════════════════════
// ┌─────────────────────────────────────────────────────────────────────────────┐
// │                         API PÚBLICA (Cliente Web)                            │
// └─────────────────────────────────────────────────────────────────────────────┘
// ═════════════════════════════════════════════════════════════════════════════════

// 🛍️ 1. OBTENER TODOS LOS PRODUCTOS DEL INVENTARIO (Tienda Pública)
app.get('/api/inventario', (req, res) => {
    db.all(`SELECT id, nombre, precio, stock, imagen, categoria FROM inventario ORDER BY categoria, nombre`, [], (err, rows) => {
        if (err) {
            console.error('Error al obtener inventario:', err);
            res.json([]);
        } else {
            res.json(rows || []);
        }
    });
});

// 👤 2. REGISTRO DE CLIENTE
app.post('/api/cliente/registro', (req, res) => {
    const { nombre, celular, direccion, password, sector } = req.body;
    
    if (!nombre || !celular || !password || !sector) {
        return res.json({ success: false, error: "Faltan campos requeridos" });
    }
    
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

// 🔐 3. LOGIN CLIENTE
app.post('/api/cliente/login', (req, res) => {
    const { celular, password } = req.body;
    
    db.get(`SELECT * FROM clientes WHERE celular = ? AND password = ?`, [celular, password], (err, row) => {
        if (row) {
            res.json({ success: true, cliente: row });
        } else {
            res.json({ success: false, error: "Celular o contraseña incorrectos" });
        }
    });
});

// 📦 4. CREAR PEDIDO WEB
app.post('/api/cliente/pedido', upload.single('comprobante'), (req, res) => {
    const { cliente_id, cliente_nombre, subtotal, productos, sector } = req.body;
    
    const img = req.file ? '/uploads/' + req.file.filename : null;
    const tarifas = { 'Napo': 1.00, 'Sur': 2.00, 'Centro': 3.00, 'Norte': 5.00 };
    const costo = tarifas[sector] || 0;
    const total = parseFloat(subtotal) + costo;

    db.run(`INSERT INTO pedidos_web (cliente_id, cliente_nombre, subtotal, costo_envio, total, productos, comprobante_img, sector_entrega) VALUES (?,?,?,?,?,?,?,?)`, 
        [cliente_id, cliente_nombre, subtotal, costo, total, productos, img, sector], 
        function(err) {
            if (err) {
                res.json({ success: false, error: err.message });
            } else {
                res.json({ success: true, pedido_id: this.lastID });
            }
        }
    );
});

// ═════════════════════════════════════════════════════════════════════════════════
// ┌─────────────────────────────────────────────────────────────────────────────┐
// │                    API ADMINISTRATIVO (Admin Panel)                          │
// └─────────────────────────────────────────────────────────────────────────────┘
// ═════════════════════════════════════════════════════════════════════════════════

// 🔐 5. LOGIN ADMIN
app.post('/api/admin/login', (req, res) => {
    const { u, p } = req.body;
    console.log(`[ADMIN] Intento de login: ${u}`);
    
    if (u === 'admin' && p === 'admin') {
        res.json({ success: true });
    } else {
        res.json({ success: false });
    }
});

// 📋 6. OBTENER TODOS LOS PEDIDOS
app.get('/api/admin/pedidos', (req, res) => {
    db.all(`SELECT * FROM pedidos_web ORDER BY id DESC LIMIT 50`, [], (err, rows) => {
        if (err) {
            console.error('Error:', err);
            res.json([]);
        } else {
            res.json(rows || []);
        }
    });
});

// 🔄 7. ACTUALIZAR ESTADO DE PEDIDO
app.put('/api/admin/pedidos/:id', (req, res) => {
    const { id } = req.params;
    const { estado } = req.body;
    
    if(!estado) {
        return res.json({ success: false, error: "Estado requerido" });
    }
    
    db.run(`UPDATE pedidos_web SET estado = ? WHERE id = ?`, [estado, id], function(err) {
        if(err) {
            res.json({ success: false, error: err.message });
        } else {
            console.log(`✓ Pedido #${id} → ${estado}`);
            res.json({ success: true });
        }
    });
});

// 🛒 8. OBTENER INVENTARIO (ADMIN)
app.get('/api/admin/inventario', (req, res) => {
    db.all(`SELECT * FROM inventario ORDER BY categoria, nombre`, [], (err, rows) => {
        if (err) {
            res.json([]);
        } else {
            res.json(rows || []);
        }
    });
});

// ➕ 9. AGREGAR PRODUCTO CON IMAGEN
app.post('/api/admin/inventario', upload.single('imagen'), (req, res) => {
    const { nombre, precio, stock, categoria } = req.body;
    const imagen = req.file ? '/uploads/productos/' + req.file.filename : null;
    
    if (!nombre || !precio || stock === undefined) {
        return res.json({ success: false, error: "Nombre, precio y stock requeridos" });
    }
    
    db.run(
        `INSERT INTO inventario (nombre, precio, stock, imagen, categoria) VALUES (?,?,?,?,?)`,
        [nombre, parseFloat(precio), parseInt(stock), imagen, categoria || 'General'],
        function(err) {
            if (err) {
                res.json({ success: false, error: err.message });
            } else {
                console.log(`✓ Producto: "${nombre}"`);
                res.json({ success: true, id: this.lastID });
            }
        }
    );
});

// ✏️ 10. ACTUALIZAR PRODUCTO
app.put('/api/admin/inventario/:id', upload.single('imagen'), (req, res) => {
    const { id } = req.params;
    const { nombre, precio, stock, categoria, imagen_actual } = req.body;
    const imagen = req.file ? '/uploads/productos/' + req.file.filename : imagen_actual;
    
    db.run(
        `UPDATE inventario SET nombre=?, precio=?, stock=?, imagen=?, categoria=? WHERE id=?`,
        [nombre, parseFloat(precio), parseInt(stock), imagen, categoria, id],
        function(err) {
            if (err) {
                res.json({ success: false, error: err.message });
            } else {
                res.json({ success: true });
            }
        }
    );
});

// 🗑️ 11. ELIMINAR PRODUCTO
app.delete('/api/admin/inventario/:id', (req, res) => {
    const { id } = req.params;
    
    db.run(`DELETE FROM inventario WHERE id=?`, [id], function(err) {
        if (err) {
            res.json({ success: false, error: err.message });
        } else {
            res.json({ success: true });
        }
    });
});

// 📊 12. OBTENER REPORTES FINANCIEROS
app.get('/api/admin/reportes', (req, res) => {
    // REPORTES GENERALES: Sumar pedidos por estado + ventas rápidas
    
    // Primero obtener todos los pedidos agrupados por estado
    db.all(`SELECT estado, SUM(total) as total FROM pedidos_web GROUP BY estado`, [], (err, pedidos) => {
        if (err) {
            return res.json({ success: false, error: err.message });
        }
        
        // Luego obtener total de ventas rápidas
        db.get(`SELECT SUM(monto) as total FROM ventas_rapidas`, [], (err2, ventasRapidas) => {
            if (err2) {
                return res.json({ success: false, error: err2.message });
            }
            
            // Crear objeto con todos los estados
            const reportes = {};
            pedidos.forEach(p => {
                reportes[p.estado] = p.total || 0;
            });
            
            // Agregar ventas rápidas al total de ingresos (se cuentan como Entregado)
            const totalVentasRapidas = ventasRapidas?.total || 0;
            reportes['Entregado'] = (reportes['Entregado'] || 0) + totalVentasRapidas;
            
            res.json(reportes);
        });
    });
});

// 📈 13. REPORTE MENSUAL (Incluye pedidos entregados + ventas rápidas)
app.get('/api/admin/reportes/mensual/:mes/:anno', (req, res) => {
    const { mes, anno } = req.params;
    const mesFormato = String(mes).padStart(2, '0');
    
    // Consulta unificada: pedidos entregados + ventas rápidas
    db.all(`
        SELECT 
            fecha,
            SUM(cantidad) as cantidad,
            SUM(total) as total
        FROM (
            SELECT 
                DATE(fecha) as fecha,
                COUNT(*) as cantidad,
                SUM(total) as total
            FROM pedidos_web 
            WHERE estado = 'Entregado' 
            AND strftime('%Y-%m', fecha) = '${anno}-${mesFormato}'
            GROUP BY DATE(fecha)
            
            UNION ALL
            
            SELECT 
                DATE(fecha) as fecha,
                COUNT(*) as cantidad,
                SUM(monto) as total
            FROM ventas_rapidas
            WHERE strftime('%Y-%m', fecha) = '${anno}-${mesFormato}'
            GROUP BY DATE(fecha)
        )
        GROUP BY fecha
        ORDER BY fecha ASC
    `, [], (err, rows) => {
        if (err) {
            return res.json({ success: false, error: err.message });
        }
        res.json(rows || []);
    });
});

// 💰 14. RESUMEN DE VENTAS (RÁPIDAS + WEB)
app.get('/api/admin/resumen-ventas', (req, res) => {
    db.all(`
        SELECT 
            DATE(fecha) as fecha,
            SUM(CASE WHEN tipo = 'rapida' THEN monto ELSE 0 END) as ventas_rapidas,
            SUM(CASE WHEN tipo = 'web' THEN total ELSE 0 END) as ventas_web
        FROM (
            SELECT monto as monto, NULL as total, 'rapida' as tipo, fecha FROM ventas_rapidas
            UNION ALL
            SELECT NULL as monto, total, 'web', fecha FROM pedidos_web WHERE estado = 'Entregado'
        )
        GROUP BY fecha
        ORDER BY fecha DESC
        LIMIT 30
    `, [], (err, rows) => {
        if (err) {
            res.json({ success: false });
        } else {
            res.json({ success: true, datos: rows || [] });
        }
    });
});

// 💳 15. REGISTRAR VENTA RÁPIDA
app.post('/api/admin/venta-rapida', (req, res) => {
    const { monto, rubro } = req.body;
    
    if (!monto || !rubro) {
        return res.json({ success: false, error: "Monto y rubro requeridos" });
    }
    
    db.run(`INSERT INTO ventas_rapidas (monto, rubro) VALUES (?,?)`, 
        [parseFloat(monto), rubro], 
        function(err) {
            if (err) {
                res.json({ success: false, error: err.message });
            } else {
                console.log(`✓ Venta rápida: $${monto} - ${rubro}`);
                res.json({ success: true, venta_id: this.lastID });
            }
        }
    );
});

// ═════════════════════════════════════════════════════════════════════════════════

// 🚀 INICIAR SERVIDOR
const PORT = 3001;
app.listen(PORT, () => {
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`✓ SERVIDOR ACTIVO - Sistema Bazar Luiggi`);
    console.log(`📍 Puerto: ${PORT}`);
    console.log(`\n🌐 ACCESOS:`);
    console.log(`   • Tienda: http://localhost:${PORT}/index.html`);
    console.log(`   • Admin: http://localhost:${PORT}/admin.html`);
    console.log(`\n👤 Credenciales Admin:`);
    console.log(`   • Usuario: admin`);
    console.log(`   • Contraseña: admin`);
    console.log(`\n👥 Usuario de prueba (Cliente):`);
    console.log(`   • Celular: 0991234567`);
    console.log(`   • Contraseña: 12345678`);
    console.log(`${'═'.repeat(60)}\n`);
});

