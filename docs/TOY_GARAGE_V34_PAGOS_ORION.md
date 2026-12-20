# Toy Garage Kids V3.4 — Datos de transferencia ORION Health y estado de Webpay
Fecha: 20-12-2026. Cambios aplicados al piloto de dos tiendas.

## Alcance
- Tiendas: `cristobal-isidora` (El Garage de Cristóbal) y `la-tienda-isi` (La Tienda de Isi).
- En ambas se activó `transfer=true` y `arrange_with_adult=true` en `public.store_payment_options`; `cash_on_delivery` sigue desactivado.
- La sección pública «Formas de pago» incorpora un desplegable con los datos de transferencia, y un botón para copiarlos.
- Datos autorizados: ORION HEALTH SpA; RUT 78.238.163-6; BCI; cuenta corriente 79861479; maxilofacialpromas@gmail.com.
- No se muestran esos datos en tiendas de otras familias; se limita por slug además del método de transferencia activo.
- Las fotografías, juguetes, propietarios y subastas no se modificaron.

## Webpay
No se encontró URL específica verificable de la cuenta de comercio ORION Health para estas tiendas. La interfaz solo informa «Webpay / Transbank pendiente». No hay botón activo de pago con tarjeta, token, pasarela, checkout ni validación de transferencias.
Para completar: verificar en Portal Transbank el producto Webpay.cl, la habilitación de actividad económica del negocio, el enlace específico del comercio, la conciliación de venta y los documentos tributarios. Nunca usar el QR de un presupuesto clínico como comprobante de venta de juguetes.

## Seguridad y negocio
- Los compradores coordinan con adultos responsables el juguete, precio, disponibilidad, medio y entrega.
- No se debe marcar un juguete como vendido antes de comprobar el abono en la cuenta/portal de cobro y la entrega.
- Estos datos corresponden a cuenta corporativa documentada en los presupuestos ORION Health; debe revisarse contablemente la compatibilidad del giro y la facturación de ventas de juguetes antes de operar comercialmente.
- No se incluyen credenciales Webpay ni información bancaria de terceros.

## Cambios técnicos
- `js/payment-public.js`: visibilidad de detalles de transferencia solo para dos slugs, presentación segura mediante textContent, copiado al portapapeles, aviso Webpay sin cobro.
- `css/payment-options.css`: estilos y adaptación móvil.
- `index.html`, `tienda.html`: actualización de parámetros de caché.
- `public.store_payment_options`: dos filas insertadas y verificadas; las banderas pueden modificarse después en cada panel.
