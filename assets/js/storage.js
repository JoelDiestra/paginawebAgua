/**
 * AQUANUESTRA — Storage Central (única fuente de verdad)
 */
const CART_KEY = 'carrito';
const PRODUCTOS_KEY = 'productos';
const PEDIDOS_KEY = 'pedidos';
const USUARIOS_KEY = 'usuariosDB';

const DEFAULT_PRODUCTOS = [
  {
    id: 'P001',
    slug: 'bidon5',
    nombre: 'Bidón 5 Litros',
    presentacion: '5 Litros',
    precio: 4.50,
    categoria: 'Bidón',
    catLabel: 'Agua purificada',
    imagen: 'assets/img/productos/bidon5l.png',
    tema: 'light-blue',
    badge: '',
    descripcion: 'Tamaño compacto y manejable para uso personal o familiar. Misma pureza del bidón grande, fácil de transportar y refrigerar.',
    features: ['Fácil de transportar', 'Apto para refrigerar', 'Ideal para familias pequeñas'],
    activo: true,
  },
  {
    id: 'P002',
    slug: 'bidon10',
    nombre: 'Bidón 10 Litros',
    presentacion: '10 Litros',
    precio: 8.00,
    categoria: 'Bidón',
    catLabel: 'Agua purificada',
    imagen: 'assets/img/productos/bidon10l.png',
    tema: 'blue',
    badge: 'Más vendido',
    descripcion: 'Agua ultra-purificada en 7 etapas: sedimentación, carbón activado, ósmosis inversa y luz UV. Ideal para hogar, oficina y negocios.',
    features: ['7 etapas de purificación', 'Bidón retornable certificado', 'Sin bacterias, sin sabor extraño'],
    activo: true,
  },
  {
    id: 'P003',
    slug: 'hielo5',
    nombre: 'Bolsa de Hielo 5 Kg',
    presentacion: '5 Kg',
    precio: 5.00,
    categoria: 'Hielo',
    catLabel: 'Hielo premium',
    imagen: 'assets/img/productos/hielo.png',
    tema: 'ice',
    badge: '',
    descripcion: 'Hielo cristalino producido con agua purificada. Transparente, sin turbidez y sin olor. Perfecto para eventos, restaurantes y bebidas.',
    features: ['Agua purificada de origen', 'Transparente y sin olor', 'Empaque hermético sellado'],
    activo: true,
  },
];

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'producto';
}

function ensureProductFields(p) {
  const base = {
    activo: true,
    imagen: 'assets/img/productos/bidon5l.png',
    tema: 'blue',
    catLabel: p.categoria || 'Producto',
    descripcion: p.descripcion || `Producto ${p.nombre || 'Aquanuestra'}`,
    features: Array.isArray(p.features) ? p.features : [],
    badge: p.badge || '',
    slug: p.slug || slugify((p.nombre || '') + '-' + (p.presentacion || '')),
  };
  return { ...base, ...p, activo: p.activo !== false };
}

function migrateLegacyData() {
  const oldCart = localStorage.getItem('aquanuestra_carrito');
  if (oldCart && !localStorage.getItem(CART_KEY)) {
    localStorage.setItem(CART_KEY, oldCart);
    localStorage.removeItem('aquanuestra_carrito');
  }
}

const storage = {
  get() {
    migrateLegacyData();
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return parsed.map(item => ({
        id: item.id,
        nombre: item.nombre || item.name || 'Producto',
        precio: Number(item.precio || item.price || 0),
        cantidad: Number(item.cantidad || item.qty || 1),
      }));
    } catch (e) {
      console.warn('[storage] Error leyendo carrito:', e);
      return [];
    }
  },

  set(carrito) {
    try {
      const normalized = carrito.map(item => ({
        id: item.id,
        nombre: item.nombre,
        precio: item.precio,
        qty: item.cantidad,
        cantidad: item.cantidad,
      }));
      localStorage.setItem(CART_KEY, JSON.stringify(normalized));
    } catch (e) {
      console.warn('[storage] Error guardando carrito:', e);
    }
  },

  clear() {
    localStorage.removeItem(CART_KEY);
  },

  totalItems() {
    return this.get().reduce((s, i) => s + i.cantidad, 0);
  },
};

