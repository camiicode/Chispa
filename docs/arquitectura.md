# Arquitectura de Chispa

Este documento explica cómo está construido Chispa por dentro, por qué está así y cómo ampliarlo sin romper nada.

## Visión general

```text
código .chispa
     │
     ▼
lexear()        lang.js §1   texto ──▶ tokens (línea incluida)
     │
     ▼
analizar()      lang.js §2   tokens ──▶ árbol de sintaxis (AST)
     │
     ├──▶ verificar()  lang.js §7   AST ──▶ lista de problemas (sin ejecutar)
     │
     ▼
Interprete     lang.js §4-6  recorre el AST con ámbitos (Entorno) y valores
     │
     ▼
objeto io      imprimir / fondo / rect / … / animar / detener / ancho / alto
```

El **núcleo** es un único archivo, `lang.js`, sin dependencias. Se carga como script clásico (navegador, `window.Chispa`) o con `require` (Node). Alrededor del núcleo hay tres consumidores:

- `app/ide.js` + `app/index.html` + `app/chispa.css`: el IDE del navegador.
- `bin/chispa.js`: la herramienta de línea de comandos.
- Tus propios programas usando la [API](api.md).

## Archivos y responsabilidades

| Archivo | Responsabilidad |
|---|---|
| `lang.js` | Léxico, sintaxis, valores, entornos, intérprete, biblioteca estándar y verificador. Compartido por el IDE, la CLI y las pruebas. |
| `app/` | IDE del navegador: `index.html`, `ide.js`, `chispa.css` y `ejemplos.js`. Se puede abrir `app/index.html` desde el disco; carga `../lang.js`. El sitio copia estos archivos a `web/public/ide/` y ajusta la ruta de `lang.js`. |
| `app/ide.js` | Editor, resaltado de sintaxis, consola, lienzo 2D (`io`), bucle de animación, guía de bolsillo y comprobación antes de ejecutar. |
| `app/index.html` | Estructura del IDE y guía de bolsillo. |
| `app/chispa.css` | Estilos del IDE (tema oscuro, diseño adaptable, barra de desplazamiento fina). |
| `app/ejemplos.js` | Galería de ejemplos que muestra el IDE (`window.EJEMPLOS`). |
| `ejemplos/*.chispa` | Programas sueltos para la CLI, revisados y ejecutados en las pruebas. |
| `bin/chispa.js` | Órdenes `ejecutar`, `verificar`, `repl`, `version` y `ayuda`. También exporta `principal` e `ioConsola`. |
| `pruebas.js` | Pruebas unitarias del núcleo con un `io` de mentira que registra dibujos. |
| `pruebas-cli.js` | Pruebas de integración: lanza la CLI como proceso y comprueba salida, errores y códigos de salida. |
| `pruebas-docs.js` | Extrae los bloques `chispa` y `chispa-error` de la documentación y comprueba que se ejecutan o fallan como se anuncia. |
| `pruebas-sitio.js` | Comprueba la sincronización del sitio: páginas con frontmatter, IDE copiado, enlaces y flujo de Pages. |
| `web/` | Sitio Astro + Starlight: portada promocional, IDE en `/ide/` y documentación en `/docs/`. `web/scripts/sincronizar.cjs` copia la documentación y el IDE; `web/scripts/verificar.cjs` revisa `web/dist/`. |
| `package.json` | Metadatos, `bin`, versión y scripts de prueba. Sin dependencias. |
| `.github/` | Integración continua (`workflows/ci.yml`), publicación en GitHub Pages (`workflows/pages.yml`) y plantillas de pull request e issues. |

## El núcleo `lang.js`

Está dividido en secciones numeradas:

