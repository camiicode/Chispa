# Manual de Chispa

Chispa es un lenguaje de programación en español. Este manual lo enseña desde cero y sirve como referencia de uso diario. La definición formal está en [especificacion.md](especificacion.md) y cada función nativa en [biblioteca.md](biblioteca.md).

Todos los bloques marcados como `chispa` de esta documentación se ejecutan en las pruebas del repositorio (`npm test`), así que puedes copiarlos y pegarlos con confianza. Los bloques marcados como `chispa-error` son errores a propósito.

## 1. Tu primer programa

Un programa de Chispa es una lista de sentencias. Cada línea hace una cosa:

```chispa
# Los comentarios empiezan con # y llegan hasta el final de la línea.
haz nombre = "mundo"
muestra("¡Hola, {nombre}!")
```

Salida:

```text
¡Hola, mundo!
```

- `haz` crea una variable.
- `muestra(...)` escribe en la consola. Si le das varios valores, los separa con un espacio.
- Dentro de un texto, `{…}` calcula la expresión que hay dentro y la pega en el texto.

Guarda el programa en un archivo `hola.chispa` y ejecútalo de una de estas dos formas:

```bash
node bin/chispa.js ejecutar hola.chispa
```

o abre `app/index.html`, pega el código en el editor y pulsa **Ejecutar** (o `Ctrl + Enter`).

## 2. Variables, constantes y tipos

```chispa
haz edad = 30
haz precio = 19.99
haz activo = verdad
haz vacio = nada
haz frutas = ["manzana", "pera"]
haz persona = diccionario()
fijo DESCUENTO = 0.10

persona["nombre"] = "Ana"

muestra(edad, precio, activo, vacio)
muestra(frutas, largo(frutas), persona)
muestra(tipo(edad), tipo("hola"), tipo(verdad), tipo(frutas), tipo(persona), tipo(nada))
```

Salida:

```text
30 19.99 verdad nada
["manzana", "pera"] 2 {"nombre": "Ana"}
número texto booleano lista diccionario nada
```

| Tipo | Ejemplos | `tipo(x)` devuelve |
|---|---|---|
| Número | `42`, `3.14`, `-7`, `1e3` | `"número"` |
| Texto | `"hola"`, `""` | `"texto"` |
| Booleano | `verdad`, `mentira` | `"booleano"` |
| Lista | `[1, 2, 3]`, `[]` | `"lista"` |
| Diccionario | `diccionario()` | `"diccionario"` |
| Función | `funcion(x) { devuelve x }` | `"función"` |
| Nada | `nada` | `"nada"` |

Reglas de las variables:

- `haz x = valor` crea una variable normal; se puede cambiar después con `x = otro` o `x += 1`.
- `fijo N = valor` crea una constante: no se puede reasignar ni volver a definir en el mismo bloque.
- Cada bloque `{ … }` tiene su propio ámbito. Una variable creada dentro de un `si` no existe fuera.
- `pi`, `tau`, `ancho` y `alto` ya existen y son fijos. `ancho` y `alto` son el tamaño del lienzo en píxeles (960 × 600 en la terminal).
- Una variable normal se puede volver a declarar en el mismo bloque (`haz x = 1` y luego `haz x = 2`); una fija, no.
- Los nombres pueden llevar letras con tilde y eñes (`año`, `canción`), pero no pueden ser palabras clave (`y`, `o`, `no`, `para`, `si`…).

### Valores que cuentan como verdad

En `si`, `mientras`, `y`, `o`, `no`, `filtra` y `mapea`, Chispa decide si un valor es «verdadero» así:

```chispa
si "" { muestra("no sale") } sino { muestra("un texto vacío es mentira") }
si [] { muestra("una lista vacía es verdad") }
si 0 { muestra("no sale") } sino { muestra("el cero es mentira") }
si nada { muestra("no sale") } sino { muestra("nada es mentira") }
si "0" { muestra("el texto 0 es verdad") }
```

Salida:

```text
un texto vacío es mentira
una lista vacía es verdad
el cero es mentira
nada es mentira
el texto 0 es verdad
```

Son mentira: `mentira`, `nada`, `0` (y `-0`), el número `NaN` y el texto vacío `""`. Todo lo demás es verdad, incluidas las listas y los diccionarios vacíos. `NaN` solo sale de operaciones como `infinito - infinito`; `raiz(-1)` es un error.

### Convertir a texto

