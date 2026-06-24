document.addEventListener('DOMContentLoaded', () => {
  const usuario = JSON.parse(localStorage.getItem('usuarioActivo') || 'null');
  const contenedor = document.getElementById('listaPedidos');

  if (!usuario || usuario.tipo === 'admin') {
    window.location.href = 'login.html';
    return;
  }

  const nombre = getNombreCliente(usuario);
  document.getElementById('subtitulo').textContent = `Pedidos de ${nombre}`;

  const pedidos = pedidosStore.getByCliente(usuario);

  if (!pedidos.length) {
    contenedor.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-bag-x"></i>
        <p>Aún no tienes pedidos registrados.</p>
        <p style="margin-top:8px">Explora nuestros productos y haz tu primer pedido.</p>
      </div>`;
    return;
  }

  contenedor.innerHTML = pedidos.map(p => {
    const items = getPedidoItems(p);
    const itemsText = items.map(i => `${i.nombre} x${i.cantidad}`).join(', ');
    const estado = (p.estado || 'Pendiente').toLowerCase();
    let badgeClass = '';
    if (estado.includes('entreg')) badgeClass = 'entregado';
    else if (estado.includes('camino') || estado.includes('confirm')) badgeClass = 'camino';

    const fecha = p.fecha
      ? new Date(p.fecha).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })
      : '—';

    return `
      <div class="order-card">
        <div class="order-top">
          <div>
            <div class="order-id">${p.id}</div>
            <div class="order-meta">${fecha} · ${p.direccion || 'Sin dirección'}</div>
          </div>
          <span class="order-badge ${badgeClass}">${p.estado || 'Pendiente'}</span>
        </div>
        <div class="order-items">${itemsText || 'Sin detalle'}</div>
        <div class="order-total">Total: S/ ${Number(p.total || 0).toFixed(2)}</div>
      </div>`;
  }).join('');
});