1. **Analizador léxico** (`lexear`): recorre el texto y produce tokens `{ tipo, valor, linea }`. Reconoce comentarios, identificadores Unicode, números (con exponente), textos con escapes e interpolación, palabras clave, literales y operadores por coincidencia más larga. Los textos con interpolación se parten en `partes` y se analizan después, cuando el analizador sintáctico las encuentra.
2. **Analizador sintáctico** (`Analizador`): descenso recursivo con un método por nivel de precedencia (`o`, `y`, `no`, `igualdad`, `comparacion`, `suma`, `producto`, `unario`, `potencia`, `llamada`, `primario`). Produce nodos planos `{ tipo, …, linea }`. Toda sentencia y toda expresión lleva su línea para los errores.
3. **Valores**: `Funcion`, `tipoDe`, `esVerdad`, `aTexto`, `iguales`. Los valores de Chispa se representan con tipos de JavaScript: número → `number`, texto → `string`, booleano → `boolean`, lista → `Array`, diccionario → `Map`, nada → `null`, función → `Funcion` o `{ nativo: true, … }`.
4. **Entornos** (`Entorno`): `vars` (`Map` nombre → `{ valor, fijo }`) y `padre`. `definir` rechaza redefinir un fijo del mismo ámbito; `obtener`/`asignar` recorren la cadena de ámbitos.
5. **Validación de argumentos**: `revisarArgs`, `num`, `cad`, `entero`, `pinta`, `comoLista`, `comoDiccionario`, `comoFuncion`, `puntos`, `claveDeDiccionario`, `leerClave`, `recortarRango`. Todos lanzan `ErrorChispa` con mensajes en español que dicen qué argumento falló y qué tipo se recibió.
6. **Intérprete** (`Interprete`): recorre el AST. Las sentencias de control interno (`devuelve`, `rompe`, `sigue`) se implementan con excepciones internas (`SenalDevolver`, `SenalRomper`, `SenalSeguir`) que no son `ErrorChispa`, de modo que `intentar` no las captura. Los bucles comparten `ejecutarBucle(total, valorEn, cuerpo, nombre, env, linea)`, que crea un ámbito por vuelta y define la variable del bucle como fija. Las funciones declaradas se elevan con `declararFunciones` al entrar en cada bloque. La biblioteca estándar se instala con `instalarNucleo`, que registra 57 funciones nativas con `nativo(nombre, fn)` y define las constantes. Los módulos (`cargarModulo`) se ejecutan una sola vez por intérprete en un ámbito hijo del global y se guardan en caché; `usar` define sus exportaciones como fijas en el ámbito actual. `semilla` cambia el generador `this.generadorAzar` (mulberry32) que usa `aleatorio`.
7. **Verificador estático** (`revisar` y `verificar`): recorre el AST con sus propios ámbitos (`nuevoAmbito`, `preDeclarar`, `bloqueHijo`, `bloqueBucle`, `revisarFuncion`, `revisarAsignacion`, `revisarSentencia`, `revisarExpresion`). No ejecuta nada y solo informa de errores seguros; además devuelve avisos de nombres sin usar y sugerencias por distancia de edición. `ARIDADES` guarda las firmas de las nativas y el verificador comprueba las llamadas directas. `verificar` es `revisar(...).errores`. Las listas `PALABRAS_CLAVE`, `LITERALES`, `NATIVAS`, `ARIDADES` y `CONSTANTES` son la fuente única de verdad: las usan el verificador, el resaltado del IDE y las pruebas de consistencia.
8. **Formateador** (`formatear`): valida la sintaxis con `analizar`, vuelve a tokenizar conservando comentarios y saltos de línea, y reconstruye el texto con dos espacios por nivel, llaves en su propia línea y espaciado uniforme. Es idempotente y no depende del AST para no perder comentarios.

### Nodos del árbol

| Nodo | Campos | Notas |
|---|---|---|
| `programa` | `cuerpo` | Raíz. |
| `decl` | `nombre`, `valor`, `fijo`, `linea` | `haz` / `fijo`. |
| `asigna` | `objetivo`, `op`, `valor`, `linea` | `objetivo` es `variable` o `indice`. |
| `expresion` | `expr`, `linea` | Expresión suelta. |
| `si` | `cond`, `entonces`, `sino`, `linea` | El `si` final se representa como un `si` con `entonces` de una sentencia. |
| `mientras` | `cond`, `cuerpo`, `linea` | |
| `repite` | `veces`, `nombre`, `cuerpo`, `linea` | `nombre` puede ser `null`. |
| `para` | `nombre`, `desde`, `hasta`, `paso`, `cuerpo`, `linea` | Rango `a..b` o `a..b..paso` (`paso` es `null` si no se indica). |
| `paraCada` | `nombre`, `nombre2`, `coleccion`, `cuerpo`, `linea` | Colección; `nombre2` es `null` salvo en `para clave, valor en d`. |
| `usar` | `ruta`, `linea` | Ruta literal de un módulo. |
| `exporta` | `nombres`, `linea` | Lista de nombres que el módulo exporta. |
| `funcion` | `nombre`, `params`, `cuerpo`, `linea` | Sentencia o expresión (anónima con `nombre: null`). |
| `devuelve` | `valor` o `null`, `linea` | |
| `rompe`, `sigue` | `linea` | |
| `intentar` | `cuerpo`, `nombre`, `atrapar`, `linea` | `nombre` puede ser `null`. |
| `numero`, `cadena`, `booleano` | `valor`, `linea` | Literales. |
| `nada` | `linea` | |
| `variable` | `nombre`, `linea` | |
| `lista` | `elementos`, `linea` | |
| `unario` | `op` (`no` o `-`), `expr`, `linea` | |
| `binario` | `op`, `izq`, `der`, `linea` | Incluye `++` interno de interpolación. |
| `logico` | `op` (`y` u `o`), `izq`, `der`, `linea` | |
| `indice` | `objeto`, `indice`, `linea` | |
| `llamada` | `fn`, `args`, `linea` | |

