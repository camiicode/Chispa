# API de JavaScript

Todo Chispa vive en un solo archivo, `lang.js`, sin dependencias. Funciona en Node (`require`) y en el navegador (`<script>`, `window.Chispa`). Esta página explica cómo incrustarlo en tus propios programas.

## En Node

```js
const Chispa = require('./lang.js');
```

### Ejemplo completo: ejecutar un programa y capturar la salida

```js
const Chispa = require('./lang.js');

const salida = [];
const io = {
  ancho: () => 640,
  alto: () => 480,
  imprimir: (texto) => salida.push(texto),
  fondo() {}, rect() {}, circulo() {}, aro() {}, linea() {}, camino() {},
  poligono() {}, brillo() {}, texto() {},
  animar(fn, interp) { interp.llamar(fn, [0], 0); },
  detener() {},
};

const codigo = 'haz x = 6\nmuestra("resultado:", x * 7)';
const problemas = Chispa.verificar(codigo);
if (problemas.length === 0) {
  const interp = new Chispa.Interprete(io, { limitePasos: 100000, maxProfundidad: 500 });
  interp.ejecutar(codigo);
}
console.log(salida.join('\n')); // resultado: 42
```

Nota: `Interprete.ejecutar` **no** llama al verificador. Si quieres el comportamiento del IDE y de la CLI, llama antes a `Chispa.verificar(codigo)` y detente si devuelve problemas.

## Miembros exportados

| Miembro | Tipo | Para qué sirve |
|---|---|---|
| `VERSION` | texto | Versión del núcleo (`"1.3.0"`). |
| `ErrorChispa` | clase | Error del lenguaje: `new ErrorChispa(mensaje, linea)`. Tiene `name = "ErrorChispa"`, `mensaje` (`message`) y `linea`. |
| `Funcion` | clase | Función de usuario: `{ nombre, params, cuerpo, entorno }`. Los objetos nativos tienen `{ nativo: true, nombre, fn }`. |
| `lexear(codigo)` | función | Devuelve la lista de tokens. Lanza `ErrorChispa` si hay un error léxico. |
| `analizar(codigo)` | función | Devuelve el árbol de sintaxis (`{ tipo: "programa", cuerpo: [...] }`). Lanza `ErrorChispa` si hay un error de sintaxis. |
| `verificar(codigo, [opciones])` | función | Devuelve la lista de errores `{ linea, mensaje }` sin ejecutar (es `revisar(...).errores`). Nunca lanza `ErrorChispa` por errores del programa. Acepta `{ modulos, resolverModulo, rutaArchivo, conocidos }`. |
| `revisar(codigo, [opciones])` | función | Devuelve `{ errores, avisos }`; los avisos son variables, parámetros o funciones sin usar y no bloquean la ejecución. `conocidos` es una lista de `{ nombre, fijo }` o nombres que ya existen (lo usa el REPL). |
| `formatear(codigo)` | función | Devuelve el código con el estilo único del formateador. Lanza `ErrorChispa` si hay un error de sintaxis. Es idempotente y conserva los comentarios. |
| `Interprete` | clase | Intérprete: `new Interprete(io, opciones)`. |
| `aTexto(valor)` | función | Convierte un valor de Chispa a texto con las reglas del lenguaje. |
| `formatearError(error)` | función | Devuelve `línea N: mensaje` para un `ErrorChispa`, o `error interno: …` para otros errores. |
| `PALABRAS_CLAVE` | lista | Las 21 palabras clave del lenguaje. |
| `LITERALES` | lista | `["verdad", "mentira", "nada"]`. |
| `NATIVAS` | lista | Nombres de las 57 funciones nativas. |
| `ARIDADES` | objeto | Firma de cada nativa: `ARIDADES.nombre` es `[mínimo, máximo]` de argumentos (por ejemplo `ARIDADES.aro` es `[4, 5]`). |
| `CONSTANTES` | lista | `["pi", "tau", "ancho", "alto"]`. |

## El objeto `io`

El intérprete no sabe dibujar ni imprimir: todo eso lo hace el objeto `io` que le pasas. Un `io` puede implementar:

