# Línea de comandos (`chispa`)

Chispa trae una herramienta de línea de comandos sin dependencias para ejecutar, revisar y probar programas `.chispa` desde la terminal.

## Requisitos e instalación

- Node.js 18 o superior.
- No hace falta `npm install`: el repositorio no tiene dependencias.

Tres formas de usarla:

```bash
# 1. Directamente desde el repositorio
node bin/chispa.js ejecutar ejemplos/hola.chispa

# 2. Con la orden "chispa" disponible en todo el sistema
npm link
chispa ejecutar ejemplos/hola.chispa

# 3. Desde la carpeta del proyecto, con npx
npx chispa ejecutar ejemplos/hola.chispa
```

## Órdenes

| Orden | Alias | Qué hace |
|---|---|---|
| `chispa ejecutar <archivo.chispa>` | `correr`, `run` | Revisa el programa y, si no hay problemas, lo ejecuta. |
| `chispa verificar <archivo.chispa> [más…]` | `check` | Revisa uno o varios programas sin ejecutarlos. |
| `chispa repl` | — | Abre la consola interactiva. |
| `chispa version` | `--version`, `-v` | Muestra la versión (`1.2.0`). |
| `chispa ayuda` | `--help`, `-h` | Muestra la ayuda. |

Sin argumentos se muestra la ayuda.

### `chispa ejecutar`

```bash
node bin/chispa.js ejecutar ejemplos/contador-palabras.chispa
```

```text
chispa: 3
una: 1
enciende: 1
otra: 1
y: 1
la: 1
crece: 1
```

1. Si el archivo no se puede leer, informa del motivo (`el archivo no existe`, `es una carpeta, no un archivo`) y sale con código 1.
2. Ejecuta el **verificador estático**. Si encuentra problemas, los muestra en la salida de errores y **no ejecuta nada**.
3. Crea el intérprete y ejecuta el programa. Si hay un error en tiempo de ejecución, lo muestra con su línea y sale con código 1.

Opción `--sin-verificar`: se salta el paso 2. Útil para probar qué error daría el programa en tiempo de ejecución, pero no se recomienda en el uso normal.

### Módulos

Si el programa usa `usar "ruta.chispa"`, la CLI resuelve la ruta **desde el archivo que hace `usar`** y lee el módulo del disco. `chispa verificar` también sigue los módulos para conocer sus exportaciones y revisar el programa principal. Un módulo se ejecuta una sola vez, en su propio ámbito, y solo lo exportado con `exporta` queda disponible. Los ciclos y los archivos que faltan se informan con su línea.

```chispa
usar "util.chispa"
muestra(doblar(21))
```

El REPL también acepta `usar`, con rutas relativas al directorio desde el que se abrió.

### `chispa verificar`

```bash
node bin/chispa.js verificar ejemplos/hola.chispa ejemplos/fibonacci.chispa
```

```text
✓ ejemplos/hola.chispa: sin problemas
✓ ejemplos/fibonacci.chispa: sin problemas
```

Con problemas, cada uno se muestra como `✖ archivo: línea N: mensaje` en la salida de errores y el código de salida es 1:

```bash
node bin/chispa.js verificar mi-programa.chispa
```

```text
✖ mi-programa.chispa: línea 3: No existe la variable "total"
```

### `chispa repl`

```bash
node bin/chispa.js repl
```

```text
Chispa 1.2.0 — escribe "salir" o pulsa Ctrl+D para terminar.
chispa› haz x = 6
chispa› muestra(x * 7)
42
chispa› funcion doble(n) {
   ... devuelve n * 2
   ... }
chispa› muestra(doble(x))
12
chispa› salir
```

- Las variables, funciones y diccionarios se conservan entre líneas.
- Si una línea deja llaves `{` abiertas, el REPL pide más líneas con el indicador `   ... ` hasta cerrarlas.
- `salir` (o `Ctrl+D`) termina la sesión.
- Los errores se muestran y la sesión continúa.
- El REPL **no** pasa el verificador estático: los errores se descubren al ejecutar la sentencia. Para revisar un programa completo, usa `chispa verificar`.
- Una expresión suelta (`2 + 2`) se evalúa pero no se muestra; usa `muestra(2 + 2)` para ver el resultado.
- `animar` en el REPL ejecuta la función una sola vez con `t = 0` (no hay lienzo).

## Sin lienzo: modo consola

En la terminal no hay lienzo. Las funciones de dibujo (`fondo`, `rect`, `circulo`, `aro`, `brillo`, `linea`, `poligono`, `camino`, `texto`) existen y se validan sus argumentos, pero no dibujan nada. Además:

- `ancho` vale `960` y `alto` vale `600`.
- `animar(fn)` llama a `fn` una sola vez con `t = 0`; `detener()` no hace nada.

Así, un programa de consola funciona igual en el IDE y en la terminal, y uno de dibujo se puede probar en la terminal sin fallar.

## Códigos de salida

| Código | Significado |
|---|---|
| 0 | Todo bien (o se mostró la ayuda o la versión). |
| 1 | No se pudo leer el archivo, la revisión encontró problemas o el programa falló al ejecutarse. |
| 2 | La orden no existe o los argumentos no son válidos (`Uso: chispa ejecutar <archivo.chispa>`). |

Ejemplo de salida con error:

```bash
$ node bin/chispa.js ejecutar programa.chispa
✖ línea 3: No existe la variable "total"
$ echo $?
1
```

## Recorrido rápido

```bash
node bin/chispa.js ejecutar ejemplos/hola.chispa        # ¡Hola, mundo!
node bin/chispa.js ejecutar ejemplos/fibonacci.chispa   # fib(0) = 0 …
node bin/chispa.js ejecutar ejemplos/hanoi.chispa       # movimientos de las torres
node bin/chispa.js ejecutar ejemplos/contador-palabras.chispa
node bin/chispa.js ejecutar ejemplos/errores.chispa     # intentar / atrapa en acción
node bin/chispa.js repl
```
