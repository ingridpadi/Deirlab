// 1. PEGA AQUÍ LA URL DE TU IMPLEMENTACIÓN DE GOOGLE APPS SCRIPT (termina en /exec)
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxiUH1CUZJfOrEEhK7K2NdB220yO7hOx9czJcAPSpQ4sDNFeQkactDVGUkg4Vo8eyOV/exec';

// 2. ENLACE DE WHATSAPP
const WHATSAPP_URL = 'https://wa.me/qr/MTZ7QQG3PKUHA1';

// Productos de respaldo por si abres resumen.html sin haber agregado nada al carrito aún
const FALLBACK_CART_ITEMS = [
  { id: 1, nombre: "Microscopio Binocular Avanzado Mdl. 300", codigo: "DL-M001", cantidad: 1, precio: 69000 },
  { id: 2, nombre: "Kit de Reactivos de Bioquímica Básica", codigo: "DL-R100", cantidad: 2, precio: 15600 },
  { id: 3, nombre: "Centrífuga de Mesa de Alta Velocidad", codigo: "DL-C200", cantidad: 1, precio: 24000 },
  { id: 4, nombre: "Set de Pipetas Automáticas", codigo: "DL-P110", cantidad: 1, precio: 9000 }
];

/**
 * Obtiene los productos del carrito desde carrito-storage.js ('carrito')
 * Si está vacío, intenta leer 'deirlab_cart' o usa los de respaldo para que siempre se vean productos
 */
function getCartItems() {
  let items = [];

  if (typeof obtenerCarrito === 'function') {
    items = obtenerCarrito();
  } else {
    try {
      items = JSON.parse(localStorage.getItem('carrito')) || [];
    } catch {
      items = [];
    }
  }

  if (!Array.isArray(items) || items.length === 0) {
    try {
      const legacy = JSON.parse(localStorage.getItem('deirlab_cart'));
      if (Array.isArray(legacy) && legacy.length > 0) return legacy;
    } catch {}
    return FALLBACK_CART_ITEMS;
  }

  return items;
}

/**
 * Formateador de Moneda MXN
 */
function formatCurrency(amount) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount || 0);
}

/**
 * Normaliza los nombres de propiedades de cada producto
 */
function normalizeItem(item) {
  const qty = Number(item.cantidad ?? item.qty ?? 1) || 1;
  const name = item.nombre ?? item.name ?? item.titulo ?? 'Producto de laboratorio';
  const ref = item.codigo ?? item.ref ?? item.sku ?? item.id ?? '—';

  const rawPrice = item.precio ?? item.unitPrice ?? item.price ?? 0;
  const unitPrice = typeof rawPrice === 'number'
    ? rawPrice
    : parseFloat(String(rawPrice).replace(/[^0-9.-]+/g, '')) || 0;

  return { id: item.id, name, ref, qty, unitPrice };
}

/**
 * Rellena el ID y fecha del pedido en la cabecera
 */
function initOrderHeader() {
  const orderIdEl = document.getElementById('orderId');
  const highlightIdEl = document.querySelector('.highlight-id');
  const orderDateEl = document.getElementById('orderDate');

  const generatedId = `DL-${Date.now().toString().slice(-6)}`;

  if (orderIdEl && !orderIdEl.textContent.trim()) {
    orderIdEl.textContent = generatedId;
  }
  if (highlightIdEl && !highlightIdEl.textContent.trim()) {
    highlightIdEl.textContent = orderIdEl ? orderIdEl.textContent : generatedId;
  }
  if (orderDateEl && !orderDateEl.textContent.trim()) {
    orderDateEl.textContent = new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date());
  }
}

/**
 * Renderizado de la lista de productos y cálculo automático de totales
 */
