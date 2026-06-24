/**
 * Compatibilidad — delega todo a storage.js y tienda.js
 */
document.addEventListener('DOMContentLoaded', () => {
  if (typeof actualizarContadorCarrito === 'function') {
    actualizarContadorCarrito();
  }
});
