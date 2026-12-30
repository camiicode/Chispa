# Biblioteca estándar de Chispa (versión 1.3.0)

Referencia de todas las funciones nativas y constantes del lenguaje. Para aprender el lenguaje, empieza por el [manual](manual.md).

Convenciones:

- «Devuelve» indica el valor que entrega la función; `nada` si no entrega ninguno.
- Los argumentos entre corchetes son opcionales: `une(lista, [separador])`.
- Los argumentos son posicionales. Pasar más o menos argumentos de los permitidos es un error: `"nombre" espera N argumentos y recibió M`.
- Las funciones nativas son fijas: no se pueden reasignar.
- Los bloques `chispa` de esta página se ejecutan en `npm test` junto con la línea de salida que se muestra debajo.

## Índice rápido

| Grupo | Funciones |
|---|---|
| Salida | `muestra`, `error` |
| Matemáticas | `raiz`, `abs`, `sen`, `cos`, `tan`, `piso`, `techo`, `redondea`, `min`, `max`, `limita`, `aleatorio`, `semilla` |
| Fecha y hora | `ahora`, `fecha`, `tiempo` |
| Textos y colecciones | `largo`, `cadena`, `mayus`, `minus`, `recorta`, `divide`, `letras`, `une`, `contiene`, `busca`, `reemplaza`, `trozo`, `invierte` |
| Listas | `agrega`, `quita`, `inserta`, `borra`, `suma`, `rango`, `ordena`, `mapea`, `filtra`, `acumula` |
| Diccionarios | `diccionario`, `claves`, `valores` (y `quita` con clave) |
| Dibujo | `fondo`, `rect`, `circulo`, `aro`, `brillo`, `linea`, `poligono`, `camino`, `texto`, `color` |
| Animación | `animar`, `detener` |
| Constantes | `pi`, `tau`, `ancho`, `alto` |
| Tipos | `tipo` |

## Salida

### `muestra(a, b, …)` → `nada`

Escribe sus argumentos en la consola, separados por un espacio, y termina la línea. Cada argumento se convierte a texto como con `cadena`: los textos salen sin comillas si están en el primer nivel, y entre comillas si están dentro de una lista o un diccionario. Acepta cero o más argumentos.

```chispa
muestra("hola", 42, verdad, [1, "dos"], nada)
muestra("x =", 5, "el doble es", 10)
```

```text
hola 42 verdad [1, "dos"] nada
x = 5 el doble es 10
```

### `error(mensaje)`

No devuelve: detiene el programa lanzando un error con `mensaje` y la línea de la llamada. `mensaje` debe ser texto. Se puede atrapar con `intentar` / `atrapa`; si no se atrapa, el programa termina y muestra `línea N: mensaje`.

```chispa
intentar {
  error("algo va mal")
} atrapa e {
  muestra(e["mensaje"], "en la línea", e["linea"])
}
```

```text
algo va mal en la línea 2
```

## Matemáticas

| Función | Devuelve | Qué hace |
|---|---|---|
| `raiz(x)` | número | Raíz cuadrada. Error si `x < 0`. |
| `abs(x)` | número | Valor absoluto. |
| `sen(x)` | número | Seno de `x` en radianes. |
| `cos(x)` | número | Coseno de `x` en radianes. |
| `tan(x)` | número | Tangente de `x` en radianes. |
| `piso(x)` | número | Entero más cercano por debajo (`piso(-1.2)` es `-2`). |
| `techo(x)` | número | Entero más cercano por arriba (`techo(-1.2)` es `-1`). |
| `redondea(x)` | número | Entero más cercano; `0.5` y `-0.5` redondean hacia arriba (`2.5` → `3`, `-2.5` → `-2`). |
| `min(a, b)` | número | El menor de dos números. |
| `max(a, b)` | número | El mayor de dos números. |
| `limita(x, a, b)` | número | Encierra `x` entre `a` y `b`. Si `a > b`, se ordenan solos. |
| `aleatorio(a, b)` | número | Número real al azar entre `a` y `b` (incluye `a`; `b` es casi imposible). Con `semilla(n)` la secuencia es reproducible. |
| `semilla(n)` | `nada` | Fija la semilla del generador de `aleatorio`. La misma semilla produce la misma secuencia en cualquier ejecución y motor. Acepta cualquier número finito (se usa su parte entera). |