## Ámbitos, cierres y mutabilidad

- Cada bloque crea un `Entorno` hijo nuevo. Las funciones capturan el `Entorno` donde nacen **por referencia**: si en ese ámbito se declara algo después, la función lo ve cuando se la llama más tarde.
- Las listas (`Array`) y los diccionarios (`Map`) son referencias compartidas, igual que en JavaScript. Por eso `haz b = a` no copia y `agrega(b, x)` se ve en `a`. Las operaciones que «devuelven una copia» (`trozo`, `invierte`, `ordena`, `claves`, `valores`, `mapea`, `filtra`) construyen estructuras nuevas.
- Los diccionarios guardan las claves como `string` y conservan el orden de inserción (garantía de `Map` en JavaScript moderno). La igualdad profunda de diccionarios no depende del orden.
- `paraCada` recorre una instantánea: `slice()` para listas, `Array.from` para textos y para las claves de un diccionario.

## El IDE

`app/ide.js` es un único archivo con estas piezas:

- **Resaltado**: un `<textarea>` transparente sobre un `<pre><code>` con el mismo texto. `resaltar()` tokeniza con una expresión regular y envuelve cada token en un `<span>` con clase (`tk-kw`, `tk-cad`, `tk-num`, `tk-lit`, `tk-bib`, `tk-com`, `tk-op`). Las listas de palabras clave, literales, nativas y constantes se toman de `Chispa.*`; no se duplican.
- **Editor**: `Tab` inserta dos espacios; `Enter` copia la sangría y añade dos espacios tras `{`; `Ctrl + Enter` ejecuta; `Esc` cierra la guía.
- **Consola**: `registrar(texto, tipo)` añade líneas y limita el histórico a 300.
- **Lienzo**: `io` implementa el contrato de la API sobre un `<canvas>` 2D con `devicePixelRatio` limitado a 2. Un `ResizeObserver` con retardo de 180 ms reajusta el lienzo y vuelve a ejecutar el último programa conservando la consola.
- **Animación**: `animar` sustituye la animación anterior, reinicia `interp.pasos` en cada cuadro y usa `requestAnimationFrame`. El botón alterna entre **Ejecutar** y **Detener**. Un error en un cuadro detiene la animación y se informa.
- **Antes de ejecutar**: `correr()` llama primero a `Chispa.verificar(codigo)`; si hay problemas, los muestra en la consola y no crea el intérprete.

### Accesibilidad

- `lang="es"`, `<label>` para el selector de ejemplo, `aria-label` en el editor y en el botón, `aria-live="polite"` en la consola, diálogo `role="dialog"` con `aria-modal` y foco en el botón de cierre, cierre con `Esc` o clic en el fondo, y `aria-hidden` en las capas decorativas (numeración y resaltado).
- El lienzo lleva `role="img"` y `aria-label`.
- Los colores del tema oscuro están elegidos para contrastar; los botones y enlaces usan las etiquetas nativas (`button`, `select`, `a`).

## La CLI

`bin/chispa.js` no depende del IDE. Órdenes:

- `ejecutar` / `correr` / `run`: lee el archivo, verifica (salvo `--sin-verificar`), crea un `Interprete` con `ioConsola` y ejecuta.
- `verificar` / `check`: lee y revisa uno o varios archivos; nunca ejecuta. Muestra avisos con `⚠` y errores con `✖`.
- `formatea` / `format`: imprime el resultado de `Chispa.formatear` o lo guarda con `--en-sitio`.
- `nuevos` / `nuevo` / `new`: escribe `principal.chispa` desde una plantilla (`consola`, `dibujo` o `juego`).
- `repl`: `readline` con un `Interprete` persistente. `llavesAbiertas()` cuenta llaves fuera de textos y comentarios para decidir si la entrada continúa en la línea siguiente. Cada entrada se revisa con `conocidos` tomados de `interp.global`; si no hay errores se ejecuta y se muestra el valor de la expresión suelta.
- `version` y `ayuda`.

