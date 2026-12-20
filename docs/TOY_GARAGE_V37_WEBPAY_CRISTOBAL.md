# V3.7 — Webpay El Garage de Cristóbal (20-12-2026)

## Enlace recibido
- Tienda: **El Garage de Cristóbal**, slug `cristobal-isidora`.
- Enlace Transbank informado por el adulto responsable: `https://www.webpay.cl/form-pay/452652`.
- Enlace de compartir por WhatsApp: `https://web.whatsapp.com/send?text=https%3A%2F%2Fwww.webpay.cl%2Fform-pay%2F452652`; es únicamente un enlace para compartir la URL anterior, no un segundo checkout.
- La captura de Transbank aportada por el operador muestra el QR correspondiente a su link de pago. No hay integración con la API de cobros ni conciliación de depósitos.

## Registro y código
- Se actualizó solo `public.store_payment_profiles` de `cristobal-isidora`: `online_provider=webpay`, `online_payment_url=https://www.webpay.cl/form-pay/452652`, `show_online_payment=true`.
- **La Tienda de Isi conserva su perfil de pagos separado, sin enlace Webpay activo.**
- `js/payment-public.js` ahora muestra botón «Pagar con tarjeta · Webpay» y un QR generado localmente a partir de la URL específica de la tienda. Se muestra la advertencia de verificar tienda/monto; no se confirma el pago ni se reserva el juguete.
- `css/payment-options.css`, `index.html` y `tienda.html` actualizados a V3.7.
- Los logos, los productos y las cuentas no fueron modificados.

## Verificaciones y límites
- Supabase confirmó fila de Cristóbal con enlace y publicación activos; la tienda de Isi sin cambios.
- El archivo PNG del QR se generó con la URL anterior y su lectura fue comprobada automáticamente.
- Una petición externa a Webpay para inspeccionar el formulario no estuvo disponible; todavía debe hacerse una verificación manual en navegador y una transacción real de bajo monto con conciliación del abono antes de asumir operatividad comercial.
- El link Webpay es de un proveedor externo: la plataforma no conoce el monto asociado al carrito ni recibe confirmación automática de éxito. No marcar ventas como pagadas solo por apertura del enlace.