| Método | Argumentos | Cuándo se llama |
|---|---|---|
| `imprimir(texto)` | texto ya convertido | `muestra(...)` |
| `fondo(color)` | texto de color | `fondo(...)` |
| `rect(x, y, ancho, alto, color)` | números y color | `rect(...)` |
| `circulo(x, y, radio, color)` | números y color | `circulo(...)` |
| `aro(x, y, radio, color, grosor)` | números y color | `aro(...)` |
| `linea(x1, y1, x2, y2, color, grosor)` | números y color | `linea(...)` |
| `camino(puntos, color, grosor)` | lista `[[x, y], …]`, color, número | `camino(...)` |
| `poligono(puntos, color)` | lista `[[x, y], …]`, color | `poligono(...)` |
| `brillo(x, y, radio, color)` | números y color | `brillo(...)` |
| `texto(cadena, x, y, tamano, color)` | texto, números, color | `texto(...)` |
| `animar(fn, interp)` | función de Chispa, intérprete | `animar(...)` |
| `detener()` | — | `detener()` |
| `ancho()` | — | Al empezar `ejecutar` (por defecto 960). |
| `alto()` | — | Al empezar `ejecutar` (por defecto 600). |
| `ahora()` | — | Opcional; lo usa `ahora()` y `fecha()` sin argumento. Si no existe, se usa `Date.now()`. Útil para pruebas deterministas. |

- Los métodos de dibujo los llaman las funciones nativas **después** de validar sus argumentos.
- Si no vas a dibujar, define métodos vacíos como en el ejemplo: así un programa con dibujo no falla.
- `animar(fn, interp)` decide qué hacer con la animación. En el IDE se guarda y se llama en cada cuadro con `requestAnimationFrame`; en la CLI se llama una vez con `t = 0`; en tus propios programas puedes hacer lo que quieras.
- `ancho()` y `alto()` se consultan al empezar cada `ejecutar`; los valores quedan en las constantes globales `ancho` y `alto`.

## La clase `Interprete`

```js
const interp = new Chispa.Interprete(io, { limitePasos: 2000000, maxProfundidad: 1200 });
interp.ejecutar(codigo);
```

### Opciones

| Opción | Por defecto | Qué hace |
|---|---|---|
| `limitePasos` | `2000000` | Máximo de pasos antes de lanzar `El programa dio demasiados pasos…`. |
| `maxProfundidad` | `1200` | Máximo de llamadas anidadas antes de lanzar `Demasiada recursión…`. |
| `modulos` | — | Objeto o `Map` de ruta → código fuente para resolver `usar` en memoria (por ejemplo, `{ 'util.chispa': '...' }`). |
| `resolverModulo` | — | Función `(ruta, desdeRuta) => { ruta, codigo }` para resolver `usar` desde un sistema de archivos u otro origen. Tiene prioridad sobre `modulos`. |
| `rutaArchivo` | `null` | Ruta del programa principal, que se pasa como `desdeRuta` al resolvedor. |

### Propiedades

| Propiedad | Qué es |
|---|---|
| `interp.global` | Ámbito global (`Entorno`): `interp.global.vars` es un `Map` de nombre → `{ valor, fijo }`. |
| `interp.io` | El objeto `io` con el que se creó. |
| `interp.pasos` | Pasos consumidos en la última ejecución o cuadro. Ponlo a `0` antes de llamar a un cuadro de animación. |
| `interp.profundidad` | Profundidad actual de llamadas. |
| `interp.bucle` | Contador interno de bucles activos. |
| `interp.linea` | Última línea ejecutada. |

### Métodos

| Método | Qué hace |
|---|---|
| `ejecutar(codigo)` | Analiza, reinicia los contadores y ejecuta el programa en el ámbito global. No verifica antes. Devuelve el valor de la última expresión suelta del nivel superior (o `nada`), lo que permite usarlo como REPL. |
| `ejecutarSentencia(sentencia, entorno)` | Ejecuta un nodo del árbol en un ámbito. |
| `ejecutarBloque(lista, entorno)` | Ejecuta una lista de sentencias (elevando antes las funciones declaradas). |
| `llamar(funcion, argumentos, linea)` | Llama a una función de Chispa o nativa desde JavaScript. `linea` es la línea que se usará en los errores. |
| `declararFunciones(lista, entorno)` | Define las funciones con nombre de un bloque. |

