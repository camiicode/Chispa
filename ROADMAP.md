# Hoja de ruta de Chispa

La numeración sigue [camiicode/camiicoderules](https://github.com/camiicode/camiicoderules): `MILESTONE-X.Y.Z` para hitos e `HOTFIX-X.Y.Z` para correcciones. Sin sufijos alfabéticos ni etiquetas como «final». Antes de crear un hito nuevo, se le asigna aquí su lugar.

Lo marcado como **planificado** no está implementado todavía. No lo presentes como si lo estuviera.

## Estado

| Hito | Versión | Estado | Contenido |
|---|---|---|---|
| `MILESTONE-1.0.0` | 1.0.0 | Publicado | Núcleo del lenguaje (léxico, sintaxis, intérprete, biblioteca), IDE en el navegador, galería de ejemplos y pruebas unitarias. |
| `MILESTONE-1.1.0` | 1.1.0 | Completado en rama, pendiente de revisión | Diccionarios, `para … en`, `intentar`/`atrapa`, `error()`, biblioteca ampliada, verificador estático, CLI con REPL, elevación de funciones, documentación completa, pruebas de documentación, CI y plantillas. |

## MILESTONE-1.2.0 — Módulos y biblioteca ampliada (planificado)

- Cargar otros archivos `.chispa` (módulos) con una sentencia tipo `usar "ruta.chispa"`, con su propio ámbito y exportaciones explícitas.
- Funciones de fecha y hora y de números aleatorios reproducibles (semilla) en la biblioteca estándar.
- Iteración sobre diccionarios con clave y valor a la vez (por ejemplo, `para clave, valor en d`).
- Operador de paso en rangos (`a..b..paso`) si la gramática lo admite sin ambigüedad.

## MILESTONE-1.3.0 — Herramientas de desarrollo (planificado)

- Formateador: `chispa formatea <archivo>` (y `--en-sitio`) con un estilo único.
- `chispa nuevos` con plantillas de proyecto mínimo.
- Publicación del paquete en npm (dejar de ser `private`) cuando la API del núcleo esté estable.
- Documentación en línea publicada con GitHub Pages.
- Más ejemplos y recetas en `ejemplos/` y en el manual.

## MILESTONE-2.0.0 — Lenguaje (exploratorio)

- Evaluar un compilador a JavaScript para programas sin dibujo.
- Evaluar anotaciones de tipo opcionales para el verificador.
- Evaluar un depurador en el IDE (paso a paso y puntos de parada).

## Correcciones

- Las correcciones urgentes sobre una versión publicada usan `HOTFIX-X.Y.Z` en una rama `hotfix/HOTFIX-X.Y.Z` y se publican como parche (`X.Y.Z+1`).
- Las correcciones que no son urgentes entran en el siguiente `MILESTONE` menor o en `dev`.

## Cómo proponer un cambio en la hoja de ruta

Abre una issue con la plantilla de propuesta explicando el problema, cómo se usaría y alternativas. Si se aprueba, se le asigna un número siguiendo la jerarquía existente.
