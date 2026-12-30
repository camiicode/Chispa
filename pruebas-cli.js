/* Chispa ✦ — pruebas de integración de la CLI y de los ejemplos .chispa.
   Se ejecutan con: node pruebas-cli.js */
'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Chispa = require('./lang.js');

const RAIZ = __dirname;
const CLI = path.join(RAIZ, 'bin', 'chispa.js');
const PAQUETE = require('./package.json');

let fallos = 0;
let total = 0;

function correr(args, opciones) {
  return spawnSync(process.execPath, [CLI].concat(args), Object.assign({ cwd: RAIZ, encoding: 'utf8' }, opciones || {}));
}

function unir(r) {
  return 'estado=' + r.status + ' stdout=' + JSON.stringify(r.stdout) + ' stderr=' + JSON.stringify(r.stderr);
}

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

function igual(real, esperado, pista) {
  const a = JSON.stringify(real);
  const b = JSON.stringify(esperado);
  if (a !== b) throw new Error((pista ? pista + ': ' : '') + 'esperaba ' + b + ' y obtuve ' + a);
}

function incluye(texto, parte, pista) {
  if (!texto.includes(parte)) throw new Error((pista ? pista + ': ' : '') + 'esperaba que incluyera ' + JSON.stringify(parte) + ' en ' + JSON.stringify(texto));
}

function noIncluye(texto, parte) {
  if (texto.includes(parte)) throw new Error('no esperaba ' + JSON.stringify(parte) + ' en ' + JSON.stringify(texto));
}

