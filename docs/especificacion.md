# Especificación del lenguaje Chispa — versión 1.3.0

Documento normativo. Define la sintaxis, las reglas estáticas y la semántica de Chispa 1.3.0. La implementación de referencia es `lang.js`; cualquier otra implementación (el IDE, la CLI, integraciones) debe coincidir con lo que aquí se describe.

Palabras clave normativas: **debe** (obligatorio), **no debe** (prohibido), **puede** (permitido u opcional).

## 1. Alcance y versionado

- Esta especificación cubre el lenguaje y su biblioteca estándar.
- Chispa usa versionado semántico `MAYOR.MENOR.PARCHE`:
  - `PARCHE`: corrige comportamiento defectuoso sin cambiar programas válidos.
  - `MENOR`: añade funciones o sintaxis compatible con los programas existentes.
  - `MAYOR`: cambia o retira comportamiento; los programas antiguos pueden dejar de funcionar.
- Los hitos de desarrollo siguen `MILESTONE-X.Y.Z` e `HOTFIX-X.Y.Z` (ver `ROADMAP.md`).
- Versión actual: **1.3.0**.

## 2. Modelo de ejecución

1. El código fuente (texto) se convierte en tokens (**análisis léxico**).
2. Los tokens se convierten en un árbol de sintaxis (**análisis sintáctico**). El primer error de sintaxis detiene el proceso.
3. Opcionalmente, el árbol se revisa con el **verificador estático** (§9), que devuelve una lista de problemas sin ejecutar nada.
4. El **intérprete** recorre el árbol y ejecuta las sentencias en orden, de arriba abajo.

- El programa de nivel superior es una secuencia de sentencias que se ejecuta en el **ámbito global**. El ámbito global contiene, como fijas, todas las funciones nativas y las constantes `pi`, `tau`, `ancho` y `alto`.
- Las **funciones declaradas con nombre** (`funcion nombre(...) { … }`) se definen al entrar en su bloque, antes de ejecutar cualquier otra sentencia del bloque (véase §7.4).
- Chispa es de **tipado dinámico**: los tipos se comprueban en cada operación, no antes de ejecutar.
- Cualquier error de ejecución lanza un `ErrorChispa` con un mensaje y una línea. Si nadie lo atrapa con `intentar`/`atrapa`, el programa se detiene.
- Límites que toda implementación **debe** aplicar (configurables):
  - Pasos de ejecución: 2 000 000 por programa; el IDE usa 2 500 000 por cuadro de animación.
  - Llamadas anidadas: 1200.

### 2.1 Memoria y valores

- Un programa no reserva memoria de forma explícita ni la libera: no hay punteros, ni `reserva`, ni `libera`.
- Cada ámbito es una tabla nombre → `{ valor, fijo }` con un enlace al ámbito padre.
- Los números, textos, booleanos y `nada` son valores inmutables. Un texto no se modifica: las funciones que lo cambian devuelven otro texto.
- Las listas y los diccionarios son **referencias**. Asignar una variable no copia: dos nombres pueden apuntar a la misma lista.
- La memoria la gestiona el anfitrión (JavaScript) con su recolector de basura. Chispa no expone direcciones ni permite leer memoria ajena.
- Una función guarda el ámbito donde nació (cierre) por referencia. Mientras la función viva, ese ámbito y sus valores siguen vivos.
- No hay tope fijo para el tamaño de una lista, un diccionario o un texto; el tope real es la memoria disponible. El límite de pasos acota cuánto se calcula, no cuánta memoria se usa.

## 3. Léxico

### 3.1 Espacios y comentarios

- Espacios en blanco: espacio (U+0020), tabulador, retorno de carro y salto de línea. Se ignoran, salvo para contar líneas.
- Cada salto de línea incrementa el contador de líneas (también dentro de textos multilínea y de interpolaciones).
- `#` inicia un comentario que llega hasta el final de la línea. Dentro de un texto, `#` es un carácter normal.
- Las sentencias no necesitan separador: la gramática las delimita.

### 3.2 Identificadores

- Un identificador empieza por una letra Unicode (`\p{L}`) o `_` y continúa con letras, dígitos Unicode (`\p{N}`) o `_`.
- No puede ser una palabra clave ni un literal reservado.
- Ejemplos válidos: `edad`, `año`, `canción`, `_privado`, `dato2`. No válidos: `2dato`, `y`, `si`, `verdad`.

### 3.3 Palabras clave y literales

- **Palabras clave** (21): `haz`, `fijo`, `si`, `sino`, `mientras`, `repite`, `veces`, `como`, `para`, `en`, `funcion`, `devuelve`, `rompe`, `sigue`, `intentar`, `atrapa`, `y`, `o`, `no`, `usar`, `exporta`.
- **Literales reservados** (3): `verdad`, `mentira`, `nada`.

