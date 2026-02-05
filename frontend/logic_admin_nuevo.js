// frontend/logic_admin.js
// ✓ SERVIDOR EN PUERTO 3001
const API = 'http://localhost:3001/api';

const CATEGORIAS = ['Papelería', 'Bazar', 'Aseo', 'Cosméticos', 'General'];

const adm = {
    // ═══════════════════════════════════════════════════════════════════
    // AUTENTICACIÓN
    // ═══════════════════════════════════════════════════════════════════
    login: async () => {
        const u = document.getElementById('adm-user').value;
        const p = document.getElementById('adm-pass').value;

        if(!u || !p) return alert("Ingrese usuario y contraseña");

        try {
            const res = await fetch(API + '/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ u: u, p: p })
            });
            
            const data = await res.json();

            if (data.success) {
                document.getElementById('admin-login-screen').style.display = 'none';
                document.getElementById('admin-content').style.display = 'block';
                adm.cargarPedidos();
                console.log('✓ Sesión iniciada');
            } else {
                alert("Usuario o Contraseña incorrectos\nPrueba: admin / admin");
            }
        } catch (error) {
            console.error(error);
            alert("Error de conexión con el servidor\nAsegúrate que 'node server-admin.js' está corriendo en puerto 3001");
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // NAVEGACIÓN ENTRE VISTAS
    // ═══════════════════════════════════════════════════════════════════
    verVista: (id) => {
        document.getElementById('view-pedidos').style.display = 'none';
        document.getElementById('view-inventario').style.display = 'none';
        document.getElementById('view-venta-rapida').style.display = 'none';
        document.getElementById('view-reportes').style.display = 'none';
        document.getElementById('view-' + id).style.display = 'block';
        
        if (id === 'inventario') {
            adm.cargarInventario();
        } else if (id === 'reportes') {
            adm.cargarReportesGenerales();
        } else if (id === 'pedidos') {
            adm.cargarPedidos();
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // GESTIÓN DE PEDIDOS
    // ═══════════════════════════════════════════════════════════════════
    cargarPedidos: async () => {
        try {
            const res = await fetch(`${API}/admin/pedidos`);
            const data = await res.json();
            const div = document.getElementById('orders-list');
            
            if(data.length === 0) {
                div.innerHTML = "<p style='text-align:center; padding:40px; color:#6b7280;'>📭 No hay pedidos aún</p>";
                return;
            }

            const getEstadoInfo = (estado) => {
                const map = {
                    'Verificando Pago': { color: '#f59e0b', icon: '⏳', bg: '#fef3c7' },
                    'En Progreso': { color: '#3b82f6', icon: '📦', bg: '#dbeafe' },
                    'En Camino': { color: '#8b5cf6', icon: '🚚', bg: '#ede9fe' },
                    'Entregado': { color: '#10b981', icon: '✅', bg: '#d1fae5' },
                    'Rechazado': { color: '#ef4444', icon: '❌', bg: '#fee2e2' }
                };
                return map[estado] || { color: '#6b7280', icon: '❓', bg: '#f3f4f6' };
            };

            div.innerHTML = data.map(p => {
                const estadoInfo = getEstadoInfo(p.estado);
                const fecha = new Date(p.fecha).toLocaleDateString('es-ES');
                const productos = JSON.parse(p.productos || '[]');
                
                return `
                    <div style="background:white; border-radius:10px; padding:20px; margin-bottom:20px; box-shadow:0 1px 3px rgba(0,0,0,0.2); border-left:5px solid ${estadoInfo.color};">
                        
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                            <div>
                                <h3 style="margin:0; color:#1f2937;">Pedido #${p.id}</h3>
                                <p style="margin:5px 0 0 0; font-size:12px; color:#6b7280;">👤 ${p.cliente_nombre}</p>
                            </div>
                            <div style="text-align:right;">
                                <p style="font-size:12px; color:#6b7280; margin:0;">📅 ${fecha}</p>
                                <p style="font-size:28px; margin:0;">${estadoInfo.icon}</p>
                                <p style="color:${estadoInfo.color}; font-weight:600; margin:5px 0 0 0;">${p.estado}</p>
                            </div>
                        </div>

                        <div style="background:#f9fafb; padding:10px; border-radius:5px; margin-bottom:15px;">
                            <p style="margin:0 0 8px 0; font-weight:600; font-size:13px; color:#374151;">📦 Productos:</p>
                            ${productos.map(prod => `<p style="margin:3px 0; font-size:12px; color:#6b7280;">• ${prod.nombre} - $${prod.precio.toFixed(2)}</p>`).join('')}
                        </div>

                        <div style="display:grid; grid-template-columns:1fr 1fr 1fr 1fr; gap:10px; margin-bottom:15px;">
                            <div style="text-align:center; background:#f3f4f6; padding:8px; border-radius:5px;">
                                <p style="font-size:11px; color:#6b7280; margin:0;">Subtotal</p>
                                <p style="font-weight:bold; color:#881337; margin:3px 0 0 0;">$${p.subtotal.toFixed(2)}</p>
                            </div>
                            <div style="text-align:center; background:#f3f4f6; padding:8px; border-radius:5px;">
                                <p style="font-size:11px; color:#6b7280; margin:0;">Envío</p>
                                <p style="font-weight:bold; color:#881337; margin:3px 0 0 0;">$${p.costo_envio.toFixed(2)}</p>
                            </div>
                            <div style="text-align:center; background:#f3f4f6; padding:8px; border-radius:5px;">
                                <p style="font-size:11px; color:#6b7280; margin:0;">Total</p>
                                <p style="font-weight:bold; color:#881337; margin:3px 0 0 0;">$${p.total.toFixed(2)}</p>
                            </div>
                            <div style="text-align:center; background:#f3f4f6; padding:8px; border-radius:5px;">
                                <p style="font-size:11px; color:#6b7280; margin:0;">Sector</p>
                                <p style="font-weight:bold; color:#881337; margin:3px 0 0 0;">${p.sector_entrega}</p>
                            </div>
                        </div>

                        <div style="border-top:1px solid #e5e7eb; padding-top:15px; margin-bottom:15px;">
                            <p style="margin:0 0 5px 0; font-size:12px;"><b>🖼️ Comprobante:</b> 
                                ${p.comprobante_img ? `<a href="${p.comprobante_img}" target="_blank" style="color:#3b82f6; text-decoration:underline;">Ver comprobante</a>` : '<span style="color:#ef4444;">No cargado</span>'}
                            </p>
                        </div>

                        <div style="display:grid; grid-template-columns:repeat(5,1fr); gap:8px;">
                            <button onclick="adm.cambiarEstado(${p.id}, 'Verificando Pago')" style="padding:8px; background:${p.estado === 'Verificando Pago' ? '#f59e0b' : '#fef3c7'}; color:#92400e; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">⏳</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'En Progreso')" style="padding:8px; background:${p.estado === 'En Progreso' ? '#3b82f6' : '#dbeafe'}; color:#1e3a8a; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">📦</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'En Camino')" style="padding:8px; background:${p.estado === 'En Camino' ? '#8b5cf6' : '#ede9fe'}; color:#4c1d95; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">🚚</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'Entregado')" style="padding:8px; background:${p.estado === 'Entregado' ? '#10b981' : '#d1fae5'}; color:#065f46; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">✅</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'Rechazado')" style="padding:8px; background:${p.estado === 'Rechazado' ? '#ef4444' : '#fee2e2'}; color:#7f1d1d; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">❌</button>
                        </div>
                    </div>
                `;
            }).join('');
        } catch(error) {
            console.error(error);
            document.getElementById('orders-list').innerHTML = '<p style="color:red;">Error al cargar pedidos</p>';
        }
    },

    cambiarEstado: async (pedidoId, nuevoEstado) => {
        try {
            const res = await fetch(`${API}/admin/pedidos/${pedidoId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ estado: nuevoEstado })
            });
            
            const data = await res.json();
            if(data.success) {
                adm.cargarPedidos();
            } else {
                alert('Error al actualizar el pedido');
            }
        } catch(error) {
            alert('Error de conexión');
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // GESTIÓN DE INVENTARIO
    // ═══════════════════════════════════════════════════════════════════
    cargarInventario: async () => {
        try {
            const res = await fetch(`${API}/admin/inventario`);
            const productos = await res.json();
            const div = document.getElementById('inventory-list');
            
            if(productos.length === 0) {
                div.innerHTML = "<p style='text-align:center; padding:40px; color:#6b7280; grid-column:1/-1;'>📭 Sin productos</p>";
                return;
            }

            div.innerHTML = productos.map(p => `
                <div style="background:white; border-radius:10px; padding:15px; box-shadow:0 1px 3px rgba(0,0,0,0.1); display:flex; flex-direction:column;">
                    ${p.imagen ? `<img src="${p.imagen}" style="width:100%; height:180px; object-fit:cover; border-radius:5px; margin-bottom:10px;">` : `<div style="width:100%; height:180px; background:#f0f0f0; border-radius:5px; margin-bottom:10px; display:flex; align-items:center; justify-content:center; color:#999;"><i class="fa-solid fa-image"></i></div>`}
                    <h4 style="margin:0 0 5px 0; color:#1f2937; font-size:14px;">${p.nombre}</h4>
                    <p style="margin:0 0 8px 0; font-size:12px; color:#6b7280;">${p.categoria || 'General'}</p>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
                        <div style="text-align:center; background:#fef3c7; padding:5px; border-radius:5px;">
                            <p style="font-size:11px; color:#6b7280; margin:0;">Precio</p>
                            <p style="font-weight:bold; color:#881337; margin:2px 0 0 0;">$${p.precio.toFixed(2)}</p>
                        </div>
                        <div style="text-align:center; background:#dbeafe; padding:5px; border-radius:5px;">
                            <p style="font-size:11px; color:#6b7280; margin:0;">Stock</p>
                            <p style="font-weight:bold; color:#1e3a8a; margin:2px 0 0 0;">${p.stock} u</p>
                        </div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <button onclick="alert('Edición próximamente')" style="background:#3b82f6; color:white; padding:6px; border:none; border-radius:5px; cursor:pointer; font-size:12px;">✏️</button>
                        <button onclick="adm.eliminarProducto(${p.id})" style="background:#ef4444; color:white; padding:6px; border:none; border-radius:5px; cursor:pointer; font-size:12px;">🗑️</button>
                    </div>
                </div>
            `).join('');
        } catch(error) {
            console.error(error);
            document.getElementById('inventory-list').innerHTML = '<p style="color:red;">Error cargando</p>';
        }
    },

    agregarProducto: async () => {
        const nombre = document.getElementById('inv-nombre').value;
        const precio = document.getElementById('inv-precio').value;
        const stock = document.getElementById('inv-stock').value;
        const categoria = document.getElementById('inv-categoria').value;
        const imagenFile = document.getElementById('inv-imagen').files[0];

        if (!nombre || !precio || !stock || !categoria) {
            return alert('Completa todos los campos');
        }

        const formData = new FormData();
        formData.append('nombre', nombre);
        formData.append('precio', precio);
        formData.append('stock', stock);
        formData.append('categoria', categoria);
        if (imagenFile) {
            formData.append('imagen', imagenFile);
        }

        try {
            const res = await fetch(`${API}/admin/inventario`, {
                method: 'POST',
                body: formData
            });
            
            const data = await res.json();
            if (data.success) {
                alert(`✓ "${nombre}" agregado`);
                document.getElementById('form-producto').reset();
                adm.cargarInventario();
            } else {
                alert('Error: ' + data.error);
            }
        } catch(error) {
            console.error(error);
            alert('Error de conexión');
        }
    },

    eliminarProducto: async (id) => {
        if (!confirm('¿Eliminar este producto?')) return;

        try {
            const res = await fetch(`${API}/admin/inventario/${id}`, {
                method: 'DELETE'
            });
            
            const data = await res.json();
            if (data.success) {
                alert('✓ Producto eliminado');
                adm.cargarInventario();
            }
        } catch(error) {
            alert('Error de conexión');
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // VENTA RÁPIDA
    // ═══════════════════════════════════════════════════════════════════
    registrarVentaRapida: async () => {
        const monto = document.getElementById('monto-venta').value;
        const rubro = document.getElementById('rubro-venta').value;

        if (!monto || !rubro) {
            return alert('Selecciona categoría e ingresa un monto');
        }

        try {
            const res = await fetch(`${API}/admin/venta-rapida`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ monto: parseFloat(monto), rubro })
            });
            
            const data = await res.json();
            if (data.success) {
                document.getElementById('venta-resultado').innerText = `✅ Venta de $${monto} registrada`;
                document.getElementById('venta-resultado').style.display = 'block';
                document.getElementById('monto-venta').value = '';
                document.getElementById('rubro-venta').value = '';
                setTimeout(() => {
                    document.getElementById('venta-resultado').style.display = 'none';
                }, 3000);
            }
        } catch(error) {
            alert('Error al registrar');
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // REPORTES
    // ═══════════════════════════════════════════════════════════════════
    cargarReportesGenerales: async () => {
        try {
            const res = await fetch(`${API}/admin/reportes`);
            const data = await res.json();

            if (data.success && data.datos) {
                const total = data.datos.reduce((sum, d) => sum + (d.total_ingresos || 0), 0);
                const pedidos = data.datos.reduce((sum, d) => sum + (d.num_pedidos || 0), 0);
                
                document.getElementById('reporte-total').innerText = total.toFixed(2);
                document.getElementById('reporte-pedidos').innerText = pedidos;
            }
        } catch(error) {
            console.error(error);
        }
    },

    cargarReporteMensual: async () => {
        const mes = document.getElementById('mes-reporte').value;
        const anno = document.getElementById('anno-reporte').value;

        try {
            const res = await fetch(`${API}/admin/reportes/mensual/${mes}/${anno}`);
            const data = await res.json();

            const div = document.getElementById('reporte-detalle');

            if (data.success && data.datos && data.datos.length > 0) {
                let html = '<div style="overflow-x:auto;"><table style="width:100%; border-collapse:collapse;">';
                html += '<tr style="background:#f3f4f6; border-bottom:2px solid #ccc;"><th style="padding:10px; text-align:left;">Día</th><th style="padding:10px; text-align:left;">Cantidad</th><th style="padding:10px; text-align:left;">Total</th></tr>';
                
                data.datos.forEach(row => {
                    html += `<tr style="border-bottom:1px solid #eee;">`;
                    html += `<td style="padding:10px;">${row.dia}</td>`;
                    html += `<td style="padding:10px;">${row.cantidad}</td>`;
                    html += `<td style="padding:10px; font-weight:bold; color:#881337;">$${row.total.toFixed(2)}</td>`;
                    html += `</tr>`;
                });
                
                html += '</table></div>';
                div.innerHTML = html;
            } else {
                div.innerHTML = '<p style="text-align:center; color:#6b7280;">Sin datos para este período</p>';
            }
        } catch(error) {
            document.getElementById('reporte-detalle').innerHTML = '<p style="color:red;">Error cargando reporte</p>';
        }
    }
};