`cadena(x)` y la interpolación usan las mismas reglas: los textos se muestran tal cual (dentro de una lista o diccionario van entre comillas), los números pierden los ceros sobrantes y los booleanos se muestran como `verdad` o `mentira`.

```chispa
muestra(cadena(42), cadena(2.50), cadena(verdad), cadena(nada))
muestra(cadena([1, "dos", [verdad]]), cadena(diccionario()))
```

Salida:

```text
42 2.5 verdad nada
[1, "dos", [verdad]] {}
```

## 3. Números y operadores

```chispa
muestra(2 + 3 * 4, (2 + 3) * 4, 2 ** 10, -2 ** 2)
muestra(7 % 3, 10 / 4, 2 ** -1, 1e3, 2.5e-2)
```

Salida:

```text
14 20 1024 -4
1 2.5 0.5 1000 0.025
```

Los números son siempre de coma flotante (como en JavaScript). Se escriben con dígitos, punto decimal opcional y exponente opcional (`1e3`, `2.5e-2`).

### Precedencia

De mayor a menor prioridad:

| Nivel | Operadores | Asociatividad |
|---|---|---|
| 1 | `( )`, llamada `f(x)`, índice `l[i]` | — |
| 2 | `**` (potencia) | hacia la derecha (`2 ** 3 ** 2` es `2 ** 9`) |
| 3 | `-x` (menos unario) | — |
| 4 | `*`, `/`, `%` | hacia la izquierda |
| 5 | `+`, `-` | hacia la izquierda |
| 6 | `<`, `>`, `<=`, `>=` | hacia la izquierda |
| 7 | `==`, `!=` | hacia la izquierda |
| 8 | `no` | — |
| 9 | `y` | hacia la izquierda |
| 10 | `o` | hacia la izquierda |

Fíjate: `-2 ** 2` es `-(2 ** 2)` = `-4`, y `no a == b` significa `no (a == b)`.

### Qué hace cada operador

| Operador | Qué hace |
|---|---|
| `+` | Suma números. Si un lado es texto, concatena convirtiendo el otro a texto. Une dos listas en una nueva. |
| `-`, `*`, `/`, `%`, `**` | Solo números. Dividir o sacar el resto entre `0` es un error. |
| `==`, `!=` | Igualdad profunda: listas y diccionarios se comparan por contenido. Valores de tipos distintos son distintos (salvo `1 == 1.0`, que es verdad). |
| `<`, `>`, `<=`, `>=` | Dos números o dos textos (orden alfabético). Mezclar tipos es un error. |
| `y`, `o` | Lógica booleana con cortocircuito: `mentira y (1 / 0 == 0)` no divide; `verdad o …` no evalúa lo de la derecha. Siempre devuelven `verdad` o `mentira`. |
| `no` | Niega la veracidad de lo que sigue. `no 0` es `verdad`. |

```chispa
muestra(1 + 2, "n=" + 5, [1] + [2, 3])
muestra(1 == 1.0, "a" < "b", [1, [2]] == [1, [2]], diccionario() == diccionario())
muestra(verdad y mentira, verdad o mentira, no 0, no "hola")
```

Salida:

```text
3 n=5 [1, 2, 3]
verdad verdad verdad verdad
mentira verdad verdad mentira
```

Comparar tipos distintos con `<` es un error:

```chispa-error
muestra(1 < "2")
```

## 4. Textos

Los textos van entre comillas dobles y pueden ocupar varias líneas. Los escapes son `\n` (salto de línea), `\t` (tabulador), `\r`, `\"` (comilla), `\\` (barra invertida), `\{` y `\}`.

Dentro de un texto, `{expresión}` mete el resultado de la expresión:

```chispa
haz quien = "Ana"
haz n = 3
muestra("Hola, {quien}. Tienes {n * 2} mensajes")
muestra("Una llave: \{ y otra: }")
muestra("comillas: \"fin\"")
muestra("larga: {une(["a", "b"], "-")}")
```

Salida:

```text
Hola, Ana. Tienes 6 mensajes
Una llave: { y otra: }
comillas: "fin"
larga: a-b
```

Una llave `}` suelta dentro de un texto es un carácter normal; solo `{` abre una interpolación. Dentro de las llaves puedes usar cualquier expresión, incluso textos con comillas.

### Índices y funciones de texto

Los textos se pueden indexar y recorrer. Los índices cuentan **caracteres** (puntos de código Unicode), no bytes: `"ñ"` o `"😀"` ocupan un índice. Los índices negativos cuentan desde el final.