`ioConsola` implementa el contrato `io` sin lienzo: `imprimir` escribe en la salida estándar, los métodos de dibujo no hacen nada y `animar(fn, interp)` llama a la función una vez con `t = 0`.

Códigos de salida: `0` bien, `1` error de lectura/revisión/ejecución, `2` uso incorrecto de la orden.

## Pruebas e integración continua

| Archivo | Qué cubre |
|---|---|
| `pruebas.js` | 41 grupos: aritmética, textos, lógica, control de flujo, funciones y cierres, listas, diccionarios, `para … en`, `intentar`/`atrapa`, matemáticas, dibujo con `io` de mentira, animación, errores con su línea, verificador con aridades/avisos/sugerencias, formateador, fuzzing determinista, consistencia de listas públicas, ejemplos del IDE. |
| `pruebas-cli.js` | 17 pruebas: versión frente a `package.json`, ayuda, orden desconocida, ejecución de los ejemplos `.chispa`, verificación (con avisos), `--sin-verificar`, errores de ejecución, archivos inexistentes, argumentos incorrectos, REPL con estado, valores y verificación incremental, animación en consola, módulos, `formatea` y `nuevos`. Usa archivos temporales en el directorio del sistema y los borra. |
| `pruebas-docs.js` | Extrae todos los bloques ```` ```chispa ```` y ```` ```chispa-error ```` de la documentación y comprueba que los primeros pasan el verificador y se ejecutan, y los segundos fallan. Los ejemplos con `usar` disponen de módulos virtuales. |
| `pruebas-sitio.js` | Sincroniza la documentación con el sitio y comprueba el frontmatter, el IDE copiado, los enlaces reescritos, la portada, la barra lateral y el flujo de Pages. |

`npm test` ejecuta las cuatro. La integración continua (`.github/workflows/ci.yml`) ejecuta `npm test` en Node 20 y 24 para cada push a `dev`, `master`, `milestone/**`, `hotfix/**` y para cada pull request a `dev` o `master`. El flujo `.github/workflows/pages.yml` ejecuta `npm test`, genera el sitio y lo publica en GitHub Pages en cada push a `master`.

## Sitio web y GitHub Pages

El sitio es un proyecto Astro con el tema de documentación Starlight, en `web/`. Astro y Starlight son dependencias de desarrollo: el núcleo y las pruebas no dependen de ellas. `web/scripts/sincronizar.cjs` lee la documentación del repositorio, le quita el `H1`, le añade `title` y `description`, reescribe los enlaces relativos a rutas del sitio y la copia a `web/src/content/docs/docs/` (rutas `/docs/<slug>/`). También copia el IDE a `web/public/ide/` y sustituye el marcador `<!-- sitio:documentacion -->` por el botón **Documentación**. La portada promocional es `web/src/pages/index.astro`; la barra lateral y los acentos viven en `web/astro.config.mjs` y `web/src/styles/starlight.css`. Starlight genera búsqueda, navegación y tema claro/oscuro sin JavaScript propio. La raíz expone `npm run build` (`scripts/construir-sitio.cjs`), que instala `web/`, compila y copia `web/dist/` a `dist/`; Cloudflare Pages usa esa orden y esa carpeta. GitHub Pages sigue publicando `web/dist/` desde Actions.

El dominio personalizado (`lab.camiicode.dev`) vive en la configuración de Pages, no en el artefacto. Los detalles de uso, DNS y comprobación están en [sitio.md](sitio.md).

## Decisiones de diseño

