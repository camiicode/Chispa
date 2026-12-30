# Historial de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico. Los hitos siguen la numeración de `camiicode/camiicoderules`.

## [No publicado]

### Añadido

- **Sitio web**: el IDE en `/ide/` añade un botón «← Volver a la web» que lleva a la portada, junto al de Documentación. Así se puede volver al resto del sitio sin usar el botón atrás del navegador.

### Corregido

- **IDE**: al desplazar el editor, la capa con el resaltado de sintaxis no se movía porque el desplazamiento se aplicaba al `<code>` interior y no al `<pre>` que lo contiene. Ahora el texto resaltado sigue al cursor y a los números de línea; las líneas nuevas se ven al escribirlas.

### Cambiado

- **Sitio web**: el sitio de GitHub Pages pasa a Astro + Starlight (`web/`). Portada promocional con ejemplos, características, inicio rápido y tarjetas de la documentación; documentación en `/docs/` con búsqueda, navegación lateral y tema claro/oscuro; IDE en `/ide/`.
- La documentación y el IDE se sincronizan al construir (`web/scripts/sincronizar.cjs`). Astro y Starlight son dependencias de desarrollo; el núcleo, la CLI y las pruebas siguen sin dependencias.
- El flujo de Pages instala `web/`, construye `web/dist/` y lo verifica antes de publicar.
- La raíz expone `npm run build` para Cloudflare Pages: instala `web/`, compila y copia el resultado a `dist/`.

### Eliminado

- `scripts/sitio.js` y la carpeta `_site/`: el generador propio se sustituye por el sitio Astro. `pruebas-sitio.js` comprueba la sincronización y el flujo de Pages.

## [1.1.0] — 2026-12-28 — `MILESTONE-1.1.0`

### Añadido

- **Lenguaje**
  - Tipo `diccionario`: `diccionario()`, `d[clave]`, `d[clave] = valor`, `claves(d)`, `valores(d)`, `quita(d, clave)`, `largo(d)`, `contiene(d, clave)`, igualdad profunda e iteración con `para clave en d`.
  - `para x en coleccion`: recorre listas (copia superficial), textos (caracteres) y diccionarios (claves).
  - Manejo de errores: `intentar { … } atrapa e { … }` (con nombre opcional) y `error("mensaje")`; `atrapa e` recibe un diccionario con `"mensaje"` y `"linea"`.
  - Notación científica en números (`1e3`, `2.5e-2`).
  - Las funciones declaradas con nombre se definen al entrar en su bloque y se pueden llamar antes de su línea; son fijas dentro del bloque.
- **Biblioteca estándar**
  - Textos: `contiene`, `busca`, `reemplaza`, `trozo`, `invierte`.
  - Listas: `inserta`, `borra`, `invierte`, `trozo`, `contiene`, `busca`, y `ordena` con comparador opcional.
  - `trozo` funciona con textos y con listas; `contiene` y `busca` con textos, listas y diccionarios.
- **Verificador estático**
  - `Chispa.verificar(codigo)` detecta variables inexistentes, cambios a fijos, `devuelve`/`rompe`/`sigue` fuera de sitio y parámetros repetidos, sin ejecutar el programa.
  - El IDE y `chispa ejecutar` revisan antes de ejecutar.
- **Listas públicas**: `Chispa.PALABRAS_CLAVE`, `Chispa.LITERALES`, `Chispa.NATIVAS` y `Chispa.CONSTANTES`.
- **Línea de comandos** (`bin/chispa.js`, `package.json`)
  - Órdenes `ejecutar` (`correr`, `run`), `verificar` (`check`), `repl`, `version` y `ayuda`.
  - Opción `--sin-verificar`; códigos de salida 0, 1 y 2.
  - REPL con estado persistente y bloques de varias líneas.
  - Actualización de versión desde un programa si se importa `bin/chispa.js`.
- **Ejemplos**: `ejemplos/hola.chispa`, `fibonacci.chispa`, `hanoi.chispa`, `contador-palabras.chispa` y `errores.chispa`; nuevo ejemplo «Diccionario y errores (consola)» en el IDE.
- **IDE**: revisión antes de ejecutar, guía de bolsillo actualizada a 1.1.0, resaltado con las listas del núcleo, `aria-label` en el lienzo.
- **Documentación**: README nuevo, manual del lenguaje, referencia de la biblioteca estándar, especificación formal con gramática EBNF, modelo de memoria, computabilidad y principios de diseño, guía de la CLI, API de JavaScript, arquitectura, `AGENTS.md`, `CONTRIBUTING.md`, `ROADMAP.md`, este `CHANGELOG.md` y plantillas de pull request e issues.
- **Pruebas**: `pruebas-cli.js` (integración de la CLI), `pruebas-docs.js` (ejecuta los ejemplos de la documentación), `pruebas-sitio.js` (comprueba el sitio generado), más grupos en `pruebas.js`.
- **Integración continua y publicación**: `.github/workflows/ci.yml` con `npm test` en Node 20 y 24; `.github/workflows/pages.yml` publica el sitio en GitHub Pages.
- **Sitio web**: `scripts/sitio.js` (sin dependencias) convierte la documentación a HTML y copia el IDE en `_site/`; botón «Documentación» en el IDE publicado; dominio personalizado `lab.camiicode.dev`; guía en `docs/sitio.md`.

### Cambiado

- `VERSION` pasa a `1.1.0`; `package.json` con la misma versión.
- El IDE ya no duplica las listas de palabras clave y funciones nativas: las toma de `lang.js`.
- `quita` con una lista solo acepta un argumento; si se pasa un índice, indica usar `borra`.

### Corregido

- `texto(cadena, x, y, tamano, color)` exige ahora sus cinco argumentos. Antes aceptaba cuatro y fallaba de forma confusa al leer el color como cuarto argumento.
- Llamar a una función declarada más abajo en el mismo bloque ahora funciona de verdad en el intérprete (antes el verificador lo aceptaba y la ejecución fallaba).
- Un `si` al principio de una línea ya no se confunde con el `si` al final de la línea anterior: `fondo(...)` seguido de `si cond { … }` en la línea siguiente se analiza como dos sentencias. El `si` al final solo se reconoce si está en la misma línea que la expresión.

## [1.0.0] — 2026-12-27 — `MILESTONE-1.0.0`

### Añadido

- Núcleo del lenguaje Chispa en `lang.js`: léxico, analizador sintáctico, intérprete de árbol y biblioteca estándar (matemáticas, textos, listas, dibujo en lienzo y animación).
- Sentencias `haz`, `fijo`, `si`/`sino`, `mientras`, `repite … veces`, `para … en a..b`, `funcion`, `devuelve`, `rompe`, `sigue` y el `si` al final.
- Interpolación de textos, índices negativos, cierres, recursión, límite de pasos y de recursión.
- IDE en el navegador (`index.html`, `ide.js`, `chispa.css`): editor con resaltado, consola, lienzo, animación con `animar`/`detener`, galería de ejemplos y guía de bolsillo.
- Primeros ejemplos: Luciérnagas, Árbol fractal, Marea de luz, Puro lenguaje y Hola, mundo.
- Pruebas unitarias del núcleo en `pruebas.js`.