```chispa
haz s = "niño"
muestra(s[0], s[1], s[-1], largo(s))
muestra(trozo(s, 0, 3), mayus(s), minus("HOLA"))
muestra(contiene(s, "ñ"), busca(s, "ñ"), reemplaza(s, "o", "a"), invierte("amor"))
```

Salida:

```text
n i o 4
niñ NIÑO hola
verdad 2 niña roma
```

| Función | Qué hace |
|---|---|
| `largo(s)` | Número de caracteres. |
| `mayus(s)`, `minus(s)` | Mayúsculas, minúsculas. |
| `recorta(s)` | Quita espacios (y saltos de línea) del principio y del final. |
| `divide(s, sep)` | Lista de trozos. Con `sep == ""` devuelve la lista de caracteres. |
| `letras(s)` | Lista de caracteres. |
| `une(lista, sep)` | Junta los elementos de una lista en un texto (separador opcional, por defecto `""`). |
| `contiene(s, parte)` | `verdad` si `parte` aparece dentro de `s`. |
| `busca(s, parte)` | Índice de la primera aparición, o `-1` si no está. |
| `reemplaza(s, viejo, nuevo)` | Cambia todas las apariciones de `viejo`. `viejo` no puede ser `""`. |
| `trozo(s, inicio, fin)` | Recorta el texto. `fin` es opcional (hasta el final) y exclusivo. Los negativos cuentan desde el final y los índices fuera de rango se ajustan sin dar error. |
| `invierte(s)` | Texto al revés. |

`trozo` nunca da error por índices fuera de rango: se ajustan solos.

```chispa
muestra(trozo("hola mundo", 5), trozo("hola mundo", -5), trozo("hola mundo", 0, 4), largo(trozo("hola", 3, 1)))
```

Salida:

```text
mundo mundo hola 0
```

## 5. Listas

Una lista es una secuencia ordenada de valores de cualquier tipo. Se escribe entre corchetes.

```chispa
haz l = [10, 20, 30]
muestra(l[0], l[-1], largo(l))

l[1] = 25
l[1] += 5
agrega(l, 40)
muestra(l)

haz sacado = borra(l, 0)
inserta(l, 0, 5)
haz ultimo = quita(l)
muestra(sacado, ultimo, l)

muestra(trozo(l, 1, 3), invierte(l), contiene(l, 20), busca(l, 30))
```

Salida:

```text
10 30 3
[10, 30, 30, 40]
10 40 [5, 30, 30]
[30, 30] [30, 30, 5] mentira 1
```

- `l[i]` lee un elemento; `l[-1]` es el último. Un índice fuera de rango o no entero es un error.
- `l[i] = valor` y `l[i] += valor` cambian un elemento.
- **Las listas son referencias**: si `haz b = a`, `b` apunta a la misma lista que `a`. `agrega`, `quita`, `inserta` y `borra` modifican la lista original; `trozo(l, 0)` o `invierte(l)` devuelven una copia.

### Recorrer y transformar

```chispa
haz numeros = rango(1, 6)
haz dobles = mapea(numeros, funcion(x) { devuelve x * 2 })
haz pares = filtra(numeros, funcion(x) { devuelve x % 2 == 0 })
haz total = acumula(numeros, funcion(a, b) { devuelve a + b }, 0)
muestra(numeros, dobles, pares, total, suma(numeros))

haz personas = [["Ana", 30], ["Luis", 25], ["Eva", 35]]
muestra(ordena(personas, funcion(a, b) { devuelve a[1] - b[1] }))
muestra(une(ordena(["pera", "manzana", "kiwi"]), ", "), ordena([3, 1, 2]))
```

Salida:

```text
[1, 2, 3, 4, 5] [2, 4, 6, 8, 10] [2, 4] 15 15
[["Luis", 25], ["Ana", 30], ["Eva", 35]]
kiwi, manzana, pera [1, 2, 3]
```

