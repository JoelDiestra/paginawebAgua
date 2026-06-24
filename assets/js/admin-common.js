/**
 * Funciones compartidas del panel administrativo
 */
function verificarAdmin() {
  const usuario = JSON.parse(localStorage.getItem('usuarioActivo') || 'null');
  const sessionAdmin = sessionStorage.getItem('adminSession') === 'true';
  if ((usuario && usuario.tipo === 'admin') || sessionAdmin) return;
  window.location.href = 'login.html';
}

function initAdminPage(menuActivo) {
  verificarAdmin();

  const pagina = window.location.pathname.split('/').pop();
  document.querySelectorAll('.sidebar li').forEach(item => item.classList.remove('active'));

  const map = {
    dashboard: 'menu-dashboard',
    pedidos: 'menu-pedidos',
    productos: 'menu-productos',
    clientes: 'menu-clientes',
    configuracion: 'menu-configuracion',
  };

  const key = menuActivo || Object.keys(map).find(k => pagina.includes(k));
  if (key && map[key]) {
    document.getElementById(map[key])?.classList.add('active');
  }

  const usuario = JSON.parse(localStorage.getItem('usuarioActivo') || 'null');
  const nombre = usuario?.nombre || usuario?.nombres || 'Admin';
  const inicial = nombre.charAt(0).toUpperCase();

  ['avatar-lateral', 'avatar-superior'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = inicial;
  });
  ['usuario-lateral', 'usuario-superior'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = nombre;
  });

  const fechaEl = document.getElementById('fecha-actual');
  if (fechaEl) {
    fechaEl.textContent = new Date().toLocaleDateString('es-PE', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    });
  }

  const logoutBtn = document.getElementById('menu-logout');
  if (logoutBtn && !logoutBtn.dataset.bound) {
    logoutBtn.dataset.bound = '1';
    logoutBtn.addEventListener('click', () => {
      Swal.fire({
        title: 'Cerrar sesión',
        text: '¿Deseas salir del sistema?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sí, salir',
        cancelButtonText: 'Cancelar',
      }).then(result => {
        if (result.isConfirmed) {
          localStorage.removeItem('usuarioActivo');
          sessionStorage.clear();
          window.location.href = 'login.html';
        }
      });
    });
  }
}

function actualizarMetricasDashboard() {
  const pedidos = pedidosStore.get();
  const productos = productosStore.get();

  const ventasHoy = pedidos
    .filter(esPedidoDeHoy)
    .reduce((s, p) => s + Number(p.total || 0), 0);

  const clientesUnicos = new Set([
    ...pedidos.map(p => p.cliente).filter(Boolean),
    ...usuariosStore.get().map(u => getNombreCliente(u)),
  ]).size;

  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  set('ventasHoy', 'S/ ' + ventasHoy.toFixed(2));
  set('totalPedidos', pedidos.length);
  set('totalClientes', clientesUnicos);
  set('totalProductos', productos.length);
}

function filaPedidoHTML(p) {
  const cantidad = getPedidoCantidad(p);
  const badge = badgeClassForEstado(p.estado);
  return `
    <tr>
      <td class="id-cell">${p.id}</td>
      <td>${p.cliente || 'Sin nombre'}</td>
      <td>${getPedidoProductoTexto(p)}</td>
      <td>${cantidad}</td>
      <td class="total-cell">S/ ${Number(p.total || 0).toFixed(2)}</td>
      <td><span class="badge ${badge}">${p.estado || 'Pendiente'}</span></td>
      <td>
        <button class="btn-editar" data-action="editar-pedido" data-id="${p.id}">Editar</button>
        <button class="btn-eliminar" data-action="eliminar-pedido" data-id="${p.id}">Eliminar</button>
      </td>
    </tr>`;
}

function renderTablaPedidos(tbodyId, pedidos) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  if (!pedidos.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center">No hay pedidos registrados</td></tr>';
    return;
  }

  tbody.innerHTML = pedidos.map(filaPedidoHTML).join('');
}

async function editarPedidoUI(id) {
  const pedidos = pedidosStore.get();
  const pedido = pedidos.find(p => String(p.id) === String(id));
  if (!pedido) return;

  const { value: estado } = await Swal.fire({
    title: 'Editar pedido',
    html: `<p style="margin-bottom:12px;color:#64748b">Pedido <strong>${pedido.id}</strong> — ${pedido.cliente || ''}</p>`,
    input: 'select',
    inputOptions: {
      Pendiente: 'Pendiente',
      Confirmado: 'Confirmado',
      'En camino': 'En camino',
      Entregado: 'Entregado',
      Cancelado: 'Cancelado',
    },
    inputValue: pedido.estado || 'Pendiente',
    showCancelButton: true,
    confirmButtonText: 'Guardar',
    cancelButtonText: 'Cancelar',
  });

  if (!estado) return;
  pedidosStore.update(id, { estado });
  Swal.fire({ icon: 'success', title: 'Actualizado', timer: 1500, showConfirmButton: false });
  return true;
}

async function eliminarPedidoUI(id) {
  const result = await Swal.fire({
    title: '¿Eliminar pedido?',
    text: 'Esta acción no se puede deshacer.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
  });

  if (!result.isConfirmed) return false;
  pedidosStore.remove(id);
  Swal.fire({ icon: 'success', title: 'Pedido eliminado', timer: 1500, showConfirmButton: false });
  return true;
}

function exportarPedidosCSV() {
  const pedidos = pedidosStore.get();
  if (!pedidos.length) {
    Swal.fire('Sin datos', 'No hay pedidos para exportar.', 'info');
    return;
  }

  const filas = [['ID', 'Cliente', 'Productos', 'Cantidad', 'Total', 'Estado', 'Fecha']];
  pedidos.forEach(p => {
    filas.push([
      p.id,
      p.cliente || '',
      getPedidoProductoTexto(p),
      getPedidoCantidad(p),
      Number(p.total || 0).toFixed(2),
      p.estado || '',
      p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '',
    ]);
  });

  const csv = filas.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'pedidos-aquanuestra.csv';
  link.click();
}

function bindAccionesPedidos(tbodyId, onChange) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody || tbody.dataset.bound) return;
  tbody.dataset.bound = '1';

  tbody.addEventListener('click', async e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const id = btn.dataset.id;
    let changed = false;

    if (btn.dataset.action === 'editar-pedido') {
      changed = await editarPedidoUI(id);
    }
    if (btn.dataset.action === 'eliminar-pedido') {
      changed = await eliminarPedidoUI(id);
    }

    if (changed && typeof onChange === 'function') onChange();
  });
}