Todos los argumentos deben ser números (no `nada`, ni texto, ni booleanos). `raiz` de un número negativo da el error `"raiz" no acepta números negativos`.

```chispa
muestra(raiz(16), abs(-3), piso(2.9), techo(2.1), redondea(2.5), min(3, 8), max(3, 8), limita(15, 0, 10))
muestra(piso(sen(pi / 2)), redondea(cos(0)), piso(tan(0)), redondea(tau * 100) / 100)
haz r = aleatorio(1, 6)
muestra(r >= 1 y r <= 6, tipo(r))
```

```text
4 3 2 3 3 3 8 10
1 1 0 6.28
verdad número
```

Azar reproducible:

```chispa
semilla(42)
haz a = [aleatorio(0, 1), aleatorio(0, 1)]
semilla(42)
haz b = [aleatorio(0, 1), aleatorio(0, 1)]
muestra(a == b, a[0] >= 0 y a[0] < 1)
```

```text
verdad verdad
```

### Fecha y hora (UTC)

| Función | Devuelve | Qué hace |
|---|---|---|
| `ahora()` | número | Milisegundos desde el 1 de enero de 1970 a las 00:00:00 UTC. Usa el reloj del entorno (`io.ahora` si existe; si no, el reloj del sistema). |
| `fecha([instante])` | diccionario | Partes de un instante en UTC: `anio`, `mes` (1–12), `dia` (1–31), `hora`, `minuto`, `segundo`, `milisegundo` y `dia_semana` (0 domingo … 6 sábado). Sin argumento usa `ahora()`. |
| `tiempo(anio, mes, dia, [hora, minuto, segundo])` | número | Milisegundos desde 1970 para esa fecha y hora en UTC. Hora, minuto y segundo son opcionales (0 por defecto). Valida que la fecha exista. |

Las funciones de fecha trabajan en **hora universal (UTC)**, así que dan el mismo resultado en cualquier máquina. Los meses van de 1 a 12 y los años de 1 a 9999. Un día que no existe (por ejemplo, 30 de febrero) es un error.

```chispa
haz t = tiempo(2026, 12, 30, 14, 5, 9)
haz f = fecha(t)
muestra(t, f["anio"], f["mes"], f["dia"], f["hora"], f["minuto"], f["segundo"])
muestra(tipo(ahora()), tipo(fecha()))
muestra(fecha(0)["anio"], fecha(0)["dia_semana"])
```

```text
1798649109000 2026 12 30 14 5 9
número diccionario
1970 4
```

```chispa-error
muestra(tiempo(2026, 2, 30))
```

### Constantes

| Nombre | Valor |
|---|---|
| `pi` | 3.141592653589793 |
| `tau` | 6.283185307179586 (`pi * 2`) |
| `ancho` | Ancho del lienzo en píxeles: el real en el IDE; 960 en la terminal y por defecto. |
| `alto` | Alto del lienzo en píxeles: el real en el IDE; 600 en la terminal y por defecto. |

Son fijas. En el IDE, `ancho` y `alto` cambian si se redimensiona la ventana (y el programa se vuelve a ejecutar con las medidas nuevas).

Un error con un argumento de tipo equivocado:

```chispa-error
muestra(raiz(-4))
```

## Textos y colecciones

| Función | Devuelve | Qué hace |
|---|---|---|
| `largo(x)` | número | Caracteres de un texto (puntos de código), elementos de una lista o claves de un diccionario. |
| `cadena(x)` | texto | Representación de cualquier valor como texto (la misma que usa `muestra`). |
| `mayus(s)` | texto | Texto en mayúsculas. |
| `minus(s)` | texto | Texto en minúsculas. |
| `recorta(s)` | texto | Quita los espacios y saltos de línea del principio y del final. |
| `divide(s, separador)` | lista | Trocea el texto por `separador`. Con `""` devuelve la lista de caracteres. |
| `letras(s)` | lista | Lista de caracteres del texto. |
| `une(lista, [separador])` | texto | Junta los elementos de una lista en un texto; separador por defecto `""`. |
| `contiene(coleccion, valor)` | booleano | Texto: si contiene la subcadena (`valor` debe ser texto). Lista: si algún elemento es igual a `valor` (igualdad profunda). Diccionario: si tiene esa clave (`valor` debe ser texto). |
| `busca(coleccion, valor)` | número | Índice de la primera aparición en un texto o una lista, o `-1` si no está. |
| `reemplaza(texto, buscado, cambio)` | texto | Cambia todas las apariciones de `buscado` por `cambio`. `buscado` no puede ser `""`. |
| `trozo(coleccion, inicio, [fin])` | texto o lista | Copia recortada de un texto o una lista. |
| `invierte(coleccion)` | texto o lista | Copia al revés de un texto o una lista. No modifica el original. |

