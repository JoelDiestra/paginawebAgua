// ══════════════════════════════════════════════════
//  dashboard.js — AquaNuestra Admin (VERSIÓN LIMPIA)
// ══════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {

  // ── 1. VERIFICAR SESIÓN ADMIN ─────────────────
  const usuario = JSON.parse(localStorage.getItem('usuarioActivo') || 'null');
  if (!usuario || usuario.tipo !== 'admin') {
    window.location.href = '../pages/login.html';
    return;
  }

  // ── 2. INICIALIZAR ────────────────────────────
  if (typeof initAdminPage === 'function') initAdminPage('dashboard');
  if (typeof productosStore !== 'undefined') productosStore.init();

  // ── 3. BIENVENIDA (solo al venir del login) ───
  if (sessionStorage.getItem('mostrarBienvenida') === 'admin') {
    sessionStorage.removeItem('mostrarBienvenida');
    const overlay  = document.getElementById('welcome-overlay');
    const box      = document.getElementById('welcome-box');
    const userText = document.getElementById('welcome-user-text');
    if (overlay) {
      if (userText) userText.textContent = `Bienvenido, ${usuario.nombre || 'Administrador'} 👋`;
      overlay.style.opacity       = '1';
      overlay.style.pointerEvents = 'all';
      if (box) box.style.transform = 'scale(1)';
      setTimeout(() => {
        overlay.style.opacity       = '0';
        overlay.style.pointerEvents = 'none';
        if (box) box.style.transform = 'scale(0.8)';
      }, 2800);
    }
  }

  // ── 4. NOMBRE Y AVATAR EN SIDEBAR/HEADER ─────
  const nombre  = usuario.nombre || 'Administrador';
  const inicial = nombre.charAt(0).toUpperCase();

  ['avatar-lateral', 'avatar-superior'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = inicial;
  });
  const elLateral  = document.getElementById('usuario-lateral');
  const elSuperior = document.getElementById('usuario-superior');
  if (elLateral)  elLateral.textContent  = nombre;
  if (elSuperior) elSuperior.textContent = nombre;

  // ── 5. CLICK BADGE ADMIN → VER PERFIL ────────
  const adminBadge = document.querySelector('.admin-badge');
  if (adminBadge) {
    adminBadge.style.cursor = 'pointer';
    adminBadge.addEventListener('click', () => {
      Swal.fire({
        title: `<strong>${nombre}</strong>`,
        html: `<div style="text-align:left;font-size:14px;color:#444;line-height:2">
                 <p><b>Email:</b> ${usuario.email || 'admin@gmail.com'}</p>
                 <p><b>Rol:</b> Administrador</p>
                 <p><b>Sesión:</b> Activa</p>
               </div>`,
        icon: 'info',
        iconColor: '#0071e3',
        confirmButtonText: 'Cerrar sesión',
        showCancelButton: true,
        cancelButtonText: 'Volver',
        confirmButtonColor: '#ea4335',
        cancelButtonColor: '#86868b',
      }).then(r => { if (r.isConfirmed) cerrarSesion(); });
    });
  }

  // ── 6. FECHA ACTUAL ───────────────────────────
  const fechaEl = document.getElementById('fecha-actual');
  if (fechaEl) {
    fechaEl.textContent = new Date().toLocaleDateString('es-PE', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  }

  // ── 7. MÉTRICAS ───────────────────────────────
  const pedidosTodos = pedidosStore.get();
  const clientes     = usuariosStore.get();
  const productos    = productosStore.getActivos();

  const ventasHoy = pedidosTodos
    .filter(p => typeof esPedidoDeHoy === 'function' ? esPedidoDeHoy(p) : true)
    .reduce((s, p) => s + Number(p.total || 0), 0);

  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  set('ventasHoy',      'S/ ' + ventasHoy.toFixed(2));
  set('totalPedidos',   pedidosTodos.length);
  set('totalClientes',  clientes.length);
  set('totalProductos', productos.length);

  // ── 8. TABLA PEDIDOS ──────────────────────────
  renderTabla(pedidosTodos.slice(0, 10));

  // ── 9. BUSCADOR ───────────────────────────────
  const buscarEl = document.getElementById('buscar');
  if (buscarEl) {
    buscarEl.addEventListener('input', () => {
      const q = buscarEl.value.toLowerCase().trim();
      const filtrados = pedidosTodos.filter(p =>
        String(p.id || '').toLowerCase().includes(q) ||
        (p.cliente || '').toLowerCase().includes(q) ||
        (p.estado  || '').toLowerCase().includes(q)
      );
      renderTabla(filtrados.slice(0, 10));
    });
  }

  // ── 10. NOTIFICACIONES ────────────────────────
  const pendientes = pedidosTodos.filter(p =>
    (p.estado || '').toLowerCase().includes('pend') ||
    (p.estado || '').toLowerCase().includes('nuevo') ||
    !p.estado
  );

  const btnNotif = document.querySelector('.btn-notif');
  const dot      = document.querySelector('.notif-dot');

  if (btnNotif) {
    if (dot) dot.style.display = pendientes.length > 0 ? 'block' : 'none';
    if (pendientes.length > 0)
      btnNotif.setAttribute('title', `${pendientes.length} pedido(s) pendiente(s)`);

    btnNotif.addEventListener('click', () => {
      if (!pendientes.length) {
        Swal.fire({ icon: 'success', title: 'Sin pendientes', text: 'Todos los pedidos están atendidos.', timer: 1800, showConfirmButton: false });
        return;
      }
      const lista = pendientes.slice(0, 5).map(p =>
        `<li style="margin-bottom:8px"><b>${p.id}</b> · ${p.cliente || 'Cliente'} · 
         <span style="color:#f59e0b">${p.estado || 'Pendiente'}</span></li>`
      ).join('');
      Swal.fire({
        title: `🔔 ${pendientes.length} pedido(s) pendiente(s)`,
        html: `<ul style="text-align:left;padding-left:16px;font-size:13px">${lista}</ul>`,
        confirmButtonText: 'Ver pedidos',
        confirmButtonColor: '#0071e3',
        showCancelButton: true,
        cancelButtonText: 'Cerrar',
      }).then(r => { if (r.isConfirmed) window.location.href = 'pedidos.html'; });
    });
  }

  // ── 11. EXPORTAR → EXCEL REAL (.xlsx) ─────────
  document.getElementById('btnExportar')?.addEventListener('click', exportarExcel);

  // ── 12. CERRAR SESIÓN ─────────────────────────
  document.getElementById('menu-logout')?.addEventListener('click', cerrarSesion);
});

