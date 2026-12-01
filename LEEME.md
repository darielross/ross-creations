# Catálogo de la tienda

Catálogo con panel de administración. Usa HTML, CSS y JavaScript, guarda los datos en Supabase y se publica gratis en GitHub Pages.

## Páginas

| Archivo | Qué es |
| --- | --- |
| `index.html` | Inicio: portada, categorías y destacados |
| `categoria.html?c=flores` | Categoría con filtros, buscador y orden (`c=detalles`, `c=accesorios`, `c=todos`) |
| `producto.html?c=FL-001` | Ficha del producto con botón de WhatsApp |
| `admin.html` | Panel de la dueña (correo y clave) |

## Probar sin datos reales

Agrega `?demo` a cualquier dirección (por ejemplo, `index.html?demo` o `admin.html?demo`). Así se ven productos de ejemplo y el panel funciona sin iniciar sesión. En el modo de prueba no se guarda nada.

## Cambiar nombre, frase o WhatsApp

Todo eso está en `js/config.js`.

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub (por ejemplo, `tienda`) y sube todo el contenido de esta carpeta.
2. En el repositorio entra a **Settings → Pages**. En *Source* elige **Deploy from a branch**, luego la rama `main` y la carpeta `/ (root)`, y guarda.
3. Al minuto la web queda en `https://TU-USUARIO.github.io/tienda/`.

## Después de publicar: avisarle a Supabase la dirección

En Supabase entra a **Authentication → URL Configuration**:

- **Site URL:** `https://TU-USUARIO.github.io/tienda/admin.html`
- **Redirect URLs:** agrega `https://TU-USUARIO.github.io/tienda/admin.html`

Sin esto, el correo de invitación y el de "¿Olvidaste tu clave?" llevarían a una dirección equivocada.

## Dar acceso a la dueña

1. Supabase → **Authentication → Users → Add user → Send invitation**, con su correo.
2. Ejecuta `supabase/02_hacer_admin.sql` en el SQL Editor con su correo.
3. Ella abre el correo, elige su clave y entra en `admin.html`.

## Carpetas

```
css/        estilos.css (tienda) y admin.css (panel)
js/         config.js, datos.js, comun.js, admin.js, demo.js
img/        icono.svg
supabase/   scripts SQL (ya aplicados al proyecto)
```

## Antes de cada publicación

Ejecuta `python3 herramientas/versionar.py` antes de subir cambios. Pone un número de versión a los archivos CSS y JS para que los celulares no mezclen archivos nuevos con copias viejas guardadas en su memoria (si pasa, la página puede quedarse en blanco).
