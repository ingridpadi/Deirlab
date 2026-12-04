// Pega aquí la URL de tu implementación de Google Apps Script (termina en /exec)
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwzvOhObt8asdA2DTCAqEXRiynJc6brEskI1YHQNi2RInu4p2pRvxK34lI539FXEQ3E/exec';

// Enlace a WhatsApp
const WHATSAPP_URL = 'https://wa.me/qr/MTZ7QQG3PKUHA1';

/**
 * Obtener productos desde carrito-storage.js (clave 'carrito')
 */
function getCartItems() {
  if (typeof obtenerCarrito === 'function') {
    return obtenerCarrito();
  }
  try {
    return JSON.parse(localStorage.getItem('carrito')) || [];
  } catch {
    return [];
  }
}

/**
 * Formateador de Moneda MXN
 */
function formatCurrency(amount) {
  return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount || 0);
}

/**
 * Normaliza las propiedades de cada producto guardado en el carrito
 */
function normalizeItem(item) {
  const qty = Number(item.cantidad ?? item.qty ?? 1) || 1;
  const name = item.nombre ?? item.name ?? item.titulo ?? 'Producto sin nombre';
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

  const rawCart = getCartItems();
  const cartItems = rawCart.map(normalizeItem);

  let subtotal = 0;
  let totalQty = 0;
  itemsListEl.innerHTML = '';

  const submitBtn = document.getElementById('orderSubmit');

  if (cartItems.length === 0) {
    itemsListEl.innerHTML = `
      <li style="padding: 1rem; text-align: center; color: #94a3b8; font-style: italic;">
        El carrito de compras está vacío.
      </li>`;
    if (submitBtn) submitBtn.disabled = true;
  } else {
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

    if (submitBtn) submitBtn.disabled = false;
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
    form.addEventListener('submit', async function(event) {
      event.preventDefault();

      const currentCart = getCartItems().map(normalizeItem);
      if (currentCart.length === 0) return;

      // Formatea todos los productos en una lista legible para la celda de Google Sheets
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
        submitBtn.textContent = 'Registrando pedido...';
      }
      if (statusEl) {
        statusEl.textContent = 'Guardando pedido y abriendo WhatsApp...';
      }

      try {
        await fetch(GOOGLE_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });

        if (statusEl) {
          statusEl.textContent = `✅ Pedido ${payload.orderId} registrado. Redirigiendo a WhatsApp...`;
        }

        // Abre tu enlace de WhatsApp
        window.open(WHATSAPP_URL, '_blank', 'noopener,noreferrer');

        // Opcional: descomenta la siguiente línea si quieres vaciar el carrito tras enviar el pedido
        // localStorage.removeItem('carrito');
      } catch (error) {
        console.error('Error al enviar pedido a Google Sheets:', error);
        if (statusEl) {
          statusEl.textContent = 'Hubo un problema al registrar el pedido. Intenta de nuevo.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Validar datos del pedido';
        }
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
