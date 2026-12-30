# Cómo contribuir a Chispa

Gracias por querer mejorar Chispa. Este proyecto sigue las reglas de [camiicode/camiicoderules](https://github.com/camiicode/camiicoderules): ramas `master`/`dev`, pull requests con revisión humana, TDD, commits atómicos con Conventional Commits, cero dependencias y documentación al día.

## Preparación

- Node.js 18 o superior.
- No hay que instalar dependencias (`npm install` no hace falta).
- Comprueba que todo funciona antes de empezar:

```bash
npm test
```

## Flujo de trabajo

1. Parte siempre de `dev`:

```bash
git checkout dev
git pull origin dev
git checkout -b milestone/MILESTONE-1.2.0 dev   # o hotfix/HOTFIX-1.1.1
```

2. Haz cambios pequeños con commits atómicos.
3. Empuja tu rama y abre un pull request **hacia `dev`** con la plantilla. Un release se abre de `dev` hacia `master`.
4. Espera la revisión de una persona. **No fusiones tu propio PR** sin autorización.

Reglas de nombres:

- Hitos: `MILESTONE-X.Y.Z` (o jerárquico, `MILESTONE-1.2.1.1`).
- Correcciones urgentes: `HOTFIX-X.Y.Z`.
- Prohibidos los sufijos alfabéticos o improvisados (`0.9a`, `0.9b-final`, `final-final`).
- Antes de crear un hito nuevo, mira `ROADMAP.md` y respeta la numeración.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/es/), en español, en imperativo:

```text
feat(lenguaje): añade el tipo diccionario
fix(cli): corrige el código de salida de verificar
docs(manual): aclara el uso de trozo con índices negativos
test(verificador): cubre funciones declaradas dentro de bucles
ci: ejecuta las pruebas en Node 20 y 24
```

Tipos válidos: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `ci`, `chore`, `build`, `style`. Ámbitos habituales: `lenguaje`, `ide`, `cli`, `docs`, `verificador`, `github`, `repo`.

Un commit = un cambio lógico. Si un commit necesita «y» en el asunto, probablemente sean dos commits.

## TDD y pruebas

1. **Primero la prueba**: escribe una prueba que falle por la razón correcta.
2. **Luego el código**: haz lo mínimo para que pase.
3. **Refactoriza** con la prueba en verde.

Reglas:

- No debilites, desactives ni borres pruebas para que pasen.
- No adaptes pruebas para tapar un error de implementación.
- Cada función nativa nueva necesita pruebas del caso normal, de los límites y de los errores de argumentos.
- Cada orden de la CLI nueva necesita pruebas de integración en `pruebas-cli.js` (código de salida, salida estándar y errores).

| Comando | Qué ejecuta |
|---|---|
| `npm test` | Las cuatro suites: `pruebas.js`, `pruebas-cli.js`, `pruebas-docs.js` y `pruebas-sitio.js`. |
| `node pruebas.js` | Pruebas unitarias del núcleo (sin red, sin archivos). |
| `node pruebas-cli.js` | Pruebas de integración de la CLI y de `ejemplos/*.chispa`. |
| `node pruebas-docs.js` | Ejecuta los bloques `chispa` y comprueba que fallan los `chispa-error` de toda la documentación. |
| `node pruebas-sitio.js` | Comprueba la sincronización de la documentación y del IDE con el sitio. |
| `npm run build` | Construye el sitio y lo copia a `dist/` (lo que ejecuta Cloudflare Pages). |
| `npm run sitio` | Igual que `npm run build`; alias para trabajar en local. |
| `npm run sitio:dev` | Servidor local del sitio en `127.0.0.1:4321`. |
| `npm run sitio:verificar` | Comprueba las páginas y los enlaces de `web/dist/`. |

La integración continua (`.github/workflows/ci.yml`) ejecuta `npm test` en Node 20 y 24. El flujo `.github/workflows/pages.yml` ejecuta `npm test`, instala y construye el sitio de `web/` con Astro, lo verifica y publica `web/dist/` en GitHub Pages en cada push a `master` (ver [docs/sitio.md](docs/sitio.md)).

## Estilo de código

