/* Chispa ✦ — programas de ejemplo */
(function (raiz) {
  raiz.EJEMPLOS = [
    {
      nombre: 'Luciérnagas (animación)',
      codigo: `# ✦ Luciérnagas
# Un enjambre que respira. Pulsa ▶ y espera unos segundos.

fondo("#04070f")
haz enjambre = []

repite 130 veces como i {
  agrega(enjambre, [
    aleatorio(0, ancho),    # x base
    aleatorio(0, alto),     # y base
    aleatorio(0.4, 1.3),    # ritmo
    aleatorio(0, tau),      # fase
    aleatorio(1.4, 3.4),    # tamaño
  ])
}

funcion luciernaga(t, l) {
  haz ritmo = l[2]
  haz fase = l[3]
  haz px = l[0] + sen(t * ritmo * 0.6 + fase) * 90 + sen(t * 0.35 + fase * 2) * 40
  haz py = l[1] + cos(t * ritmo * 0.5 + fase * 1.7) * 70
  haz pulso = 0.55 + 0.45 * sen(t * 2.2 + fase * 5)
  haz r = l[4]
  brillo(px, py, r * 10, color(255, 200, 90, 0.20 * pulso))
  circulo(px, py, r * (0.55 + 0.45 * pulso), color(255, 244, 196, 0.95))
}

animar(funcion(t) {
  fondo("rgba(4, 7, 15, 0.28)")
  brillo(ancho * 0.5, alto * 1.05, alto * 0.8, color(60, 90, 190, 0.08))
  para i en 0..largo(enjambre) {
    luciernaga(t, enjambre[i])
  }
})
`,
    },
    {
      nombre: 'Árbol fractal (recursión)',
      codigo: `# ✦ Árbol fractal
# Recursión pura: cada rama se parte en dos.

fondo("#060a16")

# Unas cuantas estrellas para ambientar
repite 70 veces como i {
  haz px = aleatorio(0, ancho)
  haz py = aleatorio(0, alto * 0.55)
  circulo(px, py, aleatorio(0.6, 1.8), color(180, 210, 255, aleatorio(0.15, 0.7)))
}

funcion rama(px, py, angulo, largo, prof) {
  si prof == 0 { devuelve }
  haz x2 = px + cos(angulo) * largo
  haz y2 = py + sen(angulo) * largo
  haz vida = prof / 10
  haz grosor = 0.6 + prof * 0.85
  linea(px, py, x2, y2, color(255, 130 + 100 * vida, 70 + 140 * vida), grosor)
  haz apertura = 0.36 + 0.12 * sen(prof * 1.3)
  rama(x2, y2, angulo - apertura, largo * 0.73, prof - 1)
  rama(x2, y2, angulo + apertura, largo * 0.73, prof - 1)
}

haz base = alto - 36
brillo(ancho / 2, base, 260, color(255, 170, 80, 0.10))
linea(ancho * 0.18, base + 1, ancho * 0.82, base + 1, color(255, 190, 110, 0.25), 1)
rama(ancho / 2, base, -pi / 2, alto * 0.21, 10)

texto("cada rama se vuelve dos", 22, alto - 20, 14, color(255, 214, 150, 0.7))
`,
    },
    {
      nombre: 'Marea de luz (animación)',
      codigo: `# ✦ Marea de luz
# Una cuadrícula de puntos que respira como el mar.

haz cols = 26
haz filas = 16

animar(funcion(t) {
  fondo("#05060f")
  haz cw = ancho / cols
  haz ch = alto / filas
  para f en 0..filas {
    para c en 0..cols {
      haz px = (c + 0.5) * cw
      haz py = (f + 0.5) * ch
      haz d = raiz((px - ancho / 2) ** 2 + (py - alto / 2) ** 2)
      haz onda = sen(d * 0.022 - t * 2.1) * 0.5 + 0.5
      haz r = 1.5 + onda * onda * cw * 0.30
      haz rojo = 120 + 135 * onda
      haz azul = 255 - 90 * onda
      circulo(px, py, r, color(rojo, 90 + 110 * onda, azul, 0.35 + 0.65 * onda))
    }
  }
})
`,
    },
    {
      nombre: 'Diccionario y errores (consola)',
      consola: true,
      codigo: `# ✦ Diccionario y errores
# Cuenta palabras con un diccionario y atrapa un error a propósito.

haz frase = "chispa es una chispa que enciende otra chispa"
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

funcion dividir(a, b) {
  si b == 0 { error("no puedo dividir entre cero") }
  devuelve a / b
}

intentar {
  muestra(dividir(10, 0))
} atrapa e {
  muestra("Error en la línea", e["linea"], ":", e["mensaje"])
}
`,
    },
    {
      nombre: 'Puro lenguaje (consola)',
      consola: true,
      codigo: `# ✦ Puro lenguaje
# Fibonacci, listas, texto interpolado y torres de Hanoi.

funcion fib(n) {
  si n < 2 { devuelve n }
  devuelve fib(n - 1) + fib(n - 2)
}

haz serie = []
para i en 0..14 {
  agrega(serie, fib(i))
}
muestra("Fibonacci →", une(serie, ", "))

# Funciones anónimas con mapea y filtra
haz cuadrados = mapea(serie, funcion(x) { devuelve x * x })
muestra("Cuadrados →", cuadrados)

haz pares = filtra(serie, funcion(x) { devuelve x % 2 == 0 })
muestra("Pares →", pares)

# Torres de Hanoi con 3 discos
funcion hanoi(n, desde, hasta, via) {
  si n == 0 { devuelve }
  hanoi(n - 1, desde, via, hasta)
  muestra("disco {n}: {desde} → {hasta}")
  hanoi(n - 1, via, hasta, desde)
}

hanoi(3, "A", "C", "B")
`,
    },
    {
      nombre: 'Hola, mundo',
      codigo: `# ✦ Lo más pequeño que se puede escribir

haz quien = "mundo"
muestra("¡Hola, {quien}!")

# Y un destello en el lienzo
fondo("#05060f")
brillo(ancho / 2, alto / 2, 180, color(255, 179, 71, 0.35))
circulo(ancho / 2, alto / 2, 26, color(255, 224, 138, 1))
texto("✦", ancho / 2 - 11, alto / 2 + 11, 30, "#1a0f00")
`,
    },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
