document.addEventListener('DOMContentLoaded', () => {
  initAdminPage('productos');
  productosStore.init();
  renderProductos();
  actualizarCardsProductos();

  document.getElementById('btnNuevoProducto')?.addEventListener('click', () => abrirModalProducto());
  document.getElementById('btnCerrarModalProd')?.addEventListener('click', cerrarModalProducto);
  document.querySelectorAll('.btn-cerrar-prod').forEach(btn => btn.addEventListener('click', cerrarModalProducto));
  document.getElementById('modal-prod-overlay')?.addEventListener('click', cerrarModalProducto);
  document.getElementById('btnGuardarProducto')?.addEventListener('click', guardarProducto);

  document.getElementById('tablaProductos')?.addEventListener('click', async e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;

    const id = btn.dataset.id;
    if (btn.dataset.action === 'editar-producto') {
      const prod = productosStore.get().find(p => p.id === id);
      if (prod) abrirModalProducto(prod);
    }
    if (btn.dataset.action === 'eliminar-producto') {
      await eliminarProductoUI(id);
    }
  });
});

function actualizarCardsProductos() {
  const productos = productosStore.get();
  const cards = document.getElementById('cards-productos');
  if (!cards) return;

  const destacados = productos.slice(0, 3);
  cards.innerHTML = destacados.map(p => `
    <div class="card">
      <div class="card-label">${p.categoria || 'Producto'}</div>
      <div class="card-value">${p.presentacion || p.nombre}</div>
      <div class="card-trend up">S/ ${Number(p.precio).toFixed(2)}</div>
    </div>
  `).join('');

  if (productos.length > 3) {
    cards.innerHTML += `
      <div class="card">
        <div class="card-label">Catálogo</div>
        <div class="card-value">${productos.length} items</div>
        <div class="card-trend neutral">Total activos</div>
      </div>`;
  }
}

function renderProductos() {
  const tbody = document.getElementById('tablaProductos');
  if (!tbody) return;

  const productos = productosStore.get();
  if (!productos.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No hay productos registrados</td></tr>';
    return;
  }

  tbody.innerHTML = productos.map(p => `
    <tr>
      <td class="id-cell">${p.id}</td>
      <td>${p.nombre}</td>
      <td>${p.presentacion || '—'}</td>
      <td class="total-cell">S/ ${Number(p.precio).toFixed(2)}</td>
      <td>
        <button class="btn-editar" data-action="editar-producto" data-id="${p.id}">Editar</button>
        <button class="btn-eliminar" data-action="eliminar-producto" data-id="${p.id}">Eliminar</button>
      </td>
    </tr>
  `).join('');
}

function abrirModalProducto(producto) {
  const modal = document.getElementById('modal-producto');
  const titulo = document.getElementById('modal-prod-titulo');
  if (!modal) return;

  document.getElementById('prod-id').value = producto?.id || '';
  document.getElementById('prod-nombre').value = producto?.nombre || '';
  document.getElementById('prod-presentacion').value = producto?.presentacion || '';
  document.getElementById('prod-precio').value = producto?.precio ?? '';
  document.getElementById('prod-categoria').value = producto?.categoria || 'Bidón';
  document.getElementById('prod-descripcion').value = producto?.descripcion || '';
  document.getElementById('prod-imagen').value = producto?.imagen || '';
  document.getElementById('prod-activo').checked = producto ? producto.activo !== false : true;

  if (titulo) titulo.textContent = producto ? 'Editar producto' : 'Agregar producto';
  modal.classList.add('active');
}

function cerrarModalProducto() {
  document.getElementById('modal-producto')?.classList.remove('active');
}

function guardarProducto() {
  const id = document.getElementById('prod-id').value;
  const nombre = document.getElementById('prod-nombre').value.trim();
  const presentacion = document.getElementById('prod-presentacion').value.trim();
  const precio = parseFloat(document.getElementById('prod-precio').value);
  const categoria = document.getElementById('prod-categoria').value.trim() || 'General';
  const descripcion = document.getElementById('prod-descripcion').value.trim();
  const imagen = document.getElementById('prod-imagen').value.trim();
  const activo = document.getElementById('prod-activo').checked;

  if (!nombre || !presentacion || Number.isNaN(precio) || precio <= 0) {
    Swal.fire('Atención', 'Completa nombre, presentación y un precio válido.', 'warning');
    return;
  }

  const catLabel = categoria === 'Hielo' ? 'Hielo premium' : 'Agua purificada';
  const tema = categoria === 'Hielo' ? 'ice' : (presentacion.includes('5') ? 'light-blue' : 'blue');

  const datos = {
    nombre,
    presentacion,
    precio,
    categoria,
    catLabel,
    tema,
    descripcion: descripcion || `Producto ${nombre} — ${presentacion}`,
    imagen: imagen || 'assets/img/productos/bidon5l.png',
    activo,
    slug: slugify(nombre + '-' + presentacion),
  };

  if (id) {
    const actual = productosStore.get().find(p => p.id === id);
    datos.slug = actual?.slug || datos.slug;
    productosStore.update(id, datos);
  } else {
    productosStore.add({ id: productosStore.nextId(), ...datos });
  }

  cerrarModalProducto();
  renderProductos();
  actualizarCardsProductos();
  Swal.fire({ icon: 'success', title: id ? 'Producto actualizado' : 'Producto agregado', timer: 1500, showConfirmButton: false });
}

async function eliminarProductoUI(id) {
  const result = await Swal.fire({
    title: '¿Eliminar producto?',
    text: 'Se quitará del catálogo administrativo.',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    confirmButtonText: 'Sí, eliminar',
    cancelButtonText: 'Cancelar',
  });

  if (!result.isConfirmed) return;

  productosStore.remove(id);
  renderProductos();
  actualizarCardsProductos();
  Swal.fire({ icon: 'success', title: 'Producto eliminado', timer: 1500, showConfirmButton: false });
}