La lista canónica está en `Chispa.PALABRAS_CLAVE` y `Chispa.LITERALES`.

### 3.4 Números

- Forma: `\d+(\.\d+)?([eE][+-]?\d+)?`.
  - Parte entera obligatoria: `.5` no es un número válido.
  - Parte decimal opcional; si hay punto, debe haber al menos un dígito después.
  - Exponente opcional: `1e3`, `2.5e-2`, `1E+2`.
- No hay enteros separados de decimales, ni hexadecimales, ni separadores de miles (`1_000` es inválido).
- El valor es el número de coma flotante binaria de 64 bits (IEEE 754) más cercano.

### 3.5 Textos

- Se escriben entre comillas dobles `"…"` y pueden contener saltos de línea.
- **Escapes**: `\n` (salto de línea), `\t` (tabulador), `\r` (retorno), `\"` (comilla), `\\` (barra invertida), `\{` y `\}` (llaves literales). Cualquier otro `\x` es un error léxico: `Escape desconocido "\\x"`.
- Un texto sin cerrar produce el error `Falta cerrar el texto con "` en la línea donde abrió.
- **Interpolación**: un `{` dentro del texto abre una expresión que termina en su `}` correspondiente (las llaves internas se equilibran). Dentro de la expresión se pueden usar textos con comillas. La expresión no puede estar vacía.
  - Error si falta la llave de cierre: `Falta cerrar "}" dentro del texto`.
  - Error si la expresión está vacía: `Las llaves {} dentro de un texto necesitan una expresión adentro`.
  - Los errores dentro de la expresión se informan como `Dentro de {…}: <mensaje>` en la línea del `{`.
  - El resultado de cada expresión se convierte a texto y se concatena (misma regla que el operador interno `++`, §6.2).
- Un `}` suelto fuera de una interpolación es un carácter literal.
- Un texto con interpolación no es un único valor: es una concatenación de sus trozos.

### 3.6 Operadores y puntuación

Reconocidos por coincidencia más larga:

| Categoría | Tokens |
|---|---|
| Operadores de dos o tres caracteres | `**` `==` `!=` `<=` `>=` `+=` `-=` `*=` `/=` `%=` `..` |
| Operadores de un carácter | `+` `-` `*` `/` `%` `<` `>` `=` |
| Puntuación | `(` `)` `{` `}` `[` `]` `,` |

Cualquier otro símbolo (por ejemplo `!`, `@`, `;`, `.` suelto) produce `No reconozco el símbolo "x"`. El punto solo aparece en números y en `..`.

## 4. Gramática

Gramática EBNF del lenguaje (ε = vacío; `{ x }` = cero o más; `[ x ]` = opcional):

```ebnf
programa        = { sentencia } ;

bloque          = "{" { sentencia } "}" ;

sentencia       = "haz" id "=" expresion
                | "fijo" id "=" expresion
                | "si" expresion bloque [ "sino" ( bloque | sentencia_si ) ]
                | "mientras" expresion bloque
                | "repite" expresion "veces" [ "como" id ] bloque
                | "para" id [ "," id ] "en" expresion [ ".." expresion [ ".." expresion ] ] bloque
                | "usar" texto
                | "exporta" id { "," id }
                | "funcion" id parametros bloque
                | "devuelve" [ expresion ]
                | "rompe"
                | "sigue"
                | "intentar" bloque "atrapa" [ id ] bloque
                | asignacion
                | expresion [ "si" expresion ] ;

sentencia_si    = "si" expresion bloque [ "sino" ( bloque | sentencia_si ) ] ;

asignacion      = ( id | postfijo "[" expresion "]" ) op_asignacion expresion ;
op_asignacion   = "=" | "+=" | "-=" | "*=" | "/=" | "%=" ;

parametros      = "(" [ id { "," id } ] ")" ;

expresion       = exp_o ;
exp_o           = exp_y { "o" exp_y } ;
exp_y           = exp_no { "y" exp_no } ;
exp_no          = "no" exp_no | exp_igualdad ;
exp_igualdad    = exp_comparacion { ( "==" | "!=" ) exp_comparacion } ;
exp_comparacion = exp_suma { ( "<" | ">" | "<=" | ">=" ) exp_suma } ;
exp_suma        = exp_producto { ( "+" | "-" ) exp_producto } ;
exp_producto    = exp_unario { ( "*" | "/" | "%" ) exp_unario } ;
exp_unario      = "-" exp_unario | exp_potencia ;
exp_potencia    = postfijo [ "**" exp_unario ] ;
postfijo        = primario { "(" [ argumentos ] ")" | "[" expresion "]" } ;
primario        = numero | texto | "verdad" | "mentira" | "nada" | id
                | lista | "(" expresion ")" | funcion_anonima ;
funcion_anonima = "funcion" parametros bloque ;
lista           = "[" [ expresion { "," expresion } [ "," ] ] "]" ;
argumentos      = expresion { "," expresion } ;
```

