document.addEventListener('DOMContentLoaded', () => {
  initAdminPage('pedidos');
  productosStore.init();
  cargarPedidos();

  const buscar = document.getElementById('buscarPedido');
  if (buscar) {
    buscar.addEventListener('input', () => {
      const q = buscar.value.toLowerCase().trim();
      const filtrados = pedidosStore.get().filter(p =>
        String(p.id).toLowerCase().includes(q) ||
        (p.cliente || '').toLowerCase().includes(q) ||
        (p.estado || '').toLowerCase().includes(q)
      );
      renderTablaPedidos('tablaPedidos', filtrados);
    });
  }

  bindAccionesPedidos('tablaPedidos', cargarPedidos);

  document.getElementById('btnNuevoPedido')?.addEventListener('click', abrirPanelNuevoPedido);
  document.getElementById('btnCerrarModal')?.addEventListener('click', cerrarPanelNuevoPedido);
  document.querySelectorAll('.btn-cerrar-modal').forEach(btn => btn.addEventListener('click', cerrarPanelNuevoPedido));
  document.getElementById('btnGuardarPedido')?.addEventListener('click', guardarPedidoManual);
  document.getElementById('modal-overlay')?.addEventListener('click', cerrarPanelNuevoPedido);
});

function cargarPedidos() {
  actualizarMetricasDashboard();
  renderTablaPedidos('tablaPedidos', pedidosStore.get());
  llenarSelectProductos();
}

function llenarSelectProductos() {
  const select = document.getElementById('pedido-producto');
  if (!select) return;

  const productos = productosStore.get();
  select.innerHTML = productos.map(p =>
    `<option value="${p.id}">${p.nombre} — ${p.presentacion} (S/ ${Number(p.precio).toFixed(2)})</option>`
  ).join('');
}

function abrirPanelNuevoPedido() {
  document.getElementById('modal-nuevo-pedido')?.classList.add('active');
  document.getElementById('pedido-cliente').value = '';
  document.getElementById('pedido-telefono').value = '';
  document.getElementById('pedido-cantidad').value = '1';
  document.getElementById('pedido-direccion').value = '';
  document.getElementById('pedido-estado').value = 'Pendiente';
  llenarSelectProductos();
}

function cerrarPanelNuevoPedido() {
  document.getElementById('modal-nuevo-pedido')?.classList.remove('active');
}

function guardarPedidoManual() {
  const cliente = document.getElementById('pedido-cliente')?.value.trim();
  const telefono = document.getElementById('pedido-telefono')?.value.trim();
  const productoId = document.getElementById('pedido-producto')?.value;
  const cantidad = Math.max(1, parseInt(document.getElementById('pedido-cantidad')?.value, 10) || 1);
  const direccion = document.getElementById('pedido-direccion')?.value.trim();
  const estado = document.getElementById('pedido-estado')?.value || 'Pendiente';

  if (!cliente) {
    Swal.fire('Atención', 'Ingresa el nombre del cliente.', 'warning');
    return;
  }

  const producto = productosStore.get().find(p => p.id === productoId);
  if (!producto) {
    Swal.fire('Error', 'Selecciona un producto válido.', 'error');
    return;
  }

  const item = {
    id: producto.id,
    nombre: producto.nombre + ' — ' + producto.presentacion,
    precio: Number(producto.precio),
    cantidad,
  };

  const total = item.precio * cantidad;

  pedidosStore.add({
    id: pedidosStore.nextId(),
    fecha: new Date().toISOString(),
    cliente,
    clienteEmail: '',
    telefono: telefono || 'Sin registro',
    items: [item],
    total,
    direccion: direccion || 'Sin dirección',
    metodoPago: 'MANUAL',
    estado,
    origen: 'admin',
  });

  cerrarPanelNuevoPedido();
  cargarPedidos();
  Swal.fire({ icon: 'success', title: 'Pedido registrado', timer: 1800, showConfirmButton: false });
}
