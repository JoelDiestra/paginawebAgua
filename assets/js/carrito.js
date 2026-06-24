/* ══════════════════════════════════════════════════════════════════════════
   CARRITO.JS - GESTIÓN INTEGRADA (COMPLETO Y CORREGIDO)
══════════════════════════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════
   RENDER PRINCIPAL
═══════════════════════════════════════════ */
function renderCarrito() {
  const carrito = storage.get();
  const tbody = document.getElementById('carritoBody');
  const resumen = document.getElementById('resumenItems');
  const total = document.getElementById('totalMonto');
  const count = document.getElementById('prodCount');

  if (!tbody) return;

  if (carrito.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-cart"><div class="empty-icon">🛒</div><p class="empty-title">Tu carrito está vacío</p><a href="../index.html" class="btn-ir-tienda">Ver productos</a></td></tr>`;
    if (resumen) resumen.innerHTML = '<p class="empty-sub">Sin productos aún</p>';
    if (total) total.textContent = 'S/ 0.00';
    if (count) count.textContent = '0 productos en tu carrito';
    return;
  }

  tbody.innerHTML = carrito.map(p => `
    <tr class="cart-row" data-id="${p.id}">
      <td class="td-name">
        <div class="prod-pill"><div class="prod-avatar">${p.nombre.charAt(0).toUpperCase()}</div><span>${p.nombre}</span></div>
      </td>
      <td class="td-price">S/ ${Number(p.precio).toFixed(2)}</td>
      <td class="td-qty">
        <div class="qty-ctrl">
          <button class="qty-btn" onclick="cambiarCantidad('${p.id}', -1)">-</button>
          <span class="qty-num">${p.cantidad}</span>
          <button class="qty-btn" onclick="cambiarCantidad('${p.id}', 1)">+</button>
        </div>
      </td>
      <td class="td-sub">S/ ${(p.precio * p.cantidad).toFixed(2)}</td>
      <td class="td-del"><button class="btn-del" onclick="eliminarItem('${p.id}')">✕</button></td>
    </tr>
  `).join('');

  const montoTotal = carrito.reduce((s, p) => s + p.precio * p.cantidad, 0);
  const totalItems = carrito.reduce((s, p) => s + p.cantidad, 0);
  if (total) total.textContent = `S/ ${montoTotal.toFixed(2)}`;
  if (count) count.textContent = `${totalItems} producto${totalItems !== 1 ? 's' : ''} en tu carrito`;
}

/* ═══════════════════════════════════════════
   ACCIONES Y GEOLOCALIZACIÓN
═══════════════════════════════════════════ */
function cambiarCantidad(id, delta) {
  const carrito = storage.get();
  const item = carrito.find(i => i.id === id);
  if (item) {
    item.cantidad = Math.max(1, item.cantidad + delta);
    storage.set(carrito);
    renderCarrito();
  }
}

function eliminarItem(id) {
  storage.set(storage.get().filter(i => i.id !== id));
  renderCarrito();
}

async function detectarUbicacion() {
  const spin = document.getElementById('geoSpin');
  const status = document.getElementById('geoStatus');
  const input = document.getElementById('direccion');

  if (!navigator.geolocation) return alert('Geolocalización no soportada');
  if (spin) spin.style.display = 'block';
  if (status) status.textContent = 'Obteniendo ubicación...';

  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const { latitude: lat, longitude: lng } = pos.coords;
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
      const data = await res.json();
      if (input) input.value = data.display_name || `${lat}, ${lng}`;
      if (status) status.textContent = '✓ Ubicación detectada';
    } catch {
      if (status) status.textContent = 'Error al obtener dirección.';
    } finally {
      if (spin) spin.style.display = 'none';
    }
  }, () => { if (spin) spin.style.display = 'none'; });
}

/* ═══════════════════════════════════════════
   REALIZAR PEDIDO Y MODAL
═══════════════════════════════════════════ */
function realizarPedido() {
  const carrito = storage.get();
  const direccion = document.getElementById('direccion')?.value.trim();
  const referencia = document.getElementById('referencia')?.value.trim();
  const metodoPago = document.querySelector('input[name="pago"]:checked')?.value || 'CONTRA';

  if (carrito.length === 0) return Swal.fire('Error', 'Carrito vacío.', 'warning');
  if (!direccion) return Swal.fire('Atención', 'Ingresa una dirección.', 'warning');

  const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo') || 'null');
  const telefono = usuarioActivo?.celular || '';

  const pedido = {
    id: pedidosStore.nextId(),
    fecha: new Date().toISOString(),
    cliente: getNombreCliente(usuarioActivo),
    clienteEmail: usuarioActivo?.email || '',
    telefono: telefono || 'Sin registro',
    items: carrito,
    total: carrito.reduce((s, p) => s + p.precio * p.cantidad, 0),
    direccion: direccion,
    referencia: referencia || '',
    metodoPago,
    estado: 'Pendiente',
    origen: 'tienda',
  };

  pedidosStore.add(pedido);

  storage.clear();
  mostrarModalConfirmacion(pedido);
}

function mostrarModalConfirmacion(pedido) {
  const modal = document.getElementById('modalPago');
  if (modal) {
    if (document.getElementById('modalOrderId')) document.getElementById('modalOrderId').textContent = pedido.id;
    if (document.getElementById('modalEstado')) document.getElementById('modalEstado').textContent = pedido.estado;
    modal.classList.add('active');
    
    const barra = document.getElementById('modalBarra');
    if (barra) { barra.style.width = '0%'; setTimeout(() => barra.style.width = '100%', 100); }

    setTimeout(() => {
      modal.classList.remove('active');
      window.location.href = '../index.html';
    }, 4000);
  } else {
    alert("Pedido realizado: " + pedido.id);
    window.location.href = '../index.html';
  }
}
// ═══════════════════════════════════════════
//   MÉTODOS DE PAGO
// ═══════════════════════════════════════════
function selPago(metodo) {
  document.querySelectorAll('.pago-opt').forEach(el => el.classList.remove('selected'));
  document.querySelectorAll('.pago-panel').forEach(el => el.classList.remove('active'));

  const opt = document.getElementById('opt-' + metodo);
  if (opt) opt.classList.add('selected');

  const panel = document.getElementById('panel-' + metodo);
  if (panel) panel.classList.add('active');

  const radio = document.querySelector(`input[name="pago"][value="${metodo}"]`);
  if (radio) radio.checked = true;
}

function fmtCard(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 16);
  input.value = v.match(/.{1,4}/g)?.join(' ') || v;
  document.getElementById('cvNumber').textContent = input.value || '•••• •••• •••• ••••';
}

function fmtExp(input) {
  let v = input.value.replace(/\D/g, '').slice(0, 4);
  if (v.length >= 3) v = v.slice(0,2) + '/' + v.slice(2);
  input.value = v;
  document.getElementById('cvExp').textContent = input.value || 'MM/AA';
}

function copiar(texto, spanId) {
  navigator.clipboard.writeText(texto).then(() => {
    const el = document.getElementById(spanId);
    if (el) { el.textContent = '¡Copiado!'; setTimeout(() => el.textContent = 'Copiar', 2000); }
  });
}

document.addEventListener('DOMContentLoaded', renderCarrito);