- JavaScript CommonJS con `'use strict'`, sin transpiladores ni dependencias.
- Dos espacios, comillas simples, punto y coma.
- Identificadores y mensajes de error **en español**: `haz`, `valor`, `indice`, `"largo" espera un argumento…`.
- `lang.js` está organizado en secciones numeradas; respeta su orden y su estilo.
- Sin `console.log` de depuración en el código final.
- Los errores del lenguaje se lanzan como `ErrorChispa(mensaje, linea)`, nunca como `Error` genéricos.

## Cómo añadir una función nativa

1. Añade el nombre a `NATIVAS` en `lang.js` (es la fuente de verdad para el verificador, el IDE y las pruebas de consistencia).
2. Impleméntala en `instalarNucleo` con `yo.nativo('nombre', (a, _i, l) => { … })`. Valida con `revisarArgs`, `num`, `cad`, `entero`, `pinta`, `comoLista`, `comoDiccionario`, `comoFuncion`, etc., y lanza `ErrorChispa` con mensajes que digan qué argumento falló.
3. Si el usuario debe verla en la guía de bolsillo, añádela a `app/index.html`. El resaltado del IDE se actualiza solo.
4. Añade pruebas en `pruebas.js` (caso normal, bordes y errores) y ejecuta `npm test`.
5. Documenta la función en `docs/biblioteca.md` con una firma, qué devuelve, detalles y un bloque `chispa` ejecutable. Si afecta al aprendizaje, añádela también a `docs/manual.md`.
6. Actualiza `docs/especificacion.md` si cambia la definición formal y `CHANGELOG.md`.

## Cómo añadir una palabra clave o sintaxis nueva

1. Palabra clave: añádela a `PALABRAS_CLAVE`. El lexer, el resaltado y el verificador la recogen solos.
2. Analizador: añade la regla en `Analizador.declaracion()` (o en el nivel de precedencia que toque) y documenta el nodo nuevo en `docs/arquitectura.md`.
3. Intérprete: maneja el nodo en `ejecutarSentencia` / `evaluar`. Recuerda los ámbitos nuevos y las señales (`SenalDevolver`, `SenalRomper`, `SenalSeguir`).
4. Verificador: maneja el nodo en `revisarSentencia` / `revisarExpresion` para que no dé falsos positivos y detecte sus errores estáticos.
5. Guía de bolsillo (`app/index.html`), `docs/manual.md`, `docs/especificacion.md` (léxico, gramática, semántica), `AGENTS.md` si crea trampas nuevas, y `CHANGELOG.md`.
6. Pruebas en `pruebas.js`: sintaxis, semántica, ámbitos, errores y verificador.

## Documentación

- Toda afirmación de la documentación debe ser cierta para la versión actual.
- Los bloques ` ```chispa ` se ejecutan en `npm test`: deben ser programas completos y válidos por sí solos. Si quieres mostrar un error, usa ` ```chispa-error ` (debe fallar en la revisión o al ejecutarse).
- Los fragmentos que no son programas completos van en bloques `text`, `ebnf`, `bash` o `js`.
- Si cambias el comportamiento de algo, busca todas las menciones con `code_search` antes de dar el cambio por terminado.
- Si añades un documento a `docs/`, añádelo también a `PAGINAS` en `web/scripts/sincronizar.cjs` y a la barra lateral de `web/astro.config.mjs`. Comprueba con `node pruebas-sitio.js` y `npm run sitio:verificar` que los enlaces no se rompen.
- El sitio usa Astro y Starlight como dependencias de desarrollo. El núcleo, la CLI y las pruebas siguen sin dependencias.

## Pull requests

Usa la plantilla. Un buen PR:

- Explica **qué** cambia y **por qué**.
- Indica el hito (`MILESTONE-X.Y.Z` o `HOTFIX-X.Y.Z`).
- Deja claras las decisiones técnicas y los riesgos.
- Tiene la casilla de `npm test` marcada de verdad.
- No mezcla refactorizaciones grandes con cambios de comportamiento.

## Seguridad y accesibilidad

- El lenguaje no debe ganar acceso a archivos, red, `eval` ni al objeto global de JavaScript.
- Valida siempre los argumentos de las funciones nativas.
- Si tocas el IDE, conserva las etiquetas ARIA, la navegación por teclado (`Tab`, `Enter`, `Ctrl + Enter`, `Esc`) y el contraste de colores.
