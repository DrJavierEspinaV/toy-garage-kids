# Toy Garage Kids — V4.7 · Sesión unificada y sello VENDIDO

Fecha: 21 de diciembre de 2026
Estado: implementación en repositorio / despliegue GitHub Pages a verificar.

## Incidencia de autenticación

Síntoma informado: el fundador iniciaba sesión en **Mi Tienda**, pero al seleccionar «Administrar juguetes» el **Centro de Control** solicitaba contraseña otra vez.

### Causa comprobada en código anterior
- `js/common.js` usaba `persistSession:!passwordRequired` y `detectSessionInUrl:!passwordRequired`.
- `admin.html`, `familias.html` y `mi-tienda/index.html` marcaban `data-require-password="true"`, anulando explícitamente la persistencia.
- La vista `mi-tienda` además usaba `storageKey:tgk-mi-tienda-auth-v1`, distinto de `admin.html`.

### Corrección V4.7
- `js/common.js` ahora usa `persistSession:true`, `autoRefreshToken:true`, `detectSessionInUrl:true`.
- Todos los paneles privados llevan `data-owner-panel="true"` y comparten `storageKey:'tgk-owner-session-v47'`.
- Módulos `admin`, `familias`, `payment-profile`, `order-owner`, `battle-owner` utilizan una sola versión del módulo común para no generar clientes Auth con configuraciones divergentes.
- La autorización NO se sustituye por la sesión: `admin.js` conserva comprobación de `admins`; `familias.js` verifica `owner_user_id` y Supabase aplica RLS por tienda. Una cuenta sin permisos no puede administrar inventarios.
- El usuario necesitará iniciar sesión **una vez** tras actualizar a V4.7; la sesión permanece activa al moverse entre Mi Tienda y Centro de Control hasta cerrar sesión, revocación o expiración de la sesión.
- En equipos compartidos debe pulsarse **Cerrar sesión** al terminar. La recuperación de contraseña existente se mantiene.
- La PWA `mi-tienda` fue actualizada a caché `tgk-mi-tienda-shell-v47`.

## Etiqueta visual VENDIDO

- Cada juguete con `status === 'sold'` genera una banda diagonal de color rojo intenso, letras blancas y carita triste: **😢 VENDIDO**.
- Se usa en `index.html` (El Garage de Cristóbal) y `tienda.html` (Isi y demás tiendas) mediante `css/sold-ribbon.css` y renderización condicional en `js/public.js` / `js/tienda.js`.
- El sello gris pequeño de vendido se oculta en las tarjetas, reemplazado por la banda; el nivel del juguete continúa visible.
- No cambia el estado real, precio, imágenes, propietarios, pedidos ni medios de pago.
- El juguete vendido sigue en el catálogo con su estado real y **no se puede añadir al carrito**.

## Comprobaciones
- Prueba estática: las 3 páginas privadas comparten el indicador de panel y todos los módulos privados usan el mismo cliente Auth.
- Validación sintáctica de 10 módulos JavaScript: correcta.
- Verificación de render de ambas tiendas: banda solo cuando el estado es `sold`; CSS responsive.
- Pendiente: prueba manual entre Mi Tienda y Centro de Control en el navegador/dispositivo concreto del usuario, incluida la PWA instalada. Las aplicaciones PWA de algunos sistemas operativos podrían utilizar almacenamiento separado entre la app instalada y el navegador.
