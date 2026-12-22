# Toy Garage Kids — V4.8 · Optimización de espacios y anclas

**Fecha:** 22 de diciembre de 2026.
**Alcance:** portadas públicas de El Garage de Cristóbal y La Tienda de Isi, catálogos de todas las tiendas familiares, Toy Radar compartido y navegación a Inicio.
**Objetivo:** aumentar la superficie útil de pantalla, mostrar la presentación y acciones principales de forma compacta y eliminar espacios en blanco no informativos.

## Evidencias de usuario
Capturas de escritorio con 1640×920 aproximados: portada mostraba parte de las acciones debajo del pliegue, al pulsar «Inicio» la cabecera sticky superponía el comienzo de la portada, catálogo con mucho espacio alrededor de buscador y tarjetas, y Toy Radar con introducción y figura ilustrativa demasiado altas.

## Cambios implementados
- Hoja de estilos independiente: `css/layout-compact-v48.css`, cargada al final de `index.html` y `tienda.html`. Se aplica solo a páginas de catálogo público.
- Cabecera pública en escritorio: altura objetivo 88 px (antes 108 px para Cristóbal); se conserva el logotipo de cada tienda en franja blanca y la marca Toy Garage Kids en amarillo.
- Hero de Cristóbal: elimina alto forzado legacy de hasta 660 px, emplea mínimo adaptable con tope objetivo 495 px; reduce paddings, titular, botón, insignia y escala de la ilustración sin borrar elementos.
- Hero de tiendas invitadas: reduce alto, ilustración, logo y márgenes, preservando tema y logo propios.
- Catálogo: reduce espacio superior de 76 a 36 px, espacios de buscador y filtros, fotos de 210 a 171 px en escritorio, gap y padding de tarjetas, y jerarquía tipográfica. En móvil usa fotos de aproximadamente 130 px, sin sacrificar botones ni legibilidad.
- Toy Radar: inicio de sección 72→33 px; radar ilustrativo 390→235 px escritorio / 194 px móvil; paneles y formularios más compactos. La búsqueda por comuna sigue siendo la funcionalidad real: los radios de 500 m, 1 km, 3 km permanecen **solo ilustrativos** y no son geolocalización real.
- `js/navigation-home-v48.js` intercepta enlaces internos `#inicio`, limpia el hash (desde Radar/Catálogo/Battle) y desplaza al verdadero inicio para evitar recortes del hero por el encabezado sticky. Los demás enlaces por sección conservan offset para el menú.

## Invariantes y exclusiones
No se modifican Supabase, roles, permisos, cuentas, juguetes, estados, precios, fotografías, pedidos, Webpay, folios, Battle Arena, inventario, ni las aplicaciones privadas de administración. Se conserva la banda diagonal «😢 VENDIDO».

## Verificaciones
- Ambos HTML enlazan correctamente al CSS y script V4.8.
- El script pasa validación sintáctica.
- Brackets CSS balanceados (101 aperturas y 101 cierres).
- Estilos aislados a clases de página fundadora / familiares; reglas de tablet y móvil presentes.
- Pendiente la **validación visual real** en dispositivos y navegadores (en particular 1366×768, 1640×900 y móvil 390×844) para ajustar detalles si fuera necesario.
