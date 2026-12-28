/* Chispa ✦ — pruebas del sitio estático para GitHub Pages.
   Se ejecutan con: node pruebas-sitio.js */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Chispa = require('./lang.js');
const { construirSitio, PAGINAS } = require('./scripts/sitio.js');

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

function leer(dir, rel) {
  return fs.readFileSync(path.join(dir, rel), 'utf8');
}

function incluye(texto, parte, pista) {
  if (!texto.includes(parte)) throw new Error((pista ? pista + ': ' : '') + 'no encontré ' + JSON.stringify(parte));
}

function noIncluye(texto, parte, pista) {
  if (texto.includes(parte)) throw new Error((pista ? pista + ': ' : '') + 'no esperaba ' + JSON.stringify(parte));
}

function htmls(dir) {
  const lista = [];
  (function recorrer(d) {
    for (const entrada of fs.readdirSync(d, { withFileTypes: true })) {
      const completa = path.join(d, entrada.name);
      if (entrada.isDirectory()) recorrer(completa);
      else if (entrada.name.endsWith('.html')) lista.push(completa);
    }
  })(dir);
  return lista;
}

console.log('\nChispa ' + Chispa.VERSION + ' — pruebas del sitio\n');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chispa-sitio-'));
try {
  construirSitio(dir);

  probar('genera el IDE en la raíz con su enlace a la documentación', () => {
    for (const f of ['index.html', 'ide.js', 'lang.js', 'chispa.css', 'ejemplos.js', 'LICENSE', '404.html']) {
      if (!fs.existsSync(path.join(dir, f))) throw new Error('falta ' + f);
    }
    const html = leer(dir, 'index.html');
    incluye(html, 'href="docs/"');
    incluye(html, 'id="lienzo"');
    incluye(html, 'Chispa');
    noIncluye(html, 'sitio:documentacion');
    igualTexto(leer(dir, 'lang.js'), leer(path.join(__dirname), 'lang.js'));
  });

  probar('genera la portada, el estilo y todas las páginas de documentación', () => {
    for (const p of PAGINAS) {
      const ruta = path.join(dir, 'docs', p.salida);
      if (!fs.existsSync(ruta) || fs.statSync(ruta).size < 500) throw new Error('falta o está vacía docs/' + p.salida);
    }
    const portada = leer(dir, 'docs/index.html');
    incluye(portada, 'href="manual.html"');
    incluye(portada, 'href="biblioteca.html"');
    incluye(portada, 'href="especificacion.html"');
    incluye(portada, 'href="../index.html"');
    incluye(leer(dir, 'docs/estilo.css'), '--acento');
  });

  probar('convierte encabezados, tablas, listas y bloques de código', () => {
    const manual = leer(dir, 'docs/manual.html');
    incluye(manual, '<h1>Manual de Chispa</h1>');
    incluye(manual, '<table>');
    incluye(manual, '<pre><code class="lenguaje-chispa">');
    incluye(manual, '<ul>');
    noIncluye(manual, '```');
    noIncluye(manual, '<script');
    const especificacion = leer(dir, 'docs/especificacion.html');
    incluye(especificacion, '<pre><code class="lenguaje-ebnf">');
    const biblioteca = leer(dir, 'docs/biblioteca.html');
    incluye(biblioteca, '<h3><code>muestra(a, b, …)</code>');
    const changelog = leer(dir, 'docs/cambios.html');
    incluye(changelog, '<h2>[1.1.0]');
  });

  probar('reescribe los enlaces entre documentos', () => {
    const readme = leer(dir, 'docs/readme.html');
    incluye(readme, 'href="manual.html"');
    incluye(readme, 'href="../index.html"');
    incluye(readme, 'href="../LICENSE"');
    incluye(readme, 'href="agents.html"');
    incluye(readme, 'href="https://github.com/camiicode/Chispa"');
    noIncluye(readme, '.md"');
    const manual = leer(dir, 'docs/manual.html');
    incluye(manual, 'href="agents.html"');
    incluye(manual, 'href="biblioteca.html"');
    incluye(manual, 'href="especificacion.html"');
    const agents = leer(dir, 'docs/agents.html');
    incluye(agents, 'href="manual.html"');
    incluye(agents, 'href="biblioteca.html"');
    incluye(agents, 'href="api.html"');
    incluye(agents, 'href="cli.html"');
    incluye(agents, 'href="arquitectura.html"');
    const contribuir = leer(dir, 'docs/contribuir.html');
    incluye(contribuir, 'href="manual.html"');
    incluye(contribuir, 'href="especificacion.html"');
  });

  probar('todos los enlaces internos apuntan a archivos generados', () => {
    const malos = [];
    for (const archivo of htmls(dir)) {
      const html = fs.readFileSync(archivo, 'utf8');
      const re = /<a [^>]*href="([^"]+)"/g;
      let m;
      while ((m = re.exec(html)) !== null) {
        const href = m[1];
        if (/^(https?:|mailto:|#)/i.test(href)) continue;
        const limpio = href.split('#')[0];
        if (limpio === '') continue;
        const destino = path.resolve(path.dirname(archivo), limpio);
        if (!fs.existsSync(destino)) malos.push(path.relative(dir, archivo) + ' → ' + href);
      }
      const srcs = /<script [^>]*src="([^"]+)"/g;
      while ((m = srcs.exec(html)) !== null) {
        const destino = path.resolve(path.dirname(archivo), m[1]);
        if (!fs.existsSync(destino)) malos.push(path.relative(dir, archivo) + ' → script ' + m[1]);
      }
    }
    if (malos.length) throw new Error('enlaces rotos: ' + malos.join(', '));
  });

  probar('no versiona la carpeta generada', () => {
    incluye(leer(path.join(__dirname), '.gitignore'), '_site/');
  });
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

function igualTexto(a, b) {
  if (a !== b) throw new Error('los archivos no coinciden');
}

console.log('\n' + (total - fallos) + '/' + total + ' pruebas pasaron\n');
if (fallos > 0) process.exitCode = 1;
