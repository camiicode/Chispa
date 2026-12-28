# Sitio web y GitHub Pages

Chispa se publica como sitio estático en **https://lab.camiicode.dev** con GitHub Pages y GitHub Actions. Este documento explica qué contiene, cómo se genera y cómo se configura.

## Qué contiene el sitio

| Ruta | Contenido |
|---|---|
| `/` | El IDE de Chispa (`index.html`, `ide.js`, `lang.js`, `chispa.css`, `ejemplos.js`), con un botón **Documentación**. |
| `/docs/` | Portada de la documentación, con tarjetas a todas las páginas. |
| `/docs/manual.html` | Manual del lenguaje. |
| `/docs/biblioteca.html` | Biblioteca estándar. |
| `/docs/especificacion.html` | Especificación del lenguaje. |
| `/docs/cli.html` | Línea de comandos. |
| `/docs/api.html` | API de JavaScript. |
| `/docs/arquitectura.html` | Arquitectura. |
| `/docs/agents.html` | Guía para agentes de IA (`AGENTS.md`). |
| `/docs/contribuir.html` | Cómo contribuir (`CONTRIBUTING.md`). |
| `/docs/hoja-de-ruta.html` | Hoja de ruta (`ROADMAP.md`). |
| `/docs/cambios.html` | Historial de cambios (`CHANGELOG.md`). |
| `/docs/sitio.html` | Este documento. |
| `/docs/readme.html` | Presentación del proyecto (`README.md`). |
| `/LICENSE` | Licencia MIT. |
| `/404.html` | Página de error del sitio. |

La documentación son páginas HTML estáticas: no necesitan JavaScript, no cargan fuentes ni recursos externos y se pueden leer con teclado y lector de pantalla. El IDE sí usa JavaScript (el mismo de siempre).

## Cómo se genera

`scripts/sitio.js` (Node, sin dependencias) construye la carpeta `_site/`:

1. Copia el IDE a la raíz e inyecta el botón **Documentación** en `index.html` (marcador `<!-- sitio:documentacion -->`).
2. Convierte a HTML los documentos Markdown: `docs/*.md` y los del repositorio (`AGENTS.md`, `CONTRIBUTING.md`, `ROADMAP.md`, `CHANGELOG.md`, `README.md`).
3. Reescribe los enlaces entre documentos (`.md` → `.html`, `../AGENTS.md` → `agents.html`, etc.).
4. Genera la portada `/docs/`, el estilo común `/docs/estilo.css`, la página `404.html` y copia `LICENSE`.

```bash
node scripts/sitio.js                       # genera _site/ en la raíz del repositorio
node scripts/sitio.js --salida /tmp/sitio   # lo genera en otra carpeta
```

`_site/` no se versiona (está en `.gitignore`): se genera en cada despliegue. `pruebas-sitio.js` lo construye en una carpeta temporal y comprueba que existan todas las páginas y que ningún enlace interno esté roto.

## Despliegue automático

`.github/workflows/pages.yml` (flujo **Pages**) se ejecuta en cada push a `master` y también a mano (`workflow_dispatch`):

1. Ejecuta `npm test` (unidad, CLI, documentación y sitio). Si algo falla, no se publica.
2. Ejecuta `node scripts/sitio.js`.
3. Publica `_site/` con `actions/configure-pages`, `actions/upload-pages-artifact` y `actions/deploy-pages`.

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

`scripts/sitio.js` no escribe ningún archivo `CNAME`: con despliegue por Actions, el dominio se guarda en la configuración de Pages, no en el artefacto.

## Comprobar el despliegue

```bash
gh run list --workflow pages.yml
gh api repos/camiicode/Chispa/pages --jq '{cname, build_type, html_url, https_enforced}'
curl -sI https://lab.camiicode.dev
curl -sI https://lab.camiicode.dev/docs/
```

Mientras el DNS no exista, el sitio se puede ver en la dirección de GitHub Pages: `https://camiicode.github.io/Chispa/` (y su documentación en `https://camiicode.github.io/Chispa/docs/`).