| Función | Qué hace |
|---|---|
| `agrega(l, x)` | Añade `x` al final. |
| `quita(l)` | Saca y devuelve el último elemento (o `nada` si está vacía). |
| `inserta(l, i, x)` | Mete `x` antes de la posición `i` (de `0` a `largo(l)`). |
| `borra(l, i)` | Saca y devuelve el elemento de la posición `i` (admite negativos). |
| `suma(l)` | Suma de una lista de números. |
| `rango(a, b)` | Lista de enteros desde `a` hasta `b - 1`. |
| `ordena(l)` | Copia ordenada de números o de textos. No mezcla tipos. |
| `ordena(l, comparador)` | Copia ordenada usando `comparador(a, b)`, que debe devolver un número negativo, cero o positivo. |
| `trozo(l, inicio, fin)` | Copia recortada, con las mismas reglas que en textos. |
| `contiene(l, x)`, `busca(l, x)` | Búsqueda por igualdad profunda: `contiene([[1, 2]], [1, 2])` es `verdad`. |
| `mapea(l, fn)` | Lista nueva con `fn(x)` para cada elemento. |
| `filtra(l, fn)` | Lista nueva con los elementos para los que `fn(x)` es verdad. |
| `acumula(l, fn, inicio)` | Reduce la lista: `fn(acumulado, x)` en cada paso. |

## 6. Diccionarios

Un diccionario guarda valores asociados a claves de texto. Se crea con `diccionario()` y se recorre con `para clave en d` o, si quieres clave y valor a la vez, con `para clave, valor en d`.

```chispa
haz edades = diccionario()
edades["Ana"] = 30
edades["Luis"] = 25
edades["Ana"] += 1

muestra(edades, largo(edades))
muestra(contiene(edades, "Luis"), contiene(edades, "Eva"))
muestra(claves(edades), valores(edades))
muestra(edades["Ana"])
```

Salida:

```text
{"Ana": 31, "Luis": 25} 2
verdad mentira
["Ana", "Luis"] [31, 25]
31
```

- Las claves deben ser texto. El orden es el de inserción (las claves actualizadas conservan su sitio).
- `d[clave]` lee el valor; si la clave no existe es un **error** (no devuelve `nada`). Compruébala antes con `contiene(d, clave)`.
- `d[clave] = valor` crea o actualiza. `d[clave] += n` exige que la clave ya exista.
- `quita(d, clave)` borra la clave y devuelve su valor; `largo(d)` cuenta claves; `claves(d)` y `valores(d)` devuelven listas nuevas.
- Dos diccionarios son iguales (`==`) si tienen las mismas claves con los mismos valores, aunque el orden sea distinto.

```chispa
haz inventario = diccionario()
inventario["manzanas"] = 4
inventario["peras"] = 7

para fruta, cantidad en inventario {
  muestra(fruta, "→", cantidad)
}

haz copia = diccionario()
para fruta, cantidad en inventario { copia[fruta] = cantidad }
muestra(inventario == copia, quita(inventario, "peras"), largo(inventario))
```

Salida:

```text
manzanas → 4
peras → 7
verdad 7 1
```

Con `para clave en d` se recorre solo la clave; con `para clave, valor en d`, las dos variables son fijas en cada vuelta. Las dos formas recorren una instantánea del diccionario: puedes modificar `d` dentro del bucle sin romper el recorrido.

Leer una clave que no existe es un error:

```chispa-error
haz d = diccionario()
d["a"] = 1
muestra(d["b"])
```

## 7. Decisiones y bucles

```chispa
haz nota = 7
si nota >= 9 {
  muestra("sobresaliente")
} sino si nota >= 5 {
  muestra("aprobado")
} sino {
  muestra("suspenso")
}

# Una sola sentencia puede llevar un "si" al final
muestra("justo") si nota == 7
```

Salida:

```text
aprobado
justo
```

### Los cuatro bucles

```chispa
haz x = 0
mientras x < 3 {
  x += 1
  muestra("mientras", x)
}

repite 2 veces como i {
  muestra("repite", i)
}

repite 2 veces {
  muestra("repite sin variable")
}

para i en 0..3 {
  muestra("rango", i)
}

para letra en "sol" {
  muestra("letra", letra)
}

muestra("impar") si x % 2 == 1
```

Salida:

```text
mientras 1
mientras 2
mientras 3
repite 0
repite 1
repite sin variable
repite sin variable
rango 0
rango 1
rango 2
letra s
letra o
letra l
impar
```

| Forma | Qué hace |
|---|---|
| `mientras condición { … }` | Repite mientras la condición sea verdad. |
| `repite n veces como i { … }` | Repite `n` veces con `i` de `0` a `n - 1`. Sin `como`, no hay variable. |
| `para i en a..b { … }` | Recorre los enteros desde `a` hasta `b - 1` (**el final no entra**). De uno en uno. |
| `para i en a..b..paso { … }` | Igual, avanzando `paso` (positivo o negativo; no puede ser `0`). Ejemplo: `para i en 0..10..2` da `0, 2, 4, 6, 8`. |
| `para x en colección { … }` | Recorre una lista (cada valor), un texto (cada carácter) o un diccionario (cada clave). |
| `para clave, valor en d { … }` | Recorre un diccionario con clave y valor a la vez. |

