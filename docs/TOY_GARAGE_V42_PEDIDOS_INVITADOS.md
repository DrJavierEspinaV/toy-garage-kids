# Toy Garage Kids V4.2 — Pedidos con folio sin crear cuenta
Fecha: 20-12-2026
Decisión de producto: la autenticación NO puede bloquear una compra habitual.

## Modelo para el comprador
- Catálogo, carrito y pedido con folio disponibles sin registrarse, en cualquier tienda publicada.
- El adulto responsable introduce nombre opcional y un teléfono/WhatsApp o correo de contacto; declara mayoría de edad. NO crea usuario ni contraseña.
- El carrito registra la solicitud real en servidor y recibe folio único, importe calculado desde la base y estado `requested`.
- El comprador puede copiar el folio o mensaje y abrir el enlace de pago de **esa tienda** (Webpay u otra pasarela publicada por su propietario).
- Solo el adulto vendedor puede ver el contacto y validar manualmente disponibilidad, pago real y entrega.
- No existe confirmación automática de Webpay.cl, ni reserva automática ni acreditación de dinero al crear un folio.
- Las cuentas de comprador son opcionales para historial y obligatorias para ofertar en Battle Arena. La subasta **no** cambia.

## Implementación y seguridad
- Supabase migración `tgk_v42_guest_checkout_order`:
  - `tgk_orders` incorpora `guest_name`, `guest_contact`, `guest_adult_declared`.
  - Índice único `(store_id, client_request_id)` protege de pedidos duplicados.
  - `tgk_guest_order_attempts` almacena solo huella HMAC de IP, tienda y fecha para límites antiabuso, con RLS y sin acceso directo de usuarios.
  - `public.tgk_create_guest_order` (SECURITY INVOKER) solo ejecutable por `service_role`, con comprobaciones de adulto, tienda publicada, precios reales, disponibilidad, límites de 12 artículos, folios atómicos y rate limiting.
- Edge Function `tgk-guest-checkout` versión 3, pública por necesidad del checkout sin cuenta y controlada por origen HTTPS, validaciones, honeypot y límite de solicitudes. La llave de servicio vive en el servidor y NUNCA se expone en JS cliente.
- `js/order-checkout.js` llama exclusivamente a Edge; ya no exige sesión Supabase.
- `index.html`, `tienda.html`, `js/public.js`, `js/tienda.js`: formulario simple de invitado para generar folio.
- `js/order-owner.js`: propietarios autenticados ven el contacto privado y conservan los estados del pedido.
- `css/payment-options.css`: diseño adaptado a móvil.

## Privacidad y reglas
- El comprador NO puede consultar los pedidos ajenos ni los detalles de contacto (RLS).
- El vendedor solo puede consultar las solicitudes de SU tienda.
- `anon` no tiene SELECT en `tgk_orders` ni EXECUTE en la función de negocio; Edge valida y usa su clave de servidor.
- El folio es identificador de referencia; incluirlo en Webpay solo si el formulario ofrece campo de comentario o referencia. En caso contrario enviarlo al vendedor junto al comprobante.
- No pedir dirección física, RUT ni datos de tarjeta en Toy Garage Kids.
- No enviar a Webpay valores prefijados ni afirmar confirmación sin una integración transaccional real.

## Verificaciones
- Se ejecutó la RPC con rol de servicio dentro de `BEGIN ... ROLLBACK`, sin crear pedidos reales.
- Se verificó idempotencia con dos intentos iguales y un solo registro provisional, revertido.
- `anon` sin permisos directos de lectura ni ejecución; RLS habilitada.
- Código JS de carrito y listado pasó validación sintáctica.
- Falta prueba integral de invitado en navegador y registro real para comprobar envío del contacto, estado, pantalla Webpay y conciliación manual. No marcar como pagado antes de comprobar abono.

## Pendientes comerciales
- CAPTCHA o Turnstile antes de alto volumen de tiendas para robustecer el filtro anti-spam público.
- Integración futura de proveedor de pagos con webhook para confirmar montos y folios automáticamente.
- Evaluación de retención/borrado de contactos de compradores y aviso de privacidad de la plataforma.