Aclaraciones de la gramática:

- **`para`**: tras `en` se analiza una expresión. Si el siguiente token es `..`, hay un rango (`desde..hasta` o `desde..hasta..paso`); si no, se recorre una colección. `..` no es un operador de expresión: solo existe ahí.
- **`para` con dos nombres**: `para clave, valor en d` solo es válido para colecciones; con un rango es un error de sintaxis. En una colección debe ser un diccionario (error al ejecutar si no).
- **`usar`**: la ruta debe ser un texto literal sin interpolación. **`exporta`**: lista de identificadores separados por comas.
- **`si` al final**: solo se admite después de una sentencia que es una expresión suelta (`muestra("x") si cond`) y solo si el token `si` está en la **misma línea** que el final de la expresión. Un `si` al principio de una línea es siempre una sentencia `si`. No se aplica a asignaciones.
- **`funcion`**: si va seguido de un identificador es una declaración con nombre; si va seguido de `(` es una expresión de función anónima.
- **Listas**: se admite coma final `[1, 2,]`. En llamadas y parámetros no.
- **`argumentos` y `lista`**: vacíos permitidos (`f()`, `[]`).

Precedencia (de mayor a menor): postfijo (llamada, índice) → `**` (derecha) → `-` unario → `* / %` → `+ -` → `< > <= >=` → `== !=` → `no` → `y` → `o`.

## 5. Tipos, valores e igualdad

### 5.1 Tipos

| Tipo (`tipo(x)`) | Valores | Notas |
|---|---|---|
| `"número"` | Números IEEE 754 de 64 bits | Sin distinción entero/decimal. |
| `"texto"` | Cadenas de caracteres Unicode | Inmutables. Índices por punto de código. |
| `"booleano"` | `verdad`, `mentira` | |
| `"lista"` | Secuencias ordenadas mutables | Semántica de referencia. |
| `"diccionario"` | Mapas clave→valor mutables | Claves de texto; orden de inserción. |
| `"función"` | Funciones de usuario (con cierre) o nativas | Se comparan por identidad. |
| `"nada"` | `nada` | Ausencia de valor. |

### 5.2 Igualdad (`==`, `!=`)

Dos valores son iguales si:

- Son el mismo valor primitivo (números: igual valor; textos: mismos caracteres; booleanos; `nada`).
- Son ambos números `NaN` (iguales entre sí, aunque `NaN` no suele poder construirse).
- Son listas de la misma longitud con elementos iguales (igualdad profunda).
- Son diccionarios con exactamente las mismas claves y valores iguales (sin importar el orden).
- Son la misma función (misma referencia).

En cualquier otro caso no son iguales. Valores de tipos distintos nunca son iguales. `!=` es la negación de `==`.

### 5.3 Veracidad

Son **falsos**: `mentira`, `nada`, el número `0` (incluido `-0`), el número `NaN` y el texto vacío `""`. Todo lo demás es **verdadero**, incluidas las listas y diccionarios vacíos y cualquier función. (`NaN` solo aparece con operaciones como `infinito - infinito`; `raiz(-1)` es un error.) Se usa en `si`, `mientras`, `y`, `o`, `no`, `filtra` y `mapea`.

### 5.4 Conversión a texto (`aTexto`)

| Valor | Resultado | Dentro de lista o diccionario |
|---|---|---|
| `nada` | `nada` | `nada` |
| número `NaN` | `NaN` | `NaN` |
| `Infinity` / `-Infinity` | `infinito` / `-infinito` | igual |
| número entero | dígitos sin decimales (`42`) | igual |
| otro número | como mucho 12 cifras significativas (`0.1 + 0.2` → `0.3`) | igual |
| texto | tal cual | entre comillas JSON (`"hola"`) |
| booleano | `verdad` / `mentira` | igual |
| lista | `[a, b, …]` (elementos en modo colección) | igual |
| diccionario | `{"clave": valor, …}` en orden de inserción (valores en modo colección) | igual |
| función con nombre | `<función nombre>` | igual |
| función anónima | `<función anónima>` | igual |
| función nativa | `<función nombre>` | igual |

## 6. Expresiones

### 6.1 Orden de evaluación

- Operadores binarios: primero el operando izquierdo y luego el derecho, salvo `y` y `o`, que cortocircuitan.
- Llamadas: se evalúa la función y después los argumentos de izquierda a derecha.
- Listas: elementos de izquierda a derecha.
- Las listas y diccionarios son referencias: evaluar una variable que los contiene no los copia.

### 6.2 Operadores

