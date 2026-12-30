# Hoja de ruta de Chispa

La numeración sigue [camiicode/camiicoderules](https://github.com/camiicode/camiicoderules): `MILESTONE-X.Y.Z` para hitos e `HOTFIX-X.Y.Z` para correcciones. Sin sufijos alfabéticos ni etiquetas como «final». Antes de crear un hito nuevo, se le asigna aquí su lugar.

Lo marcado como **planificado** o **exploratorio** no está implementado todavía. No lo presentes como si lo estuviera.

## Estado

| Hito | Versión | Estado | Contenido |
|---|---|---|---|
| `MILESTONE-1.0.0` | 1.0.0 | Publicado | Núcleo del lenguaje (léxico, sintaxis, intérprete, biblioteca), IDE en el navegador, galería de ejemplos y pruebas unitarias. |
| `MILESTONE-1.1.0` | 1.1.0 | Publicado | Diccionarios, `para … en`, `intentar`/`atrapa`, `error()`, biblioteca ampliada, verificador estático, CLI con REPL, elevación de funciones, documentación completa, pruebas de documentación, CI, plantillas y sitio web en GitHub Pages (`https://lab.camiicode.dev`). |
| `MILESTONE-1.2.0` | 1.2.0 | Publicado | Módulos con `usar` y `exporta`, fecha y hora (`ahora`, `fecha`, `tiempo`), azar reproducible con `semilla`, `para clave, valor en d` y rangos con paso (`a..b..paso`). |
| `MILESTONE-1.3.0` | 1.3.0 | Publicado | Formateador (`chispa formatea`), plantillas (`chispa nuevos`), verificador con aridades de nativas, avisos separados y sugerencias de nombres, REPL con valores y verificación incremental, marca de línea de error en el IDE, fuzzing, recetario y auditoría de dependencias sin vulnerabilidades. |

## MILESTONE-1.4.0 — Interacción y biblioteca (planificado)

### Entrada de usuario en el IDE

- `teclado()`: texto de la última tecla pulsada (`""` si ninguna).
- `puntero()`: `[x, y, boton]` dentro del lienzo (`boton` es `verdad` mientras se pulsa).
- El estado lo mantiene el anfitrión (`io`); en la CLI devuelven valores neutros (`""` y `[0, 0, falso]`).
- Sirve para juegos y ejercicios interactivos sin introducir un sistema de eventos.

### Biblioteca estándar

Mantener el criterio de funciones nativas con firma, documentación y pruebas:

| Grupo | Funciones propuestas |
|---|---|
| Matemáticas | `ln(x)`, `log10(x)`, `exp(x)`, `hipotenusa(a, b)`, `distancia(p1, p2)`, `entre(x, a, b)` |
| Listas | `plano(lista)` (aplana listas de listas), `cuenta(lista, valor)` |
| Textos | `capitaliza(s)`, `titulo(s)`, `formato(n, decimales)` |
| Color | `rgb(r, g, b)`, `hsla(h, s, l, a)`, `mezcla(c1, c2, t)` |

`guardar` y `cargar` en `localStorage` se evaluarán solo en el `io` del IDE, nunca en el núcleo, para no romper la regla de cero dependencias.

### Ejemplos, pruebas y documentación

- Categorizar la galería de ejemplos (juegos, dibujo, consola, algoritmos) y añadir más: Juego de la Vida, arte procedural, evaluador de expresiones.
- Pruebas de propiedades sin dependencias: generar programas pequeños con semilla y comprobar invariantes (por ejemplo, que el verificador no rechace programas que el intérprete ejecuta).
- Formalizar en las pruebas de CLI un límite de tamaño de salida para evitar que un programa imprima sin parar.
- Guía de estilo: nombres, cuándo usar `fijo` y cuándo preferir `mapea`/`filtra` a `para`.
- Documentación en inglés, manteniendo el español como fuente de verdad.

## MILESTONE-1.5.0 — IDE y publicación (planificado)

- Autocompletado mínimo con `PALABRAS_CLAVE`, `NATIVAS` y las variables globales del intérprete.
- Compartir un programa por URL: codificar el código en el hash (`#codigo=…`), sin backend.
- Exportar e importar el programa actual en el IDE: descargar el código como archivo `.chispa` y abrir uno desde el disco, sin backend. Útil para docentes y estudiantes, junto con compartir por URL.
- Publicación del paquete en npm (dejar de ser `private`) cuando la API del núcleo esté estable.
- Galería de fragmentos de la comunidad: ver la evaluación más abajo.

## MILESTONE-2.0.0 — Lenguaje (exploratorio)

- Evaluar un compilador a JavaScript para programas sin dibujo.
- Evaluar anotaciones de tipo opcionales para el verificador (`funcion doble(n: número) devuelve número`).
- Evaluar un depurador en el IDE (paso a paso y puntos de parada).
- Evaluar un «modo profesor» con límites más estrictos y un árbol de ejecución simplificado.
- Evaluar Chispa como Web Component (`<chispa-editor>`) para incrustarlo en otras páginas.

## Ideas evaluadas y aparcadas

- **Aviso de `mientras verdad` sin `rompe` visible**: se puede hacer de forma conservadora, pero tiene riesgo de falsos positivos si el cuerpo llama a una función que termina el bucle. Solo tendría sentido como aviso y con mucha cautela.
- **`guarda`/`carga` en el núcleo**: rompe la regla de cero dependencias y de que el núcleo no dependa del navegador. Si se hace, va en el `io` del IDE.

## Galería de fragmentos de la comunidad (evaluación)

Objetivo: que un desarrollador publique un fragmento de Chispa (como un CodePen) y otra persona lo abra, lo ejecute y lo copie en el IDE. No está implementado. Hay dos fases posibles.

### Fase A — galería estática sin backend (dificultad baja)

- Un formulario de issue o PR con una plantilla (`fragmento`, autor, descripción, código y salida esperada).
- Revisión humana antes de fusionar; el fragmento se guarda como archivo `.chispa` y ficha de metadatos en el repositorio.
- El sitio genera la galería al construir y enlaza cada fragmento con el IDE (código en el hash de la URL).
- Ventajas: sin cuentas, sin base de datos, sin costos, sin abuso, y encaja con «cada afirmación se ejecuta en `npm test`». Inconvenientes: publicar requiere pasar por GitHub y revisión manual.

### Fase B — publicación con Supabase (dificultad media-alta)

Supabase aporta PostgreSQL, autenticación (por ejemplo, con GitHub), seguridad por fila (RLS) y funciones Edge. La clave pública del navegador no da acceso libre si RLS está bien configurado.

Diseño mínimo recomendado:

1. **Tabla `fragmentos`**: `id`, `autor_id`, `titulo`, `descripcion`, `codigo`, `creado_en`, `estado` (`pendiente`, `aprobado`, `oculto`), `reportes`. Límites de tamaño para título, descripción y código.
2. **Autenticación**: GitHub OAuth para publicar; leer es público.
3. **Escritura controlada**: la inserción y edición pasan por una función Edge, no por inserción directa. La función exige sesión, aplica cuota por usuario y por hora, valida tamaño y ejecuta el verificador de Chispa (sin ejecutar el código) antes de guardar. Añadir CAPTCHA (por ejemplo, Cloudflare Turnstile) si se permite publicar sin cuenta.
4. **RLS**: `select` solo de filas `aprobado` (más las propias del autor); `insert` y `update` denegados al cliente; `delete` solo del propio autor.
5. **Moderación**: todo empieza en `pendiente`; botón de reporte; panel de administración para aprobar u ocultar; borrado lógico.
6. **Seguridad del visor**: el código se muestra siempre como texto escapado (nunca como HTML); se ejecuta solo cuando la persona pulsa «Ejecutar» y con los límites de pasos del IDE. Un `mientras verdad` se corta por pasos, pero una animación puede consumir CPU: el visor debe poder detenerla y no ejecutarse automáticamente. El código de otros usuarios no debe poder acceder a datos privados de la página.
7. **Costos y límites**: revisar los límites vigentes del plan gratuito (proyectos, tamaño de base de datos, tráfico de salida, pausa por inactividad, cantidad de usuarios). Para empezar basta una tabla pequeña y texto; conviene añadir un límite global de filas y de almacenamiento, y avisos de consumo. La clave `service_role` nunca va al navegador.
8. **Mantenimiento**: políticas RLS revisadas en cada cambio, copias de seguridad, registro de errores y un procedimiento para retirar contenido.

Dificultad: una fase B completa (cuentas, publicación, moderación, límites y visor seguro) es un hito por sí sola, probablemente de varias semanas y con pruebas específicas de seguridad. Para validar la idea conviene empezar por la Fase A y medir si hay participación real antes de asumir el costo y el mantenimiento de un backend.

## Correcciones

- Las correcciones urgentes sobre una versión publicada usan `HOTFIX-X.Y.Z` en una rama `hotfix/HOTFIX-X.Y.Z` y se publican como parche (`X.Y.Z+1`).
- Las correcciones que no son urgentes entran en el siguiente `MILESTONE` menor o en `dev`.

## Cómo proponer un cambio en la hoja de ruta

Abre una issue con la plantilla de propuesta explicando el problema, cómo se usaría y alternativas. Si se aprueba, se le asigna un número siguiendo la jerarquía existente.
