#!/usr/bin/env node
/* Chispa ✦ — genera el sitio estático para GitHub Pages.
   Uso: node scripts/sitio.js [--salida <carpeta>]
   Cero dependencias: convierte la documentación Markdown a HTML y copia el IDE. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Chispa = require('../lang.js');

const RAIZ = path.join(__dirname, '..');

const IDE = ['index.html', 'ide.js', 'lang.js', 'chispa.css', 'ejemplos.js'];
const COPIAR_RAIZ = ['LICENSE'];
const MARCADOR_DOCS = '<!-- sitio:documentacion -->';

/* Páginas que se generan en docs/. `clave` marca el enlace activo de la navegación. */
const PAGINAS = [
  { archivo: 'manual.md', salida: 'manual.html', clave: 'manual', titulo: 'Manual del lenguaje', resumen: 'Aprende Chispa desde cero, con ejemplos que se ejecutan en las pruebas.' },
  { archivo: 'biblioteca.md', salida: 'biblioteca.html', clave: 'biblioteca', titulo: 'Biblioteca estándar', resumen: 'Referencia de las 53 funciones nativas: firma, resultado, errores y ejemplos.' },
  { archivo: 'especificacion.md', salida: 'especificacion.html', clave: 'especificacion', titulo: 'Especificación del lenguaje', resumen: 'La definición formal: léxico, gramática EBNF, tipos, semántica y límites.' },
  { archivo: 'cli.md', salida: 'cli.html', clave: 'cli', titulo: 'Línea de comandos', resumen: 'Órdenes chispa, REPL, opciones y códigos de salida.' },
  { archivo: 'api.md', salida: 'api.html', clave: 'api', titulo: 'API de JavaScript', resumen: 'Incrusta Chispa en Node o en una página web.' },
  { archivo: 'arquitectura.md', salida: 'arquitectura.html', clave: 'arquitectura', titulo: 'Arquitectura', resumen: 'Cómo está hecho por dentro y por qué.' },
  { archivo: 'AGENTS.md', salida: 'agents.html', clave: 'agents', titulo: 'Guía para agentes de IA', resumen: 'Reglas del repositorio y cómo programar en Chispa sin errores.' },
  { archivo: 'CONTRIBUTING.md', salida: 'contribuir.html', clave: 'contribuir', titulo: 'Cómo contribuir', resumen: 'Ramas, commits, TDD, estilo y cómo ampliar el lenguaje.' },
  { archivo: 'ROADMAP.md', salida: 'hoja-de-ruta.html', clave: 'roadmap', titulo: 'Hoja de ruta', resumen: 'Qué está hecho y qué viene después.' },
  { archivo: 'CHANGELOG.md', salida: 'cambios.html', clave: 'changelog', titulo: 'Historial de cambios', resumen: 'Qué cambió en cada versión.' },
  { archivo: 'sitio.md', salida: 'sitio.html', clave: 'sitio', titulo: 'Sitio web y GitHub Pages', resumen: 'Cómo se genera y se publica este sitio en lab.camiicode.dev.' },
  { archivo: 'README.md', salida: 'readme.html', clave: 'readme', titulo: 'Presentación del proyecto', resumen: 'El README del repositorio: qué es Chispa y cómo empezar.' },
];

/* ---------- utilidades de texto ---------- */