Detalles:

- **Índices en caracteres**: `largo("niño")` es `4` y `busca("niño", "ñ")` es `2`.
- **`trozo`**: `inicio` y `fin` son enteros. Si son negativos cuentan desde el final. Si se salen del rango, se ajustan al borde sin dar error. `fin` es exclusivo y opcional (por defecto, hasta el final). Si `fin <= inicio`, el resultado está vacío (`""` o `[]`).
- **`contiene` con textos** distingue mayúsculas de minúsculas: `contiene("Hola", "hola")` es `mentira`.
- **`busca("abc", "")`** es `0`.

```chispa
haz s = "hola mundo hola"
muestra(contiene(s, "mundo"), contiene([1, [2]], [2]), busca(s, "mundo"), busca("abc", "z"))
muestra(reemplaza(s, "hola", "adiós"), trozo(s, 0, 4), trozo(s, -4), trozo([1, 2, 3, 4], 1, 3))
muestra(invierte("amor"), mayus("hola"), minus("HOLA"), recorta("  hola  "))
muestra(divide("a,b,c", ","), letras("sol"), une(["a", "b", "c"], "-"), largo(diccionario()), cadena(verdad))
```

```text
verdad verdad 5 -1
adiós mundo adiós hola hola [2, 3]
roma HOLA hola hola
["a", "b", "c"] ["s", "o", "l"] a-b-c 0 verdad
```

Un texto es inmutable: `s[0] = "H"` no es válido (solo se puede asignar dentro de listas y diccionarios).

```chispa-error
muestra("abc"[9])
```

## Listas

| Función | Devuelve | Qué hace |
|---|---|---|
| `agrega(lista, valor)` | `nada` | Añade `valor` al final. Modifica la lista. |
| `quita(lista)` | último valor o `nada` | Saca el último elemento. Modifica la lista. |
| `inserta(lista, indice, valor)` | `nada` | Inserta `valor` antes de la posición `indice` (entero de `0` a `largo(lista)`). Modifica la lista. |
| `borra(lista, indice)` | el valor borrado | Borra el elemento de la posición `indice` (entero; negativos cuentan desde el final). Modifica la lista. |
| `suma(lista)` | número | Suma de todos los elementos; deben ser números. |
| `rango(desde, hasta)` | lista | Enteros desde `desde` hasta `hasta - 1`. Si `hasta <= desde`, lista vacía. |
| `ordena(lista, [comparador])` | lista nueva | Copia ordenada. |
| `mapea(lista, funcion)` | lista nueva | `funcion(elemento)` para cada elemento. |
| `filtra(lista, funcion)` | lista nueva | Elementos para los que `funcion(elemento)` es verdad. |
| `acumula(lista, funcion, inicio)` | cualquier valor | Reduce la lista: empieza en `inicio` y en cada paso hace `acumulado = funcion(acumulado, elemento)`. |

Detalles:

- **`ordena` sin comparador**: solo números o solo textos (no los mezcla), y no modifica la lista original.
- **`ordena` con comparador**: `comparador(a, b)` debe devolver un número negativo si `a` va antes que `b`, `0` si son equivalentes, o positivo si `a` va después. Debe devolver un número; cualquier otra cosa es un error. El orden es estable: los elementos equivalentes conservan su orden original.
- **`inserta`**: índice fuera de `0..largo(lista)` es un error; no admite negativos (para eso está `borra`).
- **`borra`**: índice no entero o fuera de rango es un error.
- **`suma([])`** es `0`. **`mapea`/`filtra`/`acumula`** llaman a la función una vez por elemento, en orden.
- `ordena`, `mapea`, `filtra`, `trozo` e `invierte` devuelven listas nuevas; `agrega`, `quita`, `inserta` y `borra` modifican la lista original.

