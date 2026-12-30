# AGENTS.md — instrucciones para agentes de IA

Este repositorio sigue las reglas de desarrollo de [camiicode/camiicoderules](https://github.com/camiicode/camiicoderules). Si eres un agente de IA, lee este archivo entero antes de tocar nada.

## 1. Reglas del repositorio (resumen operativo)

- **Ramas**: `master` es estable y no se toca directamente; `dev` es la rama de integración; los cambios se hacen en `milestone/MILESTONE-X.Y.Z` o `hotfix/HOTFIX-X.Y.Z`.
- **Pull requests**: todo cambio entra por PR con aprobación humana. No fusiones PRs sin autorización explícita.
- **Commits**: atómicos y con [Conventional Commits](https://www.conventionalcommits.org/es/) (`feat(lenguaje): …`, `fix(cli): …`, `docs: …`, `test: …`, `ci: …`, `chore: …`). Un commit, un cambio lógico.
- **TDD obligatorio**: escribe primero la prueba que falla, luego el código que la hace pasar. No debilites ni ocultes pruebas para que pasen; no modifiques pruebas para tapar errores de implementación.
- **Cero dependencias en el núcleo**: no añadas paquetes a `lang.js`, la CLI ni las pruebas sin justificarlo. El sitio (`web/`) usa Astro y Starlight como dependencias de desarrollo (ver `docs/sitio.md`).
- **No sobreescribas cambios hechos por personas** ni borres código sin comprobar quién lo usa.
- **No salgas del alcance** pedido. Explica las decisiones técnicas en el PR y, si son estructurales, en `docs/arquitectura.md` o `CHANGELOG.md`.
- **Numeración**: `MILESTONE-X.Y.Z` e `HOTFIX-X.Y.Z`. Prohibidos sufijos alfabéticos o etiquetas como `final` (`0.9a`, `0.9b-final` no existen; usa `0.9.1`, `HOTFIX-0.9`).
- **No cierres tareas a medias**. Si algo queda pendiente, dilo en el PR y en `ROADMAP.md`.
- **Regresiones**: ejecuta `npm test` antes de dar por terminado un cambio.

## 2. Mapa del repositorio

| Archivo | Qué es |
|---|---|
| `lang.js` | Núcleo completo: léxico, sintaxis, intérprete, biblioteca y verificador. Única fuente de verdad de palabras clave y nativas. |
| `app/ide.js`, `app/index.html`, `app/chispa.css` | IDE del navegador. `app/index.html` funciona abriéndolo desde el disco y carga `../lang.js`. |
| `app/ejemplos.js`, `ejemplos/*.chispa` | Ejemplos del IDE y ejemplos para la CLI. |
| `bin/chispa.js` | CLI: `ejecutar`, `verificar`, `formatea`, `nuevos`, `repl`, `version`, `ayuda`. |
| `pruebas.js`, `pruebas-cli.js`, `pruebas-docs.js`, `pruebas-sitio.js` | Pruebas unitarias, de integración, de documentación y del sitio. |
| `web/` | Sitio Astro + Starlight de GitHub Pages: portada promocional, IDE en `/ide/` y documentación en `/docs/`. `web/scripts/sincronizar.cjs` copia la documentación y el IDE; no se editan a mano. |
| `docs/` | Manual, biblioteca, especificación, CLI, API, arquitectura y sitio web. |
| `.github/` | CI, flujo de publicación en GitHub Pages (`workflows/pages.yml`) y plantillas. |

Comandos:

```bash
npm test                                        # todas las pruebas
node pruebas.js                                 # solo núcleo
node pruebas-cli.js                             # solo CLI
node pruebas-docs.js                            # solo ejemplos de la documentación
node pruebas-sitio.js                           # solo sincronización del sitio
npm run auditar                                 # npm audit de web/ (debe dar 0)
npm run build                                   # construir dist/ (Cloudflare Pages)
npm run sitio:dev                               # servidor local del sitio
node bin/chispa.js verificar archivo.chispa     # revisión estática (errores y avisos)
node bin/chispa.js formatea archivo.chispa      # formato uniforme (o --en-sitio)
node bin/chispa.js nuevos juego mi-juego        # plantilla de proyecto
node bin/chispa.js ejecutar archivo.chispa      # ejecutar
```

## 3. Cómo trabajar aquí

1. Lee `CONTRIBUTING.md` y la documentación del área que vas a tocar.
2. Crea tu rama desde `dev`: `git checkout -b milestone/MILESTONE-X.Y.Z dev` (o `hotfix/HOTFIX-X.Y.Z`).
3. Añade o modifica primero las pruebas y comprueba que fallan por la razón correcta.
4. Implementa el cambio mínimo. Mantén el estilo: JavaScript CommonJS con `'use strict'`, dos espacios, comillas simples, identificadores y mensajes en español.
5. Actualiza la documentación en el mismo PR: `docs/manual.md` y `docs/biblioteca.md` si cambia el lenguaje, `docs/especificacion.md` si cambia la definición formal, la guía de bolsillo de `app/index.html`, `AGENTS.md` si hay trampas nuevas y `CHANGELOG.md`.
6. Ejecuta `npm test` completo. Los ejemplos de la documentación también son pruebas: si un bloque ` ```chispa ` no se ejecuta, `pruebas-docs.js` falla. Si tocas la documentación o el sitio, `pruebas-sitio.js` comprueba la sincronización y los enlaces. Un documento nuevo en `docs/` se publica solo si lo añades a `PAGINAS` en `web/scripts/sincronizar.cjs` y a la barra lateral de `web/astro.config.mjs`.
7. Abre un pull request con la plantilla y pide revisión humana.

## 4. Programar en Chispa (para agentes que generan código)

Antes de escribir Chispa, lee [docs/manual.md](docs/manual.md) y [docs/biblioteca.md](docs/biblioteca.md). La referencia normativa es [docs/especificacion.md](docs/especificacion.md).

Flujo recomendado:

1. Escribe el programa en un archivo `.chispa` (o pégalo en el IDE).
2. Revísalo: `node bin/chispa.js verificar programa.chispa`. Corrige todos los errores (`✖`); los avisos (`⚠`, como variables sin usar) no bloquean, pero suelen señalar algo que sobra.
3. Ejecútalo: `node bin/chispa.js ejecutar programa.chispa`.
4. Si es de dibujo o animación, pruébalo en el IDE (`app/index.html`); en la terminal el dibujo no se ve.
5. Si quieres un formato uniforme, aplica `node bin/chispa.js formatea --en-sitio programa.chispa`.

Ejemplo idiomático completo:

```chispa
# Cuenta vocales y muestra las palabras largas de una frase
haz frase = "Chispa enciende ideas"
haz vocales = 0

para letra en minus(frase) {
  si contiene("aeiou", letra) { vocales += 1 }
}

haz palabras = divide(frase, " ")
haz largas = filtra(palabras, funcion(p) { devuelve largo(p) >= 6 })

muestra("vocales:", vocales)
muestra("largas:", une(largas, ", "))
```

Salida esperada:

```text
vocales: 9
largas: Chispa, enciende
```

### Resumen del lenguaje

- Comentarios: `#` hasta el final de la línea.
- Variables: `haz x = valor`; constantes: `fijo N = valor`. Las funciones nativas y `pi`, `tau`, `ancho`, `alto` son fijas.
- Tipos: número, texto, booleano (`verdad`, `mentira`), lista `[…]`, diccionario (`diccionario()`), función, `nada`.
- Textos: `"hola {nombre}"` interpola; escapes `\n \t \r \" \\ \{ \}`; índices y `largo` cuentan caracteres Unicode; `l[i]` admite negativos.
- Operadores: `+ - * / % **`, `== != < > <= >=`, `y`, `o`, `no`. Precedencia: `**` (derecha) > `-` unario > `* / %` > `+ -` > comparaciones > `== !=` > `no` > `y` > `o`.
- Control: `si cond { } sino si cond { } sino { }`; `mientras cond { }`; `repite n veces como i { }`; `para i en a..b { }` (el final no entra); `para i en a..b..paso { }` (paso distinto de 0, puede ser negativo); `para x en coleccion { }`; `para clave, valor en d { }` (solo diccionarios); `rompe`; `sigue`; `sentencia si cond`.
- Funciones: `funcion nombre(a, b) { devuelve valor }` y anónimas `funcion(x) { devuelve x * 2 }`. Las declaradas se conocen en todo su bloque. Las llamadas exigen el número exacto de argumentos.
- Listas: `agrega`, `quita`, `inserta`, `borra`, `suma`, `rango`, `ordena`, `trozo`, `invierte`, `contiene`, `busca`, `mapea`, `filtra`, `acumula`.
- Diccionarios: `d = diccionario()`; `d["clave"] = valor`; `d["clave"]`; `contiene(d, "clave")`; `claves(d)`; `valores(d)`; `quita(d, "clave")`; `para k en d { }`; `para k, v en d { }`. Claves solo de texto.
- Módulos: `usar "ruta.chispa"` (ruta literal, relativa al archivo que importa) y `exporta nombre1, nombre2` en el módulo. El módulo tiene su propio ámbito; lo no exportado no se ve fuera. Lo importado es fijo. En el IDE no hay archivos: `usar` falla salvo que el anfitrión pase un resolvedor.
- Fecha y azar: `ahora()` (ms desde 1970, UTC), `fecha([instante])` (diccionario UTC con `anio`, `mes`, `dia`, `hora`, `minuto`, `segundo`, `milisegundo`, `dia_semana`), `tiempo(anio, mes, dia, [hora, minuto, segundo])`. `semilla(n)` fija la semilla de `aleatorio(a, b)`.
- Textos: `divide`, `letras`, `une`, `mayus`, `minus`, `recorta`, `reemplaza`, `trozo`, `invierte`, `contiene`, `busca`, `cadena`.
- Errores: `error("mensaje")`; `intentar { … } atrapa e { e["mensaje"], e["linea"] }`; `atrapa` sin nombre también vale.
- Dibujo: `fondo`, `rect`, `circulo`, `aro`, `brillo`, `linea`, `camino`, `poligono`, `texto(cadena, x, y, tamano, color)` (5 argumentos), `color(r, g, b, alfa)`.
- Animación: `animar(funcion(t) { … })` y `detener()`; llama a `fondo(...)` en cada cuadro si quieres borrar.
- Salida: `muestra(a, b, …)`.

### Trampas frecuentes

1. **`y`, `o`, `no` son palabras clave** (también `para`, `si`, `en`, `como`, `no`…). No las uses como nombres de variable: para coordenadas usa `px`, `py`; para comparadores, `a`, `b`.
2. **`a..b` no incluye `b`**. `1..10` da del 1 al 9. Con `a..b..paso` se avanza `paso` (positivo o negativo; `0` es error): `0..10..2` da `0, 2, 4, 6, 8`. El primer valor se ajusta con `ceil(desde)` si el paso es positivo y con `floor(desde)` si es negativo.
3. **`repite n veces como i`** da `i = 0 … n-1`. Sin `como` no hay variable.
4. La variable de un bucle y los fijos **no se pueden reasignar** (`"i" es fijo y no se puede cambiar`).
5. **Cada bloque `{ }` es un ámbito nuevo**: un `haz` dentro de un `si` no existe fuera. Declara antes o devuelve el valor.
6. Una función declarada es **fija** en su bloque: no la redefinas en el mismo bloque con `haz`/`fijo`.
7. Las llamadas necesitan **todos** los argumentos: no hay valores por defecto. `texto("hola", x, y, "#fff")` falla: faltan 5 argumentos. `ordena(l, comparador)` y `une(l, separador)` usan el opcional solo si lo pasas.
8. **`+`** concatena si uno de los lados es texto (`"n=" + 5`); entre listas une; `número + booleano` falla. `-`, `*`, `/`, `%`, `**` solo aceptan números.
9. **Dividir entre cero es un error** (`1 / 0`, `x % 0`), no `infinito`.
10. **Diccionarios**: claves solo de texto; leer una clave inexistente es error; `d[k] += 1` solo si `k` ya existe; `quita(d, k)` exige la clave. Comprueba con `contiene(d, k)` antes de leer si puede faltar. `para k, v en d` da clave y valor; con dos nombres solo vale un diccionario.
11. **`intentar` no atrapa `devuelve`, `rompe` ni `sigue`**; `atrapa e` recibe un diccionario (`e["mensaje"]`, `e["linea"]`), no un texto.
12. **En la terminal no hay lienzo**: las funciones de dibujo no hacen nada y `animar` ejecuta un solo cuadro con `t = 0`.
13. **Límites**: 2 000 000 de pasos (2 500 000 por cuadro en el IDE) y 1200 llamadas anidadas. Un `mientras verdad` sin salida es un error.
14. **`}` suelto dentro de un texto es literal**; `{` abre interpolación y solo se escapa con `\{`. Dentro de `{…}` puedes usar textos con comillas.
15. **Listas y diccionarios son referencias**: `haz b = a` no copia. Para copiar una lista usa `trozo(l, 0)`, `invierte(invierte(l))` o `mapea(l, funcion(x) { devuelve x })`.
16. **`para x en lista` recorre una copia**: modificar la lista dentro del bucle no cambia el recorrido, pero sí la lista original.
17. **`ordena(l)` sin comparador no mezcla tipos**: `[1, "a"]` da error. Con comparador (`funcion(a, b) { … }`) debe devolver un número.
18. Los índices de lista y texto deben ser **enteros**: `l[0.5]` es error.
19. `devuelve` en el nivel superior es error; `devuelve` sin valor devuelve `nada`.
20. Los errores se informan con la línea de la operación que falla (dentro de una función, la línea de la función, no la de la llamada).
21. El `si` al final (`muestra("x") si cond`) debe ir en la **misma línea** que la expresión. Un `si` al principio de una línea es siempre una sentencia `si` normal, aunque la línea anterior acabe en una llamada o expresión.
22. **Módulos**: `usar` solo acepta un texto literal, no una variable ni interpolación. Separa las exportaciones con `exporta` en el módulo; no hay `exporta funcion …` ni `usar … como …`. Repetir `usar` en el mismo ámbito es inocuo, pero dos módulos que exportan el mismo nombre chocan (los imports son fijos). En el IDE del navegador no hay archivos: prueba los módulos con `chispa ejecutar`.
23. **Fecha y hora son UTC** (no la hora local). `fecha()` devuelve un diccionario, no un texto; formatea con interpolación: `"{f[\"anio\"]}-{f[\"mes\"]}"`. `tiempo` rechaza fechas imposibles como el 30 de febrero.
24. **`aleatorio` sin `semilla`** no es reproducible; con `semilla(n)` la secuencia es igual siempre, pero `semilla` cambia el generador global del intérprete y afecta a todo `aleatorio` posterior.

## 5. Definición de «terminado»

- [ ] Pruebas nuevas que cubren el caso normal y los errores; escritas antes que el código.
- [ ] `npm test` pasa (unidad + CLI + documentación).
- [ ] Documentación actualizada en los archivos que correspondan.
- [ ] `CHANGELOG.md` con entrada si el cambio se nota desde fuera.
- [ ] Sin dependencias nuevas sin justificar; si tocas `web/package.json`, `npm run auditar` sin vulnerabilidades.
- [ ] Commits atómicos con Conventional Commits.
- [ ] Pull request abierto contra `dev` (o `master` solo para releases) con la plantilla completa.