Detalles importantes:

- `para x en colección` recorre una **copia** de la colección: puedes añadir o quitar elementos dentro del bucle sin afectar al recorrido.
- La variable del bucle es fija dentro de cada vuelta: no se puede reasignar. Cada vuelta tiene su propia variable, así que las funciones que crees dentro recuerdan su valor.
- `rompe` sale del bucle; `sigue` salta a la siguiente vuelta. Solo funcionan dentro de un bucle (no cruzan funciones).
- Un rango vacío o al revés (`5..5`, `5..1`) no da vueltas. Con paso negativo el orden se invierte: `para i en 10..0..-2` da `10, 8, 6, 4, 2`. El paso `0` es un error.
- Con dos nombres, `para clave, valor en …` solo acepta diccionarios.
- El `si` al final (`muestra("justo") si nota == 7`) debe ir en la **misma línea** que la expresión. Un `si` al principio de una línea es siempre una sentencia `si` normal, aunque la línea anterior acabe con una llamada o una expresión.

```chispa
haz pares = []
para n en 0..10 {
  si n % 2 != 0 { sigue }
  si n > 6 { rompe }
  agrega(pares, n)
}
muestra(pares)
```

Salida:

```text
[0, 2, 4, 6]
```

## 8. Funciones

```chispa
funcion saludar(nombre, saludo) {
  devuelve "{saludo}, {nombre}!"
}

funcion factorial(n) {
  si n <= 1 { devuelve 1 }
  devuelve n * factorial(n - 1)
}

haz doble = funcion(x) { devuelve x * 2 }

muestra(saludar("Ana", "Hola"), factorial(5), doble(21))
muestra(tipo(doble), doble)
```

Salida:

```text
Hola, Ana! 120 42
función <función anónima>
```

- `funcion nombre(a, b) { … }` declara una función fija en el bloque actual. Se puede llamar antes de su línea: las funciones declaradas se definen al entrar en el bloque. Por ser fijas, no se pueden redefinir en el mismo bloque (sí en un bloque interior, donde se sombrean).
- `funcion(x) { … }` crea una función anónima: se puede guardar en una variable, en una lista, pasar como argumento o devolver.
- Las llamadas exigen **exactamente** los parámetros declarados: no hay argumentos opcionales ni valores por defecto.
- `devuelve valor` termina la función y devuelve el valor. `devuelve` sin valor devuelve `nada`. Si una función termina sin `devuelve`, devuelve `nada`.
- Las funciones se pueden llamar a sí mismas (recursión). El límite es de 1200 llamadas anidadas.

### Módulos (`usar` y `exporta`)

Un programa puede repartirse en varios archivos `.chispa`. `usar "util.chispa"` carga otro archivo una sola vez, en su propio ámbito, y `exporta` decide qué nombres salen de él. Las rutas se resuelven desde el archivo que escribe `usar`.

```chispa
usar "saludos.chispa"

muestra(saludar("Ana"))
muestra(idioma)
```

Salida:

```text
Hola, Ana
español
```

En `saludos.chispa` (en la carpeta de pruebas existe como módulo virtual) habría algo así:

```chispa
fijo idioma = "español"
haz privado = "esto no se exporta"

funcion saludar(nombre) {
  devuelve "Hola, " + nombre
}

exporta saludar, idioma
```

- `usar` solo funciona con un texto fijo (`usar "ruta.chispa"`), no con una ruta calculada.
- El módulo tiene su **propio ámbito**: no ve las variables de quien lo importa, y lo que no exporta no se puede usar fuera.
- Las funciones declaradas del módulo se elevan como en cualquier bloque y pueden exportarse antes o después de su línea.
- Los nombres importados son **fijos** en el ámbito actual. Si dos módulos exportan el mismo nombre, el segundo `usar` da error. Repetir el mismo `usar` en el mismo ámbito no hace nada.
- Un módulo se ejecuta **una sola vez** por intérprete, aunque lo importen varios archivos. `usar` dentro de un módulo resuelve la ruta desde ese módulo.
- Las dependencias circulares dan error (`Dependencia circular entre módulos`).
- En la CLI, ejecutar o verificar un programa con módulos resuelve las rutas desde el archivo del programa. En el IDE del navegador no hay archivos: `usar` da error. Desde JavaScript se puede pasar un resolvedor (ver [api.md](api.md)).
- `exporta` también se acepta en el programa principal; ahí no hace nada.

