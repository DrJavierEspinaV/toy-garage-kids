# Identidad de El Garage de Cristóbal · V3.9

Fecha: 20 de diciembre de 2026.

## Decisión de diseño
Se aprobó un logo exclusivo de **El Garage de Cristóbal** con dinosaurio, pista naranja de autos de juguete, garaje y personaje de bloques. Es distinto del logo institucional **Toy Garage Kids — Proyecto de Cristóbal e Isidora**.

## Publicación
- Archivo optimizado para la web: `assets/el-garage-de-cristobal-v2.webp` (512 × 512, transparencia, ~60 KB).
- Portada de la tienda fundadora: `index.html` muestra el nuevo logo en la insignia de tienda, sin reemplazar la marca de plataforma.
- Panel fundador: `js/familias.js` carga el nuevo logo; versiones de caché actualizadas en `familias.html` y `mi-tienda/index.html`.
- Supabase: `public.stores.logo_url` para `cristobal-isidora` apunta al nuevo recurso; `public.storefronts` lo devuelve en el catálogo, directorio, Toy Radar y afiches donde se usa el logo dinámico.
- La Tienda de Isi no se modifica.
- El SVG anterior se conserva en `assets/el-garage-de-cristobal.svg` exclusivamente como respaldo, sin usarse en las referencias activas de cabecera.

## Principio permanente
El logo de **Toy Garage Kids** identifica la aplicación. El logo de **El Garage de Cristóbal** identifica la tienda. Ninguno sustituye al otro.
