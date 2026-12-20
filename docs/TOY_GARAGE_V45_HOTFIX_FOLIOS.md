# Toy Garage Kids V4.5 — Corrección de error 500 en pedidos invitados
Fecha: 20-12-2026.

## Incidencia reproducida
Durante una solicitud real desde La Tienda de Isi, después de completar nombre, WhatsApp o correo y declarar mayoría de edad, el cliente mostró «No se pudo registrar el pedido. Vuelve a intentarlo».

## Causa verificada en los registros
Los eventos de Supabase Edge Function `tgk-guest-checkout` del 20-12-2026 a las 20:55:29 y 20:55:32 UTC devolvían HTTP 500.
El registro de ejecución `function_logs` indicó:
`Failed to normalize algorithm: passed algorithm can not be converted to 'HmacImportParams' because 'hash' is required in 'HmacImportParams'`.

## Corrección de servidor
En la función `tgk-guest-checkout`, la importación de la clave HMAC fue corregida:
- Antes: `crypto.subtle.importKey("raw",encoder.encode(secret),"HMAC",false,["sign"])`
- Después: `crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"])`

La función quedó publicada como versión **5 ACTIVE**. No fue necesario modificar datos bancarios, juguetería ni cuentas de usuarios.

## Comprobaciones realizadas
- Verificada publicación de Edge v5 con HMAC-SHA-256.
- Prueba local de WebCrypto: HMAC SHA-256 genera firma de 32 bytes / 64 caracteres hexadecimales, formato que requiere el servidor.
- Prueba SQL de la función transaccional de pedidos: creación de folio y snapshot de juguetes, usando `BEGIN ... ROLLBACK`; no se deja ningún pedido de prueba persistente.
- Auditoría final: **0 pedidos** y **0 filas** de limitador de invitados, la API anónima sigue sin acceso directo a tabla ni RPC.

## Validación pendiente
No se pudo ejecutar un POST desde un navegador real en esta sesión, por lo que la validación de todo el circuito queda pendiente hasta el siguiente pedido de prueba. Si se produce otro fallo, revisar `function_logs` filtrando `tgk-guest-checkout` antes de hacer otros cambios.