// ══════════════════════════════════════════════════
//  EXPORTAR EXCEL REAL con SheetJS
// ══════════════════════════════════════════════════
function exportarExcel() {
  const pedidosTodos = pedidosStore.get();

  if (!pedidosTodos.length) {
    Swal.fire({ icon: 'info', title: 'Sin datos', text: 'No hay pedidos para exportar.', timer: 1800, showConfirmButton: false });
    return;
  }

  // Verificar que SheetJS esté cargado
  if (typeof XLSX === 'undefined') {
    Swal.fire({ icon: 'error', title: 'Error', text: 'La librería de Excel no está cargada. Verifica tu conexión.' });
    return;
  }

  // Armar los datos como array de objetos
const datos = pedidosTodos.map(p => ({
    'ID':          p.id || '-',
    'Cliente':     p.cliente || '-',
    'Teléfono':    p.telefono || '-',       // ← nuevo
    'Dirección':   p.direccion || '-',      // ← nuevo
    'Referencia':  p.referencia || '-',     // ← nuevo
    'Producto':    getPedidoProductoTexto(p),
    'Cantidad':    getPedidoCantidad(p),
    'Total':       Number(p.total || 0).toFixed(2),
    'Pago':        p.metodoPago || '-',     // ← nuevo
    'Estado':      p.estado || 'Pendiente',
    'Fecha':       p.fecha ? new Date(p.fecha).toLocaleDateString('es-PE') : '-',
}));

  // Crear hoja y libro
  const hoja  = XLSX.utils.json_to_sheet(datos);
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, hoja, 'Pedidos');

  // Ajustar ancho de columnas automáticamente
  const anchos = Object.keys(datos[0]).map(key => ({
    wch: Math.max(key.length, ...datos.map(r => String(r[key] || '').length)) + 2
  }));
  hoja['!cols'] = anchos;

  // Descargar como .xlsx
  const fecha  = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(libro, `pedidos_aquanuestra_${fecha}.xlsx`);

  Swal.fire({
    icon: 'success',
    title: '¡Excel descargado!',
    text: 'Revisa tu carpeta de Descargas.',
    timer: 2000,
    showConfirmButton: false,
  });
}

