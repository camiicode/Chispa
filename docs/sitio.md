# Sitio web y GitHub Pages

Chispa se publica como sitio estático en **https://lab.camiicode.dev** con GitHub Pages y GitHub Actions. El sitio está hecho con [Astro](https://astro.build) y su tema de documentación [Starlight](https://starlight.astro.build). Este documento explica qué contiene, cómo se genera y cómo se configura.

## Qué contiene el sitio

| Ruta | Contenido |
|---|---|
| `/` | Portada promocional: qué es Chispa, ejemplos de código, características, inicio rápido y tarjetas de la documentación. |
| `/ide/` | El IDE de Chispa (`index.html`, `ide.js`, `lang.js`, `chispa.css`, `ejemplos.js`), con los botones **← Volver a la web** y **Documentación**. |
| `/docs/` | Índice de la documentación con una tarjeta por documento, búsqueda y navegación lateral. |
| `/docs/manual/` | Manual del lenguaje. |
| `/docs/biblioteca/` | Biblioteca estándar. |
| `/docs/especificacion/` | Especificación del lenguaje. |
| `/docs/cli/` | Línea de comandos. |
| `/docs/api/` | API de JavaScript. |
| `/docs/arquitectura/` | Arquitectura. |
| `/docs/agents/` | Guía para agentes de IA (`AGENTS.md`). |
| `/docs/contribuir/` | Cómo contribuir (`CONTRIBUTING.md`). |
| `/docs/hoja-de-ruta/` | Hoja de ruta (`ROADMAP.md`). |
| `/docs/cambios/` | Historial de cambios (`CHANGELOG.md`). |
| `/docs/sitio/` | Este documento. |
| `/docs/readme/` | Presentación del proyecto (`README.md`). |
| `/404.html` | Página de error del sitio. |

Las páginas de documentación son HTML estático. Starlight añade búsqueda (Pagefind), tema claro/oscuro y navegación; el IDE usa el mismo JavaScript de siempre.

## Cómo se genera

El sitio vive en `web/`. Astro y Starlight son dependencias de desarrollo: el núcleo del lenguaje (`lang.js`, la CLI y las pruebas) sigue sin dependencias. Solo hay que instalarlas para construir la web.

1. `web/scripts/sincronizar.cjs` lee los documentos Markdown del repositorio (`docs/*.md`, `AGENTS.md`, `CONTRIBUTING.md`, `ROADMAP.md`, `CHANGELOG.md` y `README.md`). A cada uno le quita el `H1`, le añade `title` y `description` en el frontmatter y lo copia a `web/src/content/docs/docs/`, con la ruta `/docs/<slug>/`.
2. El mismo script reescribe los enlaces relativos (`.md` → `/docs/<slug>/`, `index.html` → `/ide/`) y copia el IDE a `web/public/ide/`: `index.html`, `ide.js`, `chispa.css` y `ejemplos.js` salen de `app/`, y `lang.js` de la raíz. Ajusta `../lang.js` a `lang.js` en la copia del HTML y añade el botón **Documentación** en el marcador `<!-- sitio:documentacion -->` y **← Volver a la web** en `<!-- sitio:inicio -->`.
3. Starlight genera las páginas con la navegación de `web/astro.config.mjs`. Un documento nuevo se publica cuando aparece en `PAGINAS` y en la barra lateral.
4. `web/scripts/verificar.cjs` comprueba el resultado en `web/dist/`: portada, IDE, las catorce páginas de documentación y los enlaces internos.

```bash
npm --prefix web install        # solo la primera vez
npm run sitio:dev               # sincroniza y arranca el servidor en 127.0.0.1:4321
npm run sitio                   # sincroniza y construye web/dist/
npm run sitio:verificar         # comprueba web/dist/
```

La carpeta `web/dist/`, los tipos de Astro (`web/.astro/`), la documentación sincronizada y el IDE copiado no se versionan: están en `.gitignore` y se generan en cada compilación. `pruebas-sitio.js` ejecuta la sincronización y comprueba el resultado sin instalar Astro.