| Operador | Requisitos | Resultado |
|---|---|---|
| `++` (interno, interpolación) | cualquiera | `aTexto(izq) + aTexto(der)` |
| `+` | dos números → suma. Si al menos uno es texto → concatenación `aTexto(a) + aTexto(b)`. Dos listas → lista nueva concatenada. | número, texto o lista |
| `-` `*` `/` `%` `**` | dos números | número. `/` y `%` con divisor `0` → error `No puedo dividir entre cero`. `%` sigue el signo del dividendo (como en JavaScript). |
| `==` `!=` | cualquiera | booleano según §5.2 |
| `<` `>` `<=` `>=` | dos números, o dos textos | booleano. Textos: orden lexicográfico por unidades de código. Mezclar tipos → error `No puedo comparar X con Y`. |
| `y` | cualquiera | booleano. Evalúa el derecho solo si el izquierdo es verdadero. |
| `o` | cualquiera | booleano. Evalúa el derecho solo si el izquierdo es falso. |
| `no` | cualquiera | booleano: niega la veracidad. |
| `-` unario | número | número negado. Si no es número: `El signo "-" necesita un número, no un X`. |
| `**` | dos números | potencia; asocia a la derecha. |

Errores con tipos incompatibles: `No puedo sumar X con Y`, `"operador" necesita dos números, no X y Y`.

### 6.3 Índices

`objeto[indice]`:

- **Lista**: `indice` debe ser un número entero (`El índice de una lista debe ser un número entero`). Los negativos cuentan desde el final. Si queda fuera de rango: `Índice i fuera de rango (la lista tiene N elemento(s))`.
- **Texto**: igual, contando puntos de código; devuelve un texto de un carácter.
- **Diccionario**: `indice` debe ser texto (`Las claves de un diccionario deben ser texto (recibí X)`). Si la clave no existe: `El diccionario no tiene la clave "k". Usa contiene(diccionario, "k") para comprobarlo`.
- Otro tipo: `No puedo sacar un índice de un X`.

### 6.4 Llamadas

- La función debe ser de tipo función; si no: `No puedo llamar a un X: no es una función`.
- Funciones de usuario: el número de argumentos debe ser exactamente el de parámetros (`La función "f" espera N argumentos y recibió M`; anónima: `La función anónima espera …`).
- Funciones nativas: validan sus propios argumentos (ver [biblioteca.md](biblioteca.md)). Sus errores se informan en la línea de la llamada.
- Si se supera el límite de llamadas anidadas: `Demasiada recursión: una función se llama sin parar`.
- Cada llamada crea un ámbito nuevo con los parámetros (modificables) y ejecuta el cuerpo con `bucle` reiniciado a cero (un `rompe` dentro de una función no afecta al bucle que la llamó).

### 6.5 Asignaciones

Destinos válidos: una variable o `coleccion[indice]`.

- **Variable**: se busca el ámbito visible más cercano que la contenga. Si no existe: `No existe la variable "x". Créala primero con "haz x = …"`. Si es fija: `"x" es fijo y no se puede cambiar`.
- **Lista**: el índice se valida como en §6.3. Se modifica el elemento.
- **Diccionario**: la clave se valida como en §6.3. Con `=` se crea o actualiza; con `+=`, `-=`, `*=`, `/=`, `%=` la clave debe existir (si no: `El diccionario no tiene la clave "k"`).
- **Cualquier otro destino**: `Solo puedo cambiar el valor de una variable o de un elemento de lista (por ejemplo: x = 1 o lista[0] = 1)` (en tiempo de análisis).
- `x op= valor` equivale a `x = x op valor` usando las reglas del operador.
- Asignar a un texto (`s[0] = "x"`) es un error: `Solo puedo asignar dentro de una lista o un diccionario, no de un texto`.

## 7. Sentencias y ámbitos

### 7.1 Ámbitos

- El cuerpo del programa se ejecuta en el **ámbito global**.
- Cada módulo cargado con `usar` se ejecuta en un ámbito hijo nuevo del global: ve las funciones nativas y las constantes, pero no las variables de quien lo importa. Solo sus nombres exportados pasan al ámbito que hace `usar`, como fijos.
- Cada bloque `{ … }` de `si`, `mientras`, `repite`, `para`, `intentar`, `atrapa` y `funcion` anónima se ejecuta en un ámbito hijo nuevo.
- El cuerpo de una función con nombre se ejecuta en el ámbito de la llamada (que ya contiene los parámetros), hijo del ámbito donde se declaró la función.
- En `repite`, `para` y `paraCada` cada vuelta crea un ámbito hijo nuevo que contiene la variable del bucle (fija); las sentencias del cuerpo se ejecutan directamente en ese ámbito.
- Las funciones capturan el ámbito donde nacen **por referencia** (cierres): ven las variables declaradas después en ese mismo ámbito.

