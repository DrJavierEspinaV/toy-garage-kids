# Toy Garage Kids V3.6 · Cobros independientes por tienda
Fecha: 20-12-2026. Fuente: aclaración expresa de Dirección.

## Regla comercial y financiera
- **ORION Health SpA** es el desarrollador/comercializador de las licencias de uso de Toy Garage Kids, no el recaudador universal de juguetes.
- **Cada adulto operador de tienda** es quien establece su propio banco, titular, cuenta y enlace de cobro cuando corresponda.
- No existe ni debe existir una cuenta bancaria o Webpay global heredado automáticamente por familias nuevas.
- El operador puede mantener sus datos privados o publicar voluntariamente transferencia/QR y botón externo.
- Se conservan sin modificar las marcas originales y logos existentes en GitHub/Supabase.

## Implementación de esquema
- Migración vigente en Supabase `20261220145704_tgk_v36_independent_store_payment_profiles`.
- Tabla `public.store_payment_profiles` separada por `store_id`, protegida por RLS: solo el adulto propietario puede leer, crear o actualizar su perfil.
- Vista `public.store_payment_public`: publica únicamente los campos expresamente autorizados, solo cuando la tienda esté publicada; oculta información de perfiles privados.
- Los permisos de `public.store_payment_options` ya separan transferencia, efectivo y acuerdo adulto a adulto.

## Frontend
- `js/payment-profile.js`: configura banco, titular, cuenta, RUT/correo opcionales, permisos de publicación y enlace de pago.
- Formularios en `admin.html`, `mi-tienda/index.html` y `familias.html`.
- `js/payment-public.js`: elimina referencias fijas a ORION. Muestra la información correspondiente al `slug` de la tienda que el adulto autorizó; genera QR bancario de texto y botón de copiado.
- Pasarela externa: enlaces HTTPS verificados de Webpay, Mercado Pago, Flow o Khipu; no hay checkout ni confirmación automática de venta.

## Estado al instalar V3.6
- Dos tiendas existentes publicadas: El Garage de Cristóbal y La Tienda de Isi; sus logos y fotografías no fueron modificados.
- El nuevo perfil de cada tienda está vacío y con publicación desactivada. Los propietarios deben completarlo desde sus paneles (no se copian datos de una cuenta a otra de forma automática).
- No habilitar botón Webpay sin un enlace propio y vigente del operador.
- El QR bancario informativo no ejecuta transferencia; cualquier pago requiere verificación del adulto receptor.

## Pendientes para versión comercial
- Licenciamiento Google Play controlado por servidor.
- Registro de pedido y asociación de pago al juguete.
- Conciliación segura por el operador receptor; eventuales webhooks del proveedor autorizados.
- Auditoría de pagos, devoluciones y disputas.
- Revisión de obligaciones tributarias de cada vendedor y tratamiento de los ingresos de la plataforma.
