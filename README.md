# Chispa ✦

**Chispa** es un lenguaje de programación en español, hecho a mano y sin dependencias. Se lee casi como español y sirve para tres cosas:

- **Aprender a programar** con un lenguaje pequeño y honesto.
- **Dibujar y animar** en un lienzo dentro del navegador.
- **Escribir programas de verdad** en la terminal, con pruebas, verificador y buena documentación.

Chispa no es un juguete de una tarde: tiene especificación, referencia de biblioteca, verificador estático, CLI, REPL, pruebas automáticas y una guía pensada para que otra persona (o **otra IA**) pueda programar con él sin adivinar.

## Pruébalo ahora

- **En línea:** abre **https://lab.camiicode.dev** (el IDE) o su [documentación](https://lab.camiicode.dev/docs/).
- **En el navegador:** abre [`app/index.html`](app/index.html) con doble clic. No hace falta servidor, ni instalar nada, ni conexión.
- **En la terminal** (necesitas Node.js 18 o superior):

```bash
git clone https://github.com/camiicode/Chispa.git
cd Chispa
node bin/chispa.js ejecutar ejemplos/hola.chispa
node bin/chispa.js repl
```

Para tener la orden `chispa` disponible en todo el sistema:

```bash
npm link
chispa ejecutar ejemplos/hola.chispa
```

### Hola, mundo

```chispa
haz quien = "mundo"
muestra("¡Hola, {quien}!")

# Y un destello en el lienzo
fondo("#05060f")
brillo(ancho / 2, alto / 2, 180, color(255, 179, 71, 0.35))
circulo(ancho / 2, alto / 2, 26, color(255, 224, 138, 1))
```

En la terminal se ve `¡Hola, mundo!` (en consola las funciones de dibujo no hacen nada). En el IDE se ve el texto en la consola y el destello en el lienzo.

## Qué sabe hacer Chispa

- Valores: números, textos, booleanos, listas, diccionarios, funciones y `nada`.
- Control: `si` / `sino si` / `sino`, `mientras`, `repite … veces`, `para i en a..b..paso`, `para x en lista`, `para clave, valor en diccionario`, `rompe` y `sigue`.
- Funciones con cierres, recursión y funciones anónimas.
- Módulos: `usar "util.chispa"` carga otro archivo en su propio ámbito y trae solo lo que declara con `exporta`.
- Fecha y hora en UTC (`ahora`, `fecha`, `tiempo`) y azar reproducible con `semilla(n)` y `aleatorio(a, b)`.
- Errores controlados: `intentar { … } atrapa e { … }` y `error("…")`.
- Textos con interpolación (`"Hola, {nombre}"`) y una biblioteca cómoda: `divide`, `une`, `contiene`, `busca`, `reemplaza`, `trozo`, `invierte`, `mayus`, `minus`…
- Listas y diccionarios con utilidades: `mapea`, `filtra`, `acumula`, `ordena` (con comparador opcional), `inserta`, `borra`, `claves`, `valores`…
- Dibujo en lienzo (`rect`, `circulo`, `aro`, `linea`, `camino`, `poligono`, `brillo`, `texto`, `color`) y animación con `animar`.
- Un **verificador estático** que encuentra variables mal escritas (con sugerencias de nombres parecidos), cambios a valores `fijos`, `devuelve`/`rompe`/`sigue` fuera de sitio y aridades incorrectas de las funciones nativas *antes* de ejecutar. Los avisos (variables sin usar) van separados de los errores.
- IDE en el navegador (marca la línea con error y muestra avisos), CLI (`ejecutar`, `verificar`, `formatea`, `nuevos`, `repl`) y API de JavaScript para incrustar Chispa en otros programas.

## Documentación

| Documento | Para qué sirve |
|---|---|
| [Manual del lenguaje](docs/manual.md) | Aprender Chispa desde cero, con ejemplos que se ejecutan. |
| [Recetario y errores frecuentes](docs/recetario.md) | Recetas cortas y errores comunes, con ejemplos que se ejecutan. |
| [Biblioteca estándar](docs/biblioteca.md) | Referencia de cada función nativa: firma, argumentos, resultado y errores. |
| [Especificación](docs/especificacion.md) | La definición formal: léxico, gramática, tipos, semántica, memoria, computabilidad y diseño. |
| [Línea de comandos](docs/cli.md) | Usar `chispa`: órdenes, opciones, REPL y códigos de salida. |
| [API de JavaScript](docs/api.md) | Incrustar Chispa en Node o en una página web. |
| [Arquitectura](docs/arquitectura.md) | Cómo está hecho por dentro y por qué. |
| [Sitio web y GitHub Pages](docs/sitio.md) | Cómo se publica el sitio en `https://lab.camiicode.dev`. |
| [AGENTS.md](AGENTS.md) | Guía para agentes de IA: reglas del repositorio y cómo escribir Chispa sin errores. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Cómo proponer cambios, ramas, commits y pruebas. |
| [ROADMAP.md](ROADMAP.md) | Qué está hecho y qué viene después. |
| [CHANGELOG.md](CHANGELOG.md) | Qué cambió en cada versión. |

## Estructura del repositorio

```text
Chispa/
├── app/                IDE en el navegador
│   ├── index.html      Estructura y editor (se abre con doble clic)
│   ├── ide.js          Resaltado, consola, lienzo y verificación
│   ├── chispa.css      Estilos del IDE
│   └── ejemplos.js     Galería de ejemplos del IDE
├── lang.js             Núcleo: léxico, sintaxis, intérprete, biblioteca y verificador
├── ejemplos/           Programas .chispa para la CLI
├── bin/chispa.js       Herramienta de línea de comandos
├── pruebas.js          Pruebas unitarias del núcleo
├── pruebas-cli.js      Pruebas de integración de la CLI
├── pruebas-docs.js     Comprueba que los ejemplos de la documentación se ejecutan
├── pruebas-sitio.js    Comprueba la sincronización del sitio que se publica en Pages
├── web/                Sitio Astro + Starlight: portada, IDE y documentación
├── docs/               Manual, recetario, referencia, especificación, API, arquitectura y sitio
└── .github/            CI, publicación en GitHub Pages y plantillas de issues y PR
```

## Pruebas

```bash
npm test                 # unidad + CLI + documentación + sitio (no instala dependencias)
npm run auditar          # npm audit de las dependencias del sitio (debe dar 0)
npm run build            # construye el sitio y lo copia a dist/ (Cloudflare Pages)
npm run sitio            # igual que build; útil en local
npm run sitio:dev        # servidor local en 127.0.0.1:4321
npm run sitio:verificar  # comprueba las páginas y los enlaces de web/dist/
```

El núcleo de Chispa no tiene dependencias: solo necesita Node.js 18 o superior para las pruebas y la CLI. El sitio usa Astro y Starlight como dependencias de construcción, y solo para construir la web; sus dependencias se auditan con `npm run auditar` y en CI. El sitio publicado vive en **https://lab.camiicode.dev** y se genera en cada push a `master` (ver [docs/sitio.md](docs/sitio.md)).

## Estado

Versión **1.3.0** (`MILESTONE-1.3.0`). Estable para programas de consola, de dibujo y de animación. Lo que viene después está en [ROADMAP.md](ROADMAP.md).

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md). Los cambios entran por pull request con revisión humana; `master` no se toca directamente.

## Licencia

MIT. Consulta [LICENSE](LICENSE).
