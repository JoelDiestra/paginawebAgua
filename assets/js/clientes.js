document.addEventListener('DOMContentLoaded', () => {
  initAdminPage('clientes');
  cargarClientes();
});

function cargarClientes() {
  const tbody = document.getElementById('tablaClientes');
  if (!tbody) return;

  const usuarios = usuariosStore.get();
  const pedidos = pedidosStore.get();
  const clientesMap = {};

  usuarios.forEach(u => {
    const nombre = getNombreCliente(u);
    clientesMap[nombre] = {
      id: u.id || u.email,
      nombre,
      email: u.email || '—',
      telefono: u.celular || 'Sin registro',
      cantidadPedidos: 0,
      totalGastado: 0,
      registrado: true,
    };
  });

  pedidos.forEach(p => {
    const nombre = p.cliente || 'Invitado';
    if (!clientesMap[nombre]) {
      clientesMap[nombre] = {
        id: p.clienteEmail || nombre,
        nombre,
        email: p.clienteEmail || '—',
        telefono: p.telefono || 'Sin registro',
        cantidadPedidos: 0,
        totalGastado: 0,
        registrado: false,
      };
    }
    clientesMap[nombre].cantidadPedidos += 1;
    clientesMap[nombre].totalGastado += Number(p.total || 0);
    if (p.telefono && p.telefono !== 'Sin registro') {
      clientesMap[nombre].telefono = p.telefono;
    }
  });

  const lista = Object.values(clientesMap).sort((a, b) => b.totalGastado - a.totalGastado);

  if (!lista.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center">No existen clientes registrados</td></tr>';
    return;
  }

  tbody.innerHTML = lista.map((c, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${c.nombre}${c.registrado ? ' <span class="badge badge--info">Registrado</span>' : ''}</td>
      <td>${c.email}</td>
      <td>${c.telefono}</td>
      <td>${c.cantidadPedidos}</td>
      <td class="total-cell">S/ ${c.totalGastado.toFixed(2)}</td>
    </tr>
  `).join('');

  const totalEl = document.getElementById('totalClientesLista');
  if (totalEl) totalEl.textContent = lista.length;
}
