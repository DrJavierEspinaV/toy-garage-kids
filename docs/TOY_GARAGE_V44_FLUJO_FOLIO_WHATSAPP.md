# Toy Garage Kids V4.4 — Folio obligatorio antes de WhatsApp y secuencia comercial

Fecha: 20-12-2026. Incidencia detectada por Dirección con una consulta de Isi de $1.300: Chipote Blando $300 + Peluche Gatito $1.000. El antiguo botón «Consultar por WhatsApp» enviaba una lista sin crear ningún registro; el vendedor no tenía un número para asociar pagos.

## Corrección
- En `index.html` y `tienda.html`, eliminar el segundo camino de consulta sin folio. Un solo botón: «Generar folio y preparar WhatsApp».
- La solicitud continúa **sin cuenta**; se pide contacto del adulto y declaración de mayoría de edad.
- El servidor (Supabase Edge + RPC V4.2) emite número real único por tienda, calcula precios desde la base y devuelve el snapshot registrado de artículos.
- Después aparece un botón **«Enviar pedido TGK-... por WhatsApp»**, cuyo texto incluye tienda, folio, juguetes, total, catálogo y petición de confirmación; al abrir WhatsApp el usuario debe pulsar Enviar.
- Si el adulto vendedor tiene WhatsApp público autorizado se direcciona al número; si no, se abre WhatsApp con texto y el comprador elige destinatario. Siempre existe respaldo de copia del pedido.
- La validación de correo/WhatsApp en `js/order-checkout.js` tenía escapes duplicados en la regex; fueron corregidos para permitir contactos legítimos.
- Supabase Edge Function `tgk-guest-checkout` v4 devuelve solo el snapshot de productos, sin revelar información privada, para mantener precios y nombres asociados al folio.
- En el panel vendedor `js/order-owner.js`, la confirmación de disponibilidad pasa de `requested` a `confirmed`. Aparecen controles para responder por WhatsApp o correo, y para copiar un mensaje con folio, total y Webpay **exclusivo de su tienda**.
- Al verificar el abono real (no un comprobante adjunto por sí solo), el propietario marca `paid` y puede enviar un mensaje para coordinar entrega.
- Los mensajes utilizan saltos de línea reales; se normaliza el formato chileno de 9 dígitos de teléfonos invitados para WhatsApp.

## Secuencia oficial
1. Adulto elige juguetes, indica contacto y genera solicitud con folio.
2. Comparte el mensaje prellenado con folio por WhatsApp.
3. Propietario verifica inventario, confirma la solicitud y responde al comprador con el total y el enlace del proveedor configurado.
4. Comprador paga en pasarela externa, indicando el folio como referencia solo cuando la pasarela lo permita, y comparte su comprobante.
5. Propietario comprueba directamente el abono (Webpay/transferencia), marca pago verificado y acuerda entrega.
6. Inventario y entrega continúan bajo control del vendedor. **No** hay reserva automática ni conciliación automática por link Webpay.cl.

## Enlaces vigentes
- Cristóbal: `https://www.webpay.cl/form-pay/452652`.
- Isi: `https://www.webpay.cl/form-pay/452654`.

## Pruebas y límites
- Validación sintáctica JS de catálogo, tienda, checkout, vendedor.
- Prueba de composición de mensaje buyer: productos y total $1.300, con folio ficticio solo para test.
- Prueba de composición del mensaje de vendedor: incluye exclusivamente Webpay de Isi y mismo folio ficticio.
- Los registros de las pruebas de SQL previas fueron revertidos: **no se creó pedido real para la consulta ya enviada**.
- Pendiente prueba integral con un comprador adulto real, envío WhatsApp manual y confirmación de pago en Transbank. Nunca marcar como pagado al hacer clic en un enlace.