function escapar(texto) {
  return String(texto).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escaparAttr(texto) {
  return escapar(texto).replace(/"/g, '&quot;');
}

/* Los documentos generados viven todos en docs/ (aplanados). */
const MAPA_ENLACES = {
  'AGENTS.md': 'agents.html',
  'CONTRIBUTING.md': 'contribuir.html',
  'ROADMAP.md': 'hoja-de-ruta.html',
  'CHANGELOG.md': 'cambios.html',
  'README.md': 'index.html',
  'index.html': '../index.html',
  'LICENSE': '../LICENSE',
};

function reescribirHref(href) {
  if (/^(https?:|mailto:|#)/i.test(href)) return href;
  let h = href.trim();
  if (h.startsWith('./')) h = h.slice(2);
  while (h.startsWith('../')) h = h.slice(3);
  if (h.startsWith('docs/')) h = h.slice(5);
  if (Object.prototype.hasOwnProperty.call(MAPA_ENLACES, h)) return MAPA_ENLACES[h];
  if (h.endsWith('.md')) return h.slice(0, -3) + '.html';
  if (h === '') return '#';
  return h;
}

/* ---------- Markdown → HTML (subconjunto suficiente para la documentación) ---------- */

function enLinea(texto) {
  const partes = [];
  let resto = texto.replace(/(`+)([\s\S]*?)\1/g, (m, tic, codigo) => {
    let c = codigo;
    if (tic.length > 1 && c.startsWith(' ') && c.endsWith(' ')) c = c.slice(1, -1);
    partes.push('<code>' + escapar(c) + '</code>');
    return '\u0000' + (partes.length - 1) + '\u0000';
  });
  resto = escapar(resto);
  resto = resto.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, href) => {
    const destino = reescribirHref(href.replace(/&amp;/g, '&'));
    const externo = /^https?:/i.test(destino);
    return '<a href="' + escaparAttr(destino) + '"' + (externo ? ' rel="noopener"' : '') + '>' + txt + '</a>';
  });
  resto = resto.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  resto = resto.replace(/\u0000(\d+)\u0000/g, (m, k) => partes[Number(k)]);
  return resto;
}

function celdasDeTabla(linea) {
  return linea.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

function renderLista(items) {
  let k = 0;
  function lista(nivel) {
    const tipo = items[k].tipo;
    let html = '<' + tipo + '>';
    while (k < items.length && items[k].nivel === nivel) {
      const it = items[k];
      if (it.tipo !== tipo) break;
      k++;
      html += '<li>' + enLinea(it.texto);
      if (k < items.length && items[k].nivel > nivel) html += lista(items[k].nivel);
      html += '</li>';
    }
    html += '</' + tipo + '>';
    return html;
  }
  let html = '';
  while (k < items.length) html += lista(items[k].nivel);
  return html;
}

function convertirMarkdown(md) {
  const lineas = String(md).replace(/\r\n?/g, '\n').split('\n');
  const salida = [];
  let i = 0;
  while (i < lineas.length) {
    const linea = lineas[i];

    if (/^\s*$/.test(linea)) { i++; continue; }

    /* bloque de código */
    const cerca = /^```([^\n]*)$/.exec(linea);
    if (cerca) {
      const info = cerca[1].trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
      const cod = [];
      i++;
      while (i < lineas.length && !/^```\s*$/.test(lineas[i])) { cod.push(lineas[i]); i++; }
      if (i < lineas.length) i++;
      salida.push('<pre><code' + (info ? ' class="lenguaje-' + escaparAttr(info) + '"' : '') + '>' + escapar(cod.join('\n')) + '</code></pre>');
      continue;
    }

    /* encabezado */
    const enc = /^(#{1,4})\s+(.*)$/.exec(linea);
    if (enc) {
      const n = enc[1].length;
      salida.push('<h' + n + '>' + enLinea(enc[2].replace(/\s+#+\s*$/, '')) + '</h' + n + '>');
      i++;
      continue;
    }

    /* tabla */
    if (/^\|/.test(linea) && i + 1 < lineas.length && /^\|[\s:|-]+\|?\s*$/.test(lineas[i + 1]) && lineas[i + 1].includes('-')) {
      const cabecera = celdasDeTabla(linea);
      i += 2;
      const filas = [];
      while (i < lineas.length && /^\|/.test(lineas[i])) { filas.push(celdasDeTabla(lineas[i])); i++; }
      let html = '<div class="tabla"><table><thead><tr>' + cabecera.map((c) => '<th>' + enLinea(c) + '</th>').join('') + '</tr></thead><tbody>';
      for (const f of filas) html += '<tr>' + f.map((c) => '<td>' + enLinea(c) + '</td>').join('') + '</tr>';
      html += '</tbody></table></div>';
      salida.push(html);
      continue;
    }

    /* listas (con anidamiento por sangría de dos espacios) */
    const item = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(linea);
    if (item) {
      const items = [];
      while (i < lineas.length) {
        const m = /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(lineas[i]);
        if (!m) break;
        items.push({ nivel: Math.floor(m[1].length / 2), tipo: /\d/.test(m[2]) ? 'ol' : 'ul', texto: m[3] });
        i++;
      }
      salida.push(renderLista(items));
      continue;
    }

    /* párrafo */
    const parrafo = [linea];
    i++;
    while (i < lineas.length && !/^\s*$/.test(lineas[i]) && !/^```/.test(lineas[i]) && !/^#{1,4}\s/.test(lineas[i]) && !/^\|/.test(lineas[i]) && !/^\s*([-*]|\d+\.)\s+/.test(lineas[i])) {
      parrafo.push(lineas[i]);
      i++;
    }
    salida.push('<p>' + enLinea(parrafo.join(' ')) + '</p>');
  }
  return salida.join('\n');
}

/* ---------- plantilla HTML ---------- */

function layout(titulo, contenido, activa) {
  const v = escapar(Chispa.VERSION);
  const enlace = (href, texto, clave) => '<a href="' + href + '"' + (activa === clave ? ' class="activo"' : '') + '>' + texto + '</a>';
  return '<!DOCTYPE html>\n' +
    '<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + escapar(titulo) + ' · Chispa</title>\n' +
    '<meta name="description" content="Chispa: lenguaje de programación en español con IDE en el navegador y documentación completa.">\n' +
    '<link rel="stylesheet" href="estilo.css">\n</head>\n<body>\n' +
    '<a class="saltar" href="#contenido">Saltar al contenido</a>\n' +
    '<header class="cabecera">\n' +
    '  <a class="marca" href="index.html"><span class="icono" aria-hidden="true">✦</span> Chispa <span class="version">v' + v + '</span></a>\n' +
    '  <nav aria-label="Navegación de la documentación">\n    ' +
    enlace('../index.html', 'IDE', 'ide') + '\n    ' +
    enlace('index.html', 'Documentación', 'docs') + '\n    ' +
    enlace('manual.html', 'Manual', 'manual') + '\n    ' +
    enlace('biblioteca.html', 'Biblioteca', 'biblioteca') + '\n    ' +
    enlace('especificacion.html', 'Especificación', 'especificacion') + '\n    ' +
    enlace('cli.html', 'CLI', 'cli') + '\n    ' +
    enlace('api.html', 'API', 'api') + '\n    ' +
    enlace('arquitectura.html', 'Arquitectura', 'arquitectura') + '\n    ' +
    '<a href="https://github.com/camiicode/Chispa" rel="noopener">GitHub</a>\n' +
    '  </nav>\n</header>\n' +
    '<main class="contenido" id="contenido">\n' + contenido + '\n</main>\n' +
    '<footer class="pie">\n' +
    '  <p>Chispa ✦ v' + v + ' — lenguaje de programación en español, hecho a mano y sin dependencias.</p>\n' +
    '  <p><a href="../index.html">Abrir el IDE</a> · <a href="index.html">Documentación</a> · <a href="https://github.com/camiicode/Chispa" rel="noopener">Código en GitHub</a> · Publicado en <a href="https://lab.camiicode.dev">lab.camiicode.dev</a></p>\n' +
    '</footer>\n</body>\n</html>\n';
}

function portada() {
  const tarjetas = PAGINAS.map((p) =>
    '    <a class="tarjeta" href="' + p.salida + '"><h2>' + escapar(p.titulo) + '</h2><p>' + escapar(p.resumen) + '</p></a>'
  ).join('\n');
  const contenido = '<div class="portada">\n' +
    '  <h1>Documentación de Chispa ✦</h1>\n' +
    '  <p>Todo lo necesario para aprender, usar y ampliar Chispa: el lenguaje en español con IDE en el navegador, línea de comandos y verificación estática.</p>\n' +
    '  <p><a class="boton" href="../index.html">Abrir el IDE</a></p>\n' +
    '</div>\n' +
    '<div class="rejilla">\n' + tarjetas + '\n</div>';
  return layout('Documentación', contenido, 'docs');
}

function pagina404() {
  return '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>Página no encontrada · Chispa</title>\n<link rel="stylesheet" href="docs/estilo.css">\n</head>\n<body>\n' +
    '<main class="contenido" style="text-align:center; padding-top: 4rem;">\n' +
    '<h1>✦ 404 — esta página no existe</h1>\n' +
    '<p>La dirección que buscas no está en el sitio de Chispa.</p>\n' +
    '<p><a class="boton" href="index.html">Ir al IDE</a> &nbsp; <a href="docs/index.html">Ver la documentación</a></p>\n' +
    '</main>\n</body>\n</html>\n';
}

const ESTILO = `:root {
  --fondo: #04070f;
  --panel: #0a1020;
  --panel-2: #0e1528;
  --borde: #1d2942;
  --texto: #e7ecf7;
  --apagado: #9aa6bd;
  --acento: #ffd166;
  --acento-2: #4cc9f0;
  --codigo: #070c18;
}
* { box-sizing: border-box; }
html { color-scheme: dark; scroll-behavior: smooth; }
body { margin: 0; background: var(--fondo); color: var(--texto); font: 17px/1.65 "Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif; }
a { color: var(--acento-2); text-decoration: none; }
a:hover { text-decoration: underline; }
a:focus-visible, .boton:focus-visible { outline: 2px solid var(--acento); outline-offset: 2px; }
.saltar { position: absolute; left: -999px; top: 0; background: var(--acento); color: #1a1200; padding: .5rem .8rem; z-index: 10; }
.saltar:focus { left: .6rem; top: .6rem; }
.cabecera { position: sticky; top: 0; z-index: 5; display: flex; flex-wrap: wrap; gap: .6rem 1.2rem; align-items: center; justify-content: space-between; padding: .8rem 1.4rem; background: rgba(4, 7, 15, .93); border-bottom: 1px solid var(--borde); backdrop-filter: blur(8px); }
.marca { font-weight: 700; font-size: 1.15rem; color: var(--texto); }
.marca .icono { color: var(--acento); }
.marca .version { color: var(--apagado); font-weight: 500; font-size: .8rem; margin-left: .3rem; }
.cabecera nav { display: flex; flex-wrap: wrap; gap: .2rem .9rem; font-size: .95rem; }
.cabecera nav a { color: var(--apagado); }
.cabecera nav a:hover, .cabecera nav a.activo { color: var(--acento); text-decoration: none; }
.contenido { max-width: 920px; margin: 0 auto; padding: 2rem 1.4rem 3rem; }
.contenido h1 { font-size: 2rem; line-height: 1.2; margin: .4rem 0 1.2rem; }
.contenido h2 { font-size: 1.45rem; margin: 2.4rem 0 .8rem; padding-top: .6rem; border-top: 1px solid var(--borde); }
.contenido h3 { font-size: 1.1rem; margin: 1.8rem 0 .6rem; color: var(--acento); }
.contenido h4 { font-size: 1rem; margin: 1.4rem 0 .5rem; }
.contenido p, .contenido li { color: #dbe2f0; }
.contenido ul, .contenido ol { padding-left: 1.4rem; }
.contenido li { margin: .3rem 0; }
code { font-family: "Cascadia Mono", "JetBrains Mono", Consolas, "Courier New", monospace; font-size: .9em; background: var(--panel-2); border: 1px solid var(--borde); border-radius: 5px; padding: .08em .35em; color: #ffe3a3; }
pre { background: var(--codigo); border: 1px solid var(--borde); border-radius: 10px; padding: 1rem 1.1rem; overflow-x: auto; line-height: 1.5; }
pre code { background: none; border: 0; padding: 0; color: #dfe7f5; font-size: .88rem; }
.tabla { overflow-x: auto; margin: 1rem 0; }
table { border-collapse: collapse; width: 100%; font-size: .94rem; }
th, td { border: 1px solid var(--borde); padding: .5rem .7rem; text-align: left; vertical-align: top; }
th { background: var(--panel-2); color: var(--acento); }
tbody tr:nth-child(even) td { background: rgba(14, 21, 40, .55); }
.pie { border-top: 1px solid var(--borde); padding: 1.4rem; text-align: center; color: var(--apagado); font-size: .88rem; }
.pie p { margin: .3rem 0; }
.portada { text-align: center; padding: 1.2rem 0 1rem; }
.portada h1 { font-size: 2.3rem; margin-bottom: .4rem; }
.portada p { color: var(--apagado); max-width: 640px; margin: 0 auto 1.2rem; }
.boton { display: inline-block; padding: .6rem 1.1rem; border-radius: 9px; background: var(--acento); color: #1a1200; font-weight: 700; }
.boton:hover { text-decoration: none; filter: brightness(1.06); }
.rejilla { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; margin-top: 1.6rem; }
.tarjeta { display: block; background: var(--panel); border: 1px solid var(--borde); border-radius: 12px; padding: 1rem 1.1rem; color: var(--texto); }
.tarjeta:hover { border-color: var(--acento); text-decoration: none; }
.tarjeta h2 { font-size: 1.02rem; margin: 0 0 .35rem; color: var(--acento); border: 0; padding: 0; }
.tarjeta p { margin: 0; font-size: .92rem; color: var(--apagado); }
@media (max-width: 640px) {
  .contenido { padding: 1.4rem 1rem 2.4rem; }
  .contenido h1 { font-size: 1.6rem; }
  .portada h1 { font-size: 1.7rem; }
}
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;

/* ---------- construcción ---------- */

function construirIde(salida) {
  for (const f of IDE) fs.copyFileSync(path.join(RAIZ, f), path.join(salida, f));
  const rutaIndex = path.join(salida, 'index.html');
  let html = fs.readFileSync(rutaIndex, 'utf8');
  if (html.includes(MARCADOR_DOCS)) {
    html = html.replace(MARCADOR_DOCS, '<a class="boton boton-fantasma" href="docs/">Documentación</a>');
    fs.writeFileSync(rutaIndex, html, 'utf8');
  }
  for (const f of COPIAR_RAIZ) fs.copyFileSync(path.join(RAIZ, f), path.join(salida, f));
}

function construirSitio(destino) {
  const salida = path.resolve(destino || path.join(RAIZ, '_site'));
  if (salida === RAIZ) throw new Error('No puedo generar el sitio encima de la raíz del repositorio');
  fs.rmSync(salida, { recursive: true, force: true });
  fs.mkdirSync(path.join(salida, 'docs'), { recursive: true });
  construirIde(salida);
  for (const p of PAGINAS) {
    const enDocs = path.join(RAIZ, 'docs', p.archivo);
    const origen = fs.existsSync(enDocs) ? enDocs : path.join(RAIZ, p.archivo);
    const md = fs.readFileSync(origen, 'utf8');
    fs.writeFileSync(path.join(salida, 'docs', p.salida), layout(p.titulo, convertirMarkdown(md), p.clave), 'utf8');
  }
  fs.writeFileSync(path.join(salida, 'docs', 'index.html'), portada(), 'utf8');
  fs.writeFileSync(path.join(salida, 'docs', 'estilo.css'), ESTILO, 'utf8');
  fs.writeFileSync(path.join(salida, '404.html'), pagina404(), 'utf8');
  return salida;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  let destino = null;
  for (let k = 0; k < args.length; k++) {
    if (args[k] === '--salida' && args[k + 1]) destino = args[++k];
  }
  const salida = construirSitio(destino);
  process.stdout.write('Sitio generado en ' + salida + ' (' + PAGINAS.length + ' páginas + portada, IDE y 404)\n');
}

module.exports = { construirSitio, convertirMarkdown, PAGINAS };