### Cierres

Una función recuerda las variables del lugar donde nació, aunque ese lugar ya haya terminado:

```chispa
funcion contador() {
  haz n = 0
  devuelve funcion() {
    n += 1
    devuelve n
  }
}

haz c = contador()
muestra(c(), c(), c(), contador()())
```

Salida:

```text
1 2 3 1
```

Cada vuelta de un bucle crea su propia variable, así que esto también funciona:

```chispa
haz funciones = []
para i en 0..3 {
  agrega(funciones, funcion() { devuelve i })
}
muestra(funciones[0](), funciones[1](), funciones[2]())
```

Salida:

```text
0 1 2
```

Pasar el número equivocado de argumentos es un error:

```chispa-error
funcion sumar(a, b) { devuelve a + b }
sumar(1)
```

## 9. Errores

Chispa distingue dos momentos para un error:

1. **Antes de ejecutar** (verificador estático): errores de sintaxis, variables que no existen, cambios a valores fijos, `devuelve`/`rompe`/`sigue` fuera de sitio y parámetros repetidos. El IDE y la CLI muestran estos errores y no ejecutan nada.
2. **Durante la ejecución**: división entre cero, índice fuera de rango, clave que no existe, tipo equivocado, argumentos incorrectos, `error("…")`, demasiados pasos o demasiada recursión.

Cualquier error del segundo tipo se puede atrapar con `intentar` / `atrapa`:

```chispa
funcion dividir(a, b) {
  si b == 0 { error("no puedo dividir entre cero") }
  devuelve a / b
}

intentar {
  muestra(dividir(10, 2))
  muestra(dividir(1, 0))
  muestra("esto no se ve")
} atrapa e {
  muestra("Falló en la línea", e["linea"], ":", e["mensaje"])
}
```

Salida:

```text
5
Falló en la línea 2 : no puedo dividir entre cero
```

- `error(mensaje)` lanza un error propio; `mensaje` debe ser texto.
- `atrapa e` recibe un **diccionario** con dos claves: `"mensaje"` (el texto del error) y `"linea"` (la línea donde ocurrió).
- El nombre después de `atrapa` es opcional: `intentar { … } atrapa { … }`.
- La variable de `atrapa` es fija.
- Lo que se ejecuta después del error dentro del `intentar` se salta, y la ejecución sigue en el `atrapa`.
- `intentar` **no** atrapa `devuelve`, `rompe` ni `sigue`: si dentro de un `intentar` hay un `devuelve`, la función devuelve; si hay un `rompe`, se rompe el bucle que contiene el `intentar`.
- Los errores también se pueden atrapar cuando los produce el propio lenguaje:

```chispa
intentar {
  haz a = 1
  haz b = 0
  muestra(a / b)
} atrapa e {
  muestra(e["mensaje"], e["linea"])
}
```

Salida:

```text
No puedo dividir entre cero 4
```

Un error que nadie atrapa detiene el programa y se muestra con su línea:

```chispa-error
error("algo salió mal")
```

## 10. Dibujo y animación

En el IDE, el programa se ejecuta sobre un lienzo. El origen `(0, 0)` está en la esquina superior izquierda: `x` crece hacia la derecha e `y` hacia abajo. Las medidas están en píxeles y `ancho` y `alto` son el tamaño actual del lienzo.

Los colores son textos con cualquier formato que entienda el lienzo (`"#ffd166"`, `"tomato"`, `"rgb(255, 0, 0)"`) o valores creados con `color(r, g, b, alfa)`.

```chispa
fondo("#05060f")
rect(40, 40, 120, 80, color(255, 179, 71, 0.85))
circulo(300, 120, 40, "#ffd166")
aro(300, 120, 60, "#4cc9f0", 4)
linea(20, 300, 400, 300, "#ffffff", 2)
camino([[20, 340], [120, 380], [220, 330]], "#80ffdb", 3)
poligono([[300, 300], [360, 380], [240, 380]], color(255, 99, 132))
brillo(420, 80, 120, color(120, 180, 255, 0.35))
texto("hola, lienzo", 20, 30, 20, "#ffd166")
```

