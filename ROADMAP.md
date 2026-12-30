# Hoja de ruta de Chispa

La numeración sigue [camiicode/camiicoderules](https://github.com/camiicode/camiicoderules): `MILESTONE-X.Y.Z` para hitos e `HOTFIX-X.Y.Z` para correcciones. Sin sufijos alfabéticos ni etiquetas como «final». Antes de crear un hito nuevo, se le asigna aquí su lugar.

Lo marcado como **planificado** no está implementado todavía. No lo presentes como si lo estuviera.

## Estado

| Hito | Versión | Estado | Contenido |
|---|---|---|---|
| `MILESTONE-1.0.0` | 1.0.0 | Publicado | Núcleo del lenguaje (léxico, sintaxis, intérprete, biblioteca), IDE en el navegador, galería de ejemplos y pruebas unitarias. |
| `MILESTONE-1.1.0` | 1.1.0 | Publicado | Diccionarios, `para … en`, `intentar`/`atrapa`, `error()`, biblioteca ampliada, verificador estático, CLI con REPL, elevación de funciones, documentación completa, pruebas de documentación, CI, plantillas y sitio web en GitHub Pages (`https://lab.camiicode.dev`). |
| `MILESTONE-1.2.0` | 1.2.0 | Publicado | Módulos con `usar` y `exporta`, fecha y hora (`ahora`, `fecha`, `tiempo`), azar reproducible con `semilla`, `para clave, valor en d` y rangos con paso (`a..b..paso`). |
| `MILESTONE-1.3.0` | 1.3.0 | Publicado | Formateador (`chispa formatea`), plantillas (`chispa nuevos`), verificador con aridades de nativas, avisos separados y sugerencias de nombres, REPL con valores y verificación incremental, marca de línea de error en el IDE, fuzzing, recetario y auditoría de dependencias sin vulnerabilidades. |

## MILESTONE-1.4.0 — Interacción y comunidad (planificado)

- Entrada de teclado y ratón en el IDE (`teclado()`, `puntero()`) con valores neutros en la CLI.
- Más ejemplos categorizados en `ejemplos/` y en la galería del IDE (juegos, dibujo, consola, algoritmos).
- Publicación del paquete en npm (dejar de ser `private`) cuando la API del núcleo esté estable.
- Documentación en inglés manteniendo el español como fuente de verdad.

## MILESTONE-2.0.0 — Lenguaje (exploratorio)

- Evaluar un compilador a JavaScript para programas sin dibujo.
- Evaluar anotaciones de tipo opcionales para el verificador.
- Evaluar un depurador en el IDE (paso a paso y puntos de parada).

## Correcciones

- Las correcciones urgentes sobre una versión publicada usan `HOTFIX-X.Y.Z` en una rama `hotfix/HOTFIX-X.Y.Z` y se publican como parche (`X.Y.Z+1`).
- Las correcciones que no son urgentes entran en el siguiente `MILESTONE` menor o en `dev`.

## Cómo proponer un cambio en la hoja de ruta

Abre una issue con la plantilla de propuesta explicando el problema, cómo se usaría y alternativas. Si se aprueba, se le asigna un número siguiendo la jerarquía existente.
