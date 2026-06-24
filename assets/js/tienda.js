/**
 * Tienda pública — catálogo conectado al admin
 */

// ══════════════════════════════════════════════════
//  AGREGAR AL CARRITO (con guardia de sesión)
// ══════════════════════════════════════════════════
function addToCart(ref) {

  // ── GUARDIA DE SESIÓN ──────────────────────────
  const usuarioActivo = JSON.parse(localStorage.getItem('usuarioActivo') || 'null');
  if (!usuarioActivo) {
    Swal.fire({
      icon: 'info',
      title: '¡Inicia sesión primero!',
      html: `Para agregar productos necesitas una cuenta.<br>
             <small style="color:#86868b">¿No tienes cuenta? Es gratis y rápido.</small>`,
      confirmButtonText: 'Iniciar sesión',
      showCancelButton: true,
      cancelButtonText: 'Registrarme',
      confirmButtonColor: '#0071e3',
      cancelButtonColor: '#34c759',
      reverseButtons: true,
    }).then(result => {
      if (result.isConfirmed)
        window.location.href = 'pages/login.html';
      else if (result.dismiss === Swal.DismissReason.cancel)
        window.location.href = 'pages/registro.html';
    });
    return;
  }

  // ── LÓGICA NORMAL DEL CARRITO ──────────────────
  productosStore.init();
  const producto = productosStore.findByIdOrSlug(ref);
  if (!producto || producto.activo === false) {
    console.warn('[tienda] Producto no encontrado:', ref);
    return;
  }

  const carrito = storage.get();
  const cartId  = producto.slug || producto.id;
  const nombre  = `${producto.nombre}${producto.presentacion ? ' — ' + producto.presentacion : ''}`;
  const existe  = carrito.find(i => i.id === cartId || i.id === producto.id);

  if (existe) {
    existe.cantidad += 1;
  } else {
    carrito.push({
      id: cartId,
      productoId: producto.id,
      nombre,
      precio: Number(producto.precio),
      cantidad: 1,
    });
  }

  storage.set(carrito);
  actualizarContadorCarrito();
  mostrarToastCarrito();
}

// ══════════════════════════════════════════════════
//  CONTADOR Y TOAST
// ══════════════════════════════════════════════════
function actualizarContadorCarrito() {
  const total = storage.totalItems();
  const el = document.getElementById('cartCount') || document.getElementById('cart-count');
  if (el) el.textContent = total;
}

function mostrarToastCarrito() {
  const toast = document.getElementById('appToast');
  if (toast) {
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2800);
  }
}

// ══════════════════════════════════════════════════
//  RENDER CATÁLOGO
// ══════════════════════════════════════════════════
function renderCatalogo() {
  const contenedor = document.getElementById('catalogo-productos');
  if (!contenedor) return;

  const productos = productosStore.getActivos();
  if (!productos.length) {
    contenedor.innerHTML = '<p style="text-align:center;padding:40px;color:#64748b">No hay productos disponibles en este momento.</p>';
    return;
  }

  contenedor.innerHTML = productos.map((p, i) => {
    const reverse  = i % 2 === 1 ? ' russel-reverse' : '';
    const catClass = p.categoria === 'Hielo' ? ' russel-cat-ice' : '';
    const btnClass = p.categoria === 'Hielo' ? 'btn-add btn-add-ice' : 'btn-add';
    const ref      = p.slug || p.id;

    const features = (p.features || []).map(f =>
      `<li><i class="bi bi-check-circle-fill"></i> ${f}</li>`
    ).join('');

    const badge = p.badge
      ? `<span class="russel-badge"><i class="bi bi-star-fill"></i> ${p.badge}</span>`
      : '';

    const imagenBlock = `
      <div class="russel-image ${i % 2 === 1 ? 'russel-image-right' : 'russel-image-left'}">
        <div class="russel-img-wrap bg-${p.tema || 'blue'}">
          <div class="russel-ring r1"></div>
          <div class="russel-ring r2"></div>
          <div class="russel-ring r3"></div>
          <img src="${p.imagen || 'assets/img/productos/bidon5l.png'}" alt="${p.nombre}" onerror="this.style.opacity='0'">
          ${badge}
        </div>
      </div>`;

    const contentBlock = `
      <div class="russel-content">
        <p class="russel-cat${catClass}">${p.catLabel || p.categoria || 'Producto'}</p>
        <h3 class="russel-title">${p.nombre}</h3>
        <p class="russel-text">${p.descripcion || ''}</p>
        ${features ? `<ul class="russel-list">${features}</ul>` : ''}
        <div class="russel-cta">
          <div class="russel-price">
            <span>Precio</span>
            <strong>S/ ${Number(p.precio).toFixed(2)}</strong>
          </div>
          <button class="${btnClass}" onclick="addToCart('${ref}')">
            <i class="bi bi-bag-plus"></i> Agregar al carrito
          </button>
        </div>
      </div>`;

    return `
      <div class="russel-block${reverse} fade-in">
        ${i % 2 === 1 ? contentBlock + imagenBlock : imagenBlock + contentBlock}
      </div>`;
  }).join('');

  // Animaciones de entrada
  document.querySelectorAll('#catalogo-productos .fade-in').forEach(el => {
    if (window.IntersectionObserver) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add('is-visible');
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.1 });
      io.observe(el);
    } else {
      el.classList.add('is-visible');
    }
  });
}

// ══════════════════════════════════════════════════
//  ÁREA DE USUARIO EN NAVBAR
// ══════════════════════════════════════════════════
function initUsuarioTienda() {
  const u    = JSON.parse(localStorage.getItem('usuarioActivo') || 'null');
  const area = document.getElementById('userArea');
  if (!area) return;

  if (u && u.tipo !== 'admin') {
    const nombre = u.nombres || u.nombre || 'Usuario';
    area.innerHTML = `
      <div class="dropdown" style="position:relative">
        <button class="btn-login"
                onclick="this.nextElementSibling.classList.toggle('open')"
                style="cursor:pointer">
          <i class="bi bi-person-check"></i> ${nombre}
        </button>
        <div class="user-dropdown">
          <a href="pages/mi-cuenta.html">Mi Cuenta</a>
          <a href="pages/mis-pedidos.html">Mis Pedidos</a>
          <a href="#" onclick="localStorage.removeItem('usuarioActivo');location.reload()">
            Cerrar Sesión
          </a>
        </div>
      </div>`;
  } else if (u && u.tipo === 'admin') {
    area.innerHTML = `
      <a href="pages/dashboard.html" class="btn-login">
        <i class="bi bi-speedometer2"></i> Panel Admin
      </a>`;
  }
  // Si no hay usuario: se queda el botón "Ingresar" original del HTML
}

// ══════════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  productosStore.init();
  renderCatalogo();
  actualizarContadorCarrito();
  initUsuarioTienda();
});