| Función | Qué dibuja |
|---|---|
| `fondo(color)` | Pinta todo el lienzo. |
| `rect(x, y, ancho, alto, color)` | Rectángulo relleno. |
| `circulo(x, y, radio, color)` | Círculo relleno. |
| `aro(x, y, radio, color, grosor)` | Aro sin relleno (`grosor` opcional, por defecto 2). |
| `brillo(x, y, radio, color)` | Resplandor radial que se apaga hacia el borde. |
| `linea(x1, y1, x2, y2, color, grosor)` | Segmento (`grosor` opcional, por defecto 1). |
| `poligono(puntos, color)` | Polígono relleno; al menos 3 puntos `[x, y]`. |
| `camino(puntos, color, grosor)` | Línea quebrada por los puntos; grosor por defecto 2. |
| `texto(cadena, x, y, tamaño, color)` | Texto; los cinco argumentos son obligatorios. |
| `color(r, g, b, alfa)` | Texto de color `rgba(...)`; `alfa` entre 0 y 1 (por defecto 1). |

Las funciones de dibujo devuelven `nada` y no dan error fuera del lienzo: en la terminal simplemente no hacen nada.

### Animación

`animar(funcion(t) { … })` llama a la función en cada cuadro. `t` son los segundos transcurridos desde que empezó la animación.

```chispa
animar(funcion(t) {
  fondo("#05060f")
  haz x = ancho / 2 + sen(t * 2) * 120
  circulo(x, alto / 2, 18, "#ffd166")
})
```

- El lienzo **no se borra solo**: llama a `fondo(...)` al principio de cada cuadro (o usa un fondo con transparencia, como `"rgba(4, 7, 15, 0.28)"`, para dejar estela).
- Llamar a `animar` otra vez sustituye la animación anterior. En el IDE, el botón cambia a **Detener**; también puedes llamar a `detener()` desde el código.
- Cada cuadro tiene su propio límite de 2 500 000 pasos.
- `ancho` y `alto` cambian si se redimensiona la ventana; el IDE vuelve a ejecutar el programa con las medidas nuevas.
- En la terminal no hay lienzo: `animar` ejecuta la función **una vez** con `t = 0` y `detener()` no hace nada.

```chispa
animar(funcion(t) {
  fondo("#05060f")
  circulo(ancho / 2, alto / 2, 10 + t * 20, "#ffd166")
  si t > 2 { detener() }
})
```

## 11. El verificador estático

Antes de ejecutar, Chispa revisa el programa con `Chispa.revisar(codigo)`, que devuelve errores y avisos por separado (`Chispa.verificar` devuelve solo los errores). El IDE y `chispa ejecutar` lo hacen automáticamente; `chispa verificar archivo.chispa` lo hace sin ejecutar.

**Errores** (impiden ejecutar):

- Errores de sintaxis (con línea).
- Variables que se leen o se asignan sin existir en ningún ámbito visible. Si el nombre se parece a otro visible o a una nativa, propone el más cercano: `No existe la variable "precioo". ¿Quisiste decir "precio"?`.
- Cambios a valores fijos (`fijo`, funciones declaradas, `pi`, `tau`, `ancho`, `alto` y las funciones nativas) y redefiniciones de un fijo en el mismo bloque.
- `devuelve` fuera de una función y `rompe`/`sigue` fuera de un bucle.
- Parámetros repetidos en una función.
- Número incorrecto de argumentos en una llamada directa a una función nativa (por ejemplo `texto("hola", 10, 20, "#fff")` o `circulo(1, 2, 3)`). Las llamadas indirectas a través de una variable no se pueden comprobar estáticamente.

**Avisos** (se muestran pero no impiden ejecutar):

- Variables, parámetros y funciones que se declaran y nunca se usan. Los nombres que empiezan por `_` no se avisan. En el IDE se ven con `⚠` en la consola; en `chispa verificar` se imprimen y el código de salida sigue siendo 0.

No informa de (y se descubren al ejecutar): tipos equivocados, número de argumentos en llamadas indirectas, índices fuera de rango, claves inexistentes, división entre cero ni bucles infinitos.

```chispa-error
haz precio = 10
muestra(precio)
muestra(precioo)
```

En ese ejemplo, el verificador señala la línea 3: `No existe la variable "precioo". ¿Quisiste decir "precio"?`, y no llega a ejecutar las líneas anteriores.

## 12. Límites

| Límite | Valor |
|---|---|
| Pasos por ejecución | 2 000 000 (2 500 000 por cuadro en el IDE) |
| Llamadas anidadas (recursión) | 1200 |
| Tamaño de un texto | sin límite práctico (memoria) |
| Números | coma flotante de 64 bits (IEEE 754) |