### Ejecutar cuadros de animación a mano

```js
const Chispa = require('./lang.js');

let cuadro = null;
const io = {
  imprimir: (t) => console.log(t),
  fondo() {}, rect() {}, circulo() {}, aro() {}, linea() {}, camino() {},
  poligono() {}, brillo() {}, texto() {},
  animar(fn) { cuadro = fn; },
  detener() { cuadro = null; },
};

const interp = new Chispa.Interprete(io);
interp.ejecutar('animar(funcion(t) { muestra("t=" + t) })');
if (cuadro) {
  for (const t of [0, 0.5, 1]) {
    interp.pasos = 0;
    interp.llamar(cuadro, [t], 0);
  }
}
```

Un error dentro de un cuadro se lanza como `ErrorChispa`; el IDE lo muestra en la consola y detiene la animación.

## El objeto `Entorno`

Los ámbitos son instancias de `Entorno` con `vars` (un `Map` de nombre → `{ valor, fijo }`) y `padre`. Métodos: `definir(nombre, valor, fijo, linea)`, `buscar(nombre)`, `obtener(nombre, linea)` y `asignar(nombre, valor, linea)`. No suelen usarse desde fuera salvo para inspeccionar o inyectar valores en `interp.global`.

## En el navegador

`lang.js` es un script clásico (no un módulo ES), así que funciona incluso abriendo el HTML desde el disco (`file://`):

```html
<script src="lang.js"></script>
<script>
  var problemas = Chispa.verificar('muestra(1 + 1)');
  var salida = [];
  var io = {
    ancho: function () { return 800; },
    alto: function () { return 600; },
    imprimir: function (texto) { salida.push(texto); }
  };
  var interp = new Chispa.Interprete(io);
  interp.ejecutar('muestra("hola")');
  // salida[0] === "hola"
</script>
```

En el navegador, `Chispa` es `window.Chispa`. El IDE (`app/ide.js`) es un ejemplo completo de uso: define un `io` sobre un `<canvas>` 2D y llama a `Chispa.verificar` antes de ejecutar.

## Formato de los tokens y del árbol

- **Tokens** (`lexear`): `{ tipo, valor, linea }` con `tipo` en `"num"`, `"cad"`, `"kw"`, `"id"`, `"op"`, `"eof"`. Un texto con interpolación tiene `valor: null` y `partes: [{ texto } | { expr, linea }]`.
- **Árbol** (`analizar`): `{ tipo: "programa", cuerpo: [sentencias] }`. Los nodos de sentencia tienen `tipo`: `decl`, `asigna`, `expresion`, `si`, `mientras`, `repite`, `para`, `paraCada`, `funcion`, `devuelve`, `rompe`, `sigue`, `intentar`, `usar`, `exporta`. Los nodos de expresión: `numero`, `cadena`, `booleano`, `nada`, `variable`, `lista`, `unario`, `binario`, `logico`, `indice`, `llamada`, `funcion`. El rango `para` lleva `paso` (`null` si no se indica) y `paraCada` lleva `nombre2` (`null` si no hay dos nombres).

La forma exacta de cada nodo está documentada en [arquitectura.md](arquitectura.md).

## Notas de seguridad

- El lenguaje **no** tiene acceso a archivos, red, temporizadores, `eval` ni al objeto global de JavaScript. Solo puede usar lo que ofrece su biblioteca, el `io` que le des y los módulos que tu resolvedor decida entregar a `usar`.
- Los límites de pasos y de recursión protegen al anfitrión de bucles infinitos y recursión desbocada.
- Las funciones nativas validan tipos y cantidades de argumentos y lanzan `ErrorChispa`, no errores internos de JavaScript.
- `texto` y los textos en general pueden crecer en memoria sin límite: si ejecutas código que no es de confianza, limita también el tamaño de las salidas en tu `io`.