### 7.2 `haz` y `fijo`

Se evalúa la expresión en el ámbito actual y luego se define el nombre en el ámbito actual:

- Si el ámbito actual ya tiene un nombre **fijo** con ese nombre: error `"x" es fijo: no lo puedo definir otra vez`.
- En cualquier otro caso, crea o reemplaza el nombre en el ámbito actual con el valor y la condición de fijo o no fijo.

Un `haz` dentro de un bloque interior puede ocultar (sombrear) una variable exterior, aunque sea fija. En el ámbito de nivel superior no se puede redefinir `pi`, `tau`, `ancho`, `alto` ni una función nativa, porque ya son fijas ahí.

### 7.3 `si` / `sino`

Evalúa la condición (veracidad). Ejecuta el bloque `si` o, si es falso, el `sino` (que puede ser otro `si` encadenado). Cada rama se ejecuta en un ámbito hijo. La forma `expresión si condición` evalúa la expresión solo si la condición es verdadera.

### 7.4 `funcion` con nombre (elevación)

- Al entrar en un bloque (programa, cuerpo de función, rama, bucle…), **antes** de ejecutar sus sentencias, se definen como fijas todas las funciones con nombre que aparecen directamente en ese bloque, en orden de aparición.
- Si dos funciones del mismo bloque comparten nombre, la segunda produce `"x" es fijo: no lo puedo definir otra vez` en su línea.
- Consecuencia: una función se puede llamar antes de su línea; una función declarada es fija y no se puede redefinir con `haz`/`fijo` en el mismo bloque (sí ocultar en un bloque interior).
- La función captura el ámbito del bloque por referencia.

### 7.5 `devuelve`, `rompe`, `sigue`

- `devuelve expr` termina la llamada y devuelve el valor; sin expresión devuelve `nada`. Fuera de una función: `"devuelve" solo funciona dentro de una función`.
- `rompe` termina la vuelta actual del bucle y sale de él. `sigue` pasa a la siguiente vuelta. Solo válidos dentro de un bucle de la misma llamada; si no: `"rompe" solo funciona dentro de un bucle` / `"sigue" solo funciona dentro de un bucle`.
- Estas tres sentencias **no** son capturadas por `intentar`: atraviesan cualquier `intentar`/`atrapa` que haya dentro de su función o bucle.

### 7.6 `mientras`

Evalúa la condición antes de cada vuelta; si es verdadera, ejecuta el cuerpo en un ámbito hijo nuevo. `rompe` sale; `sigue` salta a reevaluar la condición.

### 7.7 `repite`

`repite veces veces [como nombre] bloque`

- `veces` debe ser un número finito; si no: `"repite" espera un número entero de veces`.
- Se ejecuta `floor(veces)` vueltas; si es `<= 0`, ninguna.
- La variable del bucle (si existe) toma los valores `0, 1, …, total - 1` y es fija en cada vuelta.

### 7.8 `para` con rango

`para nombre en desde..hasta bloque` o `para nombre en desde..hasta..paso bloque`

- `desde`, `hasta` y `paso` deben ser números; si no: `"para" espera dos números en el rango (ejemplo: 0..10)`.
- Sin `..paso`, el paso es `1`. Un `paso` cero o no finito es el error `"para" espera un paso distinto de cero en el rango (ejemplo: 0..10..2)`.
- Con paso positivo, el primer valor es `ceil(desde)` y se avanza sumando `paso` mientras el valor sea `< hasta`. Con paso negativo, el primero es `floor(desde)` y se avanza mientras sea `> hasta`. El valor final **no** entra. Si el rango está vacío o apunta al lado contrario, no hay vueltas.
- La variable es fija en cada vuelta.

### 7.9 `para` con colección

`para nombre en coleccion bloque` o `para clave, valor en diccionario bloque`

- Si `coleccion` es una lista: se recorre una copia superficial hecha al empezar el bucle (los cambios en la lista original durante el bucle no afectan al recorrido).
- Si es un texto: se recorren sus puntos de código (cada uno como texto de un carácter).
- Si es un diccionario: se recorren sus claves (instantánea al empezar), en orden de inserción. Con dos nombres se recorre una instantánea de pares clave-valor, en orden de inserción.
- Con dos nombres, cualquier colección que no sea un diccionario es el error `"para clave, valor en" espera un diccionario`.
- Otro tipo: `"para ... en" espera una lista, un texto, un diccionario o un rango (a..b)`.
- Las variables son fijas en cada vuelta y cada vuelta tiene su propio ámbito.

### 7.10 `intentar` / `atrapa`

`intentar bloque atrapa [nombre] bloque`

