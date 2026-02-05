// frontend/logic_admin.js
// ✓ SERVIDOR EN PUERTO 3001
const API = 'http://localhost:3001/api';

const CATEGORIAS = ['Papelería', 'Bazar', 'Aseo', 'Cosméticos', 'General'];

// Variables globales para exportación
let datosReporteMensual = [];
let mesActual = '';
let annoActual = '';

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
            const res = await fetch('http://localhost:3001/api/admin/pedidos');
            const data = await res.json();
            const div = document.getElementById('orders-list');
            
            if(data.length === 0) {
                div.innerHTML = "<p style='text-align:center; padding:40px; color:#6b7280;'>📭 No hay pedidos aún</p>";
                return;
            }

            // Colores para estados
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
                            <button onclick="adm.cambiarEstado(${p.id}, 'Verificando Pago')" style="padding:8px; background:${p.estado === 'Verificando Pago' ? '#f59e0b' : '#fef3c7'}; color:#92400e; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">⏳ Verificando</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'En Progreso')" style="padding:8px; background:${p.estado === 'En Progreso' ? '#3b82f6' : '#dbeafe'}; color:#1e3a8a; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">📦 Progreso</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'En Camino')" style="padding:8px; background:${p.estado === 'En Camino' ? '#8b5cf6' : '#ede9fe'}; color:#4c1d95; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">🚚 Camino</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'Entregado')" style="padding:8px; background:${p.estado === 'Entregado' ? '#10b981' : '#d1fae5'}; color:#065f46; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">✅ Entregado</button>
                            <button onclick="adm.cambiarEstado(${p.id}, 'Rechazado')" style="padding:8px; background:${p.estado === 'Rechazado' ? '#ef4444' : '#fee2e2'}; color:#7f1d1d; border:none; border-radius:5px; cursor:pointer; font-size:11px; font-weight:600;">❌ Rechazar</button>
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
            const res = await fetch(`http://localhost:3001/api/admin/pedidos/${pedidoId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ estado: nuevoEstado })
            });
            
            const data = await res.json();
            if(data.success) {
                console.log(`✓ Pedido #${pedidoId} actualizado a: ${nuevoEstado}`);
                adm.cargarPedidos(); // Recargar lista
            } else {
                alert('Error al actualizar el pedido');
            }
        } catch(error) {
            console.error(error);
            alert('Error de conexión');
        }
    },

    // --- FUNCIONES DE INVENTARIO ---
    cargarInventario: async () => {
        try {
            const res = await fetch(`${API}/admin/inventario`);
            const productos = await res.json();
            const div = document.getElementById('inventory-list');
            
            if(productos.length === 0) {
                div.innerHTML = "<p style='text-align:center; padding:40px; color:#6b7280; grid-column:1/-1;'>📭 Sin productos en inventario</p>";
                return;
            }

            div.innerHTML = productos.map(p => `
                <div style="background:white; border-radius:10px; padding:15px; box-shadow:0 1px 3px rgba(0,0,0,0.1); display:flex; flex-direction:column;">
                    ${p.imagen ? `<img src="${p.imagen}" style="width:100%; height:180px; object-fit:cover; border-radius:5px; margin-bottom:10px;">` : `<div style="width:100%; height:180px; background:#f0f0f0; border-radius:5px; margin-bottom:10px; display:flex; align-items:center; justify-content:center; color:#999;"><i class="fa-solid fa-image"></i> Sin imagen</div>`}
                    <h4 style="margin:0 0 5px 0; color:#1f2937; font-size:14px;">${p.nombre}</h4>
                    <p style="margin:0 0 8px 0; font-size:12px; color:#6b7280;">${p.categoria || 'General'}</p>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:10px;">
                        <div style="text-align:center; background:#fef3c7; padding:5px; border-radius:5px;">
                            <p style="font-size:11px; color:#6b7280; margin:0;">Precio</p>
                            <p style="font-weight:bold; color:#881337; margin:2px 0 0 0;">$${p.precio.toFixed(2)}</p>
                        </div>
                        <div style="text-align:center; background:#dbeafe; padding:5px; border-radius:5px;">
                            <p style="font-size:11px; color:#6b7280; margin:0;">Stock</p>
                            <p style="font-weight:bold; color:#1e3a8a; margin:2px 0 0 0;">${p.stock} unidades</p>
                        </div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
                        <button onclick="adm.editarProducto(${p.id})" style="background:#3b82f6; color:white; padding:6px; border:none; border-radius:5px; cursor:pointer; font-size:12px;">✏️ Editar</button>
                        <button onclick="adm.eliminarProducto(${p.id})" style="background:#ef4444; color:white; padding:6px; border:none; border-radius:5px; cursor:pointer; font-size:12px;">🗑️ Eliminar</button>
                    </div>
                </div>
            `).join('');
        } catch(error) {
            console.error(error);
            document.getElementById('inventory-list').innerHTML = '<p style="color:red;">Error al cargar inventario</p>';
        }
    },

    agregarProducto: async () => {
        const nombre = document.getElementById('inv-nombre').value;
        const precio = parseFloat(document.getElementById('inv-precio').value);
        const stock = parseInt(document.getElementById('inv-stock').value);
        const imagenFile = document.getElementById('inv-imagen').files[0];
        const categoria = document.getElementById('inv-categoria').value;

        if (!nombre || !precio || stock === undefined) {
            return alert('Llena todos los campos requeridos: Nombre, Precio y Stock');
        }

        try {
            // Usar FormData para archivo
            const formData = new FormData();
            formData.append('nombre', nombre);
            formData.append('precio', precio);
            formData.append('stock', stock);
            formData.append('categoria', categoria);
            if (imagenFile) {
                formData.append('imagen', imagenFile);
            }

            const res = await fetch(`${API}/admin/inventario`, {
                method: 'POST',
                body: formData  // No JSON con FormData
            });
            
            const data = await res.json();
            if (data.success) {
                alert(`✓ Producto "${nombre}" agregado correctamente`);
                // Limpiar formulario
                document.getElementById('inv-nombre').value = '';
                document.getElementById('inv-precio').value = '';
                document.getElementById('inv-stock').value = '';
                document.getElementById('inv-imagen').value = '';
                document.getElementById('inv-categoria').value = '';
                // Recargar inventario
                adm.cargarInventario();
            } else {
                alert('Error al agregar producto: ' + data.error);
            }
        } catch(error) {
            console.error(error);
            alert('Error de conexión con el servidor');
        }
    },

    eliminarProducto: async (id) => {
        if (!confirm('¿Estás seguro de que deseas eliminar este producto?')) return;

        try {
            const res = await fetch(`${API}/admin/inventario/${id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' }
            });
            
            const data = await res.json();
            if (data.success) {
                alert('✓ Producto eliminado correctamente');
                adm.cargarInventario();
            } else {
                alert('Error al eliminar producto');
            }
        } catch(error) {
            console.error(error);
            alert('Error de conexión');
        }
    },

    editarProducto: async (id) => {
        alert('⚠️ Función de edición disponible próximamente');
    },

    // ═══════════════════════════════════════════════════════════════════
    // VENTA RÁPIDA
    // ═══════════════════════════════════════════════════════════════════
    
    registrarVentaRapida: async () => {
        const monto = parseFloat(document.getElementById('venta-monto').value);
        const rubro = document.getElementById('venta-rubro').value;

        if (!monto || !rubro) {
            return alert('Ingresa el monto y selecciona un rubro');
        }

        try {
            const res = await fetch(`${API}/admin/venta-rapida`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ monto, rubro })
            });
            
            const data = await res.json();
            if (data.success) {
                alert(`✓ Venta rápida de $${monto.toFixed(2)} registrada en ${rubro}`);
                document.getElementById('venta-monto').value = '';
                document.getElementById('venta-rubro').value = '';
            } else {
                alert('Error al registrar venta rápida');
            }
        } catch(error) {
            console.error(error);
            alert('Error de conexión con el servidor');
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // REPORTES
    // ═══════════════════════════════════════════════════════════════════

    cargarReportesGenerales: async () => {
        try {
            const res = await fetch(`${API}/admin/reportes`);
            const reportes = await res.json();

            const div = document.getElementById('reportes-resumen');
            
            if(!reportes || Object.keys(reportes).length === 0) {
                div.innerHTML = '<p style="text-align:center; padding:40px; color:#6b7280;">📊 Sin datos de reportes aún</p>';
                return;
            }

            // Calcular total ingresos (solo pedidos Entregados)
            const totalIngresos = (reportes['Entregado'] || 0);
            const totalPorVerificar = (reportes['Verificando Pago'] || 0);
            const totalEnProgreso = (reportes['En Progreso'] || 0);
            const totalEnCamino = (reportes['En Camino'] || 0);
            const totalRechazados = (reportes['Rechazado'] || 0);

            div.innerHTML = `
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:20px; margin-bottom:30px;">
                    
                    <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color:white; padding:20px; border-radius:10px; box-shadow:0 4px 6px rgba(0,0,0,0.1);">
                        <p style="margin:0; font-size:12px; opacity:0.9;">💰 Ingresos (Entregados)</p>
                        <p style="margin:5px 0 0 0; font-size:32px; font-weight:bold;">$${totalIngresos.toFixed(2)}</p>
                    </div>

                    <div style="background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color:white; padding:20px; border-radius:10px; box-shadow:0 4px 6px rgba(0,0,0,0.1);">
                        <p style="margin:0; font-size:12px; opacity:0.9;">⏳ Por Verificar</p>
                        <p style="margin:5px 0 0 0; font-size:32px; font-weight:bold;">$${totalPorVerificar.toFixed(2)}</p>
                    </div>

                    <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); color:white; padding:20px; border-radius:10px; box-shadow:0 4px 6px rgba(0,0,0,0.1);">
                        <p style="margin:0; font-size:12px; opacity:0.9;">📦 En Progreso</p>
                        <p style="margin:5px 0 0 0; font-size:32px; font-weight:bold;">$${totalEnProgreso.toFixed(2)}</p>
                    </div>

                    <div style="background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%); color:white; padding:20px; border-radius:10px; box-shadow:0 4px 6px rgba(0,0,0,0.1);">
                        <p style="margin:0; font-size:12px; opacity:0.9;">🚚 En Camino</p>
                        <p style="margin:5px 0 0 0; font-size:32px; font-weight:bold;">$${totalEnCamino.toFixed(2)}</p>
                    </div>

                    <div style="background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color:white; padding:20px; border-radius:10px; box-shadow:0 4px 6px rgba(0,0,0,0.1);">
                        <p style="margin:0; font-size:12px; opacity:0.9;">❌ Rechazados</p>
                        <p style="margin:5px 0 0 0; font-size:32px; font-weight:bold;">$${totalRechazados.toFixed(2)}</p>
                    </div>

                    <div style="background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%); color:white; padding:20px; border-radius:10px; box-shadow:0 4px 6px rgba(0,0,0,0.1);">
                        <p style="margin:0; font-size:12px; opacity:0.9;">📊 Total Registrado</p>
                        <p style="margin:5px 0 0 0; font-size:32px; font-weight:bold;">$${(totalPorVerificar + totalEnProgreso + totalEnCamino + totalIngresos + totalRechazados).toFixed(2)}</p>
                    </div>

                </div>

                <div style="background:white; padding:20px; border-radius:10px; box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                    <h3 style="margin:0 0 15px 0; color:#1f2937;">📈 Distribución por Estado</h3>
                    <table style="width:100%; border-collapse:collapse;">
                        <thead>
                            <tr style="background:#f3f4f6; border-bottom:2px solid #e5e7eb;">
                                <th style="padding:10px; text-align:left; color:#374151; font-weight:600;">Estado</th>
                                <th style="padding:10px; text-align:right; color:#374151; font-weight:600;">Monto Total</th>
                                <th style="padding:10px; text-align:center; color:#374151; font-weight:600;">Porcentaje</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr style="border-bottom:1px solid #e5e7eb;">
                                <td style="padding:10px; color:#6b7280;">✅ Entregado</td>
                                <td style="padding:10px; text-align:right; color:#10b981; font-weight:bold;">$${totalIngresos.toFixed(2)}</td>
                                <td style="padding:10px; text-align:center; color:#10b981; font-weight:bold;">${((totalIngresos / (totalPorVerificar + totalEnProgreso + totalEnCamino + totalIngresos + totalRechazados)) * 100).toFixed(1)}%</td>
                            </tr>
                            <tr style="border-bottom:1px solid #e5e7eb;">
                                <td style="padding:10px; color:#6b7280;">⏳ Verificando Pago</td>
                                <td style="padding:10px; text-align:right; color:#f59e0b; font-weight:bold;">$${totalPorVerificar.toFixed(2)}</td>
                                <td style="padding:10px; text-align:center; color:#f59e0b; font-weight:bold;">${((totalPorVerificar / (totalPorVerificar + totalEnProgreso + totalEnCamino + totalIngresos + totalRechazados)) * 100).toFixed(1)}%</td>
                            </tr>
                            <tr style="border-bottom:1px solid #e5e7eb;">
                                <td style="padding:10px; color:#6b7280;">📦 En Progreso</td>
                                <td style="padding:10px; text-align:right; color:#3b82f6; font-weight:bold;">$${totalEnProgreso.toFixed(2)}</td>
                                <td style="padding:10px; text-align:center; color:#3b82f6; font-weight:bold;">${((totalEnProgreso / (totalPorVerificar + totalEnProgreso + totalEnCamino + totalIngresos + totalRechazados)) * 100).toFixed(1)}%</td>
                            </tr>
                            <tr style="border-bottom:1px solid #e5e7eb;">
                                <td style="padding:10px; color:#6b7280;">🚚 En Camino</td>
                                <td style="padding:10px; text-align:right; color:#8b5cf6; font-weight:bold;">$${totalEnCamino.toFixed(2)}</td>
                                <td style="padding:10px; text-align:center; color:#8b5cf6; font-weight:bold;">${((totalEnCamino / (totalPorVerificar + totalEnProgreso + totalEnCamino + totalIngresos + totalRechazados)) * 100).toFixed(1)}%</td>
                            </tr>
                            <tr>
                                <td style="padding:10px; color:#6b7280;">❌ Rechazado</td>
                                <td style="padding:10px; text-align:right; color:#ef4444; font-weight:bold;">$${totalRechazados.toFixed(2)}</td>
                                <td style="padding:10px; text-align:center; color:#ef4444; font-weight:bold;">${((totalRechazados / (totalPorVerificar + totalEnProgreso + totalEnCamino + totalIngresos + totalRechazados)) * 100).toFixed(1)}%</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            `;
        } catch(error) {
            console.error(error);
            document.getElementById('reportes-resumen').innerHTML = '<p style="color:red;">Error al cargar reportes generales</p>';
        }
    },

    cargarReporteMensual: async () => {
        const mes = parseInt(document.getElementById('reporte-mes').value);
        const anno = parseInt(document.getElementById('reporte-anno').value);

        if (!mes || !anno) {
            return alert('Selecciona mes y año');
        }

        try {
            const res = await fetch(`${API}/admin/reportes/mensual/${mes}/${anno}`);
            const reportes = await res.json();

            const div = document.getElementById('reportes-mensual');

            if(!reportes || reportes.length === 0) {
                div.innerHTML = `<p style="text-align:center; padding:40px; color:#6b7280;">📊 No hay datos para ${new Date(anno, mes-1).toLocaleDateString('es-ES', {month:'long', year:'numeric'})}</p>`;
                document.getElementById('botones-exportacion').style.display = 'none';
                return;
            }

            // Guardar datos para exportación
            datosReporteMensual = reportes;
            mesActual = mes;
            annoActual = anno;

            const totalMes = reportes.reduce((sum, r) => sum + r.total, 0);
            const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

            div.innerHTML = `
                <div style="background:white; padding:20px; border-radius:10px; box-shadow:0 1px 3px rgba(0,0,0,0.1); margin-bottom:20px;">
                    <h3 style="margin:0 0 10px 0; color:#1f2937;">📅 Reporte: ${meses[mes-1]} ${anno}</h3>
                    <p style="margin:0; color:#6b7280; font-size:14px;">Total de ingresos: <strong style="color:#10b981; font-size:18px;">$${totalMes.toFixed(2)}</strong></p>
                </div>

                <div style="background:white; padding:20px; border-radius:10px; box-shadow:0 1px 3px rgba(0,0,0,0.1); overflow-x:auto;">
                    <table style="width:100%; border-collapse:collapse;">
                        <thead>
                            <tr style="background:#f3f4f6; border-bottom:2px solid #e5e7eb;">
                                <th style="padding:12px; text-align:left; color:#374151; font-weight:600;">📅 Día</th>
                                <th style="padding:12px; text-align:center; color:#374151; font-weight:600;">📦 Cantidad Pedidos</th>
                                <th style="padding:12px; text-align:right; color:#374151; font-weight:600;">💰 Monto</th>
                                <th style="padding:12px; text-align:center; color:#374151; font-weight:600;">📊 % del Mes</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${reportes.map((r, idx) => {
                                const fecha = new Date(r.fecha).toLocaleDateString('es-ES', {weekday:'short', day:'2-digit', month:'short'});
                                const porcentaje = ((r.total / totalMes) * 100).toFixed(1);
                                const colorFondo = idx % 2 === 0 ? '#ffffff' : '#f9fafb';
                                return `
                                    <tr style="border-bottom:1px solid #e5e7eb; background:${colorFondo};">
                                        <td style="padding:12px; color:#1f2937; font-weight:500;">${fecha}</td>
                                        <td style="padding:12px; text-align:center; color:#6b7280;"><strong style="color:#374151;">${r.cantidad}</strong></td>
                                        <td style="padding:12px; text-align:right; color:#10b981; font-weight:bold;">$${r.total.toFixed(2)}</td>
                                        <td style="padding:12px; text-align:center;">
                                            <div style="background:#dbeafe; color:#1e3a8a; padding:4px 8px; border-radius:4px; display:inline-block; font-size:12px; font-weight:600;">${porcentaje}%</div>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                        <tfoot>
                            <tr style="background:#f3f4f6; border-top:2px solid #e5e7eb; font-weight:bold;">
                                <td style="padding:12px; color:#1f2937;">TOTAL MES</td>
                                <td style="padding:12px; text-align:center; color:#1f2937;">${reportes.reduce((sum, r) => sum + r.cantidad, 0)}</td>
                                <td style="padding:12px; text-align:right; color:#10b981;">$${totalMes.toFixed(2)}</td>
                                <td style="padding:12px; text-align:center; color:#1f2937;">100%</td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            `;

            // Mostrar botones de exportación
            document.getElementById('botones-exportacion').style.display = 'block';

        } catch(error) {
            console.error(error);
            document.getElementById('reportes-mensual').innerHTML = '<p style="color:red;">Error al cargar reporte mensual</p>';
            document.getElementById('botones-exportacion').style.display = 'none';
        }
    },

    // ═══════════════════════════════════════════════════════════════════
    // EXPORTACIÓN DE REPORTES
    // ═══════════════════════════════════════════════════════════════════

    exportarPDF: () => {
        if (!datosReporteMensual || datosReporteMensual.length === 0) {
            return alert('No hay datos para exportar. Carga un reporte primero.');
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const titulo = `Reporte de Ventas - ${meses[mesActual-1]} ${annoActual}`;
        const totalMes = datosReporteMensual.reduce((sum, r) => sum + r.total, 0);

        // Encabezado
        doc.setFontSize(18);
        doc.setTextColor(136, 19, 55); // #881337
        doc.text('BAZAR LUIGGI', 105, 20, { align: 'center' });
        
        doc.setFontSize(14);
        doc.setTextColor(0, 0, 0);
        doc.text(titulo, 105, 30, { align: 'center' });

        doc.setFontSize(12);
        doc.setTextColor(100, 100, 100);
        doc.text(`Total de Ingresos: $${totalMes.toFixed(2)}`, 105, 38, { align: 'center' });

        // Tabla
        const tableData = datosReporteMensual.map(r => {
            const fecha = new Date(r.fecha).toLocaleDateString('es-ES', {weekday:'short', day:'2-digit', month:'short', year:'numeric'});
            const porcentaje = ((r.total / totalMes) * 100).toFixed(1);
            return [
                fecha,
                r.cantidad.toString(),
                `$${r.total.toFixed(2)}`,
                `${porcentaje}%`
            ];
        });

        // Agregar fila de totales
        tableData.push([
            'TOTAL MES',
            datosReporteMensual.reduce((sum, r) => sum + r.cantidad, 0).toString(),
            `$${totalMes.toFixed(2)}`,
            '100%'
        ]);

        doc.autoTable({
            head: [['Fecha', 'Cantidad', 'Monto', '% del Mes']],
            body: tableData,
            startY: 45,
            theme: 'grid',
            headStyles: { 
                fillColor: [136, 19, 55],
                textColor: [255, 255, 255],
                fontStyle: 'bold'
            },
            styles: {
                fontSize: 10,
                cellPadding: 5
            },
            columnStyles: {
                0: { cellWidth: 60 },
                1: { halign: 'center', cellWidth: 35 },
                2: { halign: 'right', cellWidth: 40 },
                3: { halign: 'center', cellWidth: 35 }
            },
            footStyles: {
                fillColor: [243, 244, 246],
                textColor: [0, 0, 0],
                fontStyle: 'bold'
            }
        });

        // Pie de página
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Generado: ${new Date().toLocaleDateString('es-ES')} - Página ${pageCount}`, 105, 285, { align: 'center' });

        // Guardar
        doc.save(`Reporte_${meses[mesActual-1]}_${annoActual}.pdf`);
        console.log('✓ PDF exportado correctamente');
    },

    exportarExcel: () => {
        if (!datosReporteMensual || datosReporteMensual.length === 0) {
            return alert('No hay datos para exportar. Carga un reporte primero.');
        }

        const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        const totalMes = datosReporteMensual.reduce((sum, r) => sum + r.total, 0);

        // Preparar datos para Excel
        const excelData = datosReporteMensual.map(r => {
            const fecha = new Date(r.fecha).toLocaleDateString('es-ES', {weekday:'short', day:'2-digit', month:'short', year:'numeric'});
            const porcentaje = ((r.total / totalMes) * 100).toFixed(1);
            return {
                'Fecha': fecha,
                'Cantidad Pedidos': r.cantidad,
                'Monto': parseFloat(r.total.toFixed(2)),
                '% del Mes': parseFloat(porcentaje)
            };
        });

        // Agregar fila de totales
        excelData.push({
            'Fecha': 'TOTAL MES',
            'Cantidad Pedidos': datosReporteMensual.reduce((sum, r) => sum + r.cantidad, 0),
            'Monto': parseFloat(totalMes.toFixed(2)),
            '% del Mes': 100
        });

        // Crear hoja de cálculo
        const ws = XLSX.utils.json_to_sheet(excelData);

        // Ajustar anchos de columna
        ws['!cols'] = [
            { wch: 25 },  // Fecha
            { wch: 18 },  // Cantidad
            { wch: 15 },  // Monto
            { wch: 12 }   // Porcentaje
        ];

        // Crear libro
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, `${meses[mesActual-1]} ${annoActual}`);

        // Agregar metadata
        wb.Props = {
            Title: `Reporte de Ventas - ${meses[mesActual-1]} ${annoActual}`,
            Subject: "Reporte Financiero",
            Author: "Bazar Luiggi",
            CreatedDate: new Date()
        };

        // Guardar archivo
        XLSX.writeFile(wb, `Reporte_${meses[mesActual-1]}_${annoActual}.xlsx`);
        console.log('✓ Excel exportado correctamente');
    }
};