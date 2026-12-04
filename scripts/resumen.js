/**
 * Envía el pedido a Google Sheets y abre WhatsApp sin bloqueo de ventanas emergentes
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

      // Abrimos la pestaña de WhatsApp en el instante exacto del clic para evitar bloqueos del navegador
      const whatsappWindow = window.open(WHATSAPP_URL, '_blank', 'noopener,noreferrer');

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
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });

        if (statusEl) {
          statusEl.textContent = `✅ Pedido ${payload.orderId} registrado correctamente.`;
        }

        // Si el navegador aún bloqueó la ventana nueva (ej. Safari en iPhone), redirige en la misma pestaña
        if (!whatsappWindow || whatsappWindow.closed || typeof whatsappWindow.closed === 'undefined') {
          window.location.href = WHATSAPP_URL;
        }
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
}/**
 * Envía el pedido a Google Sheets y abre WhatsApp sin bloqueo de ventanas emergentes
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

      // Abrimos la pestaña de WhatsApp en el instante exacto del clic para evitar bloqueos del navegador
      const whatsappWindow = window.open(WHATSAPP_URL, '_blank', 'noopener,noreferrer');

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
          keepalive: true,
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });

        if (statusEl) {
          statusEl.textContent = `✅ Pedido ${payload.orderId} registrado correctamente.`;
        }

        // Si el navegador aún bloqueó la ventana nueva (ej. Safari en iPhone), redirige en la misma pestaña
        if (!whatsappWindow || whatsappWindow.closed || typeof whatsappWindow.closed === 'undefined') {
          window.location.href = WHATSAPP_URL;
        }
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