Si un programa supera los pasos permitidos (por ejemplo, un `mientras verdad` sin salida), se detiene con el error `El programa dio demasiados pasos. ¿Hay un bucle infinito?`.

Chispa puede calcular cualquier cosa que se pueda calcular: tiene estado mutable, `mientras`, listas que crecen y recursión. En abstracto es Turing-completa. Con estos límites, en cambio, todo programa termina. Los detalles formales están en [especificacion.md](especificacion.md).

## 13. Errores comunes y cómo evitarlos

| Lo que escribiste | Lo que pasa | Qué hacer |
|---|---|---|
| `haz y = 1` | Error de sintaxis | `y`, `o` y `no` son palabras clave. Usa otros nombres: `a`, `b`, `py`… |
| `para i en 1..10` esperando incluir el 10 | No entra el 10 | Usa `1..11`. |
| `haz x = 1` dentro de un `si` y usar `x` fuera | El verificador dice que no existe | Declárala fuera o usa el valor dentro. |
| `fijo N = 1` y luego `N = 2` | Error de fijo | Usa `haz` si va a cambiar. |
| `haz d = diccionario()` y `d["x"]` sin crear la clave | Error de clave inexistente | Comprueba con `contiene(d, "x")` o asígnala antes. |
| `d[1] = "algo"` | Las claves deben ser texto | Usa `"1"`. |
| `texto("hola", x, y, "#fff")` | Error: faltan argumentos | Pasa el tamaño: `texto("hola", x, y, 16, "#fff")`. |
| `ordena([1, "a"])` | Error: no mezcla tipos | Ordena con un comparador o separa por tipo. |
| `l[0.5]` | El índice debe ser entero | Redondea con `piso`, `techo` o `redondea`. |
| `"hola" - 1` | `-` solo opera con números | Convierte con `cadena` y usa `+` para concatenar. |
| `1 / 0` | Error de división entre cero | Comprueba el divisor antes. |
| Un `animar` sin `fondo` | El dibujo se queda pegado | Llama a `fondo(...)` en cada cuadro. |

## 14. Recetas

### Contar palabras con un diccionario

```chispa
haz frase = "una chispa enciende otra chispa"
haz cuenta = diccionario()

para palabra en divide(frase, " ") {
  si contiene(cuenta, palabra) {
    cuenta[palabra] += 1
  } sino {
    cuenta[palabra] = 1
  }
}

para palabra en claves(cuenta) {
  muestra(palabra, "→", cuenta[palabra])
}
```

Salida:

```text
una → 1
chispa → 2
enciende → 1
otra → 1
```

### Ordenar por frecuencia (de mayor a menor)

```chispa
haz cuenta = diccionario()
para palabra en divide("a b a c a b", " ") {
  si contiene(cuenta, palabra) { cuenta[palabra] += 1 } sino { cuenta[palabra] = 1 }
}

haz ordenadas = ordena(claves(cuenta), funcion(a, b) {
  si cuenta[a] == cuenta[b] { devuelve 0 }
  si cuenta[a] > cuenta[b] { devuelve -1 }
  devuelve 1
})

muestra(une(ordenadas, ", "))
```

Salida:

```text
a, b, c
```

### Filtrar, transformar y sumar

```chispa
haz precios = [12.5, 7, 30, 4.25, 18]
haz caros = filtra(precios, funcion(p) { devuelve p >= 10 })
haz conIva = mapea(caros, funcion(p) { devuelve redondea(p * 1.21 * 100) / 100 })
muestra(caros, conIva, suma(conIva))
```

Salida:

```text
[12.5, 30, 18] [15.13, 36.3, 21.78] 73.21
```

### Generar una onda y dibujarla

```chispa
fondo("#05060f")
haz puntos = []
para i en 0..40 {
  haz x = i * 8
  agrega(puntos, [x, alto / 2 + sen(x * 0.05) * 60])
}
camino(puntos, "#ffd166", 2)
```

En el IDE, ese programa dibuja una onda dorada en el lienzo. También se puede avanzar de 8 en 8 con un rango con paso: `para i en 0..40..8`; `x` sería `i * 8` evitando el 40.

## Siguientes pasos

- [biblioteca.md](biblioteca.md): todas las funciones nativas con detalle.
- [especificacion.md](especificacion.md): la definición formal del lenguaje.
- [cli.md](cli.md): la herramienta de línea de comandos y el REPL.
- [api.md](api.md): usar Chispa desde tus propios programas de JavaScript.
- [AGENTS.md](../AGENTS.md): resumen y trampas para agentes de IA que escriben Chispa.
