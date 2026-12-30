/* Chispa ✦ — pruebas de la documentación.
   Extrae los bloques ```chispa y ```chispa-error de los archivos Markdown y comprueba que:
   - los bloques "chispa" pasan el verificador y se ejecutan sin errores;
   - los bloques "chispa-error" fallan (en la revisión o al ejecutarse).
   Se ejecutan con: node pruebas-docs.js */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const Chispa = require('./lang.js');

const RAIZ = __dirname;

function ioPrueba() {
  const io = {
    ancho: () => 800,
    alto: () => 600,
    imprimir: () => {},
    fondo() {}, rect() {}, circulo() {}, aro() {}, linea() {}, camino() {},
    poligono() {}, brillo() {}, texto() {},
    animar(fn) { io.animacion = fn; },
    detener() { io.animacion = null; },
  };
  return io;
}

/* Módulos virtuales para los ejemplos de la documentación que usan "usar". */
const MODULOS = {
  'saludos.chispa': 'fijo idioma = "español"\nfuncion saludar(nombre) { devuelve "Hola, " + nombre }\nexporta saludar, idioma\n',
  'util.chispa': 'funcion doblar(n) { devuelve n * 2 }\nexporta doblar\n',
};

function ejecutarBloque(codigo) {
  const problemas = Chispa.verificar(codigo, { modulos: MODULOS });
  if (problemas.length) {
    const p = problemas[0];
    throw new Error('la revisión encontró: ' + Chispa.formatearError(new Chispa.ErrorChispa(p.mensaje, p.linea)));
  }
  const io = ioPrueba();
  const interp = new Chispa.Interprete(io, { limitePasos: 2500000, modulos: MODULOS });
  interp.ejecutar(codigo);
  if (io.animacion) {
    const fn = io.animacion;
    for (const t of [0, 0.5, 1.3]) {
      interp.pasos = 0;
      interp.llamar(fn, [t], 0);
    }
  }
}

function archivosMarkdown() {
  const lista = ['README.md', 'AGENTS.md', 'CONTRIBUTING.md', 'ROADMAP.md', 'CHANGELOG.md'];
  const docs = path.join(RAIZ, 'docs');
  if (fs.existsSync(docs)) {
    for (const f of fs.readdirSync(docs).filter((x) => x.endsWith('.md')).sort()) lista.push(path.join('docs', f));
  }
  return lista.filter((rel) => fs.existsSync(path.join(RAIZ, rel)));
}

let total = 0;
let fallos = 0;
let bloqueChispa = 0;
let bloqueError = 0;
const detalle = [];

for (const rel of archivosMarkdown()) {
  const texto = fs.readFileSync(path.join(RAIZ, rel), 'utf8');
  const re = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm;
  let m;
  while ((m = re.exec(texto)) !== null) {
    const info = m[1].trim().toLowerCase();
    if (info !== 'chispa' && info !== 'chispa-error') continue;
    const linea = texto.slice(0, m.index).split('\n').length;
    const codigo = m[2];
    total++;
    try {
      if (info === 'chispa') {
        bloqueChispa++;
        ejecutarBloque(codigo);
      } else {
        bloqueError++;
        let fallo = null;
        try { ejecutarBloque(codigo); } catch (e) { fallo = e; }
        if (!fallo) throw new Error('el bloque debía fallar y funcionó');
      }
    } catch (e) {
      fallos++;
      detalle.push(rel + ':' + linea + ' — ' + (e && e.message ? e.message : String(e)));
    }
  }
}

console.log('\nChispa ' + Chispa.VERSION + ' — pruebas de la documentación\n');
console.log('  Bloques "chispa": ' + bloqueChispa + ', bloques "chispa-error": ' + bloqueError);
for (const f of detalle) console.log('  ✗ ' + f);
console.log('\n' + (total - fallos) + '/' + total + ' bloques de documentación pasaron\n');
if (fallos > 0 || total === 0) process.exitCode = 1;