- Ejecuta el primer bloque en un ámbito hijo.
- Si se lanza un `ErrorChispa` dentro (incluidos `error(...)`, errores del lenguaje y errores de funciones llamadas), se captura: la ejecución continúa en el bloque `atrapa`, en un ámbito hijo nuevo.
- Si hay `nombre`, se define ahí como **fija** un diccionario con claves `"mensaje"` (texto del error) y `"linea"` (número de línea donde ocurrió; `0` si no se conoce).
- Los errores lanzados dentro del propio `atrapa` no los captura el mismo `intentar`.
- `devuelve`, `rompe` y `sigue` no se capturan.

### 7.11 Sentencia de expresión

Evalúa la expresión y descarta el resultado. Con la forma `si` al final, solo la evalúa si la condición es verdadera.

### 7.12 Módulos (`usar` y `exporta`)

- `usar "ruta"` resuelve `ruta` desde el archivo que importa. El anfitrión decide cómo: la CLI usa el sistema de archivos; el intérprete acepta `resolverModulo(ruta, desde)` o un mapa `modulos` en sus opciones. Si no hay forma de resolverlo: `No puedo cargar el módulo "ruta" en este entorno…`.
- Cada módulo se analiza y ejecuta **una sola vez** por intérprete, en un ámbito hijo del global. Si el módulo falla al analizarse o ejecutarse, el error se informa en la línea del `usar` con `En el módulo "ruta" (línea N): …`.
- `exporta nombre1, nombre2` marca nombres para exportar. Los nombres se resuelven en el ámbito del módulo al terminar de ejecutarlo; si un nombre exportado no está definido en el módulo: `El módulo "ruta": "nombre" está exportado pero no lo define`. En el programa principal `exporta` no hace nada.
- Al importar, cada nombre exportado se define como **fijo** en el ámbito actual. Si ya existe ahí con el mismo valor, se omite (repetir el mismo `usar` es inocuo); si existe otro valor o es de otro módulo: error de fijo.
- Un módulo puede usar otros módulos; las rutas se resuelven desde su propia ruta. Un ciclo produce `Dependencia circular entre módulos: a -> b -> a`.

## 8. Errores

- Todo error del lenguaje es un `ErrorChispa` con `mensaje` (texto) y `linea` (entero, `0` si no aplica).
- Formato para mostrar: `línea N: mensaje` si `N > 0`; solo `mensaje` si es `0`.
- Los errores de sintaxis y los del verificador se detectan antes de ejecutar.
- Los errores de ejecución se informan con la línea de la operación que los provocó (no la de la llamada que la invocó).
- Errores propios de los límites: `El programa dio demasiados pasos. ¿Hay un bucle infinito?` y `Demasiada recursión: una función se llama sin parar`.

## 9. Verificador estático

`revisar(codigo, [opciones])` analiza el programa sin ejecutarlo y devuelve `{ errores, avisos }`, cada uno una lista de `{ linea, mensaje }` ordenada por línea. Si hay un error de sintaxis, devuelve un único elemento en `errores` y `avisos` vacío. `verificar(codigo, [opciones])` es equivalente a `revisar(...).errores`.

Comprueba, con seguridad (errores):

1. **Variables inexistentes** en lecturas y en destinos de asignación (incluido el detalle `Créala primero con "haz x = …"`). Si hay un nombre visible o una nativa a distancia de edición 1 (nombres de hasta 4 caracteres) o 2 (más largos), se añade `. ¿Quisiste decir "nombre"?`. Con un resolvedor o un mapa de módulos en las opciones, los nombres exportados por `usar` cuentan como declarados y `exporta` exige que el nombre exista.
2. **Cambios a fijos**: asignar a un nombre fijo visible y redefinir en el mismo ámbito un nombre fijo (incluidas `pi`, `tau`, `ancho`, `alto`, nativas y funciones declaradas).
3. **`devuelve`** fuera de una función (las funciones anidadas entran en su propia función).
4. **`rompe` y `sigue`** fuera de un bucle; una función dentro de un bucle no hereda el bucle.
5. **Parámetros repetidos** en una función.
6. **Aridad de las nativas**: una llamada directa a una nativa (no oculta por una declaración local) con un número de argumentos fuera de `Chispa.ARIDADES` es error: `"nombre" espera N argumento(s) y recibió M`.

Produce **avisos** (no bloquean la ejecución): variables, parámetros y funciones declaradas que nunca se leen o llaman en su ámbito. Los nombres que empiezan por `_` no se avisan. Las asignaciones compuestas (`x += 1`) cuentan como lectura. Los avisos se informan en la línea de la declaración (o `0` en la variable de un bucle).

No comprueba (y solo se detecta al ejecutar): tipos de operandos, número de argumentos en llamadas indirectas (a través de una variable o expresión), índices fuera de rango, claves inexistentes, división entre cero, bucles infinitos ni el resultado de condiciones.

