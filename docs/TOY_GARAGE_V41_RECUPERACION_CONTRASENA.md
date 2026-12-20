# V4.1 · Recuperación de contraseña (20-12-2026)

## Objetivo
Permitir a cualquier adulto registrado (propietario fundador, familia invitada o comprador) restablecer una contraseña olvidada **sin necesitar la contraseña anterior** ni crear otra cuenta.

## Código publicado
- `recuperar.html`: formulario público para solicitar enlace y establecer clave nueva.
- `js/recuperar.js`: usa `supabase.auth.resetPasswordForEmail(email, {redirectTo})`, escucha `PASSWORD_RECOVERY`, verifica sesión de recuperación y ejecuta `updateUser({ password })`; después elimina el token visible y cierra su sesión local de recuperación.
- `css/recuperar.css`: diseño responsive.
- `config.js`: `authRecoveryRedirectUrl` de producción.
- `mi-tienda/index.html`, `familias.html`, `admin.html`, `comprador.html`: enlace «¿Olvidaste tu contraseña?» dentro de inicio de sesión.
- `js/familias.js`: mensaje orientador en caso de credenciales no válidas.

## Flujo
1. Adulto abre `https://drjavierespinav.github.io/toy-garage-kids/recuperar.html`, introduce su correo y solicita el enlace.
2. Si existe la cuenta, Supabase envía correo; no se revela en público si el correo corresponde a un usuario.
3. Adulto abre el enlace más reciente en el navegador (no compartir token).
4. La app presenta dos campos de clave nueva solo cuando reconoce `PASSWORD_RECOVERY` o sesión válida del enlace de recuperación.
5. Actualiza la contraseña en Supabase y cierra la sesión de recuperación; ingresa manualmente por Mi Tienda o Centro de Control.
6. No se modifican `stores`, `toys`, medios de pago, Battles, folios o licencias.

## Configuración externa obligatoria en Supabase Auth
**No verificable ni modificable con los permisos de conector actuales.** En `https://supabase.com/dashboard/project/wrnhntemvnfsvumonrvn/auth/url-configuration`:

- Site URL: `https://drjavierespinav.github.io/toy-garage-kids/` — reemplazar cualquier `http://localhost:3000` de desarrollo.
- Redirect URLs (exactas):
  - `https://drjavierespinav.github.io/toy-garage-kids/recuperar.html`
  - `https://drjavierespinav.github.io/toy-garage-kids/mi-tienda/`
  - `https://drjavierespinav.github.io/toy-garage-kids/comprador.html`
- Si hay plantilla de correo de recuperación personalizada, verificar que envía el vínculo generado por Supabase (p. ej. `{{ .ConfirmationURL }}`), no un URL local fijo.
- Validar en navegador real solicitando recuperación de una cuenta de prueba bajo control propio. No inventar pruebas de correos enviadas ni claves efectivamente cambiadas.

## Seguridad
- No solicitar ni exponer contraseñas del usuario.
- No almacenar contraseñas en la tienda ni en GitHub.
- Página de recuperación utiliza una clave de almacenamiento de sesión independiente (`tgk-password-recovery-v1`) para no mezclar sesión privada con comprador o panel de la tienda.
- Para restablecer, el adulto necesita control del correo registrado.
- Supabase aplica límites de envío y comprobación del enlace.

## Referencias
- https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail
- https://supabase.com/docs/guides/auth/redirect-urls
- https://supabase.com/kb/troubleshooting/password-reset-link-logs-user-in-without-prompting-for-a-new-password-e51b22
