#!/usr/bin/env node
/* Chispa ✦ — herramienta de línea de comandos.
   Uso: chispa <orden> [argumentos]. Ver "chispa ayuda". */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');
const Chispa = require('../lang.js');

const VERSION = Chispa.VERSION;

const AYUDA = `Chispa ✦ ${VERSION} — lenguaje de programación en español

Uso:
  chispa ejecutar <archivo.chispa>     Revisa y ejecuta un programa
  chispa verificar <archivo.chispa>    Revisa el programa sin ejecutarlo
  chispa repl                          Consola interactiva
  chispa version                       Muestra la versión
  chispa ayuda                         Muestra esta ayuda

Opciones de "ejecutar":
  --sin-verificar    No hace la revisión estática antes de ejecutar

Códigos de salida:
  0  todo bien
  1  el programa no se pudo leer, no pasó la revisión o falló al ejecutarse
  2  la orden o los argumentos no son válidos

Ejemplos:
  chispa ejecutar ejemplos/hola.chispa
  chispa verificar ejemplos/fibonacci.chispa
  chispa repl
`;

/* Salida del lenguaje cuando no hay lienzo: los dibujos no hacen nada y
   "animar" pinta un solo cuadro con t = 0. */
function ioConsola(salida) {
  return {
    ancho: () => 960,
    alto: () => 600,
    imprimir: (texto) => salida.write(texto + '\n'),
    fondo() {}, rect() {}, circulo() {}, aro() {}, linea() {}, camino() {},
    poligono() {}, brillo() {}, texto() {},
    animar(fn, interp) { interp.llamar(fn, [0], 0); },
    detener() {},
  };
}

function leerArchivo(rutaArchivo) {
  try {
    return { codigo: fs.readFileSync(rutaArchivo, 'utf8'), error: null };
  } catch (e) {
    let motivo = e.message;
    if (e.code === 'ENOENT') motivo = 'el archivo no existe';
    else if (e.code === 'EISDIR') motivo = 'es una carpeta, no un archivo';
    return { codigo: null, error: motivo };
  }
}

function formatearProblema(p) {
  return Chispa.formatearError(new Chispa.ErrorChispa(p.mensaje, p.linea));
}

/* Resuelve una ruta de módulo relativa al archivo que hace "usar". */
function resolverModulo(ruta, desde) {
  const base = desde ? path.dirname(desde) : process.cwd();
  const absoluta = path.resolve(base, ruta);
  try {
    const codigo = fs.readFileSync(absoluta, 'utf8');
    return { ruta: absoluta, codigo };
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('el archivo no existe');
    if (e.code === 'EISDIR') throw new Error('es una carpeta, no un archivo');
    throw new Error(e.message);
  }
}

function opcionesDeModulos(rutaArchivo) {
  return { resolverModulo, rutaArchivo: rutaArchivo ? path.resolve(rutaArchivo) : null };
}

function ejecutarArchivo(rutaArchivo, opciones) {
  const leido = leerArchivo(rutaArchivo);
  if (leido.error) {
    process.stderr.write(`✖ No puedo leer "${rutaArchivo}": ${leido.error}\n`);
    return 1;
  }
  const modulos = opcionesDeModulos(rutaArchivo);
  if (!opciones.sinVerificar) {
    const problemas = Chispa.verificar(leido.codigo, modulos);
    if (problemas.length) {
      for (const p of problemas) process.stderr.write('✖ ' + formatearProblema(p) + '\n');
      return 1;
    }
  }
  const interp = new Chispa.Interprete(ioConsola(process.stdout), Object.assign({ limitePasos: 2000000, maxProfundidad: 1200 }, modulos));
  try {
    interp.ejecutar(leido.codigo);
  } catch (e) {
    process.stderr.write('✖ ' + Chispa.formatearError(e) + '\n');
    return 1;
  }
  return 0;
}

