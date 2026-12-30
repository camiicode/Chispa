# Historial de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico. Los hitos siguen la numeración de `camiicode/camiicoderules`.

## [Sin publicar]

### Cambiado

- El IDE del navegador se organiza en `app/` (`index.html`, `ide.js`, `chispa.css` y `ejemplos.js`). Para abrirlo desde el disco usa `app/index.html`. `lang.js` sigue en la raíz como núcleo compartido por el IDE, la CLI y las pruebas.
- El sitio copia el IDE desde `app/` y `lang.js` desde la raíz; en la copia publicada ajusta `../lang.js` a `lang.js`.

## [1.3.0] — 2026-12-30 — `MILESTONE-1.3.0`

### Añadido

- **Formateador** (`chispa formatea <archivo>` y `Chispa.formatear(codigo)`): estilo único, comentarios conservados, idempotente. Con `--en-sitio` guarda el resultado en el mismo archivo; sin la opción, lo imprime por la salida estándar.
- **Plantillas** (`chispa nuevos <consola|dibujo|juego> [carpeta]`): crea `principal.chispa` con un proyecto mínimo que pasa la revisión y se ejecuta.
- **Revisión con avisos**: nueva `Chispa.revisar(codigo, [opciones])` que devuelve `{ errores, avisos }`. Los avisos (variables, parámetros y funciones que no se usan; se ignoran los nombres que empiezan por `_`) no bloquean la ejecución. `Chispa.verificar` sigue devolviendo solo los errores.
- **Aritudes de las nativas en el verificador**: `Chispa.ARIDADES` es la tabla de firmas; el verificador avisa antes de ejecutar de llamadas como `texto("hola", x, y, "#fff")` o `circulo(1, 2, 3)`. Respeta el ocultamiento local de una nativa.
- **Sugerencias de nombres**: si una variable no existe, el verificador propone el nombre más parecido (por ejemplo `precioo` → `precio`).
- **REPL**: muestra el valor de las expresiones sueltas (`2 + 2` → `4`) y verifica cada entrada contra el estado actual del intérprete, incluidos los fijos.
- **IDE**: resalta la línea donde está el error y muestra los avisos en la consola sin impedir la ejecución.
- **Recetario y errores frecuentes**: nueva página [docs/recetario.md](docs/recetario.md) con bloques `chispa` y `chispa-error` ejecutables.
- **Seguridad**: `web/package.json` actualiza Astro a 7.5.5 y fija `css-select` 7, `css-what` 8.1 y `domutils` 4.1.2 con `overrides`; `npm audit` queda en 0 vulnerabilidades. CI añade un trabajo de auditoría y construcción del sitio; `npm run auditar` ejecuta la auditoría.
- **Pruebas**: fuzzing determinista del lexer, analizador, verificador y formateador (solo deben lanzar `ErrorChispa`), y pruebas nuevas de formateo, CLI, avisos, sugerencias y REPL.

### Cambiado

- `VERSION` y `package.json` pasan a `1.3.0`. `Interprete.ejecutar` devuelve el valor de la última expresión suelta del nivel superior (o `nada`).
- `verificar` de la CLI imprime los avisos con `⚠` y termina con código 0 si no hay errores.
- La guía de comandos, la API, la especificación y la arquitectura documentan las herramientas y la revisión con avisos.

## [1.2.0] — 2026-12-30 — `MILESTONE-1.2.0`

### Añadido

- **Lenguaje**
  - Módulos: `usar "ruta.chispa"` carga otro archivo una sola vez, en su propio ámbito, y trae al ámbito actual solo lo que el módulo declare con `exporta nombre1, nombre2`. Las rutas se resuelven desde el archivo que importa; las importaciones son fijas y los ciclos dan error.
  - Rangos con paso: `para i en a..b..paso` (paso positivo o negativo; el final no entra). `paso` no puede ser cero.
  - Diccionarios con clave y valor a la vez: `para clave, valor en d`.
- **Biblioteca estándar**
  - `semilla(n)` fija la semilla de `aleatorio(a, b)` para obtener secuencias reproducibles (generador mulberry32, igual en cualquier motor).
  - Fecha y hora en UTC: `ahora()` (milisegundos desde 1970), `fecha([instante])` (diccionario con `anio`, `mes`, `dia`, `hora`, `minuto`, `segundo`, `milisegundo` y `dia_semana`) y `tiempo(anio, mes, dia, [hora, minuto, segundo])` (milisegundos).
- **Verificador estático**: reconoce `usar`, `exporta`, rangos con paso y `para clave, valor en d`; con un resolvedor de módulos en las opciones comprueba que los nombres importados existen y que lo exportado está definido.
- **CLI**: `ejecutar` y `verificar` resuelven módulos relativos al archivo del programa. El REPL también puede usar módulos (relativos al directorio actual).
- **Sitio web**: el IDE en `/ide/` añade un botón «← Volver a la web» que lleva a la portada, junto al de Documentación. Así se puede volver al resto del sitio sin usar el botón atrás del navegador.

### Corregido

- **IDE**: al desplazar el editor, la capa con el resaltado de sintaxis no se movía porque el desplazamiento se aplicaba al `<code>` interior y no al `<pre>` que lo contiene. Ahora el texto resaltado sigue al cursor y a los números de línea; las líneas nuevas se ven al escribirlas.
- **Núcleo**: una recursión que agotaba la pila de JavaScript antes del límite de Chispa ahora informa `Demasiada recursión: una función se llama sin parar` en vez de un error interno.

### Cambiado

- `VERSION` y `package.json` pasan a `1.2.0`; las palabras clave son 21 (`usar`, `exporta`) y las funciones nativas 57 (`semilla`, `ahora`, `fecha`, `tiempo`).
- La documentación, la guía de bolsillo del IDE y `AGENTS.md` cubren módulos, rangos con paso, `para clave, valor` y las funciones de fecha y azar.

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