```chispa
haz l = [3, 1, 2]
agrega(l, 4)
inserta(l, 0, 0)
haz quitado = borra(l, 2)
haz ultimo = quita(l)
muestra(l, quitado, ultimo)
muestra(suma(l), rango(2, 6), ordena([3, 1, 2]), invierte(l))
muestra(mapea([1, 2, 3], funcion(x) { devuelve x * x }), filtra([1, 2, 3, 4], funcion(x) { devuelve x > 2 }))
muestra(acumula([1, 2, 3, 4], funcion(a, b) { devuelve a * b }, 1))
muestra(ordena(["b", "a", "c"], funcion(a, b) { si a < b { devuelve -1 } si a > b { devuelve 1 } devuelve 0 }))
```

```text
[0, 3, 2] 1 4
5 [2, 3, 4, 5] [1, 2, 3] [2, 3, 0]
[1, 4, 9] [3, 4]
24
["a", "b", "c"]
```

## Diccionarios

Un diccionario asocia claves de texto con valores. Se crea vacío con `diccionario()` y se modifica con `d[clave] = valor`. Las claves solo pueden ser texto; el orden de recorrido es el de inserción.

| Función | Devuelve | Qué hace |
|---|---|---|
| `diccionario()` | diccionario | Diccionario nuevo y vacío. |
| `claves(d)` | lista | Lista nueva con las claves, en orden de inserción. |
| `valores(d)` | lista | Lista nueva con los valores, en el mismo orden que `claves(d)`. |
| `quita(d, clave)` | el valor borrado | Borra la clave y devuelve su valor. Error si la clave no existe. |

Operaciones que funcionan sobre diccionarios: `largo(d)` (número de claves), `contiene(d, clave)`, `tipo(d)` (`"diccionario"`), `==` / `!=` (igualdad profunda sin importar el orden), `para clave en d`, `para clave, valor en d`, `d[clave]`, `d[clave] = valor` y `d[clave] += valor` (estas dos últimas con claves existentes para `+=`, `-=`, etc.).

Errores frecuentes:

- Leer una clave que no existe: `El diccionario no tiene la clave "x". Usa contiene(diccionario, "x") para comprobarlo`.
- Usar una clave que no es texto: `Las claves de un diccionario deben ser texto (recibí número)`.
- `quita(d)` sin clave: `"quita" con un diccionario necesita la clave…`.

```chispa
haz d = diccionario()
d["a"] = 1
d["b"] = [2, 3]
muestra(largo(d), claves(d), valores(d), tipo(d))
muestra(contiene(d, "a"), contiene(d, "z"), quita(d, "a"), claves(d))
muestra(d == d, d, cadena(d))
para clave, valor en d { muestra(clave, valor) }
```

```text
2 ["a", "b"] [1, [2, 3]] diccionario
verdad mentira 1 ["b"]
verdad {"b": [2, 3]} {"b": [2, 3]}
b [2, 3]
```

```chispa-error
haz d = diccionario()
muestra(d["nada"])
```

## Dibujo

Las funciones de dibujo pintan en el lienzo del IDE. Fuera del lienzo (terminal, pruebas) no hacen nada y no dan error. El origen `(0, 0)` está arriba a la izquierda; `x` crece a la derecha e `y` hacia abajo. Los colores son textos: cualquier color válido del lienzo (`"#ffd166"`, `"tomato"`, `"rgb(255, 0, 0)"`) o el resultado de `color(...)`.

| Función | Devuelve | Qué hace |
|---|---|---|
| `fondo(color)` | `nada` | Pinta todo el lienzo. |
| `rect(x, y, ancho, alto, color)` | `nada` | Rectángulo relleno con esquina superior izquierda en `(x, y)`. |
| `circulo(x, y, radio, color)` | `nada` | Círculo relleno. Error si `radio < 0`. |
| `aro(x, y, radio, color, [grosor])` | `nada` | Aro sin relleno. Grosor por defecto `2`. Error si `radio < 0` o `grosor < 0`. |
| `brillo(x, y, radio, color)` | `nada` | Resplandor radial centrado en `(x, y)` que se apaga hacia el borde. Error si `radio < 0`. |
| `linea(x1, y1, x2, y2, color, [grosor])` | `nada` | Segmento entre dos puntos. Grosor por defecto `1`. Error si `grosor < 0`. |
| `poligono(puntos, color)` | `nada` | Polígono relleno. `puntos` es una lista de al menos 3 puntos `[x, y]`. |
| `camino(puntos, color, [grosor])` | `nada` | Línea quebrada por una lista de al menos 2 puntos `[x, y]`. Grosor por defecto `2`. |
| `texto(cadena, x, y, tamano, color)` | `nada` | Texto con la línea base en `(x, y)` y tamaño en píxeles. Los cinco argumentos son obligatorios; `tamano` debe ser mayor que 0. |
| `color(r, g, b, [alfa])` | texto | Construye `"rgba(r, g, b, alfa)"`. `r`, `g`, `b` se redondean y se limitan a `0..255`; `alfa` se limita a `0..1` (por defecto `1`). |

