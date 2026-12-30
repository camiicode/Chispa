#!/usr/bin/env node
/* Chispa ✦ — sincroniza la documentación Markdown y el IDE con el sitio Astro.
   Lee los documentos de la raíz del repositorio y los copia a:
   - web/src/content/docs/docs/*.md  (Starlight, rutas /docs/<slug>/)
   - web/public/ide/*                (el IDE del navegador, ruta /ide/)
   Los archivos generados no se versionan: se crean antes de `astro dev` y `astro build`. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..', '..');
const WEB = path.join(__dirname, '..');
const DOCS = path.join(WEB, 'src', 'content', 'docs', 'docs');
const PUBLICO = path.join(WEB, 'public', 'ide');
const REPO = 'https://github.com/camiicode/Chispa';

const IDE = ['index.html', 'ide.js', 'lang.js', 'chispa.css', 'ejemplos.js'];
const IDE_ORIGEN = {
  'index.html': path.join('app', 'index.html'),
  'ide.js': path.join('app', 'ide.js'),
  'chispa.css': path.join('app', 'chispa.css'),
  'ejemplos.js': path.join('app', 'ejemplos.js'),
  'lang.js': 'lang.js',
};
const MARCADOR_DOCS = '<!-- sitio:documentacion -->';
const MARCADOR_INICIO = '<!-- sitio:inicio -->';

const PAGINAS = [
  { archivo: 'README.md', slug: 'readme', titulo: 'Presentación del proyecto', resumen: 'Qué es Chispa, cómo empezar y qué sabe hacer.' },
  { archivo: 'docs/manual.md', slug: 'manual', titulo: 'Manual del lenguaje', resumen: 'Aprende Chispa desde cero, con ejemplos que se ejecutan en las pruebas.' },
  { archivo: 'docs/recetario.md', slug: 'recetario', titulo: 'Recetario y errores frecuentes', resumen: 'Recetas cortas y errores comunes, con ejemplos que se ejecutan.' },
  { archivo: 'docs/biblioteca.md', slug: 'biblioteca', titulo: 'Biblioteca estándar', resumen: 'Las 57 funciones nativas: firma, resultado, errores y ejemplos.' },
  { archivo: 'docs/especificacion.md', slug: 'especificacion', titulo: 'Especificación del lenguaje', resumen: 'Léxico, gramática EBNF, tipos, semántica, memoria y límites.' },
  { archivo: 'docs/cli.md', slug: 'cli', titulo: 'Línea de comandos', resumen: 'Órdenes chispa, REPL, opciones y códigos de salida.' },
  { archivo: 'docs/api.md', slug: 'api', titulo: 'API de JavaScript', resumen: 'Incrusta Chispa en Node o en una página web.' },
  { archivo: 'docs/arquitectura.md', slug: 'arquitectura', titulo: 'Arquitectura', resumen: 'Cómo está hecho por dentro y por qué.' },
  { archivo: 'docs/contribuir.md', slug: 'contribuir', titulo: 'Cómo contribuir', resumen: 'Ramas, commits, TDD, estilo y cómo ampliar el lenguaje.', origen: 'CONTRIBUTING.md' },
  { archivo: 'docs/hoja-de-ruta.md', slug: 'hoja-de-ruta', titulo: 'Hoja de ruta', resumen: 'Qué está hecho y qué viene después.', origen: 'ROADMAP.md' },
  { archivo: 'docs/cambios.md', slug: 'cambios', titulo: 'Historial de cambios', resumen: 'Qué cambió en cada versión.', origen: 'CHANGELOG.md' },
  { archivo: 'docs/sitio.md', slug: 'sitio', titulo: 'Sitio web y GitHub Pages', resumen: 'Cómo se construye y se publica este sitio en lab.camiicode.dev.' },
  { archivo: 'docs/agents.md', slug: 'agents', titulo: 'Guía para agentes de IA', resumen: 'Reglas del repositorio y cómo programar en Chispa sin errores.', origen: 'AGENTS.md' },
];

const POR_NOMBRE = new Map();
for (const p of PAGINAS) POR_NOMBRE.set(path.basename(p.origen || p.archivo), '/docs/' + p.slug + '/');
POR_NOMBRE.set('index.html', '/ide/');
POR_NOMBRE.set('LICENSE', REPO + '/blob/master/LICENSE');

function reescribirEnlaces(md) {
  return md.replace(/\]\(([^)\s]+)\)/g, (original, destino) => {
    if (/^(https?:|mailto:|#|\/)/i.test(destino)) return original;
    let limpio = destino.replace(/^\.\//, '');
    while (limpio.startsWith('../')) limpio = limpio.slice(3);
    const nombre = path.basename(limpio);
    if (POR_NOMBRE.has(nombre)) return '](' + POR_NOMBRE.get(nombre) + ')';
    if (nombre.endsWith('.md')) return '](' + REPO + '/blob/master/' + limpio + ')';
    if (limpio === '') return original;
    return '](' + REPO + '/blob/master/' + limpio + ')';
  });
}

/* Quita el H1: Starlight ya pinta el título desde el frontmatter. */
function quitarTitulo(md) {
  return md.replace(/^#\s+[^\n]*\n+/, '');
}

function sincronizarPagina(p) {
  const origen = path.join(RAIZ, p.origen || p.archivo);
  const md = fs.readFileSync(origen, 'utf8').replace(/\r\n?/g, '\n');
  const cuerpo = reescribirEnlaces(quitarTitulo(md)).trimEnd();
  const frontmatter = '---\n' +
    'title: ' + JSON.stringify(p.titulo) + '\n' +
    'description: ' + JSON.stringify(p.resumen) + '\n' +
    '---\n\n';
  fs.writeFileSync(path.join(DOCS, p.slug + '.md'), frontmatter + cuerpo + '\n', 'utf8');
}

function indiceDocs() {
  const tarjetas = PAGINAS.map((p) =>
    '  <a class="rejilla-docs-tarjeta" href="/docs/' + p.slug + '/">\n' +
    '    <strong>' + p.titulo + '</strong>\n' +
    '    <span>' + p.resumen + '</span>\n' +
    '  </a>'
  ).join('\n');
  const md = [
    '---',
    'title: "Documentación"',
    'description: "Todo lo necesario para aprender, usar y ampliar Chispa."',
    '---',
    '',
    'Chispa es un lenguaje de programación en español con IDE en el navegador, verificador estático, línea de comandos y una especificación formal. Aquí está todo: desde el primer programa hasta cómo está construido por dentro.',
    '',
    '<div class="rejilla-docs">',
    tarjetas,
    '</div>',
    '',
    '¿Quieres probar el lenguaje antes de leer? [Abre el IDE](/ide/) y ejecuta un ejemplo.',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(DOCS, 'index.md'), md, 'utf8');
}

function sincronizarIde() {
  for (const f of IDE) fs.copyFileSync(path.join(RAIZ, IDE_ORIGEN[f]), path.join(PUBLICO, f));
  const ruta = path.join(PUBLICO, 'index.html');
  let html = fs.readFileSync(ruta, 'utf8');
  html = html
    .replace('<script src="../lang.js"></script>', '<script src="lang.js"></script>')
    .replace(MARCADOR_INICIO, '<a class="boton boton-fantasma" href="/">← Volver a la web</a>')
    .replace(MARCADOR_DOCS, '<a class="boton boton-fantasma" href="../docs/">Documentación</a>')
    .replace('<title>Chispa ✦ un lenguaje de programación hecho a mano</title>', '<title>IDE · Chispa ✦</title>');
  fs.writeFileSync(ruta, html, 'utf8');
}

function sincronizar() {
  fs.rmSync(DOCS, { recursive: true, force: true });
  fs.rmSync(PUBLICO, { recursive: true, force: true });
  fs.mkdirSync(DOCS, { recursive: true });
  fs.mkdirSync(PUBLICO, { recursive: true });
  for (const p of PAGINAS) sincronizarPagina(p);
  indiceDocs();
  sincronizarIde();
  return { paginas: PAGINAS.length + 1, ide: IDE.length };
}

const resultado = sincronizar();
process.stdout.write('Sitio sincronizado: ' + resultado.paginas + ' páginas de documentación y ' + resultado.ide + ' archivos del IDE\n');

module.exports = { sincronizar, PAGINAS };
