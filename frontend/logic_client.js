// frontend/logic_client.js
// API apunta al servidor en puerto 3001
const API = 'http://localhost:3001/api';

let productos = [];
let carrito = [];
let usuario = null;

const app = {
    init: async () => {
        await app.cargarProductos();
        app.renderProductos('Todo');
    },

    cargarProductos: async () => {
        try {
            const res = await fetch(`${API}/inventario`);
            const data = await res.json();
            productos = data;
            console.log(`✓ ${productos.length} productos cargados`);
        } catch (error) {
            console.error('Error cargando productos:', error);
            productos = [];
        }
    },

    renderProductos: (filtro) => {
        const grid = document.getElementById('product-grid');
        if (!grid) return;
        
        grid.innerHTML = '';
        
        // Botones de filtro
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
            if(btn.innerText === filtro) btn.classList.add('active');
        });

        const categorias = [...new Set(productos.map(p => p.categoria || 'General'))];
        const lista = filtro === 'Todo' ? productos : productos.filter(p => (p.categoria || 'General') === filtro);

        if (lista.length === 0) {
            grid.innerHTML = '<p style="grid-column:1/-1; text-align:center; color:#999; padding:40px;">Sin productos en esta categoría</p>';
            return;
        }

        lista.forEach(p => {
            const btnAction = p.stock > 0 
                ? `<div style="display:grid; grid-template-columns:1fr 60px; gap:8px; margin-top:10px;">
                    <input type="number" id="qty-${p.id}" min="1" max="${p.stock}" value="1" style="padding:8px; border:1px solid #ccc; border-radius:5px; font-size:12px;">
                    <button class="btn-outline" style="padding:8px;" onclick="app.addCarrito(${p.id})">Agregar</button>
                   </div>`
                : `<button class="btn-outline" disabled style="opacity:0.5; width:100%; margin-top:10px;">Agotado</button>`;

            const imgSrc = p.imagen ? p.imagen : 'https://placehold.co/200x200?text=Sin+Foto';

            grid.innerHTML += `
                <div class="card" style="border-radius:10px; box-shadow:0 2px 8px rgba(0,0,0,0.1); overflow:hidden;">
                    <div style="position:relative;">
                        <img src="${imgSrc}" alt="${p.nombre}" style="width:100%; height:200px; object-fit:cover;" onerror="this.src='https://placehold.co/200x200?text=No+Encontrada'">
                        <span class="stock-tag" style="position:absolute; top:8px; right:8px; background:#881337; color:white; padding:4px 8px; border-radius:5px; font-size:12px; font-weight:bold;">Stock: ${p.stock}</span>
                    </div>
                    <div style="padding:12px;">
                        <p style="margin:0 0 4px 0; font-size:12px; color:#666;">${p.categoria || 'General'}</p>
                        <h4 style="margin:4px 0; color:#1f2937; font-size:14px;">${p.nombre}</h4>
                        <span class="price" style="font-size:18px; font-weight:bold; color:#881337;">$${p.precio.toFixed(2)}</span>
                        ${btnAction}
                    </div>
                </div>
            `;
        });
    },

    filtrar: (c) => app.renderProductos(c),

    addCarrito: (id) => {
        if(!usuario) {
            alert("Por favor, inicia sesión primero");
            return app.toggleLoginModal();
        }
        
        const cantidad = parseInt(document.getElementById(`qty-${id}`).value);
        const producto = productos.find(x => x.id === id);
        
        if (cantidad <= 0) {
            return alert("Ingresa una cantidad válida");
        }
        
        if (cantidad > producto.stock) {
            return alert(`Solo hay ${producto.stock} unidades disponibles`);
        }
        
        // Agregar al carrito la cantidad especificada
        for (let i = 0; i < cantidad; i++) {
            carrito.push(producto);
        }
        
        document.getElementById('cart-count').innerText = carrito.length;
        alert(`¡${cantidad} ${producto.nombre}(s) agregado(s) al carrito!`);
        document.getElementById(`qty-${id}`).value = 1; // Resetear input
    },


    verCarrito: () => {
        document.getElementById('inicio').style.display='none';
        document.getElementById('catalogo').style.display='none';
        document.getElementById('carrito-section').style.display='block';
        
        const list = document.getElementById('cart-list');
        let sub = 0;
        list.innerHTML = carrito.map(p => {
            sub += p.precio;
            return `<div style="border-bottom:1px solid #eee; padding:5px;">${p.nombre} - $${p.precio.toFixed(2)}</div>`;
        }).join('');
        document.getElementById('subtotal').innerText = `$${sub.toFixed(2)}`;
    },

    calcEnvio: () => {
        const v = document.getElementById('sector-envio').value;
        const t = { 'Napo': 1, 'Sur': 2, 'Centro': 3, 'Norte': 5 }[v] || 0;
        const sub = parseFloat(document.getElementById('subtotal').innerText.replace('$',''));
        document.getElementById('costo-envio').innerText = `$${t.toFixed(2)}`;
        document.getElementById('total-final').innerText = `$${(sub + t).toFixed(2)}`;
    },

    enviarPedido: async () => {
        const file = document.getElementById('comprobante').files[0];
        if(!file) return alert("Debe subir el comprobante de pago");
        
        const direccion = document.getElementById('dir-entrega').value;
        const sector = document.getElementById('sector-envio').value;
        
        if(!direccion) return alert("Ingrese la dirección de entrega");
        if(!sector) return alert("Seleccione el sector");
        if(carrito.length === 0) return alert("El carrito está vacío");
        
        const fd = new FormData();
        fd.append('cliente_id', usuario.id);
        fd.append('cliente_nombre', usuario.nombre);
        fd.append('subtotal', document.getElementById('subtotal').innerText.replace('$',''));
        fd.append('sector', sector);
        fd.append('direccion', direccion);
        fd.append('productos', JSON.stringify(carrito));
        fd.append('comprobante', file);

        try {
            const res = await fetch('http://localhost:3000/api/cliente/pedido', { 
                method:'POST', 
                body:fd 
            });
            const data = await res.json();
            
            if(data.success) {
                alert(`✓ Pedido enviado exitosamente!\n\nNúmero de pedido: #${data.pedido_id}\n\nEl administrador revisará tu comprobante pronto.`);
                carrito = [];
                document.getElementById('product-grid').style.display = 'grid';
                document.getElementById('carrito-section').style.display = 'none';
                document.getElementById('cart-count').innerText = '0';
                app.verPedidos();
            } else {
                alert("Error al enviar el pedido. Intenta de nuevo.");
            }
        } catch(error) {
            console.error(error);
            alert("Error de conexión. Verifica que el servidor esté activo.");
        }
    },

    cargarPedidos: async () => {
        if(!usuario) return alert("Debes iniciar sesión");
        
        try {
            const res = await fetch(`http://localhost:3000/api/cliente/pedidos/${usuario.id}`);
            const pedidos = await res.json();
            const div = document.getElementById('lista-pedidos');
            
            if(!pedidos || pedidos.length === 0) {
                div.innerHTML = `
                    <div style="text-align:center; padding:40px; background:#f8fafc; border-radius:10px;">
                        <p style="font-size:16px; color:#718096;">📭 No hay pedidos aún</p>
                        <a href="#" onclick="app.verCarrito()" class="btn" style="margin-top:20px; display:inline-block;">Hacer mi primer pedido</a>
                    </div>
                `;
                return;
            }
            
            // Estados con colores
            const getEstadoInfo = (estado) => {
                const estadoMap = {
                    'Verificando Pago': { color: '#f59e0b', icon: '⏳', bg: '#fef3c7' },
                    'En Progreso': { color: '#3b82f6', icon: '📦', bg: '#dbeafe' },
                    'En Camino': { color: '#8b5cf6', icon: '🚚', bg: '#ede9fe' },
                    'Entregado': { color: '#10b981', icon: '✅', bg: '#d1fae5' },
                    'Rechazado': { color: '#ef4444', icon: '❌', bg: '#fee2e2' }
                };
                return estadoMap[estado] || { color: '#6b7280', icon: '❓', bg: '#f3f4f6' };
            };
            
            div.innerHTML = pedidos.map(p => {
                const estadoInfo = getEstadoInfo(p.estado);
                const fecha = new Date(p.fecha).toLocaleDateString('es-ES');
                const productos = JSON.parse(p.productos || '[]');
                
                return `
                    <div style="background:white; border:2px solid #e5e7eb; border-radius:10px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.1);">
                        <div style="background:${estadoInfo.bg}; padding:15px; border-bottom:2px solid ${estadoInfo.color}; display:flex; justify-content:space-between; align-items:center;">
                            <div>
                                <h3 style="color:${estadoInfo.color}; margin:0;">Pedido #${p.id}</h3>
                                <p style="font-size:12px; color:#6b7280; margin:5px 0 0 0;">📅 ${fecha}</p>
                            </div>
                            <div style="text-align:right;">
                                <div style="font-size:30px;">${estadoInfo.icon}</div>
                                <p style="color:${estadoInfo.color}; font-weight:600; margin:5px 0 0 0; font-size:14px;">${p.estado}</p>
                            </div>
                        </div>
                        
                        <div style="padding:20px;">
                            <h4 style="color:#1f2937; margin-top:0;">Resumen:</h4>
                            <div style="background:#f9fafb; padding:10px; border-radius:5px; margin-bottom:15px; max-height:100px; overflow-y:auto;">
                                ${productos.map(prod => `<p style="margin:5px 0; font-size:13px;">• ${prod.nombre} - $${prod.precio.toFixed(2)}</p>`).join('')}
                            </div>
                            
                            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-bottom:15px;">
                                <div style="background:#f3f4f6; padding:10px; border-radius:5px; text-align:center;">
                                    <p style="font-size:11px; color:#6b7280; margin:0;">Subtotal</p>
                                    <p style="font-size:16px; font-weight:bold; color:#1f2937; margin:5px 0 0 0;">$${p.subtotal.toFixed(2)}</p>
                                </div>
                                <div style="background:#f3f4f6; padding:10px; border-radius:5px; text-align:center;">
                                    <p style="font-size:11px; color:#6b7280; margin:0;">Envío</p>
                                    <p style="font-size:16px; font-weight:bold; color:#1f2937; margin:5px 0 0 0;">$${p.costo_envio.toFixed(2)}</p>
                                </div>
                                <div style="background:#f3f4f6; padding:10px; border-radius:5px; text-align:center;">
                                    <p style="font-size:11px; color:#6b7280; margin:0;">Total</p>
                                    <p style="font-size:16px; font-weight:bold; color:#881337; margin:5px 0 0 0;">$${p.total.toFixed(2)}</p>
                                </div>
                            </div>
                            
                            <div style="border-top:1px solid #e5e7eb; padding-top:15px;">
                                <p style="font-size:13px; margin:0 0 5px 0;"><b>📍 Sector:</b> ${p.sector_entrega}</p>
                                <p style="font-size:13px; margin:0 0 5px 0;"><b>🖼️ Comprobante:</b> 
                                    ${p.comprobante_img ? `<a href="${p.comprobante_img}" target="_blank" style="color:#3b82f6; text-decoration:underline;">Ver archivo</a>` : '<span style="color:#9ca3af;">No cargado</span>'}
                                </p>
                            </div>
                            
                            ${p.estado === 'Entregado' ? `
                                <button class="btn" style="width:100%; margin-top:10px; background:#10b981;" onclick="alert('Gracias por tu compra! 🎉')">Calificar Compra</button>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');
            
        } catch(error) {
            console.error(error);
            document.getElementById('lista-pedidos').innerHTML = '<p style="color:red;">Error al cargar los pedidos</p>';
        }
    },

    toggleLoginModal: () => {
        const m = document.getElementById('login-modal');
        m.style.display = m.style.display === 'flex' ? 'none' : 'flex';
    },

    login: async () => {
        const u = document.getElementById('login-user').value;
        const p = document.getElementById('login-pass').value;
        
        const res = await fetch('http://localhost:3000/api/cliente/login', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({celular:u, password:p})
        });
        const data = await res.json();
        
        if(data.success) {
            usuario = data.cliente;
            app.toggleLoginModal();
            document.getElementById('menu-guest').style.display='none';
            document.getElementById('menu-user').style.display='block';
            document.getElementById('user-name').innerText = usuario.nombre;
        } else {
            alert("Credenciales incorrectas (Cliente)");
        }
    },
    
    logout: () => location.reload(),
    verInicio: () => location.reload(),
    
    verPedidos: () => {
        if(!usuario) {
            alert("Debes iniciar sesión para ver tus pedidos");
            app.toggleLoginModal();
            return;
        }
        
        // Ocultar todo lo demás
        document.getElementById('inicio').style.display = 'none';
        document.getElementById('catalogo').style.display = 'none';
        document.getElementById('carrito-section').style.display = 'none';
        document.getElementById('pedidos-section').style.display = 'block';
        
        // Cargar pedidos
        app.cargarPedidos();
        
        // Scroll al inicio
        window.scrollTo(0, 0);
    }
};

app.init();