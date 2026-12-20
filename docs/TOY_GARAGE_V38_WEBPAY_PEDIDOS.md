# TOY GARAGE KIDS · V3.8 — Webpay Isi y solicitudes con folio
Fecha: 20-12-2026. Fuente: enlaces explícitos aportados por Dirección, confirmados en Supabase.

## Enlaces de pago registrados por tienda
- El Garage de Cristóbal (`cristobal-isidora`): `https://www.webpay.cl/form-pay/452652`.
- La Tienda de Isi (`la-tienda-isi`): `https://www.webpay.cl/form-pay/452654`.
- Las URL `web.whatsapp.com/send?text=...` permiten compartir estas mismas URL, no son pasarelas adicionales.
- La tabla `store_payment_profiles` almacena un enlace por operador y ambos están autorizados para aparecer en su tienda respectiva. No hay cobro ni mezcla de ingresos a través de ORION Health.
- Los QR de pago muestran directamente cada URL. Los archivos/imágenes oficiales de las tiendas no se modificaron.

## Diagnóstico anterior a V3.8
- Los carritos de `index.html` y `tienda.html` funcionaban únicamente como selección local y consulta por WhatsApp/compartir. No se creaba ningún pedido persistido, folio, reserva ni transacción.
- Webpay.cl no comunica por sí mismo a Toy Garage Kids si el cliente pagó mediante los enlaces de comercio; NO inferir pago confirmado de un clic.

## Estructura nueva
Migración de producción: `tgk_v38_order_numbers_and_payment_reconciliation` en Supabase, con:
- `tgk_order_counters`: correlativo transaccional independiente por tienda.
- `tgk_orders`: folio único, tienda, comprador adulto autenticado, clave idempotente, snapshot de juguetes/precios, total y estado.
- RPC `tgk_create_order`: únicamente compradores con correo confirmado y perfil adulto, máximo 12 juguetes por solicitud y diez solicitudes por día. Verifica la tienda publicada, la disponibilidad y el importe calculado desde `public.toys`. No reserva juguetes.
- RPC `tgk_set_order_status`: únicamente el propietario autenticado; el vendedor confirma disponibilidad y, tras verificar su abono por fuera de la plataforma, puede marcar el pago como verificado. No es automático.
- Políticas RLS restringen las consultas de solicitudes al comprador autenticado y propietario de la tienda. La tabla no permite INSERT/UPDATE directos al navegador.
- Folios previstos: `TGK-CRI-000001` para Cristóbal, `TGK-ISI-000001` para Isi, con otros prefijos únicos para futuras tiendas.

## Flujo de comprador
- Puede explorar los catálogos y hacer consultas generales sin cuenta.
- Desde el carrito puede pulsar «Generar solicitud con folio», lo que requiere registrarse/ingresar con cuenta de comprador adulto y correo verificado.
- El servidor responde con número e importe; la UI permite copiar folio y mensaje de consulta, y abrir el Webpay correspondiente a esa tienda.
- El mensaje advierte que la solicitud **no es una venta confirmada ni una reserva**, y que el total puede necesitar confirmación humana antes del pago.
- El comprador recupera los folios en `comprador.html`, apartado «Mis solicitudes con folio».

## Flujo del operador
- El panel del fundador en `admin.html` y los paneles familiares `familias.html`, `mi-tienda/` muestran «Solicitudes con folio».
- Estados: `requested` (pendiente), `confirmed` (vendedor confirma), `paid` (verificación manual del abono), `cancelled`.
- El código debe acompañar el comprobante de pago y utilizarse para la conciliación manual. Si Webpay ofrece una caja referencia o comentario, se puede ingresar ahí; no presumir que la ofrece ni que existe integración automática.
- Ninguna solicitud bloquea el inventario: el adulto debe confirmar que el juguete sigue disponible.

## Pruebas
- RPC de creación probada con transacción `BEGIN ... ROLLBACK` en un juguete real de Isi: se emitió folio de ejemplo `TGK-ISI-000001` y total calculado del servidor.
- Se probó repetición idempotente y actualización a `confirmed` y `paid` dentro de transacción revertida.
- No quedaron pedidos de ensayo, cambios en perfiles de usuarios ni contadores ficticios en producción.
- Se verificaron permisos: RPC no ejecutable por `anon`, tabla no leíble por `anon`; pruebas integrales desde navegadores reales pendientes.