function renderOrderSummary() {
  const itemsListEl = document.getElementById('itemsList');
  if (!itemsListEl) return;

  const cartItems = getCartItems().map(normalizeItem);

  let subtotal = 0;
  let totalQty = 0;
  itemsListEl.innerHTML = '';

  cartItems.forEach(item => {
    const itemSubtotal = item.qty * item.unitPrice;
    subtotal += itemSubtotal;
    totalQty += item.qty;

    const li = document.createElement('li');
    li.innerHTML = `
      <div>
        <p class="item-name">✔ ${item.qty}x ${item.name}</p>
        <p class="item-subtext">Ref: ${item.ref} | Unitario: ${formatCurrency(item.unitPrice)}</p>
      </div>
      <div class="item-price">
        ${formatCurrency(itemSubtotal)}
      </div>
    `;
    itemsListEl.appendChild(li);
  });

  // Habilita siempre el botón de validar pedido
  const submitBtn = document.getElementById('orderSubmit');
  if (submitBtn) {
    submitBtn.disabled = false;
  }

  // Actualizar el contador del ícono del carrito en el Navbar
  const cartBadge = document.querySelector('.cart-badge');
  if (cartBadge) {
    cartBadge.innerText = totalQty;
  }

  // Desglose Financiero (Envío e IVA 21%)
  const shipping = cartItems.length > 0 ? 31200 : 0;
  const taxRate = 0.21;
  const tax = subtotal * taxRate;
  const total = subtotal + shipping + tax;

  // Actualización de elementos DOM
  document.getElementById('subtotalDisplay').innerText = formatCurrency(subtotal);
  document.getElementById('shippingDisplay').innerText = formatCurrency(shipping);
  document.getElementById('taxDisplay').innerText = formatCurrency(tax);
  document.getElementById('totalDisplay').innerText = formatCurrency(total);
}

/**
 * Envía el pedido a Google Sheets y abre WhatsApp
 */
function setupFormHandlers() {
  const form = document.getElementById('orderForm');
  const submitBtn = document.getElementById('orderSubmit');
  const statusEl = document.getElementById('orderStatus');

  if (form) {
    form.addEventListener('submit', function(event) {
      event.preventDefault();

      const currentCart = getCartItems().map(normalizeItem);
      const productsSummary = currentCart
        .map(item => `${item.qty}x ${item.name} (Ref: ${item.ref}) - ${formatCurrency(item.qty * item.unitPrice)}`)
        .join('\n');

      const payload = {
        orderId: document.getElementById('orderId').textContent.trim(),
        orderDate: document.getElementById('orderDate').textContent.trim(),
        clientName: document.getElementById('clientName').value.trim(),
        institution: document.getElementById('institution').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        address: document.getElementById('address').value.trim(),
        suburb: document.getElementById('suburb').value.trim(),
        postalCode: document.getElementById('postalCode').value.trim(),
        city: document.getElementById('city').value.trim(),
        state: document.getElementById('state').value.trim(),
        country: document.getElementById('country').value.trim(),
        notes: document.getElementById('notes').value.trim(),
        productsSummary: productsSummary,
        subtotal: document.getElementById('subtotalDisplay').textContent.trim(),
        shipping: document.getElementById('shippingDisplay').textContent.trim(),
        tax: document.getElementById('taxDisplay').textContent.trim(),
        total: document.getElementById('totalDisplay').textContent.trim()
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando pedido...';
      }
      if (statusEl) {
        statusEl.textContent = 'Registrando pedido y abriendo WhatsApp...';
      }

      // 1. Envía los datos en segundo plano a Google Sheets (sin bloquear WhatsApp)
      if (GOOGLE_SCRIPT_URL && GOOGLE_SCRIPT_URL.startsWith('http')) {
        fetch(GOOGLE_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        }).catch(err => console.error('Error enviando a Google Sheets:', err));
      }

      // 2. Abre WhatsApp inmediatamente en respuesta directa al clic del usuario
      const win = window.open(WHATSAPP_URL, '_blank', 'noopener,noreferrer');
      if (!win) {
        window.location.href = WHATSAPP_URL;
      }

      if (statusEl) {
        statusEl.textContent = `✅ Pedido ${payload.orderId} enviado correctamente.`;
      }
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Validar datos del pedido';
      }
    });
  }

  // Manejador del Botón Imprimir
  const btnPrint = document.getElementById('btnPrint');
  if (btnPrint) {
    btnPrint.addEventListener('click', function() {
      window.print();
    });
  }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  initOrderHeader();
  renderOrderSummary();
  setupFormHandlers();
});