## Cloudflare Pages

El proyecto `chispa` de Cloudflare Pages publica la rama de producción `master` con esta configuración:

| Campo | Valor |
|---|---|
| Comando de compilación | `npm run build` |
| Directorio de salida | `/dist` |
| Directorio raíz | `/` |

`npm run build` ejecuta `scripts/construir-sitio.cjs`: instala las dependencias de `web/`, sincroniza la documentación y el IDE, compila con Astro y copia `web/dist/` a `dist/`. `dist/` no se versiona.

Si Cloudflare usa otra orden o carpeta, el fallo típico es `npm error Missing script: "build"` o una carpeta de salida vacía. Los registros de compilación muestran la orden exacta que ejecuta.

## Despliegue automático

`.github/workflows/pages.yml` (flujo **Pages**) se ejecuta en cada push a `master` y también a mano (`workflow_dispatch`):

1. Ejecuta `npm test` (unidad, CLI, documentación y sitio). Si algo falla, no se publica.
2. Instala las dependencias de `web/` con `npm ci` y construye el sitio con `npm run build`.
3. Ejecuta `npm run verificar` sobre `web/dist/`.
4. Publica `web/dist/` con `actions/configure-pages`, `actions/upload-pages-artifact` y `actions/deploy-pages`.

Requisito en GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**. El flujo necesita los permisos `pages: write` e `id-token: write`, que ya están declarados.

## Dominio personalizado (`lab.camiicode.dev`)

Estado en GitHub: el dominio ya está fijado en la configuración de Pages (`cname: lab.camiicode.dev`, `build_type: workflow`). Falta el registro DNS. Hasta que el DNS resuelva, `https://camiicode.github.io/Chispa/` redirige (301) a `http://lab.camiicode.dev/`, que todavía no existe.

1. En el proveedor de DNS de `camiicode.dev` (Cloudflare), añade el registro:

| Tipo | Nombre | Destino | Proxy |
|---|---|---|---|
| `CNAME` | `lab` | `camiicode.github.io` | **DNS only** (nube gris) |

Con Cloudflare también sirve el proxy naranja si el modo SSL es **Full**; «DNS only» es la opción más simple. Hay que quitar cualquier otro registro `A`, `AAAA` o `CNAME` con el nombre `lab`.

2. Cuando el DNS apunte a GitHub Pages, GitHub emite el certificado HTTPS (puede tardar unos minutos). Después se activa «Enforce HTTPS»:

```bash
gh api -X PUT repos/camiicode/Chispa/pages -F https_enforced=true
```

3. Si el dominio aparece como «dominio pendiente de verificación», hay que añadir en Cloudflare el registro `TXT` `_github-pages-challenge-camiicode` que indique GitHub.

Para consultar o cambiar el dominio:

```bash
gh api repos/camiicode/Chispa/pages --jq '{cname, build_type, html_url, https_enforced}'
gh api -X PUT repos/camiicode/Chispa/pages -f cname=lab.camiicode.dev
```

**Nota sobre la API**: si `https_enforced` está activado y el certificado del dominio todavía no existe, `PUT /pages` con un `cname` nuevo responde 404 «The certificate does not exist yet». En ese caso, primero pon `https_enforced` en `false` (`-F https_enforced=false`), fija el `cname` y vuelve a activarlo cuando el DNS ya resuelva.

El artefacto no incluye ningún archivo `CNAME`: con despliegue por Actions, el dominio se guarda en la configuración de Pages, no en el sitio.

## Comprobar el despliegue

```bash
gh run list --workflow pages.yml
gh api repos/camiicode/Chispa/pages --jq '{cname, build_type, html_url, https_enforced}'
curl -sI https://lab.camiicode.dev
curl -sI https://lab.camiicode.dev/docs/
```

Mientras el DNS no exista, el sitio se puede ver en la dirección de GitHub Pages: `https://camiicode.github.io/Chispa/` (y su documentación en `https://camiicode.github.io/Chispa/docs/`).