function conTemporales(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chispa-'));
  try { fn(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

console.log('\nChispa ' + Chispa.VERSION + ' — pruebas de la CLI\n');

probar('la versión coincide con package.json y con --version', () => {
  igual(PAQUETE.version, Chispa.VERSION);
  const r = correr(['--version']);
  igual(r.status, 0, unir(r));
  igual(r.stdout.trim(), Chispa.VERSION);
});

probar('ayuda y orden desconocida', () => {
  const ayuda = correr(['ayuda']);
  igual(ayuda.status, 0, unir(ayuda));
  incluye(ayuda.stdout, 'chispa ejecutar');
  incluye(ayuda.stdout, 'chispa verificar');
  const sinArgs = correr([]);
  igual(sinArgs.status, 0, unir(sinArgs));
  incluye(sinArgs.stdout, 'Uso:');
  const mala = correr(['volar']);
  igual(mala.status, 2, unir(mala));
  incluye(mala.stderr, 'No conozco la orden "volar"');
});

probar('ejecuta un programa y muestra su salida', () => {
  const r = correr(['ejecutar', 'ejemplos/hola.chispa']);
  igual(r.status, 0, unir(r));
  igual(r.stdout.trim(), '¡Hola, mundo!');
});

probar('todos los ejemplos .chispa pasan la revisión y se ejecutan', () => {
  const dir = path.join(RAIZ, 'ejemplos');
  const archivos = fs.readdirSync(dir).filter((f) => f.endsWith('.chispa')).sort();
  if (archivos.length < 4) throw new Error('faltan ejemplos en ejemplos/');
  for (const nombre of archivos) {
    const rel = path.join('ejemplos', nombre);
    const v = correr(['verificar', rel]);
    igual(v.status, 0, nombre + ': ' + unir(v));
    incluye(v.stdout, 'sin problemas');
    const e = correr(['ejecutar', rel]);
    igual(e.status, 0, nombre + ': ' + unir(e));
  }
});

probar('verificar señala errores estáticos sin ejecutar', () => conTemporales((dir) => {
  const archivo = path.join(dir, 'malo.chispa');
  fs.writeFileSync(archivo, 'haz x = 1\nmuestra(z)\n', 'utf8');
  const r = correr(['verificar', archivo]);
  igual(r.status, 1, unir(r));
  incluye(r.stderr, 'línea 2');
  incluye(r.stderr, 'No existe la variable "z"');
  noIncluye(r.stdout, 'sin problemas');
}));

probar('ejecutar se detiene si la revisión encuentra errores (--sin-verificar lo evita)', () => conTemporales((dir) => {
  const archivo = path.join(dir, 'malo.chispa');
  fs.writeFileSync(archivo, 'muestra("antes")\nmuestra(z)\n', 'utf8');
  const r = correr(['ejecutar', archivo]);
  igual(r.status, 1, unir(r));
  incluye(r.stderr, 'No existe la variable "z"');
  noIncluye(r.stdout, 'antes');
  const forzado = correr(['ejecutar', '--sin-verificar', archivo]);
  igual(forzado.status, 1, unir(forzado));
  incluye(forzado.stdout, 'antes');
  incluye(forzado.stderr, 'línea 2');
}));

probar('informa errores en tiempo de ejecución con su línea', () => conTemporales((dir) => {
  const archivo = path.join(dir, 'division.chispa');
  fs.writeFileSync(archivo, 'haz a = 1\nhaz b = 0\nmuestra(a / b)\n', 'utf8');
  const r = correr(['ejecutar', archivo]);
  igual(r.status, 1, unir(r));
  incluye(r.stderr, 'línea 3');
  incluye(r.stderr, 'dividir entre cero');
}));

probar('archivos inexistentes y argumentos incorrectos', () => conTemporales((dir) => {
  const noExiste = path.join(dir, 'no-existe.chispa');
  const r = correr(['ejecutar', noExiste]);
  igual(r.status, 1, unir(r));
  incluye(r.stderr, 'No puedo leer');
  incluye(r.stderr, 'el archivo no existe');
  const v = correr(['verificar', noExiste]);
  igual(v.status, 1, unir(v));
  incluye(v.stderr, 'No puedo leer');
  const sinArchivo = correr(['ejecutar']);
  igual(sinArchivo.status, 2, unir(sinArchivo));
  incluye(sinArchivo.stderr, 'Uso: chispa ejecutar');
  const verificarSinArchivo = correr(['verificar']);
  igual(verificarSinArchivo.status, 2, unir(verificarSinArchivo));
  incluye(verificarSinArchivo.stderr, 'Uso: chispa verificar');
}));

probar('el REPL conserva las variables y admite bloques de varias líneas', () => {
  const r = correr(['repl'], { input: 'haz x = 2\nmuestra(x * 21)\nfuncion doble(n) {\ndevuelve n * 2\n}\nmuestra(doble(4))\nsalir\n' });
  igual(r.status, 0, unir(r));
  incluye(r.stdout, '42');
  incluye(r.stdout, '8');
  incluye(r.stdout, 'Chispa ' + Chispa.VERSION);
});

probar('el REPL informa errores y sigue funcionando', () => {
  const r = correr(['repl'], { input: 'muestra(zz)\nmuestra("sigo")\nsalir\n' });
  igual(r.status, 0, unir(r));
  incluye(r.stderr, 'No existe la variable "zz"');
  incluye(r.stdout, 'sigo');
});

probar('en la consola, animar pinta un cuadro y el dibujo no falla', () => conTemporales((dir) => {
  const archivo = path.join(dir, 'animado.chispa');
  fs.writeFileSync(archivo, 'animar(funcion(t) {\n  fondo("#000")\n  circulo(10, 20, 5, "#fff")\n  muestra("cuadro en t=" + t)\n})\n', 'utf8');
  const r = correr(['ejecutar', archivo]);
  igual(r.status, 0, unir(r));
  igual(r.stdout.trim(), 'cuadro en t=0');
}));

probar('los módulos se cargan desde archivos relativos al programa', () => conTemporales((dir) => {
  fs.mkdirSync(path.join(dir, 'lib'));
  fs.writeFileSync(path.join(dir, 'lib', 'mate.chispa'), 'fijo factor = 3\nfuncion doblar(n) { devuelve n * factor }\nexporta doblar, factor\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'lib', 'triple.chispa'), 'usar "mate.chispa"\nfuncion triple(n) { devuelve doblar(n) + factor }\nexporta triple\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'main.chispa'), 'usar "lib/mate.chispa"\nusar "lib/triple.chispa"\nmuestra(doblar(4), factor, triple(2))\n', 'utf8');
  const v = correr(['verificar', path.join(dir, 'main.chispa')]);
  igual(v.status, 0, unir(v));
  const r = correr(['ejecutar', path.join(dir, 'main.chispa')]);
  igual(r.status, 0, unir(r));
  igual(r.stdout.trim(), '12 3 9');
}));

probar('errores de módulos en la CLI', () => conTemporales((dir) => {
  fs.writeFileSync(path.join(dir, 'roto.chispa'), 'usar "no-existe.chispa"\n', 'utf8');
  const r = correr(['ejecutar', path.join(dir, 'roto.chispa')]);
  igual(r.status, 1, unir(r));
  incluye(r.stderr, 'No puedo cargar el módulo');
  incluye(r.stderr, 'no-existe.chispa');
  fs.writeFileSync(path.join(dir, 'a.chispa'), 'usar "b.chispa"\nexporta ax\nhaz ax = 1\n', 'utf8');
  fs.writeFileSync(path.join(dir, 'b.chispa'), 'usar "a.chispa"\nexporta bx\nhaz bx = 2\n', 'utf8');
  const ciclo = correr(['ejecutar', path.join(dir, 'a.chispa')]);
  igual(ciclo.status, 1, unir(ciclo));
  incluye(ciclo.stderr, 'Dependencia circular');
  fs.writeFileSync(path.join(dir, 'mal.chispa'), 'exporta nada_a\n', 'utf8');
  const v = correr(['verificar', path.join(dir, 'mal.chispa')]);
  igual(v.status, 1, unir(v));
}));

probar('formatea imprime el código y --en-sitio lo guarda', () => conTemporales((dir) => {
  const archivo = path.join(dir, 'feo.chispa');
  fs.writeFileSync(archivo, 'haz x=1\nsi x>0{\nmuestra( "hola" )\n}\n', 'utf8');
  const r = correr(['formatea', archivo]);
  igual(r.status, 0, unir(r));
  igual(r.stdout, 'haz x = 1\nsi x > 0 {\n  muestra("hola")\n}\n');
  igual(fs.readFileSync(archivo, 'utf8'), 'haz x=1\nsi x>0{\nmuestra( "hola" )\n}\n', 'sin --en-sitio no modifica');
  const guardado = correr(['formatea', '--en-sitio', archivo]);
  igual(guardado.status, 0, unir(guardado));
  incluye(guardado.stdout, 'formateado');
  igual(fs.readFileSync(archivo, 'utf8'), r.stdout);
  const otra = correr(['formatea', '--en-sitio', archivo]);
  igual(otra.status, 0, unir(otra));
  incluye(otra.stdout, 'ya estaba formateado');
  const malo = path.join(dir, 'malo.chispa');
  fs.writeFileSync(malo, 'haz x = \n', 'utf8');
  const error = correr(['formatea', malo]);
  igual(error.status, 1, unir(error));
  incluye(error.stderr, '✖');
  const uso = correr(['formatea']);
  igual(uso.status, 2, unir(uso));
  const opcion = correr(['formatea', '--raro', archivo]);
  igual(opcion.status, 2, unir(opcion));
}));

probar('nuevos crea proyectos mínimos que pasan la revisión', () => conTemporales((dir) => {
  for (const tipo of ['consola', 'dibujo', 'juego']) {
    const destino = path.join(dir, tipo);
    const r = correr(['nuevos', tipo, destino]);
    igual(r.status, 0, unir(r));
    incluye(r.stdout, 'Creado');
    const archivo = path.join(destino, 'principal.chispa');
    if (!fs.existsSync(archivo)) throw new Error('falta principal.chispa para ' + tipo);
    const v = correr(['verificar', archivo]);
    igual(v.status, 0, unir(v));
    incluye(v.stdout, 'sin problemas');
    const e = correr(['ejecutar', archivo]);
    igual(e.status, 0, unir(e));
  }
  const repetido = correr(['nuevos', 'consola', path.join(dir, 'consola')]);
  igual(repetido.status, 1, unir(repetido));
  incluye(repetido.stderr, 'Ya existe');
  const malo = correr(['nuevos', 'volar']);
  igual(malo.status, 2, unir(malo));
  incluye(malo.stderr, 'No conozco la plantilla');
  const uso = correr(['nuevos']);
  igual(uso.status, 2, unir(uso));
  incluye(uso.stderr, 'Uso: chispa nuevos');
}));

probar('verificar muestra avisos sin fallar', () => conTemporales((dir) => {
  const archivo = path.join(dir, 'aviso.chispa');
  fs.writeFileSync(archivo, 'haz sin_usar = 1\nmuestra("hola")\n', 'utf8');
  const r = correr(['verificar', archivo]);
  igual(r.status, 0, unir(r));
  incluye(r.stdout, '⚠');
  incluye(r.stdout, 'La variable "sin_usar" no se usa');
  incluye(r.stdout, 'sin errores (1 aviso)');
  const ejecutar = correr(['ejecutar', archivo]);
  igual(ejecutar.status, 0, unir(ejecutar));
  igual(ejecutar.stdout.trim(), 'hola');
}));

probar('el REPL muestra expresiones y verifica contra el estado actual', () => {
  const r = correr(['repl'], { input: '2 + 2\nhaz x = 10\nx + 5\nfijo k = 1\nk = 2\nmuestra(k)\nmuestra(zz)\nsalir\n' });
  igual(r.status, 0, unir(r));
  incluye(r.stdout, '4\n');
  incluye(r.stdout, '15\n');
  incluye(r.stdout, '1\n');
  incluye(r.stderr, '"k" es fijo y no se puede cambiar');
  incluye(r.stderr, 'No existe la variable "zz"');
  noIncluye(r.stdout, 'k = 2');
});

console.log('\n' + (total - fallos) + '/' + total + ' pruebas pasaron\n');
if (fallos > 0) process.exitCode = 1;