function verificarArchivo(rutaArchivo) {
  const leido = leerArchivo(rutaArchivo);
  if (leido.error) {
    process.stderr.write(`✖ No puedo leer "${rutaArchivo}": ${leido.error}\n`);
    return 1;
  }
  const problemas = Chispa.verificar(leido.codigo, opcionesDeModulos(rutaArchivo));
  if (problemas.length === 0) {
    process.stdout.write(`✓ ${rutaArchivo}: sin problemas\n`);
    return 0;
  }
  for (const p of problemas) process.stderr.write(`✖ ${rutaArchivo}: ${formatearProblema(p)}\n`);
  return 1;
}

/* Cuenta las llaves abiertas fuera de textos y comentarios (para el REPL). */
function llavesAbiertas(texto) {
  let prof = 0;
  let enTexto = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (enTexto) {
      if (c === '\\') i++;
      else if (c === '"') enTexto = false;
      continue;
    }
    if (c === '#') { while (i < texto.length && texto[i] !== '\n') i++; continue; }
    if (c === '"') { enTexto = true; continue; }
    if (c === '{') prof++;
    else if (c === '}') prof--;
  }
  return prof;
}

function repl() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: 'chispa› ' });
  const interp = new Chispa.Interprete(ioConsola(process.stdout), Object.assign({ limitePasos: 2500000, maxProfundidad: 1200 }, opcionesDeModulos(null)));
  let pendiente = '';
  process.stdout.write(`Chispa ${VERSION} — escribe "salir" o pulsa Ctrl+D para terminar.\n`);
  rl.prompt();
  rl.on('line', (linea) => {
    if (pendiente === '' && (linea.trim() === 'salir' || linea.trim() === 'salir()')) { rl.close(); return; }
    pendiente += (pendiente ? '\n' : '') + linea;
    if (llavesAbiertas(pendiente) > 0) {
      rl.setPrompt('   ... ');
      rl.prompt();
      return;
    }
    const codigo = pendiente;
    pendiente = '';
    if (codigo.trim() !== '') {
      try {
        interp.ejecutar(codigo);
      } catch (e) {
        process.stderr.write('✖ ' + Chispa.formatearError(e) + '\n');
      }
    }
    rl.setPrompt('chispa› ');
    rl.prompt();
  });
  rl.on('close', () => { process.stdout.write('\n'); });
}

function principal(argv) {
  const args = argv.slice(2);
  const orden = args[0];
  if (!orden || orden === 'ayuda' || orden === '--help' || orden === '-h') {
    process.stdout.write(AYUDA);
    return 0;
  }
  if (orden === 'version' || orden === '--version' || orden === '-v') {
    process.stdout.write(VERSION + '\n');
    return 0;
  }
  if (orden === 'ejecutar' || orden === 'correr' || orden === 'run') {
    const resto = args.slice(1);
    const sinVerificar = resto.includes('--sin-verificar');
    const archivos = resto.filter((x) => !x.startsWith('--'));
    if (archivos.length !== 1) {
      process.stderr.write('✖ Uso: chispa ejecutar <archivo.chispa>\n');
      return 2;
    }
    return ejecutarArchivo(archivos[0], { sinVerificar });
  }
  if (orden === 'verificar' || orden === 'check') {
    const archivos = args.slice(1).filter((x) => !x.startsWith('--'));
    if (archivos.length === 0) {
      process.stderr.write('✖ Uso: chispa verificar <archivo.chispa> [más archivos...]\n');
      return 2;
    }
    let estado = 0;
    for (const a of archivos) if (verificarArchivo(a) !== 0) estado = 1;
    return estado;
  }
  if (orden === 'repl') {
    repl();
    return null;
  }
  process.stderr.write(`✖ No conozco la orden "${orden}". Escribe "chispa ayuda".\n`);
  return 2;
}

if (require.main === module) {
  const estado = principal(process.argv);
  if (typeof estado === 'number' && estado !== 0) process.exitCode = estado;
}

module.exports = { principal, ioConsola };
