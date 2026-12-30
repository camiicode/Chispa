# Recetario y errores frecuentes

Recetas cortas de Chispa, todas ejecutables con `npm test`, y una lista de errores comunes con su explicación. Para la referencia completa de funciones, consulta [biblioteca.md](biblioteca.md).

## Recorrer un diccionario con clave y valor

```chispa
haz notas = diccionario()
notas["Ana"] = 9
notas["Luis"] = 7
notas["Eva"] = 10

haz total = 0
para nombre, nota en notas {
  total += nota
  muestra(nombre, "→", nota)
}
muestra("media:", total / largo(notas))
```

```text
Ana → 9
Luis → 7
Eva → 10
media: 8.66666666667
```

## Secuencia reproducible con semilla

```chispa
semilla(2026)
haz tirada = funcion() { devuelve piso(aleatorio(1, 7)) }
muestra(tirada(), tirada(), tirada())
semilla(2026)
muestra(tirada(), tirada(), tirada())
```

```text
3 2 4
3 2 4
```

## Formatear una fecha UTC

```chispa
haz t = tiempo(2026, 12, 30, 14, 5, 9)
haz f = fecha(t)
haz anio = f["anio"]
haz mes = f["mes"]
haz dia = f["dia"]
haz hora = f["hora"]
haz minuto = f["minuto"]
haz segundo = f["segundo"]
muestra("{anio}-{mes}-{dia} {hora}:{minuto}:{segundo}")
muestra(fecha(0)["dia_semana"])
```

```text
2026-12-30 14:5:9
4
```

## Avanzar con paso

```chispa
haz pares = []
para i en 0..20..2 { agrega(pares, i) }
muestra(pares)

haz cuenta = []
para i en 5..0..-1 { agrega(cuenta, i) }
muestra(cuenta)
```

```text
[0, 2, 4, 6, 8, 10, 12, 14, 16, 18]
[5, 4, 3, 2, 1]
```

## Redondear a dos decimales

```chispa
funcion dos_decimales(x) {
  devuelve redondea(x * 100) / 100
}

muestra(dos_decimales(0.1 + 0.2), dos_decimales(2.345), dos_decimales(10 / 3))
```

```text
0.3 2.35 3.33
```

## Contar palabras y quedarse con las repetidas

```chispa
haz frase = "una chispa enciende otra chispa"
haz cuenta = diccionario()
para palabra en divide(frase, " ") {
  si contiene(cuenta, palabra) { cuenta[palabra] += 1 } sino { cuenta[palabra] = 1 }
}

haz repetidas = filtra(claves(cuenta), funcion(p) { devuelve cuenta[p] > 1 })
muestra(repetidas)
```

```text
["chispa"]
```

## Usar un módulo

En un proyecto con `saludos.chispa` (en las pruebas de la documentación es un módulo virtual):

```chispa
usar "saludos.chispa"
muestra(saludar("Ana"), idioma)
```

```text
Hola, Ana español
```

## Dibujar una onda con paso

```chispa
fondo("#05060f")
haz puntos = []
para x en 0..ancho..8 {
  agrega(puntos, [x, alto / 2 + sen(x * 0.05) * 60])
}
camino(puntos, "#ffd166", 2)
```

En el IDE se ve una onda dorada en el lienzo. En la terminal no hay lienzo y no da error.

## Errores frecuentes

Un nombre mal escrito: el verificador propone el más parecido.

```chispa-error
haz precio = 10
muestra(precioo)
```

Una clave que no existe en el diccionario:

```chispa-error
haz d = diccionario()
muestra(d["nada"])
```

Un texto sin su tamaño (la función `texto` exige 5 argumentos):

```chispa-error
texto("hola", 10, 20, "#fff")
```

Un rango con paso cero:

```chispa-error
para i en 0..10..0 {
  muestra(i)
}
```

Una fecha que no existe (los meses van de 1 a 12 y los días deben existir):

```chispa-error
muestra(tiempo(2026, 2, 30))
```

Un índice que se sale de la lista:

```chispa-error
haz l = [1, 2]
muestra(l[5])
```

Dividir entre cero:

```chispa-error
muestra(10 / 0)
```

Modificar un fijo o un nombre importado:

```chispa-error
fijo PI = 3
PI = 4
```