Los principios del lenguaje y los costes aceptados están en [especificacion.md](especificacion.md) §13. Esta tabla recoge las decisiones de implementación.

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Núcleo de un solo archivo `lang.js`, script clásico UMD | Módulos ES o varios archivos con empaquetador | Funciona desde `file://` sin servidor ni compilación, y en Node con `require`. Un solo archivo para incrustar. |
| Intérprete de árbol | Compilador a bytecode o a JavaScript | Suficiente para el tamaño del lenguaje; simple de auditar y de mantener. El coste se acota con el límite de pasos. |
| Frontera `io` para dibujo y salida | El intérprete conoce el `<canvas>` o `console` | El mismo núcleo sirve para IDE, CLI y pruebas; permite IO de mentira en las pruebas. |
| Errores como `ErrorChispa(mensaje, linea)` | Pila de JavaScript | Mensajes en español, con línea, útiles para quien aprende y para el IDE. |
| `devuelve`/`rompe`/`sigue` con excepciones internas | Banderas de retorno | Código más claro; `intentar` captura solo `ErrorChispa`, así que no se traga estas señales. |
| Diccionarios con `Map` | Objetos JavaScript | Orden de inserción garantizado, claves solo de texto, sin herencia ni propiedades mágicas. |
| Módulos con ámbito propio y exportaciones explícitas | Variables globales compartidas o importación implícita | Cada archivo oculta su estado interno; `usar`/`exporta` dejan claro qué entra y qué sale. El núcleo no toca archivos: el anfitrión pone el resolvedor. |
| Azar con generador mulberry32 sembrado | `Math.random` siempre o generador propio complejo | Secuencias reproducibles e iguales en cualquier motor con pocas líneas. |
| Variables de bucle fijas y un ámbito por vuelta | Variable reutilizada del ámbito exterior | Evita errores de cierre típicos (`funcion() { devuelve i }` dentro de un bucle). |
| Elevación de funciones declaradas | Solo ejecución secuencial | Permite llamar a una función antes de su línea y hace que el verificador y el intérprete coincidan. |
| Verificador conservador incluido en `lang.js` | Análisis de tipos completo o linter externo | Detecta los errores más frecuentes sin falsos positivos y sin herramientas extra. |
| Sitio con Astro + Starlight | Seguir con el generador propio sin dependencias | Portada promocional, búsqueda en la documentación y navegación listas para usar; el núcleo sigue sin dependencias. |
| Documentación e IDE sincronizados al construir | Duplicar los Markdown y el IDE en `web/` | Una sola fuente de verdad; lo generado está en `.gitignore`. |
| Listas de palabras clave y nativas exportadas | Duplicarlas en `app/ide.js` | Un solo lugar que mantener; el resaltado y el verificador no pueden quedarse desincronizados. |
| Cero dependencias | Analizador, framework de pruebas o linter de terceros | Se instala y se entiende en segundos; las pruebas usan Node puro y `spawnSync`. |
| `private: true` en `package.json` | Publicar en npm | Evita publicaciones accidentales mientras el lenguaje madura. |

## Seguridad

- El lenguaje no expone `fs`, red, `eval`, temporizadores ni el objeto global de JavaScript. Solo existe lo que instala `instalarNucleo`, lo que haga el `io` anfitrión y los módulos que un resolvedor explícito decida entregar.
- Los límites de pasos y de recursión protegen de bucles infinitos y de desbordar la pila.
- Las funciones nativas validan cantidades y tipos de argumentos y lanzan `ErrorChispa`; las cosas que el lenguaje no controla (un `io` incompleto, por ejemplo) se muestran como `error interno: …` a través de `formatearError`, sin propagar pilas al usuario del IDE.
- El IDE no usa `innerHTML` con texto del usuario: el resaltado escapa `&`, `<` y `>` antes de construir los `<span>`; el resto de la interfaz usa `textContent`.
- Los archivos temporales de las pruebas se crean con `mkdtempSync` en el directorio temporal del sistema y se borran en un `finally`.

## Rendimiento

- El recorrido del árbol es la parte caliente. Las operaciones de texto, listas y diccionarios delegan en métodos nativos de JavaScript.
- El límite de pasos se comprueba en cada sentencia y en cada vuelta de bucle; el límite de recursión, en cada llamada.
- El IDE limita el dispositivo a `devicePixelRatio` 2 y reduce el trabajo de resaltado a una pasada de expresión regular por pulsación.
- `repite n veces` no reserva memoria proporcional a `n`: itera con un contador.

## Deuda técnica conocida

- `lang.js` es grande (más de 1500 líneas). Si crece más, conviene separarlo en piezas manteniendo un único `lang.js` generado o unificado.
- El verificador no conoce tipos y solo comprueba aridades en llamadas directas a nativas; errores como `1 + "a" - 2` o `f(1, 2)` se ven al ejecutar.
- El REPL no verifica de forma incremental ni muestra el resultado de una expresión suelta.
- El resaltado del IDE es aproximado: una llave dentro de texto interpolado se colorea como texto, no como código.
