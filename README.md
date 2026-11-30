# Portafolio de Juan Ignacio Manfredo

Sitio personal publicado en **https://manfredojuanignacio08-prog.github.io/**.

Muestra mis proyectos (el Control de Inserción de Trama, EcoSmart, A Punto, Cuentas Claras,
Empires of the Jade Dragon, Quantum y el análisis de proyectos), mi recorrido y cómo contactarme.
Es un sitio estático: HTML, CSS y JavaScript, sin dependencias ni paso de compilación.

## Estructura

```
index.html              La página
assets/css/estilos.css  Colores, letras y diseño (claro y oscuro)
assets/js/main.js       El telar de la portada, los filtros, la galería y el modo oscuro
assets/img/             Capturas de los proyectos, la imagen para compartir (og.png) y el ícono
```

## Cómo sumar un proyecto

1. Guardar una captura en `assets/img/` (JPG de 960 × 600 px).
2. Copiar un bloque `<article class="proyecto">` de `index.html`, cambiar la imagen, el texto y los
   enlaces, y poner en `data-cat` sus categorías (`hardware`, `web`, `juegos`, `ia`, `gestion`).
3. Actualizar el número de cada filtro en los botones de arriba de la grilla.

## Publicación

GitHub Pages publica la rama `main` tal como está. El repositorio tiene que ser público
(o la cuenta tener GitHub Pro) y en **Settings → Pages** la fuente es *Deploy from a branch*,
`main`, carpeta `/ (root)`.