const productosStore = {
  init() {
    migrateLegacyData();
    if (!localStorage.getItem(PRODUCTOS_KEY)) {
      localStorage.setItem(PRODUCTOS_KEY, JSON.stringify(DEFAULT_PRODUCTOS));
      return;
    }
    const lista = JSON.parse(localStorage.getItem(PRODUCTOS_KEY) || '[]');
    const enriched = lista.map(ensureProductFields);
    localStorage.setItem(PRODUCTOS_KEY, JSON.stringify(enriched));
  },

  get() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(PRODUCTOS_KEY)) || [];
    } catch {
      return DEFAULT_PRODUCTOS.map(ensureProductFields);
    }
  },

  getActivos() {
    return this.get().filter(p => p.activo !== false);
  },

  findByIdOrSlug(ref) {
    return this.get().find(p => p.id === ref || p.slug === ref);
  },

  save(lista) {
    localStorage.setItem(PRODUCTOS_KEY, JSON.stringify(lista.map(ensureProductFields)));
  },

  add(producto) {
    const lista = this.get();
    const nuevo = ensureProductFields(producto);
    lista.push(nuevo);
    this.save(lista);
    return nuevo;
  },

  update(id, datos) {
    const lista = this.get();
    const idx = lista.findIndex(p => p.id === id);
    if (idx === -1) return null;
    lista[idx] = ensureProductFields({ ...lista[idx], ...datos, id });
    this.save(lista);
    return lista[idx];
  },

  remove(id) {
    const lista = this.get().filter(p => p.id !== id);
    this.save(lista);
    return lista;
  },

  nextId() {
    const nums = this.get()
      .map(p => parseInt(String(p.id).replace(/\D/g, ''), 10))
      .filter(n => !Number.isNaN(n));
    const next = nums.length ? Math.max(...nums) + 1 : 1;
    return 'P' + String(next).padStart(3, '0');
  },
};

const pedidosStore = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(PEDIDOS_KEY)) || [];
    } catch {
      return [];
    }
  },

  save(lista) {
    localStorage.setItem(PEDIDOS_KEY, JSON.stringify(lista));
  },

  add(pedido) {
    const lista = this.get();
    lista.unshift(pedido);
    this.save(lista);
    return pedido;
  },

  update(id, datos) {
    const lista = this.get();
    const idx = lista.findIndex(p => String(p.id) === String(id));
    if (idx === -1) return null;
    lista[idx] = { ...lista[idx], ...datos, id: lista[idx].id };
    this.save(lista);
    return lista[idx];
  },

  remove(id) {
    const lista = this.get().filter(p => String(p.id) !== String(id));
    this.save(lista);
    return lista;
  },

  getByCliente(usuario) {
    if (!usuario) return [];
    const nombre = getNombreCliente(usuario);
    const email = usuario.email || '';
    return this.get().filter(p =>
      p.cliente === nombre ||
      p.clienteEmail === email ||
      (p.cliente && nombre && p.cliente.includes(nombre.split(' ')[0]))
    );
  },

  nextId() {
    return 'AQN-' + Date.now().toString(36).toUpperCase();
  },
};

const usuariosStore = {
  get() {
    try {
      return JSON.parse(localStorage.getItem(USUARIOS_KEY)) || [];
    } catch {
      return [];
    }
  },

  save(lista) {
    localStorage.setItem(USUARIOS_KEY, JSON.stringify(lista));
  },

  add(usuario) {
    const lista = this.get();
    lista.push(usuario);
    this.save(lista);
    return usuario;
  },

  findByEmail(email) {
    return this.get().find(u => u.email === email);
  },

  updateByEmail(email, datos) {
    const lista = this.get();
    const idx = lista.findIndex(u => u.email === email);
    if (idx === -1) return null;
    lista[idx] = { ...lista[idx], ...datos };
    this.save(lista);
    return lista[idx];
  },
};

function obtenerProductos() {
  return productosStore.getActivos();
}

function obtenerClientes() {
  return usuariosStore.get();
}

function guardarClientes(lista) {
  usuariosStore.save(lista);
}

function generarId() {
  return 'U' + Date.now().toString(36).toUpperCase();
}

function getNombreCliente(usuario) {
  if (!usuario) return 'Invitado';
  if (usuario.tipo === 'admin') return usuario.nombre || 'Administrador';
  const nombres = usuario.nombres || usuario.nombre || '';
  const apellidos = usuario.apellidos || '';
  return `${nombres} ${apellidos}`.trim() || nombres || 'Cliente';
}

function getPedidoItems(pedido) {
  return pedido.items || pedido.productos || [];
}

function getPedidoCantidad(pedido) {
  return getPedidoItems(pedido).reduce((acc, i) => acc + Number(i.cantidad || 1), 0);
}

function getPedidoProductoTexto(pedido) {
  const items = getPedidoItems(pedido);
  if (!items.length) return 'Sin producto';
  if (items.length === 1) return items[0].nombre || 'Producto';
  return items.length + ' productos';
}

function badgeClassForEstado(estado) {
  const e = (estado || '').toLowerCase();
  if (e.includes('entreg')) return 'badge--success';
  if (e.includes('camino') || e.includes('confirm')) return 'badge--info';
  if (e.includes('cancel')) return 'badge--danger';
  return 'badge--warning';
}

function esPedidoDeHoy(pedido) {
  if (!pedido.fecha) return true;
  const hoy = new Date().toDateString();
  return new Date(pedido.fecha).toDateString() === hoy;
}

productosStore.init();
migrateLegacyData();
