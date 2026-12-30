/* Chispa ✦ — pruebas del núcleo. Se ejecutan con: node chispa/pruebas.js */
'use strict';

const Chispa = require('./lang.js');
require('./app/ejemplos.js');

let fallos = 0;
let total = 0;

function ioPrueba() {
  const io = {
    salida: [],
    dibujos: [],
    animacion: null,
    ancho: () => 800,
    alto: () => 600,
    imprimir: (t) => io.salida.push(t),
    fondo: (...a) => io.dibujos.push(['fondo', ...a]),
    rect: (...a) => io.dibujos.push(['rect', ...a]),
    circulo: (...a) => io.dibujos.push(['circulo', ...a]),
    aro: (...a) => io.dibujos.push(['aro', ...a]),
    linea: (...a) => io.dibujos.push(['linea', ...a]),
    camino: (...a) => io.dibujos.push(['camino', ...a]),
    poligono: (...a) => io.dibujos.push(['poligono', ...a]),
    brillo: (...a) => io.dibujos.push(['brillo', ...a]),
    texto: (...a) => io.dibujos.push(['texto', ...a]),
    animar(fn) { io.animacion = fn; },
    detener() { io.animacion = null; },
  };
  return io;
}

function ejecutar(codigo) {
  const io = ioPrueba();
  const interp = new Chispa.Interprete(io, { limitePasos: 300000 });
  interp.ejecutar(codigo);
  return { io, interp };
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

function deberiaFallar(codigo, fragmento, lineaEsperada) {
  let fallo = null;
  try {
    ejecutar(codigo);
  } catch (e) {
    fallo = e;
  }
  if (!fallo) throw new Error('esperaba un error y no ocurrió');
  if (!(fallo instanceof Chispa.ErrorChispa)) throw new Error('error inesperado: ' + fallo.stack);
  if (fragmento && !fallo.message.includes(fragmento)) throw new Error('mensaje inesperado: ' + fallo.message);
  if (lineaEsperada !== undefined && fallo.linea !== lineaEsperada) throw new Error('línea ' + fallo.linea + ', esperaba ' + lineaEsperada);
}

function deberiaFallarCon(codigo, opciones, fragmento, lineaEsperada) {
  let fallo = null;
  try {
    const io = ioPrueba();
    const interp = new Chispa.Interprete(io, Object.assign({ limitePasos: 300000 }, opciones || {}));
    interp.ejecutar(codigo);
  } catch (e) {
    fallo = e;
  }
  if (!fallo) throw new Error('esperaba un error y no ocurrió');
  if (!(fallo instanceof Chispa.ErrorChispa)) throw new Error('error inesperado: ' + fallo.stack);
  if (fragmento && !fallo.message.includes(fragmento)) throw new Error('mensaje inesperado: ' + fallo.message);
  if (lineaEsperada !== undefined && fallo.linea !== lineaEsperada) throw new Error('línea ' + fallo.linea + ', esperaba ' + lineaEsperada);
}

console.log('\nChispa ' + Chispa.VERSION + ' — pruebas\n');

probar('aritmética, precedencia y números', () => {
  const { io } = ejecutar('muestra(2 + 3 * 4, (2 + 3) * 4, 2 ** 10, -2 ** 2, 7 % 3, 10 / 4, 0.1 + 0.2, 2 ** -1)');
  igual(io.salida, ['14 20 1024 -4 1 2.5 0.3 0.5']);
});

probar('textos, escapes e interpolación', () => {
  const { io } = ejecutar([
    'haz nombre = "mundo"',
    'muestra("hola {nombre}! {2 + 3}")',
    'muestra("{1}{2}")',
    'muestra("llave \\{ y }")',
    'haz n = 7',
    'muestra("n al cuadrado = {n * n}, tipo {tipo(n)}")',
  ].join('\n'));
  igual(io.salida, ['hola mundo! 5', '12', 'llave { y }', 'n al cuadrado = 49, tipo número']);
});

probar('comparaciones, lógica y cortocircuito', () => {
  const { io } = ejecutar([
    'muestra(1 < 2, 2 <= 2, 3 > 4, "a" < "b", 1 == 1.0, 1 != 2)',
    'muestra(verdad y mentira, verdad o mentira, no verdad)',
    'muestra(mentira y 1 / 0 == 0)',
    'muestra(verdad o 1 / 0 == 0)',
    'muestra(0 o "" o vacio)',
  ].join('\n').replace(' o vacio', ''));
  igual(io.salida.slice(0, 4), ['verdad verdad mentira verdad verdad verdad', 'mentira verdad mentira', 'mentira', 'verdad']);
});

probar('si / sino si / sino y el si del final', () => {
  const { io } = ejecutar([
    'funcion clase(n) {',
    '  si n < 0 { devuelve "negativo" } sino si n == 0 { devuelve "cero" } sino { devuelve "positivo" }',
    '}',
    'muestra(clase(-3), clase(0), clase(9))',
    'para i en 0..8 {',
    '  muestra(i) si i % 2 == 0',
    '}',
  ].join('\n'));
  igual(io.salida, ['negativo cero positivo', '0', '2', '4', '6']);
});

probar('mientras, repite, para, rompe y sigue', () => {
  const { io } = ejecutar([
    'haz x = 0',
    'mientras verdad {',
    '  x += 1',
    '  si x == 3 { sigue }',
    '  si x == 6 { rompe }',
    '  muestra(x)',
    '}',
    'repite 3 veces como i { muestra("r" + i) }',
    'repite 2 veces { muestra("sin nombre") }',
    'haz acc = []',
    'para i en 0..10 {',
    '  si i % 3 != 0 { sigue }',
    '  si i > 6 { rompe }',
    '  agrega(acc, i)',
    '}',
    'muestra(acc)',
  ].join('\n'));
  igual(io.salida, ['1', '2', '4', '5', 'r0', 'r1', 'r2', 'sin nombre', 'sin nombre', '[0, 3, 6]']);
});

probar('un "si" al inicio de línea no se confunde con el "si" al final', () => {
  const { io } = ejecutar([
    'haz t = 10',
    'fondo("#05060f")',
    'si t > 5 {',
    '  muestra("grande")',
    '}',
    'muestra("filtrado") si t > 5',
    'muestra("no sale") si t < 5',
    'fondo("#000")',
    'si t < 5 { muestra("pequeño") } sino { muestra("otra vez grande") }',
  ].join('\n'));
  igual(io.salida, ['grande', 'filtrado', 'otra vez grande']);
  deberiaFallar('fondo("#000") si verdad {', 'No entiendo', 1);
});

probar('funciones, recursión y argumentos', () => {
  const { io } = ejecutar([
    'funcion fib(n) {',
    '  si n < 2 { devuelve n }',
    '  devuelve fib(n - 1) + fib(n - 2)',
    '}',
    'muestra(fib(10))',
    'funcion nadaUtil() { devuelve }',
    'muestra(nadaUtil())',
    'muestra(fib)',
  ].join('\n'));
  igual(io.salida, ['55', 'nada', '<función fib>']);
});

probar('clausuras y funciones anónimas', () => {
  const { io } = ejecutar([
    'funcion contador() {',
    '  haz n = 0',
    '  devuelve funcion() {',
    '    n += 1',
    '    devuelve n',
    '  }',
    '}',
    'haz c = contador()',
    'haz d = contador()',
    'muestra(c(), c(), c(), d())',
    'haz dobles = mapea([1, 2, 3], funcion(x) { devuelve x * 2 })',
    'muestra(dobles)',
    'muestra(filtra(rango(0, 10), funcion(x) { devuelve x % 2 == 1 }))',
    'muestra(acumula([1, 2, 3, 4], funcion(a, b) { devuelve a + b }, 0))',
    'haz fs = []',
    'para i en 0..3 { agrega(fs, funcion() { devuelve i }) }',
    'muestra(fs[0](), fs[1](), fs[2]())',
  ].join('\n'));
  igual(io.salida, ['1 2 3 1', '[2, 4, 6]', '[1, 3, 5, 7, 9]', '10', '0 1 2']);
});

probar('listas: índices, asignación y utilidades', () => {
  const { io } = ejecutar([
    'haz l = [10, 20, 30]',
    'muestra(l[0], l[-1], largo(l))',
    'l[1] = 99',
    'l[0] += 5',
    'agrega(l, 40)',
    'muestra(l, quita(l), l)',
    'muestra([1, [2, 3]] == [1, [2, 3]], [1, 2] == [1, 3], "ab" == "ab")',
    'muestra(suma(l), une(l, " · "), ordena([3, 1, 2]))',
    'muestra(divide("a,b,c", ","), letras("hola"), mayus("x"), recorta("  hola  "))',
    'muestra([1, 2] + [3], "hola" + 5, 5 + "hola")',
    'haz s = "hola"',
    'muestra(largo(s), s[1], s[-1])',
  ].join('\n'));
  igual(io.salida, [
    '10 30 3',
    '[15, 99, 30] 40 [15, 99, 30]',
    'verdad mentira verdad',
    '144 15 · 99 · 30 [1, 2, 3]',
    '["a", "b", "c"] ["h", "o", "l", "a"] X hola',
    '[1, 2, 3] hola5 5hola',
    '4 o a',
  ]);
});

probar('matemáticas y constantes', () => {
  const { io } = ejecutar([
    'muestra(raiz(9), abs(-4), piso(2.7), techo(2.1), redondea(2.5), min(3, 8), max(3, 8))',
    'muestra(piso(sen(pi / 2)), redondea(cos(0)), piso(tan(0)), redondea(tau * 100) / 100)',
    'muestra(limita(15, 0, 10), piso(aleatorio(5, 6)))',
    'muestra(tipo(1), tipo("a"), tipo(verdad), tipo([1]), tipo(nada), cadena(42), ancho, alto)',
  ].join('\n'));
  igual(io.salida, [
    '3 4 2 3 3 3 8',
    '1 1 0 6.28',
    '10 5',
    'número texto booleano lista nada 42 800 600',
  ]);
});

probar('dibujo: llamadas al lienzo', () => {
  const { io } = ejecutar([
    'fondo("#000")',
    'rect(1, 2, 3, 4, "red")',
    'circulo(5, 6, 7, "blue")',
    'aro(5, 6, 7, "blue")',
    'linea(0, 0, 9, 9, "#fff")',
    'poligono([[0, 0], [10, 0], [5, 8]], "verde")',
    'camino([[0, 0], [10, 10]], "azul", 3)',
    'brillo(50, 50, 20, "amarillo")',
    'texto("hola", 5, 20, 16, "#fff")',
    'muestra(color(255, 128, 0, 0.5), color(300, -4, 10))',
  ].join('\n'));
  igual(io.dibujos[0], ['fondo', '#000']);
  igual(io.dibujos[3], ['aro', 5, 6, 7, 'blue', 2]);
  igual(io.dibujos[4], ['linea', 0, 0, 9, 9, '#fff', 1]);
  igual(io.dibujos[6], ['camino', [[0, 0], [10, 10]], 'azul', 3]);
  igual(io.dibujos[8], ['texto', 'hola', 5, 20, 16, '#fff']);
  igual(io.salida, ['rgba(255, 128, 0, 0.5) rgba(255, 0, 10, 1)']);
});

probar('animar y detener', () => {
  const { io, interp } = ejecutar([
    'haz fotogramas = 0',
    'animar(funcion(t) {',
    '  fondo("#000")',
    '  circulo(t * 10, 20, 5, "#fff")',
    '  fotogramas += 1',
    '})',
  ].join('\n'));
  if (!io.animacion || !(io.animacion instanceof Chispa.Funcion)) throw new Error('animar no registró la función');
  interp.llamar(io.animacion, [1], 0);
  interp.llamar(io.animacion, [2], 0);
  igual(io.dibujos.length, 4);
  igual(io.dibujos[3], ['circulo', 20, 20, 5, '#fff']);
  ejecutar('animar(funcion(t) { }) detener()');
});

probar('errores con línea correcta', () => {
  deberiaFallar('haz x = 1\nmuestra(zz)', 'No existe la variable "zz"', 2);
  deberiaFallar('fijo k = 2\nk = 3', 'fijo', 2);
  deberiaFallar('haz a = 1\nhaz b = 0\nmuestra(a / b)', 'dividir entre cero', 3);
  deberiaFallar('haz l = [1, 2]\nmuestra(l[5])', 'fuera de rango', 2);
  deberiaFallar('haz l = [1]\nl[0.5] = 2', 'número entero', 2);
  deberiaFallar('funcion f(a) { devuelve a }\nf(1, 2)', 'espera 1 argumento y recibió 2', 2);
  deberiaFallar('haz x = 5\nx()', 'no es una función', 2);
  deberiaFallar('si verdad {\n  haz x = 1\n}\nmuestra(x)', 'No existe la variable "x"', 4);
  deberiaFallar('rompe', 'dentro de un bucle', 1);
  deberiaFallar('funcion f() { rompe }\nmientras verdad {\n  f()\n}', 'dentro de un bucle', 1);
  deberiaFallar('haz x = ', 'No entiendo', 1);
  deberiaFallar('si verdad { muestra(1) ', 'Falta cerrar', 1);
  deberiaFallar('muestra("hola {1 + }")', 'Dentro de {…}', 1);
  deberiaFallar('muestra(1, 2) +', 'No entiendo', 1);
  deberiaFallar('mientras verdad { }', 'demasiados pasos', 1);
  deberiaFallar('funcion f() { devuelve f() }\nf()', 'Demasiada recursión', 1);
  deberiaFallar('circulo(10, 10, -5, "#fff")', 'radio no puede ser negativo', 1);
  deberiaFallar('circulo(10, 10, 5)', 'espera 4 argumentos y recibió 3', 1);
  deberiaFallar('haz x = 1 + "a" - 2', 'necesita dos números', 1);
  deberiaFallar('haz a = 1\na(2)', 'no es una función', 2);
});

probar('los ejemplos se ejecutan sin errores', () => {
  const lista = globalThis.EJEMPLOS;
  if (!Array.isArray(lista) || lista.length < 4) throw new Error('faltan ejemplos');
  for (const ej of lista) {
    const io = ioPrueba();
    const interp = new Chispa.Interprete(io, { limitePasos: 2000000 });
    try {
      const problemas = Chispa.verificar(ej.codigo);
      if (problemas.length) throw new Error('la revisión encontró: ' + Chispa.formatearError(new Chispa.ErrorChispa(problemas[0].mensaje, problemas[0].linea)));
      interp.ejecutar(ej.codigo);
      if (io.animacion) {
        for (const t of [0, 0.016, 1.3, 5.2]) {
          interp.pasos = 0;
          interp.llamar(io.animacion, [t], 0);
        }
        if (io.dibujos.length === 0) throw new Error('la animación no dibujó nada');
      } else if (!ej.consola && io.dibujos.length === 0) {
        throw new Error('el ejemplo no dibujó nada');
      }
    } catch (e) {
      throw new Error('en el ejemplo "' + ej.nombre + '": ' + Chispa.formatearError(e));
    }
  }
});

probar('error dentro de animación informa su línea', () => {
  const { io, interp } = ejecutar('animar(funcion(t) {\n  haz x = 1\n  muestra(zz)\n})');
  let fallo = null;
  try {
    interp.pasos = 0;
    interp.llamar(io.animacion, [0], 0);
  } catch (e) { fallo = e; }
  igual(Chispa.formatearError(fallo), 'línea 3: No existe la variable "zz"');
});

probar('textos: contiene, busca, reemplaza, trozo e invierte', () => {
  const { io } = ejecutar([
    'haz s = "hola mundo hola"',
    'muestra(contiene(s, "mundo"), contiene(s, "Mundo"), busca(s, "hola"), busca(s, "mundo"), busca(s, "x"))',
    'muestra(reemplaza(s, "hola", "adiós"), "|", reemplaza(s, "zz", "!"))',
    'muestra(trozo(s, 0, 4), trozo(s, -4), trozo(s, -100, 2), largo(trozo(s, 5, 2)), largo(trozo(s, 100)))',
    'muestra(invierte("hola"), invierte(s), s)',
    'haz t = "niño"',
    'muestra(trozo(t, 1, 3), busca(t, "ñ"), contiene(t, "ñ"), busca(t, ""))',
  ].join('\n'));
  igual(io.salida, [
    'verdad mentira 0 5 -1',
    'adiós mundo adiós | hola mundo hola',
    'hola hola ho 0 0',
    'aloh aloh odnum aloh hola mundo hola',
    'iñ 2 verdad 0',
  ]);
});

probar('listas: inserta, borra, invierte, trozo, contiene, busca y ordena con comparador', () => {
  const { io } = ejecutar([
    'haz l = [1, 2, 3]',
    'inserta(l, 0, 0)',
    'inserta(l, 4, 9)',
    'muestra(l)',
    'muestra(borra(l, 0), borra(l, -1), l)',
    'muestra(invierte(l), l, trozo(l, 1), trozo(l, -2), trozo(l, 0, 99))',
    'muestra(contiene(l, 2), contiene(l, 7), busca(l, 3), busca(l, 7))',
    'muestra(contiene([[1, 2]], [1, 2]), busca([[1, 2]], [1, 2]))',
    'haz p = [["a", 2], ["b", 1], ["c", 2]]',
    'haz q = ordena(p, funcion(a, b) { devuelve a[1] - b[1] })',
    'muestra(q, p)',
    'muestra(ordena([1, 5, 3], funcion(a, b) { devuelve b - a }), ordena(["b", "a", "c"]))',
  ].join('\n'));
  igual(io.salida, [
    '[0, 1, 2, 3, 9]',
    '0 9 [1, 2, 3]',
    '[3, 2, 1] [1, 2, 3] [2, 3] [2, 3] [1, 2, 3]',
    'verdad mentira 2 -1',
    'verdad 0',
    '[["b", 1], ["a", 2], ["c", 2]] [["a", 2], ["b", 1], ["c", 2]]',
    '[5, 3, 1] ["a", "b", "c"]',
  ]);
});

probar('errores de la biblioteca ampliada', () => {
  deberiaFallar('reemplaza("abc", "", "x")', 'no esté vacío', 1);
  deberiaFallar('haz x = 1\ntrozo("abc", 1.5)', 'número entero', 2);
  deberiaFallar('trozo("abc", "1")', 'número entero', 1);
  deberiaFallar('trozo(5, 0)', 'espera un texto o una lista', 1);
  deberiaFallar('inserta([1], 5, 2)', 'fuera de rango', 1);
  deberiaFallar('inserta([1], -1, 2)', 'fuera de rango', 1);
  deberiaFallar('borra([1, 2], 9)', 'fuera de rango', 1);
  deberiaFallar('invierte(5)', 'espera un texto o una lista', 1);
  deberiaFallar('contiene(5, 1)', 'espera un texto, una lista o un diccionario', 1);
  deberiaFallar('contiene("abc", 1)', 'debe ser un texto', 1);
  deberiaFallar('quita([1, 2], 0)', 'solo recibe 1 argumento', 1);
  deberiaFallar('ordena([1, 2], funcion(a, b) { devuelve "x" })', 'debe devolver un número', 1);
  deberiaFallar('ordena([1, "a"])', 'sin mezclar', 1);
});

probar('diccionarios: crear, leer, escribir y utilidades', () => {
  const { io } = ejecutar([
    'haz d = diccionario()',
    'd["nombre"] = "Ana"',
    'd["edad"] = 30',
    'd["edad"] += 2',
    'muestra(d["nombre"], d["edad"], largo(d), tipo(d))',
    'muestra(contiene(d, "edad"), contiene(d, "otro"), claves(d), valores(d))',
    'haz e = diccionario()',
    'e["b"] = 2',
    'e["a"] = [1, 2]',
    'haz f = diccionario()',
    'f["a"] = [1, 2]',
    'f["b"] = 2',
    'muestra(e, e == f, e == d)',
    'muestra(quita(e, "b"), largo(e), claves(e))',
    'd["hijos"] = [["Luis", 4]]',
    'muestra(d["hijos"][0][1], contiene(d["hijos"], ["Luis", 4]))',
    'd["x"] = 1',
    'quita(d, "x")',
    'muestra(contiene(d, "x"), d)',
  ].join('\n'));
  igual(io.salida, [
    'Ana 32 2 diccionario',
    'verdad mentira ["nombre", "edad"] ["Ana", 32]',
    '{"b": 2, "a": [1, 2]} verdad mentira',
    '2 1 ["a"]',
    '4 verdad',
    'mentira {"nombre": "Ana", "edad": 32, "hijos": [["Luis", 4]]}',
  ]);
});

probar('errores de diccionarios', () => {
  deberiaFallar('haz d = diccionario()\nmuestra(d["x"])', 'no tiene la clave "x"', 2);
  deberiaFallar('haz d = diccionario()\nd["x"] = 1\nmuestra(d[1])', 'deben ser texto', 3);
  deberiaFallar('haz d = diccionario()\nd[2] = 1', 'deben ser texto', 2);
  deberiaFallar('haz d = diccionario()\nd["x"] += 1', 'no tiene la clave "x"', 2);
  deberiaFallar('haz d = diccionario()\nquita(d, "x")', 'no tiene la clave "x"', 2);
  deberiaFallar('quita(diccionario())', 'necesita la clave', 1);
  deberiaFallar('claves([1])', 'debe ser un diccionario', 1);
  deberiaFallar('valores(1)', 'debe ser un diccionario', 1);
  deberiaFallar('diccionario(1)', 'espera 0 argumentos y recibió 1', 1);
  deberiaFallar('haz d = diccionario()\nmuestra(d + d)', 'No puedo sumar diccionario', 2);
});

probar('para ... en: recorre listas, textos y diccionarios', () => {
  const { io } = ejecutar([
    'haz total = 0',
    'para x en [10, 20, 30] { total += x }',
    'muestra(total)',
    'haz letrasMayus = []',
    'para letra en "hola" { agrega(letrasMayus, mayus(letra)) }',
    'muestra(une(letrasMayus, ""))',
    'haz d = diccionario()',
    'd["a"] = 1',
    'd["b"] = 2',
    'haz salida = []',
    'para k en d { agrega(salida, k + "=" + d[k]) }',
    'muestra(une(salida, ","))',
    'haz base = [1, 2, 3]',
    'para n en base { agrega(base, n * 10) }',
    'muestra(base)',
    'haz fs = []',
    'para c en ["a", "b"] { agrega(fs, funcion() { devuelve c }) }',
    'muestra(fs[0](), fs[1]())',
    'para x en 0..3 { si x == 1 { sigue } muestra(x) }',
    'haz r = []',
    'para x en [1, 2, 3, 4] { si x == 3 { rompe } agrega(r, x) }',
    'muestra(r)',
    'haz anidado = []',
    'para n en 0..2 { para m en n..n+2 { agrega(anidado, m) } }',
    'muestra(anidado)',
  ].join('\n'));
  igual(io.salida, ['60', 'HOLA', 'a=1,b=2', '[1, 2, 3, 10, 20, 30]', 'a b', '0', '2', '[1, 2]', '[0, 1, 1, 2]']);
});

probar('errores de para ... en', () => {
  deberiaFallar('para x en 5 { }', '"para ... en" espera', 1);
  deberiaFallar('haz d = diccionario()\nd["k"] = 1\npara x en d { x = 2 }', 'es fijo', 3);
  deberiaFallar('para x en 0..3 { haz x = 1 }', 'es fijo', 1);
  deberiaFallar('para x en [1, 2] { rompe }\nmuestra(x)', 'No existe la variable "x"', 2);
});

probar('intentar, atrapa y error()', () => {
  const { io } = ejecutar([
    'intentar {',
    '  haz x = 1 / 0',
    '} atrapa e {',
    '  muestra("atrapé:", e["mensaje"], e["linea"] == 2)',
    '}',
    'haz r = 0',
    'intentar { r = 10 } atrapa { r = -1 }',
    'muestra(r)',
    'funcion dividir(a, b) {',
    '  si b == 0 { error("no puedo dividir entre cero") }',
    '  devuelve a / b',
    '}',
    'muestra(dividir(10, 2))',
    'intentar { dividir(1, 0) } atrapa e { muestra(e["mensaje"], tipo(e)) }',
    'funcion f() {',
    '  intentar { devuelve 7 } atrapa e { devuelve 0 }',
    '}',
    'muestra(f())',
    'haz n = 0',
    'para i en 0..5 {',
    '  intentar { si i == 2 { rompe } n += 1 } atrapa e { n += 100 }',
    '}',
    'muestra(n)',
    'intentar {',
    '  intentar { error("interior") } atrapa e { error("exterior: " + e["mensaje"]) }',
    '} atrapa e {',
    '  muestra(e["mensaje"])',
    '}',
  ].join('\n'));
  igual(io.salida, [
    'atrapé: No puedo dividir entre cero verdad',
    '10',
    '5',
    'no puedo dividir entre cero diccionario',
    '7',
    '2',
    'exterior: interior',
  ]);
});

probar('errores de intentar / atrapa / error()', () => {
  deberiaFallar('error("boom")', 'boom', 1);
  deberiaFallar('error()', 'espera 1 argumento y recibió 0', 1);
  deberiaFallar('error(5)', 'debe ser un texto', 1);
  deberiaFallar('intentar { error("x") } atrapa e { e = 1 }', 'es fijo', 1);
  deberiaFallar('intentar { error("x") }', 'va "atrapa"', 1);
  deberiaFallar('intentar { haz a = 1 } atrapa e { }\nmuestra(a)', 'No existe la variable "a"', 2);
});

probar('las funciones declaradas se conocen en todo el bloque', () => {
  const { io } = ejecutar([
    'muestra(par(10), impar(7))',
    'muestra(siguiente())',
    'funcion par(n) {',
    '  si n == 0 { devuelve verdad }',
    '  devuelve impar(n - 1)',
    '}',
    'funcion impar(n) {',
    '  si n == 0 { devuelve mentira }',
    '  devuelve par(n - 1)',
    '}',
    'funcion siguiente() { devuelve 42 }',
  ].join('\n'));
  igual(io.salida, ['verdad verdad', '42']);
  const dentro = ejecutar('funcion exterior() {\n  devuelve interior()\n  funcion interior() { devuelve "dentro" }\n}\nmuestra(exterior())');
  igual(dentro.io.salida, ['dentro']);
});

probar('errores de funciones declaradas', () => {
  deberiaFallar('funcion f() { devuelve 1 }\nfuncion f() { devuelve 2 }', 'es fijo', 2);
  deberiaFallar('haz f = 1\nfuncion f() { devuelve 2 }', 'es fijo', 1);
  deberiaFallar('haz f = 1\nf = 2\nfuncion f() { devuelve 2 }', 'es fijo', 1);
});

probar('texto exige sus cinco argumentos', () => {
  deberiaFallar('texto("hola", 5, 20, "#fff")', 'espera 5 argumentos y recibió 4', 1);
  deberiaFallar('texto("hola", 5, 20, 0, "#fff")', 'mayor que cero', 1);
  deberiaFallar('texto("hola", 5, 20, 16)', 'espera 5 argumentos y recibió 4', 1);
  const { io } = ejecutar('texto("hola", 5, 20, 16, "#fff")');
  igual(io.dibujos[0], ['texto', 'hola', 5, 20, 16, '#fff']);
});

probar('números: notación científica', () => {
  const { io } = ejecutar('muestra(1e3, 2.5e-2, 1E2, 3e0, 1.5e+2, -2e3)');
  igual(io.salida, ['1000 0.025 100 3 150 -2000']);
});

probar('verificador estático: detecta errores sin ejecutar', () => {
  const lineas = (codigo) => Chispa.verificar(codigo).map((p) => p.linea + ':' + p.mensaje);
  igual(lineas('muestra(zz)'), ['1:No existe la variable "zz"']);
  igual(lineas('haz x = 1\nx = 2\nmuestra(x)'), []);
  igual(lineas('x = 2'), ['1:No existe la variable "x". Créala primero con "haz x = …"']);
  igual(lineas('fijo k = 1\nk = 2'), ['2:"k" es fijo y no se puede cambiar']);
  igual(lineas('fijo k = 1\nhaz k = 2'), ['2:"k" es fijo: no lo puedo definir otra vez']);
  igual(lineas('haz k = 1\nfijo k = 2\nk = 3'), ['3:"k" es fijo y no se puede cambiar']);
  igual(lineas('haz pi = 3'), ['1:"pi" es fijo: no lo puedo definir otra vez']);
  igual(lineas('muestra = 3'), ['1:"muestra" es fijo y no se puede cambiar']);
  igual(lineas('devuelve 1'), ['1:"devuelve" solo funciona dentro de una función']);
  igual(lineas('rompe'), ['1:"rompe" solo funciona dentro de un bucle']);
  igual(lineas('sigue'), ['1:"sigue" solo funciona dentro de un bucle']);
  igual(lineas('para i en 0..3 { sigue }'), []);
  igual(lineas('para i en 0..3 {\n  funcion f() { rompe }\n}'), ['2:"rompe" solo funciona dentro de un bucle']);
  igual(lineas('funcion f(a, a) { devuelve a }'), ['1:El parámetro "a" está repetido']);
  igual(lineas('funcion f() { devuelve g() }\nfuncion g() { devuelve 1 }\nmuestra(f())'), []);
  igual(lineas('si verdad {\n  haz w = 1\n}\nmuestra(w)'), ['4:No existe la variable "w"']);
  igual(lineas('haz x = 1\nsi verdad {\n  haz x = 2\n  x = 3\n}'), []);
  igual(lineas('intentar { error("x") } atrapa e { e = 1 }'), ['1:"e" es fijo y no se puede cambiar']);
  igual(lineas('haz d = diccionario()\nd["a"] = 1\npara k en d { muestra(k) }'), []);
  igual(lineas('haz a = 1\na(2)'), []);
  igual(lineas('muestra(raiz(4), pi, ancho, tau, alto)'), []);
  igual(lineas('muestra(f())\nfuncion f() { devuelve 1 }'), []);
  igual(lineas('funcion f() { devuelve 1 }\nfuncion f() { devuelve 2 }'), ['2:"f" es fijo: no lo puedo definir otra vez']);
  igual(lineas('haz f = 1\nfuncion f() { devuelve 2 }'), ['1:"f" es fijo: no lo puedo definir otra vez']);
  igual(lineas('error("x")'), []);
  igual(lineas('funcion f() {\n  haz z = 1\n}\nmuestra(z)'), ['4:No existe la variable "z"']);
  igual(lineas('haz l = [1, 2]\nl[0] += 1\nl[9] = 1'), []);
  const sintaxis = Chispa.verificar('haz x = ');
  igual(sintaxis.length, 1);
  igual(sintaxis[0].linea, 1);
  if (!sintaxis[0].mensaje.includes('No entiendo')) throw new Error('mensaje de sintaxis inesperado: ' + sintaxis[0].mensaje);
});

probar('las listas públicas del lenguaje coinciden con el intérprete', () => {
  const interp = new Chispa.Interprete(ioPrueba());
  const nativas = [];
  const fijas = [];
  for (const [nombre, ranura] of interp.global.vars) {
    if (ranura.valor && ranura.valor.nativo) nativas.push(nombre);
    else if (nombre !== 'ancho' && nombre !== 'alto') fijas.push(nombre);
  }
  igual(nativas.sort(), Chispa.NATIVAS.slice().sort());
  igual(fijas.sort(), ['pi', 'tau']);
  igual(Chispa.CONSTANTES.slice().sort(), ['alto', 'ancho', 'pi', 'tau']);
  if (!Chispa.PALABRAS_CLAVE.includes('intentar') || !Chispa.PALABRAS_CLAVE.includes('atrapa')) throw new Error('faltan palabras clave nuevas');
  igual(Chispa.LITERALES, ['verdad', 'mentira', 'nada']);
});

probar('rangos con paso: a..b..paso', () => {
  const { io } = ejecutar([
    'haz r = []',
    'para i en 0..10..3 { agrega(r, i) }',
    'muestra(r)',
    'haz s = []',
    'para i en 10..0..-3 { agrega(s, i) }',
    'muestra(s)',
    'haz t = []',
    'para i en 0..1..0.25 { agrega(t, i) }',
    'muestra(t)',
    'haz v = []',
    'para i en 0..5..-1 { agrega(v, i) }',
    'para i en 5..0..1 { agrega(v, i) }',
    'muestra(v)',
    'haz u = []',
    'para i en 1..6..2 { agrega(u, i) }',
    'muestra(u)',
  ].join('\n'));
  igual(io.salida, ['[0, 3, 6, 9]', '[10, 7, 4, 1]', '[0, 0.25, 0.5, 0.75]', '[]', '[1, 3, 5]']);
  deberiaFallar('para i en 0..10..0 { }', 'paso distinto de cero', 1);
  deberiaFallar('para i en 0..10.."dos" { }', 'espera dos números', 1);
  deberiaFallar('para i en 0..10..verdad { }', 'espera dos números', 1);
  igual(Chispa.verificar('para i en 0..10..2 {\n  muestra(i)\n}'), []);
});

probar('para clave, valor en diccionario', () => {
  const { io } = ejecutar([
    'haz d = diccionario()',
    'd["a"] = 1',
    'd["b"] = 2',
    'haz salida = []',
    'para clave, valor en d { agrega(salida, clave + "=" + valor) }',
    'muestra(une(salida, ","))',
    'haz copia = diccionario()',
    'para k, v en d { copia[k] = v * 10 }',
    'muestra(copia)',
    'para k, v en d { d[k] += 1 }',
    'muestra(d)',
    'haz fs = []',
    'para k, v en d { agrega(fs, funcion() { devuelve k + v }) }',
    'muestra(fs[0](), fs[1]())',
  ].join('\n'));
  igual(io.salida, ['a=1,b=2', '{"a": 10, "b": 20}', '{"a": 2, "b": 3}', 'a2 b3']);
  deberiaFallar('para k, v en [1, 2] { }', 'espera un diccionario', 1);
  deberiaFallar('para k, v en "ab" { }', 'espera un diccionario', 1);
  deberiaFallar('haz d = diccionario()\nd["a"] = 1\npara k, v en d { v = 2 }', 'es fijo', 3);
  deberiaFallar('para a, b en 0..3 { }', 'dos nombres solo recorre diccionarios', 1);
  igual(Chispa.verificar('haz d = diccionario()\npara k, v en d {\n  muestra(k, v)\n}'), []);
});

probar('fecha y hora', () => {
  const io = ioPrueba();
  io.ahora = () => 0;
  const interp = new Chispa.Interprete(io, { limitePasos: 300000 });
  interp.ejecutar([
    'muestra(ahora())',
    'haz f = fecha()',
    'muestra(f["anio"], f["mes"], f["dia"], f["hora"], f["minuto"], f["segundo"], f["dia_semana"])',
    'haz t = tiempo(2026, 12, 30, 14, 5, 9)',
    'muestra(t, tipo(t))',
    'haz g = fecha(t)',
    'muestra(g["anio"], g["mes"], g["dia"], g["hora"], g["minuto"], g["segundo"], g["dia_semana"])',
    'muestra(tiempo(1970, 1, 1), fecha(0)["dia_semana"])',
    'muestra(tipo(fecha()), largo(claves(fecha())))',
  ].join('\n'));
  igual(io.salida, [
    '0',
    '1970 1 1 0 0 0 4',
    String(Date.UTC(2026, 11, 30, 14, 5, 9)) + ' número',
    '2026 12 30 14 5 9 3',
    '0 4',
    'diccionario 8',
  ]);
  deberiaFallar('tiempo(2026, 13, 1)', 'fuera de rango', 1);
  deberiaFallar('tiempo(2026, 2, 30)', 'fuera de rango', 1);
  deberiaFallar('tiempo(2026, 1, 1, 24)', 'fuera de rango', 1);
  deberiaFallar('tiempo(2026, 1, 1, 0, 60)', 'fuera de rango', 1);
  deberiaFallar('tiempo(2026, 1, 1.5)', 'número entero', 1);
  deberiaFallar('tiempo(2026, 1)', 'espera entre 3 y 6 argumentos', 1);
  deberiaFallar('fecha("ayer")', 'debe ser un número', 1);
  deberiaFallar('fecha(1e20)', 'no es una fecha válida', 1);
  deberiaFallar('ahora(1)', 'espera 0 argumentos', 1);
});

probar('aleatorio reproducible con semilla', () => {
  const { io } = ejecutar([
    'semilla(123)',
    'haz a = [aleatorio(0, 1), aleatorio(0, 1), aleatorio(10, 20)]',
    'semilla(123)',
    'haz b = [aleatorio(0, 1), aleatorio(0, 1), aleatorio(10, 20)]',
    'muestra(a == b)',
    'muestra(a[0] >= 0 y a[0] < 1, a[2] >= 10 y a[2] < 20)',
    'semilla(999)',
    'haz c = [aleatorio(0, 1), aleatorio(0, 1)]',
    'muestra(c == [a[0], a[1]])',
    'muestra(semilla(7))',
  ].join('\n'));
  igual(io.salida, ['verdad', 'verdad verdad', 'mentira', 'nada']);
  deberiaFallar('semilla("x")', 'debe ser un número', 1);
  deberiaFallar('semilla()', 'espera 1 argumento', 1);
  deberiaFallar('semilla(1, 2)', 'espera 1 argumento', 1);
});

probar('módulos: usar, exporta y ámbito propio', () => {
  const modulos = {
    'mate.chispa': [
      'fijo factor = 3',
      'haz secreto = 99',
      'exporta doblar, factor',
      'funcion doblar(n) { devuelve n * factor }',
      'muestra("cargando mate")',
    ].join('\n'),
    'lib/triple.chispa': [
      'usar "mate.chispa"',
      'exporta triple',
      'funcion triple(n) { devuelve doblar(n) + factor }',
    ].join('\n'),
    'oculto.chispa': 'haz interno = 42\nexporta nada_mas\n',
    'circ_a.chispa': 'usar "circ_b.chispa"\nexporta a\nhaz a = 1',
    'circ_b.chispa': 'usar "circ_a.chispa"\nexporta b\nhaz b = 2',
    'roto.chispa': 'exporta no_existe',
    'error.chispa': 'haz x = 1 / 0',
  };
  const io = ioPrueba();
  const interp = new Chispa.Interprete(io, { limitePasos: 300000, modulos });
  const codigo = [
    'usar "mate.chispa"',
    'usar "mate.chispa"',
    'usar "lib/triple.chispa"',
    'muestra(doblar(4), factor, triple(2))',
  ].join('\n');
  igual(Chispa.verificar(codigo, { modulos }), []);
  interp.ejecutar(codigo);
  igual(io.salida, ['cargando mate', '12 3 9']);

  const verPrivado = Chispa.verificar('usar "mate.chispa"\nmuestra(secreto)', { modulos });
  igual(verPrivado.length, 1);
  if (!verPrivado[0].mensaje.includes('No existe la variable "secreto"')) throw new Error('mensaje inesperado: ' + verPrivado[0].mensaje);
  deberiaFallarCon('usar "mate.chispa"\nmuestra(secreto)', { modulos }, 'No existe la variable "secreto"', 2);
  deberiaFallarCon('usar "mate.chispa"\ndoblar = 1', { modulos }, 'es fijo', 2);
  deberiaFallarCon('haz x = 1\nusar "mate.chispa"\nhaz factor = 2', { modulos }, 'es fijo', 3);
  deberiaFallarCon('usar "circ_a.chispa"', { modulos }, 'Dependencia circular', 1);
  deberiaFallarCon('usar "roto.chispa"', { modulos }, 'está exportado pero', 1);
  deberiaFallarCon('usar "error.chispa"', { modulos }, 'En el módulo "error.chispa"', 1);
  deberiaFallarCon('usar "no-existe.chispa"', { modulos }, 'No puedo cargar el módulo', 1);
  deberiaFallar('usar "mate.chispa"', 'No puedo cargar el módulo', 1);
  deberiaFallar('usar mate', 'Después de "usar"', 1);
  igual(Chispa.verificar('exporta x').map((p) => p.mensaje), ['"x" está exportado pero no existe en este ámbito']);

  const io2 = ioPrueba();
  const interp2 = new Chispa.Interprete(io2, { limitePasos: 300000, modulos });
  interp2.ejecutar('exporta x\nhaz x = 5\nmuestra(x)');
  igual(io2.salida, ['5']);
});

probar('revisar: aridades de las nativas en el verificador', () => {
  const errores = (codigo) => Chispa.revisar(codigo).errores.map((p) => p.linea + ':' + p.mensaje);
  igual(errores('texto("hola", 5, 20, "#fff")'), ['1:"texto" espera 5 argumentos y recibió 4']);
  igual(errores('texto("hola", 5, 20, 16, "#fff", 1)'), ['1:"texto" espera 5 argumentos y recibió 6']);
  igual(errores('circulo(10, 10, 5)'), ['1:"circulo" espera 4 argumentos y recibió 3']);
  igual(errores('raiz()'), ['1:"raiz" espera 1 argumento y recibió 0']);
  igual(errores('tiempo(2026, 1)'), ['1:"tiempo" espera entre 3 y 6 argumentos y recibió 2']);
  igual(errores('muestra()'), []);
  igual(errores('aro(1, 2, 3, "x")'), []);
  igual(errores('aro(1, 2, 3, "x", 4)'), []);
  igual(errores('texto("a", 1, 2, 3)'), ['1:"texto" espera 5 argumentos y recibió 4']);
  /* Una función local con el mismo nombre oculta a la nativa y no se revisa. */
  igual(errores('si verdad {\n  haz aro = funcion(a, b) { devuelve a + b }\n  muestra(aro(1, 2, 3))\n}'), []);
  /* Llamar a través de un alias tampoco se puede comprobar estáticamente. */
  igual(errores('haz t = texto\nmuestra(t("a"))'), []);
  /* Las firmas públicas coinciden con las nativas. */
  igual(Object.keys(Chispa.ARIDADES).sort(), Chispa.NATIVAS.slice().sort());
});

probar('revisar: avisos separados de variables sin usar', () => {
  const r = Chispa.revisar('haz x = 1\nmuestra("hola")');
  igual(r.errores, []);
  igual(r.avisos, [{ linea: 1, mensaje: 'La variable "x" no se usa' }]);
  igual(Chispa.verificar('haz x = 1\nmuestra("hola")'), []);
  igual(Chispa.revisar('haz x = 1\nmuestra(x)').avisos, []);
  igual(Chispa.revisar('haz x = 1\nx += 1\nmuestra(x)').avisos, []);
  igual(Chispa.revisar('haz _tmp = 1\nmuestra(1)').avisos, []);
  igual(Chispa.revisar('funcion f(a, b) {\n  devuelve a\n}\nmuestra(f(1, 2))').avisos, [{ linea: 1, mensaje: 'El parámetro "b" no se usa' }]);
  igual(Chispa.revisar('funcion f() { devuelve 1 }\nmuestra(1)').avisos, [{ linea: 1, mensaje: 'La función "f" no se usa' }]);
  igual(Chispa.revisar('repite 2 veces como i { muestra("x") }').avisos, [{ linea: 0, mensaje: 'La variable "i" no se usa' }]);
  /* Las variables conocidas que pasa el REPL no generan avisos. */
  igual(Chispa.revisar('muestra(x)', { conocidos: [{ nombre: 'x', fijo: false }] }).errores, []);
  igual(Chispa.revisar('muestra(x)', { conocidos: [{ nombre: 'x', fijo: false }] }).avisos, []);
  const fijo = Chispa.revisar('x = 2', { conocidos: [{ nombre: 'x', fijo: true }] });
  igual(fijo.errores.map((p) => p.mensaje), ['"x" es fijo y no se puede cambiar']);
});

probar('verificador: sugiere nombres parecidos', () => {
  igual(Chispa.verificar('haz precio = 1\nmuestra(precioo)').map((p) => p.linea + ':' + p.mensaje), ['2:No existe la variable "precioo". ¿Quisiste decir "precio"?']);
  igual(Chispa.verificar('muestra(raizz(4))').map((p) => p.mensaje), ['No existe la variable "raizz". ¿Quisiste decir "raiz"?']);
  igual(Chispa.verificar('muestra(zz)').map((p) => p.mensaje), ['No existe la variable "zz"']);
  igual(Chispa.verificar('precioo = 1').map((p) => p.mensaje), ['No existe la variable "precioo". Créala primero con "haz precioo = …"']);
});

probar('ejecutar devuelve el valor de una expresión suelta', () => {
  const io = ioPrueba();
  const interp = new Chispa.Interprete(io, { limitePasos: 300000 });
  igual(interp.ejecutar('2 + 2'), 4);
  igual(interp.ejecutar('haz x = 10\nx * 2'), 20);
  igual(interp.ejecutar('muestra("hola")'), null);
  igual(interp.ejecutar('haz z = 1'), null);
  igual(io.salida, ['hola']);
});

probar('formatear deja un estilo único e idempotente', () => {
  const feo = 'haz x=1\nsi x>0{\nmuestra( "hola" )   #saludo\n}sino{\nmuestra(2)\n}\n';
  igual(Chispa.formatear(feo), 'haz x = 1\nsi x > 0 {\n  muestra("hola")  #saludo\n} sino {\n  muestra(2)\n}\n');
  igual(Chispa.formatear('funcion f(n){devuelve n*2}\nmuestra(f(21))\n'), 'funcion f(n) {\n  devuelve n * 2\n}\nmuestra(f(21))\n');
  igual(Chispa.formatear('para i en 0..10..2{muestra( -i )}'), 'para i en 0..10..2 {\n  muestra(-i)\n}\n');
  igual(Chispa.formatear('haz a=[1,2, 3]\nhaz b=a[0]\nmuestra( a , b )'), 'haz a = [1, 2, 3]\nhaz b = a[0]\nmuestra(a, b)\n');
  igual(Chispa.formatear('si verdad {\n  muestra(1)\n\n\n  muestra(2)\n}'), 'si verdad {\n  muestra(1)\n\n  muestra(2)\n}\n');
  igual(Chispa.formatear(''), '');
  for (const ej of globalThis.EJEMPLOS) {
    const una = Chispa.formatear(ej.codigo);
    igual(Chispa.formatear(una), una, 'idempotencia en ' + ej.nombre);
    if (!Chispa.verificar(una).length) {
      const ioB = ioPrueba();
      const interpB = new Chispa.Interprete(ioB, { limitePasos: 4000000 });
      interpB.ejecutar(una);
      if (!ej.consola && !ioB.animacion && ioB.dibujos.length === 0) throw new Error('el ejemplo formateado no dibujó nada: ' + ej.nombre);
    }
  }
  for (const malo of ['haz x = ', 'haz x = "sin cerrar']) {
    let fallo = null;
    try { Chispa.formatear(malo); } catch (e) { fallo = e; }
    if (!fallo || !(fallo instanceof Chispa.ErrorChispa)) throw new Error('formatear debía lanzar ErrorChispa con ' + malo);
  }
});

probar('fuzzing del lexer, analizador, verificador y formateador', () => {
  const piezas = ['haz', 'x', 'y', '=', '+', '-', '*', '/', '%', '**', '(', ')', '{', '}', '[', ']', ',', '..', 'si', 'sino', 'para', 'en', 'mientras', 'repite', 'veces', 'como', 'funcion', 'devuelve', 'rompe', 'sigue', 'intentar', 'atrapa', 'usar', 'exporta', 'y', 'o', 'no', 'verdad', 'mentira', 'nada', 'muestra', 'texto', 'aleatorio', '0', '1', '2.5', '1e3', '"hola"', '"a{b}"', '"sin cerrar', '#c\n', '\n', ' ', 'ñ', '¿', '!', ';', '.'];
  const azar = (() => { let s = 0x12345678; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; })();
  const revienta = (fn) => {
    try { fn(); } catch (e) { if (!(e instanceof Chispa.ErrorChispa)) throw e; }
  };
  for (let caso = 0; caso < 400; caso++) {
    const largo = 1 + Math.floor(azar() * 24);
    let codigo = '';
    const modo = caso % 4;
    for (let k = 0; k < largo; k++) {
      if (modo === 0) codigo += String.fromCharCode(32 + Math.floor(azar() * 95));
      else if (modo === 1) codigo += ' "\\{}#()[]{}\n\tñ'[Math.floor(azar() * 17)];
      else codigo += piezas[Math.floor(azar() * piezas.length)] + (azar() < 0.6 ? ' ' : '');
    }
    revienta(() => Chispa.lexear(codigo));
    revienta(() => Chispa.analizar(codigo));
    revienta(() => Chispa.verificar(codigo));
    revienta(() => Chispa.revisar(codigo));
    revienta(() => Chispa.formatear(codigo));
  }
});

console.log('\n' + (total - fallos) + '/' + total + ' pruebas pasaron\n');
if (fallos > 0) process.exitCode = 1;