// ══════════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════════
function renderTabla(lista) {
  const tbody = document.getElementById('tablaPedidos');
  if (!tbody) return;
  if (!lista.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;color:#86868b;padding:20px">
      No hay pedidos registrados</td></tr>`;
    return;
  }
  tbody.innerHTML = lista.map(p => `
    <tr>
      <td><b>${p.id}</b></td>
      <td>${p.cliente || '—'}</td>
      <td style="max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" 
          title="${p.direccion || ''}">
        ${p.direccion ? `<i class="bi bi-geo-alt-fill" style="color:#0071e3;margin-right:4px"></i>${p.direccion}` : '<span style="color:#94a3b8">—</span>'}
      </td>
      <td>${getPedidoProductoTexto(p)}</td>
      <td>${getPedidoCantidad(p)}</td>
      <td><b>S/ ${Number(p.total || 0).toFixed(2)}</b></td>
      <td><span class="badge ${badgeClassForEstado(p.estado)}">${p.estado || 'Pendiente'}</span></td>
      <td><button onclick="verPedido('${p.id}')" class="btn-tbl">Ver</button></td>
    </tr>`).join('');
}

function verPedido(id) {
  const p = pedidosStore.get().find(x => String(x.id) === String(id));
  if (!p) return;
  const items = getPedidoItems(p).map(i =>
    `<li style="padding:6px 0;border-bottom:1px solid #f1f5f9">
       ${i.nombre} × ${i.cantidad} — <b>S/ ${Number(i.precio || 0).toFixed(2)}</b>
     </li>`
  ).join('');

  Swal.fire({
    title: `Pedido ${p.id}`,
    width: 520,
    html: `<div id="contenido-pedido" style="text-align:left;font-size:13px;line-height:1.9;color:#333">
             <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;background:#f8fafc;border-radius:10px;padding:12px 16px;margin-bottom:12px">
               <p><b>👤 Cliente:</b> ${p.cliente || '—'}</p>
               <p><b>📞 Teléfono:</b> ${p.telefono || '—'}</p>
               <p><b>📍 Dirección:</b> ${p.direccion || 'No registrada'}</p>
               <p><b>🏠 Referencia:</b> ${p.referencia || '—'}</p>
               <p><b>💳 Pago:</b> ${p.metodoPago || '—'}</p>
               <p><b>🔖 Estado:</b> ${p.estado || 'Pendiente'}</p>
               <p><b>📅 Fecha:</b> ${p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '—'}</p>
               <p><b>💰 Total:</b> <span style="color:#0071e3;font-weight:700">S/ ${Number(p.total||0).toFixed(2)}</span></p>
             </div>
             <p style="font-weight:600;margin-bottom:6px">Productos:</p>
             <ul style="padding-left:0;list-style:none;margin:0">${items}</ul>
           </div>`,
    confirmButtonText: '<i class="bi bi-printer-fill"></i> Imprimir',
    confirmButtonColor: '#0071e3',
    showCancelButton: true,
    cancelButtonText: 'Cerrar',
    cancelButtonColor: '#86868b',
  }).then(r => {
    if (r.isConfirmed) imprimirPedido(p);
  });
}

function imprimirPedido(p) {
  const items = getPedidoItems(p).map(i => `
    <tr>
      <td>${i.nombre}</td>
      <td style="text-align:center">${i.cantidad}</td>
      <td style="text-align:right">S/ ${Number(i.precio || 0).toFixed(2)}</td>
      <td style="text-align:right">S/ ${(Number(i.precio || 0) * Number(i.cantidad || 1)).toFixed(2)}</td>
    </tr>`).join('');

  const fecha = p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '—';

  const ventana = window.open('', '_blank', 'width=750,height=900');
  ventana.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>Pedido ${p.id} — AQUANUESTRA</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px; color: #1d1d1f; padding: 36px; }

        /* ENCABEZADO */
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 28px; padding-bottom: 20px; border-bottom: 2px solid #0071e3; }
        .brand { font-size: 22px; font-weight: 800; color: #0071e3; letter-spacing: -0.5px; }
        .brand span { color: #1d1d1f; }
        .brand-sub { font-size: 11px; color: #86868b; margin-top: 2px; }
        .order-id { text-align: right; }
        .order-id .id { font-size: 18px; font-weight: 700; color: #0071e3; }
        .order-id .fecha { font-size: 11px; color: #86868b; margin-top: 4px; }

        /* ESTADO */
        .estado-badge { display: inline-block; padding: 4px 14px; border-radius: 20px; font-size: 12px; font-weight: 600; background: #fef3c7; color: #92400e; margin-bottom: 20px; }

        /* GRID INFO */
        .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 24px; background: #f8fafc; border-radius: 12px; padding: 16px 20px; margin-bottom: 24px; }
        .info-item label { font-size: 10px; text-transform: uppercase; color: #86868b; letter-spacing: .5px; display: block; margin-bottom: 2px; }
        .info-item span  { font-weight: 600; color: #1d1d1f; }

        /* TABLA PRODUCTOS */
        h3 { font-size: 13px; font-weight: 700; color: #86868b; text-transform: uppercase; letter-spacing: .5px; margin-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        thead th { background: #0071e3; color: #fff; padding: 9px 12px; font-size: 12px; text-align: left; }
        thead th:not(:first-child) { text-align: center; }
        thead th:last-child { text-align: right; }
        tbody td { padding: 9px 12px; border-bottom: 1px solid #f1f5f9; font-size: 13px; }
        tbody td:not(:first-child) { text-align: center; }
        tbody td:last-child { text-align: right; font-weight: 600; }
        tbody tr:last-child td { border-bottom: none; }

        /* TOTAL */
        .total-box { display: flex; justify-content: flex-end; }
        .total-inner { background: #0071e3; color: #fff; border-radius: 12px; padding: 14px 24px; min-width: 200px; text-align: right; }
        .total-label { font-size: 11px; opacity: .85; margin-bottom: 4px; }
        .total-amount { font-size: 22px; font-weight: 800; }

        /* FOOTER */
        .footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; font-size: 11px; color: #86868b; }

        @media print {
          body { padding: 20px; }
          @page { margin: 1cm; }
        }
      </style>
    </head>
    <body>

      <div class="header">
        <div>
          <div class="brand">💧 Aqua<span>nuestra</span></div>
          <div class="brand-sub">Agua purificada premium · Chimbote, Ancash</div>
        </div>
        <div class="order-id">
          <div class="id">${p.id}</div>
          <div class="fecha">${fecha}</div>
        </div>
      </div>

      <div class="estado-badge">Estado: ${p.estado || 'Pendiente'}</div>

      <div class="info-grid">
        <div class="info-item"><label>Cliente</label><span>${p.cliente || '—'}</span></div>
        <div class="info-item"><label>Teléfono</label><span>${p.telefono || '—'}</span></div>
        <div class="info-item"><label>Dirección de entrega</label><span>${p.direccion || 'No registrada'}</span></div>
        <div class="info-item"><label>Referencia</label><span>${p.referencia || '—'}</span></div>
        <div class="info-item"><label>Método de pago</label><span>${p.metodoPago || '—'}</span></div>
        <div class="info-item"><label>Email</label><span>${p.clienteEmail || '—'}</span></div>
      </div>

      <h3>Productos del pedido</h3>
      <table>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Cantidad</th>
            <th>Precio unit.</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>${items}</tbody>
      </table>

      <div class="total-box">
        <div class="total-inner">
          <div class="total-label">TOTAL A PAGAR</div>
          <div class="total-amount">S/ ${Number(p.total || 0).toFixed(2)}</div>
        </div>
      </div>

      <div class="footer">
        <span>AQUANUESTRA · Chimbote · Ancash · Perú</span>
        <span>+51 992 978 504 · aquanuestra.com</span>
      </div>

      <script>
        window.onload = () => { window.print(); }
      </script>
    </body>
    </html>
  `);
  ventana.document.close();
}

function cerrarSesion() {
  localStorage.removeItem('usuarioActivo');
  sessionStorage.removeItem('adminSession');
  window.location.href = '../pages/login.html';
}