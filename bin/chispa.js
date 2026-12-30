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
  chispa formatea <archivo.chispa>     Imprime el programa con formato uniforme
  chispa nuevos <tipo> [carpeta]       Crea un proyecto (consola, dibujo o juego)
  chispa repl                          Consola interactiva
  chispa version                       Muestra la versión
  chispa ayuda                         Muestra esta ayuda

Opciones de "ejecutar":
  --sin-verificar    No hace la revisión estática antes de ejecutar

Opciones de "formatea":
  --en-sitio         Guarda el resultado en el mismo archivo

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
  const resultado = Chispa.revisar(leido.codigo, opcionesDeModulos(rutaArchivo));
  if (resultado.errores.length) {
    for (const p of resultado.errores) process.stderr.write(`✖ ${rutaArchivo}: ${formatearProblema(p)}\n`);
    return 1;
  }
  for (const a of resultado.avisos) {
    process.stdout.write(`⚠ ${rutaArchivo}: ${Chispa.formatearError(new Chispa.ErrorChispa(a.mensaje, a.linea))}\n`);
  }
  if (resultado.avisos.length) {
    process.stdout.write(`✓ ${rutaArchivo}: sin errores (${resultado.avisos.length} aviso${resultado.avisos.length === 1 ? '' : 's'})\n`);
  } else {
    process.stdout.write(`✓ ${rutaArchivo}: sin problemas\n`);
  }
  return 0;
}

function formatearArchivo(rutaArchivo, opciones) {
  const leido = leerArchivo(rutaArchivo);
  if (leido.error) {
    process.stderr.write(`✖ No puedo leer "${rutaArchivo}": ${leido.error}\n`);
    return 1;
  }
  let formateado;
  try {
    formateado = Chispa.formatear(leido.codigo);
  } catch (e) {
    process.stderr.write(`✖ ${rutaArchivo}: ${Chispa.formatearError(e)}\n`);
    return 1;
  }
  if (opciones.enSitio) {
    if (formateado !== leido.codigo) fs.writeFileSync(rutaArchivo, formateado, 'utf8');
    process.stdout.write(`✓ ${rutaArchivo}: ${formateado === leido.codigo ? 'ya estaba formateado' : 'formateado'}\n`);
  } else {
    process.stdout.write(formateado);
  }
  return 0;
}

const PLANTILLAS = {
  consola: `# Proyecto nuevo de Chispa (consola)\nhaz nombre = "mundo"\nmuestra("¡Hola, {nombre}!")\n\nfijo limite = 5\npara i en 0..limite {\n  muestra("vuelta", i + 1)\n}\n`,
  dibujo: `# Proyecto nuevo de Chispa (dibujo y animación)\nfondo("#05060f")\n\nanimar(funcion(t) {\n  fondo("rgba(5, 6, 15, 0.35)")\n  haz px = ancho / 2 + sen(t * 2) * 80\n  haz py = alto / 2 + cos(t * 2) * 40\n  brillo(px, py, 70, color(255, 179, 71, 0.35))\n  circulo(px, py, 18, color(255, 224, 138, 1))\n})\n`,
  juego: `# Proyecto nuevo de Chispa (juego o animación interactiva)\n# Añade tu lógica dentro de animar; recuerda que t son segundos.\nfondo("#04070f")\n\nanimar(funcion(t) {\n  fondo("#04070f")\n  haz centro_x = ancho / 2\n  haz centro_y = alto / 2\n  haz radio = 40 + sen(t * 3) * 10\n  aro(centro_x, centro_y, radio, color(124, 92, 255, 0.9), 3)\n  circulo(centro_x + cos(t) * 80, centro_y + sen(t) * 80, 10, color(255, 224, 138, 1))\n})\n`,
};

function crearProyecto(tipo, carpeta) {
  if (!tienePropia(PLANTILLAS, tipo)) {
    process.stderr.write(`✖ No conozco la plantilla "${tipo}". Usa: ${Object.keys(PLANTILLAS).join(', ')}.\n`);
    return 2;
  }
  const relativa = carpeta || tipo;
  const directorio = path.resolve(relativa);
  const archivo = path.join(directorio, 'principal.chispa');
  if (fs.existsSync(archivo)) {
    process.stderr.write(`✖ Ya existe "${archivo}"\n`);
    return 1;
  }
  fs.mkdirSync(directorio, { recursive: true });
  fs.writeFileSync(archivo, PLANTILLAS[tipo], 'utf8');
  const mostrado = path.relative(process.cwd(), archivo) || archivo;
  process.stdout.write(`✓ Creado ${mostrado}\n`);
  return 0;
}

function tienePropia(obj, clave) {
  return Object.prototype.hasOwnProperty.call(obj, clave);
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
      const conocidos = Array.from(interp.global.vars, ([nombre, ranura]) => ({ nombre, fijo: ranura.fijo }));
      const revision = Chispa.revisar(codigo, { conocidos });
      if (revision.errores.length) {
        for (const p of revision.errores) process.stderr.write('✖ ' + Chispa.formatearError(new Chispa.ErrorChispa(p.mensaje, p.linea)) + '\n');
      } else {
        for (const a of revision.avisos) process.stderr.write('⚠ ' + Chispa.formatearError(new Chispa.ErrorChispa(a.mensaje, a.linea)) + '\n');
        try {
          const valor = interp.ejecutar(codigo);
          if (valor !== null && valor !== undefined) process.stdout.write(Chispa.aTexto(valor) + '\n');
        } catch (e) {
          process.stderr.write('✖ ' + Chispa.formatearError(e) + '\n');
        }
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
  if (orden === 'formatea' || orden === 'format') {
    const resto = args.slice(1);
    const enSitio = resto.includes('--en-sitio');
    const desconocidas = resto.filter((x) => x.startsWith('--') && x !== '--en-sitio');
    const archivos = resto.filter((x) => !x.startsWith('--'));
    if (desconocidas.length || archivos.length === 0 || (!enSitio && archivos.length !== 1)) {
      process.stderr.write('✖ Uso: chispa formatea <archivo.chispa> [--en-sitio]\n');
      return 2;
    }
    let estado = 0;
    for (const a of archivos) if (formatearArchivo(a, { enSitio }) !== 0) estado = 1;
    return estado;
  }
  if (orden === 'nuevos' || orden === 'nuevo' || orden === 'new') {
    const resto = args.slice(1).filter((x) => !x.startsWith('--'));
    if (resto.length === 0 || resto.length > 2) {
      process.stderr.write('✖ Uso: chispa nuevos <consola|dibujo|juego> [carpeta]\n');
      return 2;
    }
    return crearProyecto(resto[0], resto[1]);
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
