#!/usr/bin/env node
/* Chispa ✦ — comprueba el sitio Astro ya construido en web/dist/.
   Verifica que existen la portada, el IDE, la documentación y los enlaces internos. */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DIST = path.join(__dirname, '..', 'dist');
const RUTAS = [
  'index.html',
  'favicon.svg',
  'ide/index.html',
  'docs/index.html',
  'docs/readme/index.html',
  'docs/manual/index.html',
  'docs/recetario/index.html',
  'docs/biblioteca/index.html',
  'docs/especificacion/index.html',
  'docs/cli/index.html',
  'docs/api/index.html',
  'docs/arquitectura/index.html',
  'docs/contribuir/index.html',
  'docs/hoja-de-ruta/index.html',
  'docs/cambios/index.html',
  'docs/sitio/index.html',
  'docs/agents/index.html',
];

const fallos = [];

function existe(ruta) {
  return fs.existsSync(path.join(DIST, ruta));
}

for (const ruta of RUTAS) if (!existe(ruta)) fallos.push('falta ' + ruta);

const ide = path.join(DIST, 'ide', 'index.html');
if (existe('ide/index.html')) {
  const html = fs.readFileSync(ide, 'utf8');
  if (html.includes('<!-- sitio:documentacion -->')) fallos.push('el IDE conserva el marcador de documentación');
  if (!html.includes('href="../docs/"')) fallos.push('el IDE no enlaza a la documentación');
  if (!html.includes('src="lang.js"')) fallos.push('el IDE no carga el núcleo');
}

/* Enlaces internos de la portada y del índice de documentación. */
for (const pagina of ['index.html', 'docs/index.html']) {
  if (!existe(pagina)) continue;
  const html = fs.readFileSync(path.join(DIST, pagina), 'utf8');
  for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) {
    const href = m[1];
    if (href.startsWith('//')) continue;
    const relativo = href.replace(/^\//, '').replace(/\/$/, '/index.html');
    const candidato = relativo.endsWith('.html') || relativo.match(/\.[a-z0-9]+$/) ? relativo : relativo + 'index.html';
    if (!existe(candidato) && !existe(relativo)) fallos.push(pagina + ' enlaza a ' + href + ' y no existe');
  }
}

if (fallos.length) {
  for (const f of fallos) process.stdout.write('  ✗ ' + f + '\n');
  process.exitCode = 1;
} else {
  process.stdout.write('Sitio verificado: portada, IDE y ' + (RUTAS.length - 3) + ' páginas de documentación, sin enlaces rotos\n');
}
