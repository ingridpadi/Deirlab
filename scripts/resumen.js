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

  // Limpia el precio por si viene como texto (ej. "$1,250.00") o número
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
 * Manejador del Formulario
 */
function setupFormHandlers() {
  const form = document.getElementById('orderForm');
  if (form) {
    form.addEventListener('submit', function(event) {
      event.preventDefault();

      const currentCart = getCartItems().map(normalizeItem);

      const orderSummaryData = {
        orderId: document.getElementById('orderId').innerText,
        date: document.getElementById('orderDate').innerText,
        client: document.getElementById('clientName').value,
        institution: document.getElementById('institution').value,
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value,
        address: `${document.getElementById('address').value}, ${document.getElementById('suburb').value}, C.P. ${document.getElementById('postalCode').value}, ${document.getElementById('city').value}, ${document.getElementById('state').value}, ${document.getElementById('country').value}`,
        notes: document.getElementById('notes').value,
        items: currentCart,
        totalPaid: document.getElementById('totalDisplay').innerText
      };

      console.log("Orden procesada desde LocalStorage:", orderSummaryData);

      alert(`✅ ¡Cuestionario de Pedido Confirmado!\n\n` +
            `ID Pedido: ${orderSummaryData.orderId}\n` +
            `Cliente: ${orderSummaryData.client}\n` +
            `Artículos: ${orderSummaryData.items.length} producto(s) cargado(s)\n` +
            `Pago Total: ${orderSummaryData.totalPaid}\n\n` +
            `Redirigiendo a la pasarela de pago...`);

      // Si deseas vaciar el carrito al confirmar el pedido, descomenta la siguiente línea:
      // localStorage.removeItem('carrito');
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
