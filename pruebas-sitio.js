/* Chispa ✦ — pruebas del sitio Astro para GitHub Pages.
   Comprueba la sincronización de la documentación y del IDE con el sitio.
   Se ejecutan con: node pruebas-sitio.js
   No necesita instalar Astro: el despliegue lo construye en web/. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Chispa = require('./lang.js');

const RAIZ = __dirname;
const WEB = path.join(RAIZ, 'web');
const DOCS = path.join(WEB, 'src', 'content', 'docs', 'docs');
const IDE = path.join(WEB, 'public', 'ide');

const { sincronizar, PAGINAS } = require('./web/scripts/sincronizar.cjs');

let fallos = 0;
let total = 0;

function probar(nombre, fn) {
  total++;
  try {
    fn();
    console.log('  ✓ ' + nombre);
  } catch (e) {
    fallos++;
    console.log('  ✗ ' + nombre + '\n      ' + (e && e.message ? e.message : String(e)));
  }
}

function leer(rel) {
  return fs.readFileSync(path.join(RAIZ, rel), 'utf8');
}

function incluye(texto, parte, pista) {
  if (!texto.includes(parte)) throw new Error((pista ? pista + ': ' : '') + 'no encontré ' + JSON.stringify(parte));
}

function noIncluye(texto, parte, pista) {
  if (texto.includes(parte)) throw new Error((pista ? pista + ': ' : '') + 'no esperaba ' + JSON.stringify(parte));
}

console.log('\nChispa ' + Chispa.VERSION + ' — pruebas del sitio\n');

const resultado = sincronizar();

probar('sincroniza las catorce páginas y el índice con frontmatter', () => {
  if (resultado.paginas !== PAGINAS.length + 1) throw new Error('esperaba ' + (PAGINAS.length + 1) + ' páginas');
  for (const p of PAGINAS) {
    const ruta = path.join(DOCS, p.slug + '.md');
    if (!fs.existsSync(ruta)) throw new Error('falta ' + p.slug + '.md');
    const md = fs.readFileSync(ruta, 'utf8');
    incluye(md, '---\ntitle: ', p.slug);
    incluye(md, 'description: ', p.slug);
    const cuerpo = md.replace(/^---\n[\s\S]*?\n---\n+/, '');
    if (/^#\s/.test(cuerpo)) throw new Error(p.slug + ' conserva el H1');
  }
  incluye(fs.readFileSync(path.join(DOCS, 'index.md'), 'utf8'), 'rejilla-docs');
});

probar('copia el IDE y cambia los marcadores por los enlaces del sitio', () => {
  for (const f of ['index.html', 'ide.js', 'lang.js', 'chispa.css', 'ejemplos.js']) {
    if (!fs.existsSync(path.join(IDE, f))) throw new Error('falta ' + f);
  }
  const html = fs.readFileSync(path.join(IDE, 'index.html'), 'utf8');
  incluye(html, 'href="../docs/"');
  incluye(html, 'href="/"');
  incluye(html, 'Volver a la web');
  incluye(html, 'id="lienzo"');
  incluye(html, '<script src="lang.js"></script>');
  noIncluye(html, '../lang.js');
  noIncluye(html, 'sitio:documentacion');
  noIncluye(html, 'sitio:inicio');
  const esperado = leer('app/index.html')
    .replace('<script src="../lang.js"></script>', '<script src="lang.js"></script>')
    .replace(/<!-- sitio:inicio -->/, '<a class="boton boton-fantasma" href="/">← Volver a la web</a>')
    .replace(/<!-- sitio:documentacion -->/, '<a class="boton boton-fantasma" href="../docs/">Documentación</a>')
    .replace('<title>Chispa ✦ un lenguaje de programación hecho a mano</title>', '<title>IDE · Chispa ✦</title>');
  if (html !== esperado) {
    throw new Error('el IDE copiado no coincide con el original más el enlace');
  }
  if (fs.readFileSync(path.join(IDE, 'lang.js'), 'utf8') !== leer('lang.js')) throw new Error('lang.js no coincide');
});

probar('reescribe los enlaces .md a rutas del sitio', () => {
  const manual = fs.readFileSync(path.join(DOCS, 'manual.md'), 'utf8');
  incluye(manual, '](/docs/biblioteca/)');
  incluye(manual, '](/docs/especificacion/)');
  noIncluye(manual, '](biblioteca.md)');
  const readme = fs.readFileSync(path.join(DOCS, 'readme.md'), 'utf8');
  incluye(readme, '](/docs/manual/)');
  incluye(readme, '](/ide/)');
  noIncluye(readme, '](docs/manual.md)');
});

probar('la portada Astro presenta el lenguaje y enlaza IDE y documentación', () => {
  const portada = leer('web/src/pages/index.astro');
  incluye(portada, 'href="/ide/"');
  incluye(portada, 'href="/docs/"');
  incluye(portada, 'set:html={CODIGO_DEMO}');
  incluye(portada, 'Una chispa enciende otra');
  for (const p of PAGINAS) incluye(portada, 'slug: \'' + p.slug + '\'', 'portada sin tarjeta');
  const config = leer('web/astro.config.mjs');
  incluye(config, "from '@astrojs/starlight'");
  incluye(config, 'customCss');
});

probar('el flujo de Pages instala, construye y publica web/dist', () => {
  const flujo = leer('.github/workflows/pages.yml');
  incluye(flujo, 'working-directory: web');
  incluye(flujo, 'npm ci');
  incluye(flujo, 'npm run build');
  incluye(flujo, 'path: web/dist');
  incluye(flujo, 'npm test');
});

probar('la raíz construye dist/ para Cloudflare Pages', () => {
  const paquete = JSON.parse(leer('package.json'));
  if (paquete.scripts.build !== 'node scripts/construir-sitio.cjs') throw new Error('falta el script build');
  const script = leer('scripts/construir-sitio.cjs');
  incluye(script, "path.join(WEB, 'dist')");
  incluye(script, "path.join(RAIZ, 'dist')");
  incluye(script, 'cpSync');
  if (!/^dist\r?$/m.test(leer('.gitignore'))) throw new Error('dist/ no está ignorado');
});

probar('el desplazamiento del editor llega a la capa resaltada y al margen de números', () => {
  const html = leer('app/index.html');
  incluye(html, '<pre class="resaltado" id="resaltado"');
  noIncluye(html, '<code id="resaltado">');
  const codigo = leer('app/ide.js');
  incluye(codigo, "const resaltado = $('resaltado');");
  incluye(codigo, 'resaltado.scrollTop = editor.scrollTop;');
  incluye(codigo, 'resaltado.scrollLeft = editor.scrollLeft;');
  incluye(codigo, 'lineas.scrollTop = editor.scrollTop;');
});

probar('el IDE marca la línea con error y muestra avisos', () => {
  const html = leer('app/index.html');
  incluye(html, 'id="marcaError"');
  const codigo = leer('app/ide.js');
  incluye(codigo, 'function marcarError(linea)');
  incluye(codigo, 'Chispa.revisar(codigo)');
  incluye(codigo, "'aviso'");
  incluye(leer('app/chispa.css'), '.marca-error');
});

probar('el IDE vive en app/ y el núcleo sigue en la raíz', () => {
  for (const f of ['index.html', 'ide.js', 'chispa.css', 'ejemplos.js']) {
    if (!fs.existsSync(path.join(RAIZ, 'app', f))) throw new Error('falta app/' + f);
    if (fs.existsSync(path.join(RAIZ, f))) throw new Error('sobra ' + f + ' en la raíz');
  }
  if (!fs.existsSync(path.join(RAIZ, 'lang.js'))) throw new Error('falta lang.js en la raíz');
  incluye(leer('app/index.html'), '<script src="../lang.js"></script>');
});

probar('no versiona lo generado por la sincronización', () => {
  const ignorado = leer('.gitignore');
  incluye(ignorado, 'web/src/content/docs/docs/');
  incluye(ignorado, 'web/public/ide/');
  if (fs.existsSync(path.join(RAIZ, 'scripts', 'sitio.js'))) throw new Error('queda el generador antiguo');
});

console.log('\n' + (total - fallos) + '/' + total + ' pruebas pasaron\n');
if (fallos > 0) process.exitCode = 1;