El verificador es **conservador**: puede aceptar programas que fallan al ejecutarse, pero no debe rechazar programas válidos. Las lecturas se resuelven con los nombres declarados en cualquier punto visible del bloque (por eso las referencias hacia adelante entre funciones son válidas). La opción `conocidos` declara nombres previos como ya leídos (estado del REPL) y se respeta su condición de fijo.

El IDE y `chispa ejecutar` **deben** ejecutar la revisión antes de interpretar y no ejecutar el programa si hay errores (`--sin-verificar` lo omite a propósito); los avisos se muestran pero no impiden ejecutar. `chispa verificar` muestra avisos con `⚠` y sale con código 0 si no hay errores.

## 10. Biblioteca estándar

- Toda implementación **debe** ofrecer las funciones de `Chispa.NATIVAS` (57), las firmas de `Chispa.ARIDADES` y las constantes de `Chispa.CONSTANTES` (`pi`, `tau`, `ancho`, `alto`).
- La firma, los argumentos, el resultado y los errores de cada función están en [biblioteca.md](biblioteca.md).
- Las funciones nativas son fijas en el ámbito global.
- Convención de errores de argumentos: `"nombre" espera N argumento(s) y recibió M` o `"nombre": el argumento I debe ser un <tipo> (recibió <tipo>)`.
- Las funciones de dibujo y animación delegan en el objeto `io` que se describe en [api.md](api.md).

## 11. Compatibilidad

- Un cambio de `PARCHE` no puede cambiar el resultado de un programa que no usaba el comportamiento defectuoso.
- Un cambio `MENOR` solo puede añadir funciones, palabras clave o sintaxis que antes fueran errores, o relajar restricciones.
- Un cambio `MAYOR` puede romper compatibilidad y **debe** documentarse en `CHANGELOG.md`.
- Las funciones nuevas que sustituyan a otras antiguas deben convivir al menos un hito `MENOR` antes de retirarse.

## 12. Computabilidad y terminación

Chispa es de propósito general. En abstracto es **Turing-completo**:

- Tiene estado mutable (`haz`), asignación, secuencia y decisión.
- `mientras` repite sin un número fijo de vueltas, con una condición que puede depender del estado.
- Las listas y los diccionarios crecen sin un tope fijo.
- Las funciones pueden llamarse a sí mismas.

Con estas piezas se simula una máquina de Turing: una lista hace de cinta, un número de posición y un `mientras` aplica la función de transición hasta el estado de parada. También se pueden escribir intérpretes de otros lenguajes, recorrer grafos o calcular cualquier función computable.

Dos matices importantes:

- **La implementación de referencia no es Turing-completa en la práctica.** Aplica los límites de §2. Por eso todo programa termina: o acaba, o se detiene con un error de límite. Un `mientras verdad` no cuelga el navegador ni la terminal.
- **La parada no se decide de forma estática.** El verificador no sabe si un bucle termina. El límite de pasos es una respuesta práctica, no una demostración.

Consecuencias para quien programa:

- Un bucle debe acercarse a su salida: cambia una variable, recorre una colección finita o usa `rompe`.
- La recursión necesita un caso base y debe caber en 1200 llamadas.
- La entrada no viene de teclado, archivos ni red. Llega por el código, por el `io` del anfitrión (por ejemplo, `t` en `animar`), por los módulos que el anfitrión decida resolver o por la API de JavaScript que incrusta Chispa. Es una decisión de seguridad, no una limitación de cómputo.

## 13. Diseño y ergonomía

### 13.1 Principios

1. **Se lee como español.** Palabras clave en español (`si`, `mientras`, `devuelve`), sin punto y coma y sin llaves de una sola línea. Los nombres admiten tildes y eñes.
2. **Una sola forma para lo común.** `haz` crea variables, `fijo` constantes, `muestra` escribe y `error` lanza. Las listas usan `[ ]` y los diccionarios `diccionario()`; no hay dos sintaxis para lo mismo.
3. **Pocas piezas, bien definidas.** 21 palabras clave, 7 tipos, una biblioteca plana y módulos explícitos con `usar`/`exporta`.
4. **Los errores son parte del lenguaje.** Todo fallo es un `ErrorChispa` con mensaje en español y línea. El mensaje dice qué falló y, cuando se puede, cómo arreglarlo.
5. **Un solo origen para cada dato.** `PALABRAS_CLAVE`, `LITERALES`, `NATIVAS` y `CONSTANTES` alimentan al lexer, al verificador, al IDE y a las pruebas. No hay listas duplicadas que se desincronicen.
6. **Sin sorpresas ocultas.** No hay conversión implícita entre texto y número, ni variables globales mágicas, ni herencia, ni claves convertidas en silencio. Lo que no está en esta especificación no ocurre.

### 13.2 Contrato de errores