Detalles:

- `puntos` debe ser una lista de listas de dos números: `[[x, y], [x, y], …]`. Si un punto está mal formado, el error lo indica.
- `texto` no admite un tamaño por defecto: `texto("hola", 10, 20, "#fff")` es un error (`espera 5 argumentos y recibió 4`).
- Las funciones de dibujo no devuelven nada; no se pueden usar dentro de expresiones esperando un valor.

```chispa
fondo("#05060f")
rect(10, 10, 80, 40, "#ffd166")
circulo(120, 30, 20, color(255, 99, 132))
aro(120, 30, 30, "#4cc9f0", 3)
brillo(60, 90, 60, color(120, 180, 255, 0.4))
linea(0, 0, 100, 100, "#ffffff")
camino([[0, 0], [10, 10], [20, 5]], "#80ffdb")
poligono([[0, 0], [30, 0], [15, 20]], "#ffd166")
texto("hola", 12, 40, 16, "#ffffff")
muestra(tipo(color(1, 2, 3)))
```

```text
texto
```

## Animación

| Función | Devuelve | Qué hace |
|---|---|---|
| `animar(funcion(t))` | `nada` | Pide al entorno que llame a la función en cada cuadro. `t` son los segundos desde el inicio. Sustituye cualquier animación anterior. |
| `detener()` | `nada` | Detiene la animación en curso. |

Detalles:

- **IDE (navegador)**: `animar` programa un bucle de cuadros; cada cuadro recibe el tiempo transcurrido en segundos. El lienzo no se limpia solo: llama a `fondo(...)` al principio de cada cuadro o usa un fondo semitransparente para dejar estela. El botón **Detener** (o `detener()`) cancela la animación.
- **Terminal**: no hay lienzo ni bucle de cuadros. `animar` llama a la función una sola vez con `t = 0` y `detener()` no hace nada.
- **Otros entornos**: el objeto `io` decide qué hacer (ver [api.md](api.md)).
- Un error dentro de la función de animación detiene la animación y se informa con su línea.
- **`animar` no puede usarse dentro de otra animación** para encadenarlas: cada llamada sustituye a la anterior.

```chispa
animar(funcion(t) {
  fondo("#05060f")
  circulo(ancho / 2 + sen(t * 3) * 80, alto / 2, 12, "#ffd166")
  si t > 5 { detener() }
})
```

## Tipos

### `tipo(valor)` → texto

Devuelve el nombre del tipo: `"número"`, `"texto"`, `"booleano"`, `"lista"`, `"diccionario"`, `"función"` o `"nada"`.

```chispa
muestra(tipo(1), tipo("a"), tipo(verdad), tipo([1]), tipo(diccionario()), tipo(raiz), tipo(nada))
```

```text
número texto booleano lista diccionario función nada
```

## Mensajes de error de argumentos

Los errores de argumentos siguen patrones estables:

| Situación | Mensaje (ejemplo) |
|---|---|
| Faltan o sobran argumentos | `"largo" espera 1 argumento y recibió 2` |
| Se esperaba un número | `"raiz": el argumento 1 debe ser un número (recibió texto)` |
| Se esperaba un entero | `"trozo": el argumento 2 debe ser un número entero (recibió número)` |
| Se esperaba un texto | `"mayus": el argumento 1 debe ser un texto (recibió número)` |
| Se esperaba una lista | `"suma": el argumento 1 debe ser una lista (recibió texto)` |
| Se esperaba un diccionario | `"claves": el argumento 1 debe ser un diccionario (recibió lista)` |
| Se esperaba una función | `"mapea": el argumento 2 debe ser una función (recibió número)` |
| Color vacío o que no es texto | `"fondo": el argumento 1 debe ser un color, por ejemplo "#ffd166" (recibió número)` |

Para ver la lista de funciones disponibles desde el código: `Chispa.NATIVAS` (ver [api.md](api.md)).