- Formato visible: `línea N: mensaje`, o solo `mensaje` si la línea es `0`.
- El mensaje nombra el elemento que falló (`"largo" espera 1 argumento…`, `No existe la variable "x"…`) y usa el mismo vocabulario que el manual.
- Los errores de sintaxis dicen qué se esperaba y qué se encontró (`No entiendo … aquí`).
- Los errores de ejecución llevan la línea de la operación que falló, no la de la llamada que la provocó.
- El verificador solo informa de lo que es seguro: prefiere callar antes que rechazar un programa válido.
- `intentar`/`atrapa` entrega el mensaje y la línea como datos, para que el programa reaccione sin leer texto libre.

### 13.3 Costes aceptados

| Decisión | Ventaja | Coste |
|---|---|---|
| Tipado dinámico | Menos ceremonia; se aprende rápido | Los tipos se descubren al ejecutar |
| Intérprete de árbol | Simple, auditable, sin compilación | Más lento que bytecode |
| Límite de pasos | Un programa no cuelga al anfitrión | Un cálculo largo puede cortarse |
| Error al leer una clave inexistente | Detecta erratas pronto | Hay que comprobar con `contiene` |
| Textos inmutables y listas por referencia | Predecible y barato | No existe `s[0] = "x"`; hay que crear otro texto |
| Funciones declaradas fijas y elevadas | Se llaman antes de su línea y no cambian | No se redefinen en el mismo bloque |
| Un `lang.js` sin dependencias | Se incrusta y se audita en minutos | El archivo crece |
| Sin entrada, archivos ni red | Seguro por defecto | La entrada viene del anfitrión |

Estas decisiones y las alternativas descartadas están en [arquitectura.md](arquitectura.md). Un cambio de diseño debe respetar §11 y actualizar esta tabla, la especificación y el manual.

## Apéndice C. Cambios de 1.2.0 a 1.3.0

- **Sin cambios en el lenguaje**: no hay palabras clave, sintaxis, tipos ni nativas nuevas.
- **Verificador**: nueva `Chispa.revisar(codigo, [opciones])` con `{ errores, avisos }`; `Chispa.ARIDADES` define la aridad de las nativas y el verificador la comprueba en llamadas directas; sugerencias de nombres parecidos; opción `conocidos`; avisos de variables/parámetros/funciones sin usar.
- **Herramientas**: `Chispa.formatear(codigo)`, `chispa formatea [--en-sitio]` y `chispa nuevos <tipo> [carpeta]`.
- **Intérprete**: `ejecutar` devuelve el valor de la última expresión suelta de nivel superior (o `nada`). El REPL muestra ese valor y revisa cada entrada contra el estado actual.
- **IDE**: marca la línea del error y muestra avisos sin bloquear.

## Apéndice B. Cambios de 1.1.0 a 1.2.0

- **Léxico**: nuevas palabras clave `usar` y `exporta`.
- **Sentencias**: `usar "ruta.chispa"` y `exporta nombre, …`; `para clave, valor en diccionario`; rango con paso `a..b..paso`.
- **Biblioteca**: nuevas funciones `semilla(n)`, `ahora()`, `fecha([instante])` y `tiempo(anio, mes, dia, [hora, minuto, segundo])`; `aleatorio` usa el generador sembrado si se llamó a `semilla`.
- **Verificador**: acepta opciones `{ modulos, resolverModulo, rutaArchivo }` para resolver `usar` y comprobar `exporta`.
- **Núcleo**: la recursión que agota la pila de JavaScript se informa como `Demasiada recursión`.

## Apéndice A. Cambios de 1.0.0 a 1.1.0

- **Léxico**: notación científica en números (`1e3`); nuevas palabras clave `intentar` y `atrapa`.
- **Tipos**: nuevo tipo `diccionario` (claves de texto, orden de inserción).
- **Sentencias**: `para ... en` sobre listas, textos y diccionarios; `intentar`/`atrapa`; elevación de funciones declaradas al inicio del bloque; el `si` al final solo se reconoce en la misma línea que la expresión.
- **Operadores**: `==`/`!=` con diccionarios (igualdad profunda).
- **Biblioteca**: nuevas funciones `error`, `diccionario`, `claves`, `valores`, `contiene`, `busca`, `reemplaza`, `trozo`, `inserta`, `borra`, `invierte`; `quita` acepta diccionarios; `largo`, `tipo`, `contiene` y `ordena` amplían lo que aceptan (`ordena` con comparador).
- **Correcciones**: `texto` exige ahora sus cinco argumentos (antes aceptaba cuatro y fallaba de forma confusa).
- **Verificador**: nuevo `Chispa.verificar`; el IDE y la CLI lo usan antes de ejecutar.
- **Listas públicas**: `Chispa.PALABRAS_CLAVE`, `LITERALES`, `NATIVAS` y `CONSTANTES`.
