/* =====================================================================
   Chispa ✦ — un lenguaje de programación hecho a mano
   ---------------------------------------------------------------------
   Núcleo sin dependencias: analizador léxico, analizador sintáctico,
   intérprete y biblioteca estándar. Sirve en el navegador (window.Chispa)
   y en Node (module.exports).
   ===================================================================== */
(function (raiz, fabrica) {
  const api = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.Chispa = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '1.3.0';

  class ErrorChispa extends Error {
    constructor(mensaje, linea) {
      super(mensaje);
      this.name = 'ErrorChispa';
      this.linea = linea == null ? 0 : linea;
    }
  }

  /* ============ 1. ANALIZADOR LÉXICO ============ */
  const PALABRAS_CLAVE = [
    'haz', 'fijo', 'si', 'sino', 'mientras', 'repite', 'veces', 'como', 'para', 'en',
    'funcion', 'devuelve', 'rompe', 'sigue', 'intentar', 'atrapa', 'y', 'o', 'no',
    'usar', 'exporta',
  ];
  const LITERALES = ['verdad', 'mentira', 'nada'];
  const PALABRAS = new Set(PALABRAS_CLAVE.concat(LITERALES));
  const NATIVAS = [
    'muestra', 'error',
    'raiz', 'abs', 'sen', 'cos', 'tan', 'piso', 'techo', 'redondea', 'min', 'max', 'aleatorio', 'semilla', 'limita',
    'ahora', 'fecha', 'tiempo',
    'largo', 'mayus', 'minus', 'recorta', 'divide', 'letras', 'cadena', 'contiene', 'busca', 'reemplaza', 'trozo', 'invierte',
    'une', 'agrega', 'quita', 'inserta', 'borra', 'suma', 'rango', 'ordena', 'mapea', 'filtra', 'acumula', 'tipo',
    'diccionario', 'claves', 'valores',
    'fondo', 'rect', 'circulo', 'aro', 'brillo', 'linea', 'poligono', 'camino', 'texto', 'color',
    'animar', 'detener',
  ];
  const CONSTANTES = ['pi', 'tau', 'ancho', 'alto'];
  /* Firma de cada nativa: [mínimo, máximo] de argumentos. Es la misma
     información que usan las nativas al validar y el verificador estático. */
  const ARIDADES = {
    muestra: [0, Infinity], error: [1, 1],
    raiz: [1, 1], abs: [1, 1], sen: [1, 1], cos: [1, 1], tan: [1, 1],
    piso: [1, 1], techo: [1, 1], redondea: [1, 1], min: [2, 2], max: [2, 2],
    aleatorio: [2, 2], semilla: [1, 1], limita: [3, 3],
    ahora: [0, 0], fecha: [0, 1], tiempo: [3, 6],
    largo: [1, 1], mayus: [1, 1], minus: [1, 1], recorta: [1, 1],
    divide: [2, 2], letras: [1, 1], cadena: [1, 1], contiene: [2, 2], busca: [2, 2],
    reemplaza: [3, 3], trozo: [2, 3], invierte: [1, 1],
    une: [1, 2], agrega: [2, 2], quita: [1, 2], inserta: [3, 3], borra: [2, 2],
    suma: [1, 1], rango: [2, 2], ordena: [1, 2], mapea: [2, 2], filtra: [2, 2],
    acumula: [3, 3], tipo: [1, 1],
    diccionario: [0, 0], claves: [1, 1], valores: [1, 1],
    fondo: [1, 1], rect: [5, 5], circulo: [4, 4], aro: [4, 5], brillo: [4, 4],
    linea: [5, 6], poligono: [2, 2], camino: [2, 3], texto: [5, 5], color: [3, 4],
    animar: [1, 1], detener: [0, 0],
  };
  const OPERADORES = [
    '**', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '..',
    '+', '-', '*', '/', '%', '<', '>', '=', '(', ')', '{', '}', '[', ']', ',',
  ];
  const RE_LETRA = /[\p{L}_]/u;
  const RE_ALNUM = /[\p{L}\p{N}_]/u;
  const RE_NUMERO = /^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/;
  const ESCAPES = { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', '{': '{', '}': '}' };

  function lexear(codigo) {
    const tokens = [];
    const n = codigo.length;
    let i = 0;
    let linea = 1;

    function error(mensaje, l) { throw new ErrorChispa(mensaje, l == null ? linea : l); }

    function leerTexto() {
      const lineaIni = linea;
      i++; // comilla inicial
      const partes = [];
      let buf = '';
      let huboInterpolacion = false;
      for (;;) {
        if (i >= n) error('Falta cerrar el texto con "', lineaIni);
        const c = codigo[i];
        if (c === '"') { i++; break; }
        if (c === '\\') {
          const s = codigo[i + 1];
          if (s !== undefined && s in ESCAPES) { buf += ESCAPES[s]; i += 2; continue; }
          error(`Escape desconocido "\\${s === undefined ? '' : s}"`, lineaIni);
        }
        if (c === '{') {
          huboInterpolacion = true;
          if (buf !== '') { partes.push({ texto: buf }); buf = ''; }
          i++;
          const lineaExpr = linea;
          const ini = i;
          let prof = 1;
          let enTexto = false;
          while (i < n) {
            const d = codigo[i];
            if (enTexto) {
              if (d === '\\') { i += 2; continue; }
              if (d === '"') enTexto = false;
              else if (d === '\n') linea++;
              i++;
              continue;
            }
            if (d === '"') { enTexto = true; i++; continue; }
            if (d === '{') { prof++; i++; continue; }
            if (d === '}') { prof--; if (prof === 0) break; i++; continue; }
            if (d === '\n') linea++;
            i++;
          }
          if (prof !== 0) error('Falta cerrar "}" dentro del texto', lineaExpr);
          const fuente = codigo.slice(ini, i);
          i++; // consume '}'
          partes.push({ expr: fuente, linea: lineaExpr });
          continue;
        }
        if (c === '\n') linea++;
        buf += c;
        i++;
      }
      if (!huboInterpolacion) return { tipo: 'cad', valor: buf, linea: lineaIni };
      if (buf !== '') partes.push({ texto: buf });
      return { tipo: 'cad', valor: null, partes, linea: lineaIni };
    }

    while (i < n) {
      const c = codigo[i];
      if (c === '\n') { linea++; i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '#') { while (i < n && codigo[i] !== '\n') i++; continue; }
      if (c >= '0' && c <= '9') {
        const m = RE_NUMERO.exec(codigo.slice(i));
        tokens.push({ tipo: 'num', valor: Number(m[0]), linea });
        i += m[0].length;
        continue;
      }
      if (RE_LETRA.test(c)) {
        let j = i + 1;
        while (j < n && RE_ALNUM.test(codigo[j])) j++;
        const palabra = codigo.slice(i, j);
        tokens.push({ tipo: PALABRAS.has(palabra) ? 'kw' : 'id', valor: palabra, linea });
        i = j;
        continue;
      }
      if (c === '"') { tokens.push(leerTexto()); continue; }
      let op = null;
      for (const candidato of OPERADORES) {
        if (codigo.startsWith(candidato, i)) { op = candidato; break; }
      }
      if (op) {
        tokens.push({ tipo: 'op', valor: op, linea });
        i += op.length;
        continue;
      }
      error(`No reconozco el símbolo "${c}"`);
    }
    tokens.push({ tipo: 'eof', valor: '', linea });
    return tokens;
  }

  /* ============ 2. ANALIZADOR SINTÁCTICO ============ */
  class Analizador {
    constructor(tokens) { this.ts = tokens; this.p = 0; }

    actual() { return this.ts[this.p]; }
    mirar(k) { return this.ts[Math.min(this.p + k, this.ts.length - 1)]; }
    avanzar() { return this.ts[this.p++]; }
    es(tipo, valor) { const t = this.actual(); return t.tipo === tipo && (valor === undefined || t.valor === valor); }
    esKw(v) { return this.es('kw', v); }
    esOp(v) { return this.es('op', v); }
    comer(tipo, valor) { if (this.es(tipo, valor)) { this.avanzar(); return true; } return false; }

    describir(t) {
      if (t.tipo === 'eof') return 'el final del programa';
      if (t.tipo === 'cad') return '"' + (t.valor === null ? '…' : t.valor) + '"';
      return '"' + t.valor + '"';
    }

    error(mensaje, token) { throw new ErrorChispa(mensaje, (token || this.actual()).linea); }

    exigir(tipo, valor, mensaje) {
      if (!this.es(tipo, valor)) this.error(`${mensaje} (encontré ${this.describir(this.actual())})`);
      return this.avanzar();
    }

    programa() {
      const cuerpo = [];
      while (!this.es('eof')) cuerpo.push(this.declaracion());
      return { tipo: 'programa', cuerpo };
    }

    bloque() {
      this.exigir('op', '{', 'Esperaba "{"');
      const cuerpo = [];
      while (!this.esOp('}') && !this.es('eof')) cuerpo.push(this.declaracion());
      this.exigir('op', '}', 'Falta cerrar la llave "}"');
      return cuerpo;
    }

    declaracion() {
      const t = this.actual();
      if (t.tipo === 'kw') {
        switch (t.valor) {
          case 'haz': case 'fijo': {
            this.avanzar();
            const nombre = this.exigir('id', undefined, `Después de "${t.valor}" va un nombre`);
            this.exigir('op', '=', `Esperaba "=" después de "${nombre.valor}"`);
            const valor = this.expresion();
            return { tipo: 'decl', nombre: nombre.valor, valor, fijo: t.valor === 'fijo', linea: t.linea };
          }
          case 'si': return this.sentenciaSi();
          case 'mientras': {
            this.avanzar();
            const cond = this.expresion();
            const cuerpo = this.bloque();
            return { tipo: 'mientras', cond, cuerpo, linea: t.linea };
          }
          case 'repite': {
            this.avanzar();
            const veces = this.expresion();
            this.exigir('kw', 'veces', 'Esperaba "veces" (ejemplo: repite 10 veces como i { … })');
            let nombre = null;
            if (this.comer('kw', 'como')) nombre = this.exigir('id', undefined, 'Después de "como" va un nombre').valor;
            const cuerpo = this.bloque();
            return { tipo: 'repite', veces, nombre, cuerpo, linea: t.linea };
          }
          case 'para': {
            this.avanzar();
            const nombre = this.exigir('id', undefined, 'Después de "para" va un nombre').valor;
            let nombre2 = null;
            if (this.comer('op', ',')) nombre2 = this.exigir('id', undefined, 'Después de "," va un nombre').valor;
            this.exigir('kw', 'en', 'Esperaba "en" (ejemplo: para x en lista { … } o para i en 0..10 { … })');
            const primera = this.expresion();
            if (this.comer('op', '..')) {
              const hasta = this.expresion();
              let paso = null;
              if (this.comer('op', '..')) paso = this.expresion();
              if (nombre2) this.error('"para" con dos nombres solo recorre diccionarios (ejemplo: para clave, valor en d)', t);
              const cuerpo = this.bloque();
              return { tipo: 'para', nombre, desde: primera, hasta, paso, cuerpo, linea: t.linea };
            }
            const cuerpo = this.bloque();
            return { tipo: 'paraCada', nombre, nombre2, coleccion: primera, cuerpo, linea: t.linea };
          }
          case 'usar': {
            this.avanzar();
            const ruta = this.exigir('cad', undefined, 'Después de "usar" va la ruta de un módulo entre comillas (ejemplo: usar "util.chispa")');
            if (ruta.valor === null || ruta.valor === undefined) this.error('La ruta de "usar" debe ser un texto fijo, sin interpolación', ruta);
            return { tipo: 'usar', ruta: ruta.valor, linea: t.linea };
          }
          case 'exporta': {
            this.avanzar();
            const nombres = [this.exigir('id', undefined, 'Después de "exporta" va un nombre').valor];
            while (this.comer('op', ',')) nombres.push(this.exigir('id', undefined, 'Después de "," va un nombre').valor);
            return { tipo: 'exporta', nombres, linea: t.linea };
          }
          case 'funcion': {
            if (this.mirar(1).tipo === 'id') {
              this.avanzar();
              const nombre = this.avanzar().valor;
              const params = this.parametros();
              const cuerpo = this.bloque();
              return { tipo: 'funcion', nombre, params, cuerpo, linea: t.linea };
            }
            break; // función anónima: cae a expresión
          }
          case 'devuelve': {
            this.avanzar();
            let valor = null;
            if (!this.esOp('}') && !this.es('eof')) valor = this.expresion();
            return { tipo: 'devuelve', valor, linea: t.linea };
          }
          case 'rompe': this.avanzar(); return { tipo: 'rompe', linea: t.linea };
          case 'sigue': this.avanzar(); return { tipo: 'sigue', linea: t.linea };
          case 'intentar': {
            this.avanzar();
            const cuerpo = this.bloque();
            this.exigir('kw', 'atrapa', 'Después del bloque de "intentar" va "atrapa" (ejemplo: intentar { … } atrapa e { … })');
            let nombre = null;
            if (this.es('id')) nombre = this.avanzar().valor;
            const atrapar = this.bloque();
            return { tipo: 'intentar', cuerpo, nombre, atrapar, linea: t.linea };
          }
        }
      }
      const expr = this.expresion();
      if (this.es('op', '=') || this.es('op', '+=') || this.es('op', '-=') || this.es('op', '*=') || this.es('op', '/=') || this.es('op', '%=')) {
        const op = this.avanzar().valor;
        if (expr.tipo !== 'variable' && expr.tipo !== 'indice') {
          this.error('Solo puedo cambiar el valor de una variable o de un elemento de lista (por ejemplo: x = 1 o lista[0] = 1)', t);
        }
        const valor = this.expresion();
        return { tipo: 'asigna', objetivo: expr, op, valor, linea: expr.linea };
      }
      let sentencia = { tipo: 'expresion', expr, linea: expr.linea };
      /* El "si" al final solo cuenta si está en la misma línea que la expresión;
         un "si" al principio de una línea es siempre una sentencia "si". */
      if (this.esKw('si') && this.ts[this.p - 1].linea === this.actual().linea) {
        this.avanzar();
        const cond = this.expresion();
        sentencia = { tipo: 'si', cond, entonces: [sentencia], sino: [], linea: expr.linea };
      }
      return sentencia;
    }

    sentenciaSi() {
      const t = this.avanzar(); // 'si'
      const cond = this.expresion();
      const entonces = this.bloque();
      let sino = [];
      if (this.comer('kw', 'sino')) {
        if (this.esKw('si')) sino = [this.sentenciaSi()];
        else sino = this.bloque();
      }
      return { tipo: 'si', cond, entonces, sino, linea: t.linea };
    }

    parametros() {
      this.exigir('op', '(', 'Esperaba "(" para los parámetros');
      const params = [];
      if (!this.esOp(')')) {
        do { params.push(this.exigir('id', undefined, 'Esperaba un nombre de parámetro').valor); } while (this.comer('op', ','));
      }
      this.exigir('op', ')', 'Falta cerrar ")"');
      return params;
    }

    expresion() { return this.o(); }

    o() {
      let izq = this.y();
      while (this.esKw('o')) {
        const t = this.avanzar();
        izq = { tipo: 'logico', op: 'o', izq, der: this.y(), linea: t.linea };
      }
      return izq;
    }

    y() {
      let izq = this.no();
      while (this.esKw('y')) {
        const t = this.avanzar();
        izq = { tipo: 'logico', op: 'y', izq, der: this.no(), linea: t.linea };
      }
      return izq;
    }

    no() {
      if (this.esKw('no')) {
        const t = this.avanzar();
        return { tipo: 'unario', op: 'no', expr: this.no(), linea: t.linea };
      }
      return this.igualdad();
    }

    igualdad() {
      let izq = this.comparacion();
      while (this.esOp('==') || this.esOp('!=')) {
        const t = this.avanzar();
        izq = { tipo: 'binario', op: t.valor, izq, der: this.comparacion(), linea: t.linea };
      }
      return izq;
    }

    comparacion() {
      let izq = this.suma();
      while (this.esOp('<') || this.esOp('>') || this.esOp('<=') || this.esOp('>=')) {
        const t = this.avanzar();
        izq = { tipo: 'binario', op: t.valor, izq, der: this.suma(), linea: t.linea };
      }
      return izq;
    }

    suma() {
      let izq = this.producto();
      while (this.esOp('+') || this.esOp('-')) {
        const t = this.avanzar();
        izq = { tipo: 'binario', op: t.valor, izq, der: this.producto(), linea: t.linea };
      }
      return izq;
    }

    producto() {
      let izq = this.unario();
      while (this.esOp('*') || this.esOp('/') || this.esOp('%')) {
        const t = this.avanzar();
        izq = { tipo: 'binario', op: t.valor, izq, der: this.unario(), linea: t.linea };
      }
      return izq;
    }

    unario() {
      if (this.esOp('-')) {
        const t = this.avanzar();
        return { tipo: 'unario', op: '-', expr: this.unario(), linea: t.linea };
      }
      return this.potencia();
    }

    potencia() {
      const base = this.llamada();
      if (this.esOp('**')) {
        const t = this.avanzar();
        return { tipo: 'binario', op: '**', izq: base, der: this.unario(), linea: t.linea };
      }
      return base;
    }

    llamada() {
      let e = this.primario();
      for (;;) {
        if (this.esOp('(')) {
          const t = this.avanzar();
          const args = [];
          if (!this.esOp(')')) {
            do { args.push(this.expresion()); } while (this.comer('op', ','));
          }
          this.exigir('op', ')', 'Falta cerrar ")" de la llamada');
          e = { tipo: 'llamada', fn: e, args, linea: t.linea };
        } else if (this.esOp('[')) {
          const t = this.avanzar();
          const indice = this.expresion();
          this.exigir('op', ']', 'Falta cerrar "]"');
          e = { tipo: 'indice', objeto: e, indice, linea: t.linea };
        } else break;
      }
      return e;
    }

    primario() {
      const t = this.actual();
      if (t.tipo === 'num') { this.avanzar(); return { tipo: 'numero', valor: t.valor, linea: t.linea }; }
      if (t.tipo === 'cad') {
        this.avanzar();
        if (t.valor !== null && t.valor !== undefined) return { tipo: 'cadena', valor: t.valor, linea: t.linea };
        let nodo = { tipo: 'cadena', valor: '', linea: t.linea };
        for (const parte of t.partes) {
          let trozo;
          if (parte.texto !== undefined) {
            trozo = { tipo: 'cadena', valor: parte.texto, linea: t.linea };
          } else {
            if (parte.expr.trim() === '') this.error('Las llaves {} dentro de un texto necesitan una expresión adentro', { linea: parte.linea });
            try {
              const sub = new Analizador(lexear(parte.expr));
              trozo = sub.expresion();
              if (!sub.es('eof')) sub.error('Sobra texto dentro de las llaves {}');
            } catch (err) {
              if (err instanceof ErrorChispa) throw new ErrorChispa(`Dentro de {…}: ${err.message}`, parte.linea);
              throw err;
            }
          }
          nodo = { tipo: 'binario', op: '++', izq: nodo, der: trozo, linea: t.linea };
        }
        return nodo;
      }
      if (t.tipo === 'kw') {
        if (t.valor === 'verdad') { this.avanzar(); return { tipo: 'booleano', valor: true, linea: t.linea }; }
        if (t.valor === 'mentira') { this.avanzar(); return { tipo: 'booleano', valor: false, linea: t.linea }; }
        if (t.valor === 'nada') { this.avanzar(); return { tipo: 'nada', linea: t.linea }; }
        if (t.valor === 'funcion') {
          this.avanzar();
          const params = this.parametros();
          const cuerpo = this.bloque();
          return { tipo: 'funcion', nombre: null, params, cuerpo, linea: t.linea };
        }
        this.error(`No esperaba "${t.valor}" aquí`);
      }
      if (t.tipo === 'id') { this.avanzar(); return { tipo: 'variable', nombre: t.valor, linea: t.linea }; }
      if (this.esOp('(')) {
        this.avanzar();
        const e = this.expresion();
        this.exigir('op', ')', 'Falta cerrar ")"');
        return e;
      }
      if (this.esOp('[')) {
        const abre = this.avanzar();
        const elementos = [];
        while (!this.esOp(']') && !this.es('eof')) {
          elementos.push(this.expresion());
          if (!this.comer('op', ',')) break;
        }
        this.exigir('op', ']', 'Falta cerrar "]" de la lista');
        return { tipo: 'lista', elementos, linea: abre.linea };
      }
      this.error(`No entiendo ${this.describir(t)} aquí`);
    }
  }

  function analizar(codigo) {
    return new Analizador(lexear(codigo)).programa();
  }

  /* ============ 3. VALORES ============ */
  class Funcion {
    constructor(nombre, params, cuerpo, entorno) {
      this.nombre = nombre; this.params = params; this.cuerpo = cuerpo; this.entorno = entorno;
    }
  }
  class SenalDevolver { constructor(valor) { this.valor = valor; } }
  class SenalRomper {}
  class SenalSeguir {}

  function tipoDe(v) {
    if (v === null || v === undefined) return 'nada';
    if (typeof v === 'number') return 'número';
    if (typeof v === 'string') return 'texto';
    if (typeof v === 'boolean') return 'booleano';
    if (Array.isArray(v)) return 'lista';
    if (v instanceof Map) return 'diccionario';
    if (v instanceof Funcion || (v && v.nativo)) return 'función';
    return 'desconocido';
  }

  function esVerdad(v) {
    if (v === false || v === null || v === undefined) return false;
    if (typeof v === 'number') return v !== 0 && !Number.isNaN(v);
    if (typeof v === 'string') return v.length > 0;
    return true;
  }

  function numeroATexto(n) {
    if (Number.isNaN(n)) return 'NaN';
    if (n === Infinity) return 'infinito';
    if (n === -Infinity) return '-infinito';
    if (Number.isInteger(n)) return String(n);
    return String(parseFloat(n.toPrecision(12)));
  }

  function aTexto(v, enLista) {
    if (v === null || v === undefined) return 'nada';
    if (typeof v === 'number') return numeroATexto(v);
    if (typeof v === 'string') return enLista ? JSON.stringify(v) : v;
    if (typeof v === 'boolean') return v ? 'verdad' : 'mentira';
    if (Array.isArray(v)) return '[' + v.map(function (x) { return aTexto(x, true); }).join(', ') + ']';
    if (v instanceof Map) return '{' + Array.from(v, function (par) { return JSON.stringify(par[0]) + ': ' + aTexto(par[1], true); }).join(', ') + '}';
    if (v instanceof Funcion) return '<función ' + (v.nombre || 'anónima') + '>';
    if (v && v.nativo) return '<función ' + v.nombre + '>';
    return String(v);
  }

  function iguales(a, b) {
    if (a === b) return true;
    if (typeof a === 'number' && typeof b === 'number' && Number.isNaN(a) && Number.isNaN(b)) return true;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      for (let k = 0; k < a.length; k++) if (!iguales(a[k], b[k])) return false;
      return true;
    }
    if (a instanceof Map && b instanceof Map) {
      if (a.size !== b.size) return false;
      for (const par of a) { if (!b.has(par[0]) || !iguales(par[1], b.get(par[0]))) return false; }
      return true;
    }
    return false;
  }

  /* ---------- Módulos y azar reproducible ---------- */
  function tienePropia(obj, clave) {
    return Object.prototype.hasOwnProperty.call(obj, clave);
  }

  /* Une "desde" (ruta del módulo que importa) con "ruta" sin usar node:path,
     para que sirva también en el navegador. */
  function unirRuta(desde, ruta) {
    if (ruta.startsWith('/') || !desde) return ruta;
    const partes = desde.split('/').slice(0, -1).concat(ruta.split('/'));
    const salida = [];
    for (const parte of partes) {
      if (parte === '' || parte === '.') continue;
      if (parte === '..') { if (salida.length && salida[salida.length - 1] !== '..') salida.pop(); else salida.push('..'); }
      else salida.push(parte);
    }
    return salida.join('/');
  }

  function resolverFuenteModulo(ruta, desde, opciones, linea) {
    const resolver = opciones && opciones.resolverModulo;
    if (typeof resolver === 'function') {
      let r;
      try { r = resolver(ruta, desde || null); }
      catch (e) {
        const motivo = e instanceof ErrorChispa ? e.message : (e && e.message ? e.message : String(e));
        throw new ErrorChispa(`No puedo cargar el módulo "${ruta}": ${motivo}`, linea);
      }
      if (!r || typeof r.codigo !== 'string') throw new ErrorChispa(`No puedo cargar el módulo "${ruta}": el resolvedor no devolvió código`, linea);
      return { ruta: r.ruta || ruta, codigo: r.codigo };
    }
    const modulos = opciones && opciones.modulos;
    if (modulos) {
      if (tienePropia(modulos, ruta)) return { ruta: ruta, codigo: modulos[ruta] };
      const relativa = unirRuta(desde, ruta);
      if (tienePropia(modulos, relativa)) return { ruta: relativa, codigo: modulos[relativa] };
    }
    throw new ErrorChispa(`No puedo cargar el módulo "${ruta}" en este entorno. Los módulos se cargan con la CLI o con un resolvedor en las opciones del intérprete`, linea);
  }

  /* Exportaciones visibles de un módulo, sin ejecutarlo (para el verificador). */
  function exportacionesEstaticas(codigoModulo, rutaModulo, rutaDesde, opciones, linea, visitando) {
    visitando = visitando || new Set();
    if (visitando.has(rutaModulo)) {
      throw new ErrorChispa(`Dependencia circular entre módulos: ${Array.from(visitando).concat(rutaModulo).join(' -> ')}`, linea);
    }
    visitando.add(rutaModulo);
    try {
      let ast;
      try { ast = analizar(codigoModulo); }
      catch (e) {
        if (e instanceof ErrorChispa) throw new ErrorChispa(`En el módulo "${rutaModulo}" (línea ${e.linea}): ${e.message}`, linea);
        throw e;
      }
      const declarados = new Set();
      const exportados = [];
      for (const s of ast.cuerpo) {
        if (s.tipo === 'decl' || s.tipo === 'funcion') declarados.add(s.nombre);
        else if (s.tipo === 'exporta') for (const nombre of s.nombres) exportados.push(nombre);
        else if (s.tipo === 'usar') {
          /* Los nombres importados por el módulo también se pueden exportar. */
          const sub = resolverFuenteModulo(s.ruta, rutaModulo, opciones, linea);
          for (const nombre of exportacionesEstaticas(sub.codigo, sub.ruta, rutaModulo, opciones, linea, visitando)) declarados.add(nombre);
        }
      }
      for (const nombre of exportados) {
        if (!declarados.has(nombre)) {
          throw new ErrorChispa(`El módulo "${rutaModulo}": "${nombre}" está exportado pero no lo define`, linea);
        }
      }
      return exportados;
    } finally {
      visitando.delete(rutaModulo);
    }
  }

  /* Generador mulberry32: misma semilla, misma secuencia en cualquier motor. */
  function crearGeneradorAzar(semilla) {
    let s = Math.floor(semilla) >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ============ 4. ENTORNOS ============ */
  class Entorno {
    constructor(padre) { this.vars = new Map(); this.padre = padre || null; }

    definir(nombre, valor, fijo, linea) {
      const previo = this.vars.get(nombre);
      if (previo && previo.fijo) throw new ErrorChispa(`"${nombre}" es fijo: no lo puedo definir otra vez`, linea);
      this.vars.set(nombre, { valor: valor, fijo: !!fijo });
    }

    buscar(nombre) {
      let e = this;
      while (e) { if (e.vars.has(nombre)) return e; e = e.padre; }
      return null;
    }

    obtener(nombre, linea) {
      const e = this.buscar(nombre);
      if (!e) throw new ErrorChispa(`No existe la variable "${nombre}"`, linea);
      return e.vars.get(nombre).valor;
    }

    asignar(nombre, valor, linea) {
      const e = this.buscar(nombre);
      if (!e) throw new ErrorChispa(`No existe la variable "${nombre}". Créala primero con "haz ${nombre} = …"`, linea);
      const ranura = e.vars.get(nombre);
      if (ranura.fijo) throw new ErrorChispa(`"${nombre}" es fijo y no se puede cambiar`, linea);
      ranura.valor = valor;
    }
  }

  /* ============ 5. VALIDACIÓN DE ARGUMENTOS ============ */
  function recortarRango(elementos, inicio, fin) {
    const n = elementos.length;
    let desde = inicio < 0 ? n + inicio : inicio;
    let hasta = fin === undefined ? n : (fin < 0 ? n + fin : fin);
    desde = Math.min(Math.max(desde, 0), n);
    hasta = Math.min(Math.max(hasta, 0), n);
    if (hasta <= desde) return [];
    return elementos.slice(desde, hasta);
  }

  function claveDeDiccionario(clave, linea) {
    if (typeof clave !== 'string') {
      throw new ErrorChispa(`Las claves de un diccionario deben ser texto (recibí ${tipoDe(clave)})`, linea);
    }
    return clave;
  }

  function leerClave(mapa, clave, linea) {
    const k = claveDeDiccionario(clave, linea);
    if (!mapa.has(k)) {
      throw new ErrorChispa(`El diccionario no tiene la clave "${k}". Usa contiene(diccionario, "${k}") para comprobarlo`, linea);
    }
    return mapa.get(k);
  }

  function comoDiccionario(nombre, args, i, linea) {
    const v = args[i];
    if (!(v instanceof Map)) {
      throw new ErrorChispa(`"${nombre}": el argumento ${i + 1} debe ser un diccionario (recibió ${tipoDe(v)})`, linea);
    }
    return v;
  }

  function revisarArgs(nombre, args, min, max, linea) {
    max = max === undefined ? min : max;
    if (args.length < min || args.length > max) {
      const espera = min === max
        ? `${min} argumento${min === 1 ? '' : 's'}`
        : `entre ${min} y ${max} argumentos`;
      throw new ErrorChispa(`"${nombre}" espera ${espera} y recibió ${args.length}`, linea);
    }
  }

  function num(nombre, args, i, linea, defecto) {
    const v = args[i];
    if ((v === undefined || v === null) && defecto !== undefined) return defecto;
    if (typeof v !== 'number' || Number.isNaN(v)) {
      throw new ErrorChispa(`"${nombre}": el argumento ${i + 1} debe ser un número (recibió ${tipoDe(v)})`, linea);
    }
    return v;
  }

  function cad(nombre, args, i, linea) {
    const v = args[i];
    if (typeof v !== 'string') {
      throw new ErrorChispa(`"${nombre}": el argumento ${i + 1} debe ser un texto (recibió ${tipoDe(v)})`, linea);
    }
    return v;
  }

  function entero(nombre, args, i, linea) {
    const v = args[i];
    if (typeof v !== 'number' || !Number.isInteger(v)) {
      throw new ErrorChispa(`"${nombre}": el argumento ${i + 1} debe ser un número entero (recibió ${tipoDe(v)})`, linea);
    }
    return v;
  }

  function pinta(nombre, args, i, linea) {
    const v = args[i];
    if (typeof v !== 'string' || v.length === 0) {
      throw new ErrorChispa(`"${nombre}": el argumento ${i + 1} debe ser un color, por ejemplo "#ffd166" (recibió ${tipoDe(v)})`, linea);
    }
    return v;
  }

  function comoLista(nombre, args, i, linea) {
    const v = args[i];
    if (!Array.isArray(v)) {
      throw new ErrorChispa(`"${nombre}": el argumento ${i + 1} debe ser una lista (recibió ${tipoDe(v)})`, linea);
    }
    return v;
  }

  function comoFuncion(nombre, args, i, linea) {
    const v = args[i];
    if (!(v instanceof Funcion) && !(v && v.nativo)) {
      throw new ErrorChispa(`"${nombre}": el argumento ${i + 1} debe ser una función (recibió ${tipoDe(v)})`, linea);
    }
    return v;
  }

  function puntos(nombre, valor, linea, minimo) {
    if (!Array.isArray(valor)) throw new ErrorChispa(`"${nombre}" espera una lista de puntos [x, y]`, linea);
    if (valor.length < minimo) throw new ErrorChispa(`"${nombre}" necesita al menos ${minimo} puntos`, linea);
    return valor.map(function (p, k) {
      if (!Array.isArray(p) || p.length !== 2 || typeof p[0] !== 'number' || typeof p[1] !== 'number') {
        throw new ErrorChispa(`"${nombre}": el punto ${k + 1} debe ser [x, y] con dos números`, linea);
      }
      return [p[0], p[1]];
    });
  }

  /* ============ 6. INTÉRPRETE ============ */
  class Interprete {
    constructor(io, opciones) {
      io = io || {};
      opciones = opciones || {};
      this.io = io;
      this.limitePasos = opciones.limitePasos || 2000000;
      this.maxProfundidad = opciones.maxProfundidad || 1200;
      this.pasos = 0;
      this.profundidad = 0;
      this.bucle = 0;
      this.linea = 0;
      this.global = new Entorno(null);
      this.global.vars.set('ancho', { valor: 960, fijo: true });
      this.global.vars.set('alto', { valor: 600, fijo: true });
      this.global.definir('pi', Math.PI, true, 0);
      this.global.definir('tau', Math.PI * 2, true, 0);
      this.opcionesModulo = { resolverModulo: opciones.resolverModulo, modulos: opciones.modulos };
      this.rutaActual = opciones.rutaArchivo || null;
      this.modulos = new Map();
      this.cargando = [];
      this.exportaciones = null;
      this.generadorAzar = null;
      this.instalarNucleo();
    }

    actualizarMedidas() {
      const w = typeof this.io.ancho === 'function' ? this.io.ancho() : 960;
      const h = typeof this.io.alto === 'function' ? this.io.alto() : 600;
      this.global.vars.set('ancho', { valor: w, fijo: true });
      this.global.vars.set('alto', { valor: h, fijo: true });
    }

    nativo(nombre, fn) {
      this.global.definir(nombre, { nativo: true, nombre: nombre, fn: fn }, true, 0);
    }

    paso(linea) {
      this.pasos++;
      if (this.pasos > this.limitePasos) throw new ErrorChispa('El programa dio demasiados pasos. ¿Hay un bucle infinito?', linea);
    }

    ejecutar(codigo) {
      const ast = analizar(codigo);
      this.pasos = 0; this.profundidad = 0; this.bucle = 0;
      this.actualizarMedidas();
      let ultimo = null;
      try {
        this.declararFunciones(ast.cuerpo, this.global);
        for (const s of ast.cuerpo) {
          if (s.tipo === 'funcion') continue;
          if (s.tipo === 'expresion') {
            /* Las expresiones sueltas del nivel superior devuelven su valor (lo usa el REPL). */
            this.paso(s.linea);
            this.linea = s.linea;
            ultimo = this.evaluar(s.expr, this.global);
          } else {
            this.ejecutarSentencia(s, this.global);
            ultimo = null;
          }
        }
      } catch (e) {
        if (e instanceof SenalDevolver) throw new ErrorChispa('"devuelve" solo funciona dentro de una función', this.linea);
        if (e instanceof SenalRomper) throw new ErrorChispa('"rompe" solo funciona dentro de un bucle', this.linea);
        if (e instanceof SenalSeguir) throw new ErrorChispa('"sigue" solo funciona dentro de un bucle', this.linea);
        if (e instanceof RangeError) throw new ErrorChispa('Demasiada recursión: una función se llama sin parar', this.linea);
        throw e;
      }
      return ultimo == null ? null : ultimo;
    }

    ejecutarBloque(lista, env) {
      this.declararFunciones(lista, env);
      for (const s of lista) { if (s.tipo !== 'funcion') this.ejecutarSentencia(s, env); }
    }

    /* Las funciones declaradas con nombre se definen al entrar en el bloque. */
    declararFunciones(lista, env) {
      for (const s of lista) {
        if (s.tipo === 'funcion') env.definir(s.nombre, new Funcion(s.nombre, s.params, s.cuerpo, env), true, s.linea);
      }
    }

    /* Ejecuta un bucle: `total` vueltas, con las variables del bucle fijas en cada una.
       `valoresEn(k)` devuelve la lista de valores de las variables de esa vuelta. */
    ejecutarBucle(total, valoresEn, cuerpo, nombres, env, linea) {
      this.bucle++;
      try {
        for (let k = 0; k < total; k++) {
          this.paso(linea);
          const dentro = new Entorno(env);
          const valores = valoresEn(k);
          for (let j = 0; j < nombres.length; j++) dentro.definir(nombres[j], valores[j], true, linea);
          try { this.ejecutarBloque(cuerpo, dentro); }
          catch (e) {
            if (e instanceof SenalRomper) break;
            if (!(e instanceof SenalSeguir)) throw e;
          }
        }
      } finally { this.bucle--; }
    }

    ejecutarSentencia(s, env) {
      this.paso(s.linea);
      this.linea = s.linea;
      switch (s.tipo) {
        case 'decl':
          env.definir(s.nombre, this.evaluar(s.valor, env), s.fijo, s.linea);
          return;
        case 'expresion':
          this.evaluar(s.expr, env);
          return;
        case 'si':
          if (esVerdad(this.evaluar(s.cond, env))) this.ejecutarBloque(s.entonces, new Entorno(env));
          else if (s.sino && s.sino.length) this.ejecutarBloque(s.sino, new Entorno(env));
          return;
        case 'mientras': {
          this.bucle++;
          try {
            for (;;) {
              if (!esVerdad(this.evaluar(s.cond, env))) break;
              this.paso(s.linea);
              try { this.ejecutarBloque(s.cuerpo, new Entorno(env)); }
              catch (e) {
                if (e instanceof SenalRomper) break;
                if (!(e instanceof SenalSeguir)) throw e;
              }
            }
          } finally { this.bucle--; }
          return;
        }
        case 'repite': {
          const veces = this.evaluar(s.veces, env);
          if (typeof veces !== 'number' || !Number.isFinite(veces)) throw new ErrorChispa('"repite" espera un número entero de veces', s.linea);
          this.ejecutarBucle(Math.floor(veces), (k) => [k], s.cuerpo, s.nombre ? [s.nombre] : [], env, s.linea);
          return;
        }
        case 'para': {
          const desde = this.evaluar(s.desde, env);
          const hasta = this.evaluar(s.hasta, env);
          const paso = s.paso ? this.evaluar(s.paso, env) : 1;
          if (typeof desde !== 'number' || typeof hasta !== 'number' || typeof paso !== 'number') throw new ErrorChispa('"para" espera dos números en el rango (ejemplo: 0..10)', s.linea);
          if (!Number.isFinite(paso) || paso === 0) throw new ErrorChispa('"para" espera un paso distinto de cero en el rango (ejemplo: 0..10..2)', s.linea);
          const base = paso > 0 ? Math.ceil(desde) : Math.floor(desde);
          let total = paso > 0 ? Math.ceil((hasta - base) / paso) : Math.ceil((base - hasta) / (-paso));
          if (!(total > 0)) total = 0;
          while (total > 0) {
            const ultimo = base + (total - 1) * paso;
            if (paso > 0 ? ultimo < hasta : ultimo > hasta) break;
            total--;
          }
          this.ejecutarBucle(total, (k) => [base + k * paso], s.cuerpo, [s.nombre], env, s.linea);
          return;
        }
        case 'paraCada': {
          const coleccion = this.evaluar(s.coleccion, env);
          if (s.nombre2 && !(coleccion instanceof Map)) {
            throw new ErrorChispa('"para clave, valor en" espera un diccionario', s.linea);
          }
          const nombres = s.nombre2 ? [s.nombre, s.nombre2] : [s.nombre];
          let elementos;
          let valoresEn;
          if (Array.isArray(coleccion)) {
            elementos = coleccion.slice();
            valoresEn = (k) => [elementos[k]];
          } else if (typeof coleccion === 'string') {
            elementos = Array.from(coleccion);
            valoresEn = (k) => [elementos[k]];
          } else if (coleccion instanceof Map) {
            if (s.nombre2) {
              elementos = Array.from(coleccion.entries());
              valoresEn = (k) => [elementos[k][0], elementos[k][1]];
            } else {
              elementos = Array.from(coleccion.keys());
              valoresEn = (k) => [elementos[k]];
            }
          } else {
            throw new ErrorChispa('"para ... en" espera una lista, un texto, un diccionario o un rango (a..b)', s.linea);
          }
          this.ejecutarBucle(elementos.length, valoresEn, s.cuerpo, nombres, env, s.linea);
          return;
        }
        case 'usar': {
          const mod = this.cargarModulo(s.ruta, s.linea);
          for (const [nombre, valor] of mod.exportaciones) {
            const previa = env.vars.get(nombre);
            if (previa) {
              if (previa.fijo && previa.valor === valor) continue;
              throw new ErrorChispa(`"${nombre}" es fijo: no lo puedo definir otra vez`, s.linea);
            }
            env.definir(nombre, valor, true, s.linea);
          }
          return;
        }
        case 'exporta': {
          if (this.exportaciones) for (const nombre of s.nombres) this.exportaciones.add(nombre);
          return;
        }
        case 'funcion':
          env.definir(s.nombre, new Funcion(s.nombre, s.params, s.cuerpo, env), true, s.linea);
          return;
        case 'devuelve':
          throw new SenalDevolver(s.valor ? this.evaluar(s.valor, env) : null);
        case 'rompe':
          if (this.bucle === 0) throw new ErrorChispa('"rompe" solo funciona dentro de un bucle', s.linea);
          throw new SenalRomper();
        case 'sigue':
          if (this.bucle === 0) throw new ErrorChispa('"sigue" solo funciona dentro de un bucle', s.linea);
          throw new SenalSeguir();
        case 'intentar': {
          try {
            this.ejecutarBloque(s.cuerpo, new Entorno(env));
          } catch (e) {
            if (!(e instanceof ErrorChispa)) throw e;
            const datos = new Map();
            datos.set('mensaje', e.message);
            datos.set('linea', e.linea);
            const dentro = new Entorno(env);
            if (s.nombre) dentro.definir(s.nombre, datos, true, s.linea);
            this.ejecutarBloque(s.atrapar, dentro);
          }
          return;
        }
        case 'asigna':
          this.ejecutarAsignacion(s, env);
          return;
        default:
          throw new ErrorChispa(`No sé ejecutar "${s.tipo}"`, s.linea);
      }
    }

    /* Carga un módulo una sola vez por intérprete, en su propio ámbito hijo del global. */
    cargarModulo(ruta, linea) {
      const fuente = resolverFuenteModulo(ruta, this.rutaActual, this.opcionesModulo, linea);
      const id = fuente.ruta;
      if (this.modulos.has(id)) return this.modulos.get(id);
      if (this.cargando.includes(id)) {
        throw new ErrorChispa(`Dependencia circular entre módulos: ${this.cargando.concat(id).join(' -> ')}`, linea);
      }
      let ast;
      try { ast = analizar(fuente.codigo); }
      catch (e) {
        if (e instanceof ErrorChispa) throw new ErrorChispa(`En el módulo "${ruta}" (línea ${e.linea}): ${e.message}`, linea);
        throw e;
      }
      this.cargando.push(id);
      const rutaPrevia = this.rutaActual;
      const exportacionesPrevias = this.exportaciones;
      const buclePrevio = this.bucle;
      this.rutaActual = id;
      this.exportaciones = new Set();
      this.bucle = 0;
      const entornoModulo = new Entorno(this.global);
      let resultado;
      try {
        try {
          this.declararFunciones(ast.cuerpo, entornoModulo);
          for (const st of ast.cuerpo) { if (st.tipo !== 'funcion') this.ejecutarSentencia(st, entornoModulo); }
        } catch (e) {
          if (e instanceof ErrorChispa) throw new ErrorChispa(`En el módulo "${ruta}" (línea ${e.linea}): ${e.message}`, linea);
          throw e;
        }
        const exportadas = new Map();
        for (const nombre of this.exportaciones) {
          if (!entornoModulo.vars.has(nombre)) {
            throw new ErrorChispa(`El módulo "${ruta}": "${nombre}" está exportado pero no lo define`, linea);
          }
          exportadas.set(nombre, entornoModulo.vars.get(nombre).valor);
        }
        resultado = { exportaciones: exportadas };
        this.modulos.set(id, resultado);
      } finally {
        this.cargando.pop();
        this.rutaActual = rutaPrevia;
        this.exportaciones = exportacionesPrevias;
        this.bucle = buclePrevio;
      }
      return resultado;
    }

    ejecutarAsignacion(s, env) {
      const aplicar = (viejo, nuevo) => {
        if (s.op === '=') return nuevo;
        return this.operar(s.op[0], viejo, nuevo, s.linea);
      };
      if (s.objetivo.tipo === 'variable') {
        const nombre = s.objetivo.nombre;
        const viejo = s.op === '=' ? null : env.obtener(nombre, s.linea);
        const nuevo = this.evaluar(s.valor, env);
        env.asignar(nombre, aplicar(viejo, nuevo), s.linea);
        return;
      }
      const coleccion = this.evaluar(s.objetivo.objeto, env);
      if (coleccion instanceof Map) {
        const clave = claveDeDiccionario(this.evaluar(s.objetivo.indice, env), s.linea);
        let viejo = null;
        if (s.op !== '=') {
          if (!coleccion.has(clave)) throw new ErrorChispa(`El diccionario no tiene la clave "${clave}"`, s.linea);
          viejo = coleccion.get(clave);
        }
        coleccion.set(clave, aplicar(viejo, this.evaluar(s.valor, env)));
        return;
      }
      if (!Array.isArray(coleccion)) throw new ErrorChispa(`Solo puedo asignar dentro de una lista o un diccionario, no de un ${tipoDe(coleccion)}`, s.linea);
      const idx = this.indiceValido(coleccion, this.evaluar(s.objetivo.indice, env), s.linea);
      const viejo = s.op === '=' ? null : coleccion[idx];
      coleccion[idx] = aplicar(viejo, this.evaluar(s.valor, env));
    }

    indiceValido(lista, idx, linea) {
      if (typeof idx !== 'number' || !Number.isInteger(idx)) throw new ErrorChispa('El índice de una lista debe ser un número entero', linea);
      const k = idx < 0 ? lista.length + idx : idx;
      if (k < 0 || k >= lista.length) {
        throw new ErrorChispa(`Índice ${idx} fuera de rango (la lista tiene ${lista.length} elemento${lista.length === 1 ? '' : 's'})`, linea);
      }
      return k;
    }

    operar(op, a, b, linea) {
      switch (op) {
        case '++': return aTexto(a) + aTexto(b);
        case '+':
          if (typeof a === 'number' && typeof b === 'number') return a + b;
          if (typeof a === 'string' || typeof b === 'string') return aTexto(a) + aTexto(b);
          if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
          throw new ErrorChispa(`No puedo sumar ${tipoDe(a)} con ${tipoDe(b)}`, linea);
        case '-': return this.numeros(op, a, b, linea, (x, y) => x - y);
        case '*': return this.numeros(op, a, b, linea, (x, y) => x * y);
        case '/': return this.numeros(op, a, b, linea, (x, y) => x / y);
        case '%': return this.numeros(op, a, b, linea, (x, y) => x % y);
        case '**': return this.numeros(op, a, b, linea, (x, y) => Math.pow(x, y));
        case '==': return iguales(a, b);
        case '!=': return !iguales(a, b);
        case '<': case '>': case '<=': case '>=': {
          const mismoTipo = (typeof a === 'number' && typeof b === 'number') || (typeof a === 'string' && typeof b === 'string');
          if (!mismoTipo) throw new ErrorChispa(`No puedo comparar ${tipoDe(a)} con ${tipoDe(b)}`, linea);
          if (op === '<') return a < b;
          if (op === '>') return a > b;
          if (op === '<=') return a <= b;
          return a >= b;
        }
        default:
          throw new ErrorChispa(`No conozco el operador "${op}"`, linea);
      }
    }

    numeros(op, a, b, linea, fn) {
      if (typeof a !== 'number' || typeof b !== 'number') {
        throw new ErrorChispa(`"${op}" necesita dos números, no ${tipoDe(a)} y ${tipoDe(b)}`, linea);
      }
      if ((op === '/' || op === '%') && b === 0) throw new ErrorChispa('No puedo dividir entre cero', linea);
      return fn(a, b);
    }

    evaluar(e, env) {
      switch (e.tipo) {
        case 'numero': case 'booleano': case 'cadena': return e.valor;
        case 'nada': return null;
        case 'variable': return env.obtener(e.nombre, e.linea);
        case 'lista': return e.elementos.map((x) => this.evaluar(x, env));
        case 'unario': {
          const v = this.evaluar(e.expr, env);
          if (e.op === 'no') return !esVerdad(v);
          if (typeof v !== 'number') throw new ErrorChispa(`El signo "-" necesita un número, no un ${tipoDe(v)}`, e.linea);
          return -v;
        }
        case 'binario':
          return this.operar(e.op, this.evaluar(e.izq, env), this.evaluar(e.der, env), e.linea);
        case 'logico': {
          const a = esVerdad(this.evaluar(e.izq, env));
          if (e.op === 'y') return a ? esVerdad(this.evaluar(e.der, env)) : false;
          return a ? true : esVerdad(this.evaluar(e.der, env));
        }
        case 'indice': {
          const objeto = this.evaluar(e.objeto, env);
          const idx = this.evaluar(e.indice, env);
          if (Array.isArray(objeto)) return objeto[this.indiceValido(objeto, idx, e.linea)];
          if (objeto instanceof Map) return leerClave(objeto, idx, e.linea);
          if (typeof objeto === 'string') {
            const letras = Array.from(objeto);
            return letras[this.indiceValido(letras, idx, e.linea)];
          }
          throw new ErrorChispa(`No puedo sacar un índice de un ${tipoDe(objeto)}`, e.linea);
        }
        case 'funcion':
          return new Funcion(e.nombre, e.params, e.cuerpo, env);
        case 'llamada': {
          const fn = this.evaluar(e.fn, env);
          const args = e.args.map((a) => this.evaluar(a, env));
          return this.llamar(fn, args, e.linea);
        }
        default:
          throw new ErrorChispa(`No sé evaluar "${e.tipo}"`, e.linea);
      }
    }

    llamar(fn, args, linea) {
      linea = linea || this.linea;
      if (fn && fn.nativo) return fn.fn(args, this, linea);
      if (!(fn instanceof Funcion)) throw new ErrorChispa(`No puedo llamar a un ${tipoDe(fn)}: no es una función`, linea);
      if (args.length !== fn.params.length) {
        throw new ErrorChispa(`La función ${fn.nombre ? '"' + fn.nombre + '"' : 'anónima'} espera ${fn.params.length} argumento${fn.params.length === 1 ? '' : 's'} y recibió ${args.length}`, linea);
      }
      this.profundidad++;
      if (this.profundidad > this.maxProfundidad) {
        this.profundidad--;
        throw new ErrorChispa('Demasiada recursión: una función se llama sin parar', linea);
      }
      const entorno = new Entorno(fn.entorno);
      for (let k = 0; k < fn.params.length; k++) entorno.definir(fn.params[k], args[k], false, linea);
      const bucleGuardado = this.bucle;
      const lineaGuardada = this.linea;
      this.bucle = 0;
      try {
        this.ejecutarBloque(fn.cuerpo, entorno);
        return null;
      } catch (err) {
        if (err instanceof SenalDevolver) return err.valor;
        if (err instanceof RangeError) throw new ErrorChispa('Demasiada recursión: una función se llama sin parar', linea);
        throw err;
      } finally {
        this.bucle = bucleGuardado;
        this.profundidad--;
        this.linea = lineaGuardada;
      }
    }

    /* ---------- Biblioteca estándar ---------- */
    instalarNucleo() {
      const yo = this;

      /* salida */
      yo.nativo('muestra', (args) => {
        yo.io.imprimir(args.map((a) => aTexto(a)).join(' '));
      });
      yo.nativo('error', (a, _i, l) => {
        revisarArgs('error', a, 1, 1, l);
        throw new ErrorChispa(cad('error', a, 0, l), l);
      });

      /* matemáticas */
      yo.nativo('raiz', (a, _i, l) => {
        revisarArgs('raiz', a, 1, 1, l);
        const x = num('raiz', a, 0, l);
        if (x < 0) throw new ErrorChispa('"raiz" no acepta números negativos', l);
        return Math.sqrt(x);
      });
      yo.nativo('abs', (a, _i, l) => { revisarArgs('abs', a, 1, 1, l); return Math.abs(num('abs', a, 0, l)); });
      yo.nativo('sen', (a, _i, l) => { revisarArgs('sen', a, 1, 1, l); return Math.sin(num('sen', a, 0, l)); });
      yo.nativo('cos', (a, _i, l) => { revisarArgs('cos', a, 1, 1, l); return Math.cos(num('cos', a, 0, l)); });
      yo.nativo('tan', (a, _i, l) => { revisarArgs('tan', a, 1, 1, l); return Math.tan(num('tan', a, 0, l)); });
      yo.nativo('piso', (a, _i, l) => { revisarArgs('piso', a, 1, 1, l); return Math.floor(num('piso', a, 0, l)); });
      yo.nativo('techo', (a, _i, l) => { revisarArgs('techo', a, 1, 1, l); return Math.ceil(num('techo', a, 0, l)); });
      yo.nativo('redondea', (a, _i, l) => { revisarArgs('redondea', a, 1, 1, l); return Math.round(num('redondea', a, 0, l)); });
      yo.nativo('min', (a, _i, l) => { revisarArgs('min', a, 2, 2, l); return Math.min(num('min', a, 0, l), num('min', a, 1, l)); });
      yo.nativo('max', (a, _i, l) => { revisarArgs('max', a, 2, 2, l); return Math.max(num('max', a, 0, l), num('max', a, 1, l)); });
      yo.nativo('aleatorio', (a, _i, l) => {
        revisarArgs('aleatorio', a, 2, 2, l);
        const desde = num('aleatorio', a, 0, l);
        const hasta = num('aleatorio', a, 1, l);
        const r = yo.generadorAzar ? yo.generadorAzar() : Math.random();
        return desde + r * (hasta - desde);
      });
      yo.nativo('semilla', (a, _i, l) => {
        revisarArgs('semilla', a, 1, 1, l);
        const s = num('semilla', a, 0, l);
        if (!Number.isFinite(s)) throw new ErrorChispa('"semilla" necesita un número finito', l);
        yo.generadorAzar = crearGeneradorAzar(s);
        return null;
      });

      /* fecha y hora (UTC) */
      yo.nativo('ahora', (a, _i, l) => {
        revisarArgs('ahora', a, 0, 0, l);
        const ms = typeof yo.io.ahora === 'function' ? yo.io.ahora() : Date.now();
        if (typeof ms !== 'number' || !Number.isFinite(ms)) throw new ErrorChispa('"ahora": el reloj del entorno no devolvió una hora válida', l);
        return ms;
      });
      yo.nativo('fecha', (a, _i, l) => {
        revisarArgs('fecha', a, 0, 1, l);
        const ms = a.length ? num('fecha', a, 0, l) : (typeof yo.io.ahora === 'function' ? yo.io.ahora() : Date.now());
        const d = new Date(ms);
        if (Number.isNaN(d.getTime())) throw new ErrorChispa('"fecha": el instante no es una fecha válida', l);
        const r = new Map();
        r.set('anio', d.getUTCFullYear());
        r.set('mes', d.getUTCMonth() + 1);
        r.set('dia', d.getUTCDate());
        r.set('hora', d.getUTCHours());
        r.set('minuto', d.getUTCMinutes());
        r.set('segundo', d.getUTCSeconds());
        r.set('milisegundo', d.getUTCMilliseconds());
        r.set('dia_semana', d.getUTCDay());
        return r;
      });
      yo.nativo('tiempo', (a, _i, l) => {
        revisarArgs('tiempo', a, 3, 6, l);
        const anio = entero('tiempo', a, 0, l);
        const mes = entero('tiempo', a, 1, l);
        const dia = entero('tiempo', a, 2, l);
        const hora = a.length > 3 ? entero('tiempo', a, 3, l) : 0;
        const minuto = a.length > 4 ? entero('tiempo', a, 4, l) : 0;
        const segundo = a.length > 5 ? entero('tiempo', a, 5, l) : 0;
        const fuera = () => new ErrorChispa('"tiempo": fecha u hora fuera de rango (los meses van de 1 a 12 y el año desde 1)', l);
        if (anio < 1 || anio > 9999 || mes < 1 || mes > 12 || dia < 1 || dia > 31 || hora < 0 || hora > 23 || minuto < 0 || minuto > 59 || segundo < 0 || segundo > 59) throw fuera();
        const d = new Date(0);
        d.setUTCFullYear(anio, mes - 1, dia);
        d.setUTCHours(hora, minuto, segundo, 0);
        if (d.getUTCFullYear() !== anio || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia || d.getUTCHours() !== hora || d.getUTCMinutes() !== minuto || d.getUTCSeconds() !== segundo) throw fuera();
        return d.getTime();
      });
      yo.nativo('limita', (a, _i, l) => {
        revisarArgs('limita', a, 3, 3, l);
        const x = num('limita', a, 0, l);
        const menor = num('limita', a, 1, l);
        const mayor = num('limita', a, 2, l);
        return Math.min(Math.max(x, Math.min(menor, mayor)), Math.max(menor, mayor));
      });

      /* texto */
      yo.nativo('largo', (a, _i, l) => {
        revisarArgs('largo', a, 1, 1, l);
        const v = a[0];
        if (typeof v === 'string') return Array.from(v).length;
        if (Array.isArray(v)) return v.length;
        if (v instanceof Map) return v.size;
        throw new ErrorChispa(`"largo" espera un texto, una lista o un diccionario, no un ${tipoDe(v)}`, l);
      });
      yo.nativo('mayus', (a, _i, l) => { revisarArgs('mayus', a, 1, 1, l); return cad('mayus', a, 0, l).toUpperCase(); });
      yo.nativo('minus', (a, _i, l) => { revisarArgs('minus', a, 1, 1, l); return cad('minus', a, 0, l).toLowerCase(); });
      yo.nativo('recorta', (a, _i, l) => { revisarArgs('recorta', a, 1, 1, l); return cad('recorta', a, 0, l).trim(); });
      yo.nativo('divide', (a, _i, l) => {
        revisarArgs('divide', a, 2, 2, l);
        const s = cad('divide', a, 0, l);
        const sep = cad('divide', a, 1, l);
        return sep === '' ? Array.from(s) : s.split(sep);
      });
      yo.nativo('letras', (a, _i, l) => { revisarArgs('letras', a, 1, 1, l); return Array.from(cad('letras', a, 0, l)); });
      yo.nativo('cadena', (a, _i, l) => { revisarArgs('cadena', a, 1, 1, l); return aTexto(a[0]); });
      yo.nativo('contiene', (a, _i, l) => {
        revisarArgs('contiene', a, 2, 2, l);
        const coleccion = a[0];
        if (typeof coleccion === 'string') return coleccion.includes(cad('contiene', a, 1, l));
        if (Array.isArray(coleccion)) return coleccion.some((x) => iguales(x, a[1]));
        if (coleccion instanceof Map) return coleccion.has(claveDeDiccionario(a[1], l));
        throw new ErrorChispa(`"contiene" espera un texto, una lista o un diccionario, no un ${tipoDe(coleccion)}`, l);
      });
      yo.nativo('busca', (a, _i, l) => {
        revisarArgs('busca', a, 2, 2, l);
        const coleccion = a[0];
        if (typeof coleccion === 'string') {
          const parte = cad('busca', a, 1, l);
          const hallado = coleccion.indexOf(parte);
          return hallado < 0 ? -1 : Array.from(coleccion.slice(0, hallado)).length;
        }
        if (Array.isArray(coleccion)) return coleccion.findIndex((x) => iguales(x, a[1]));
        throw new ErrorChispa(`"busca" espera un texto o una lista, no un ${tipoDe(coleccion)}`, l);
      });
      yo.nativo('reemplaza', (a, _i, l) => {
        revisarArgs('reemplaza', a, 3, 3, l);
        const texto = cad('reemplaza', a, 0, l);
        const buscado = cad('reemplaza', a, 1, l);
        const cambio = cad('reemplaza', a, 2, l);
        if (buscado === '') throw new ErrorChispa('"reemplaza" necesita un texto a buscar que no esté vacío', l);
        return texto.split(buscado).join(cambio);
      });
      yo.nativo('trozo', (a, _i, l) => {
        revisarArgs('trozo', a, 2, 3, l);
        const coleccion = a[0];
        const inicio = entero('trozo', a, 1, l);
        const fin = a.length > 2 ? entero('trozo', a, 2, l) : undefined;
        if (typeof coleccion === 'string') return recortarRango(Array.from(coleccion), inicio, fin).join('');
        if (Array.isArray(coleccion)) return recortarRango(coleccion, inicio, fin);
        throw new ErrorChispa(`"trozo" espera un texto o una lista, no un ${tipoDe(coleccion)}`, l);
      });
      yo.nativo('invierte', (a, _i, l) => {
        revisarArgs('invierte', a, 1, 1, l);
        const v = a[0];
        if (typeof v === 'string') return Array.from(v).reverse().join('');
        if (Array.isArray(v)) return v.slice().reverse();
        throw new ErrorChispa(`"invierte" espera un texto o una lista, no un ${tipoDe(v)}`, l);
      });

      /* listas */
      yo.nativo('une', (a, _i, l) => {
        revisarArgs('une', a, 1, 2, l);
        const xs = comoLista('une', a, 0, l);
        const sep = a.length > 1 ? cad('une', a, 1, l) : '';
        return xs.map((x) => aTexto(x)).join(sep);
      });
      yo.nativo('agrega', (a, _i, l) => {
        revisarArgs('agrega', a, 2, 2, l);
        comoLista('agrega', a, 0, l).push(a[1]);
        return null;
      });
      yo.nativo('quita', (a, _i, l) => {
        revisarArgs('quita', a, 1, 2, l);
        const coleccion = a[0];
        if (coleccion instanceof Map) {
          if (a.length < 2) throw new ErrorChispa('"quita" con un diccionario necesita la clave: quita(diccionario, "clave")', l);
          const clave = claveDeDiccionario(a[1], l);
          if (!coleccion.has(clave)) throw new ErrorChispa(`El diccionario no tiene la clave "${clave}"`, l);
          const valor = coleccion.get(clave);
          coleccion.delete(clave);
          return valor;
        }
        const xs = comoLista('quita', a, 0, l);
        if (a.length > 1) throw new ErrorChispa('"quita" con una lista solo recibe 1 argumento. Para borrar por índice usa borra(lista, indice)', l);
        return xs.length ? xs.pop() : null;
      });
      yo.nativo('inserta', (a, _i, l) => {
        revisarArgs('inserta', a, 3, 3, l);
        const xs = comoLista('inserta', a, 0, l);
        const idx = entero('inserta', a, 1, l);
        if (idx < 0 || idx > xs.length) {
          throw new ErrorChispa(`"inserta": índice ${idx} fuera de rango (vale de 0 a ${xs.length})`, l);
        }
        xs.splice(idx, 0, a[2]);
        return null;
      });
      yo.nativo('borra', (a, _i, l) => {
        revisarArgs('borra', a, 2, 2, l);
        const xs = comoLista('borra', a, 0, l);
        const idx = yo.indiceValido(xs, a[1], l);
        return xs.splice(idx, 1)[0];
      });
      yo.nativo('suma', (a, _i, l) => {
        revisarArgs('suma', a, 1, 1, l);
        const xs = comoLista('suma', a, 0, l);
        let total = 0;
        for (const x of xs) {
          if (typeof x !== 'number') throw new ErrorChispa(`"suma" necesita una lista de números (encontré un ${tipoDe(x)})`, l);
          total += x;
        }
        return total;
      });
      yo.nativo('rango', (a, _i, l) => {
        revisarArgs('rango', a, 2, 2, l);
        const desde = num('rango', a, 0, l);
        const hasta = num('rango', a, 1, l);
        const xs = [];
        for (let k = Math.ceil(desde); k < hasta; k++) xs.push(k);
        return xs;
      });
      yo.nativo('ordena', (a, _i, l) => {
        revisarArgs('ordena', a, 1, 2, l);
        const xs = comoLista('ordena', a, 0, l).slice();
        if (a.length > 1) {
          const cmp = comoFuncion('ordena', a, 1, l);
          xs.sort((x, y) => {
            const r = yo.llamar(cmp, [x, y], l);
            if (typeof r !== 'number' || Number.isNaN(r)) throw new ErrorChispa('El comparador de "ordena" debe devolver un número', l);
            return r;
          });
          return xs;
        }
        xs.sort((x, y) => {
          if (typeof x === 'number' && typeof y === 'number') return x - y;
          if (typeof x === 'string' && typeof y === 'string') return x.localeCompare(y);
          throw new ErrorChispa('"ordena" necesita una lista de números o de textos, sin mezclar', l);
        });
        return xs;
      });
      yo.nativo('mapea', (a, _i, l) => {
        revisarArgs('mapea', a, 2, 2, l);
        const xs = comoLista('mapea', a, 0, l);
        const fn = comoFuncion('mapea', a, 1, l);
        return xs.map((x) => yo.llamar(fn, [x], l));
      });
      yo.nativo('filtra', (a, _i, l) => {
        revisarArgs('filtra', a, 2, 2, l);
        const xs = comoLista('filtra', a, 0, l);
        const fn = comoFuncion('filtra', a, 1, l);
        return xs.filter((x) => esVerdad(yo.llamar(fn, [x], l)));
      });
      yo.nativo('acumula', (a, _i, l) => {
        revisarArgs('acumula', a, 3, 3, l);
        const xs = comoLista('acumula', a, 0, l);
        const fn = comoFuncion('acumula', a, 1, l);
        let acc = a[2];
        for (const x of xs) acc = yo.llamar(fn, [acc, x], l);
        return acc;
      });
      yo.nativo('tipo', (a, _i, l) => { revisarArgs('tipo', a, 1, 1, l); return tipoDe(a[0]); });

      /* diccionarios */
      yo.nativo('diccionario', (a, _i, l) => {
        revisarArgs('diccionario', a, 0, 0, l);
        return new Map();
      });
      yo.nativo('claves', (a, _i, l) => {
        revisarArgs('claves', a, 1, 1, l);
        return Array.from(comoDiccionario('claves', a, 0, l).keys());
      });
      yo.nativo('valores', (a, _i, l) => {
        revisarArgs('valores', a, 1, 1, l);
        return Array.from(comoDiccionario('valores', a, 0, l).values());
      });

      /* dibujo */
      yo.nativo('fondo', (a, _i, l) => {
        revisarArgs('fondo', a, 1, 1, l);
        yo.io.fondo(pinta('fondo', a, 0, l));
      });
      yo.nativo('rect', (a, _i, l) => {
        revisarArgs('rect', a, 5, 5, l);
        yo.io.rect(num('rect', a, 0, l), num('rect', a, 1, l), num('rect', a, 2, l), num('rect', a, 3, l), pinta('rect', a, 4, l));
      });
      yo.nativo('circulo', (a, _i, l) => {
        revisarArgs('circulo', a, 4, 4, l);
        const r = num('circulo', a, 2, l);
        if (r < 0) throw new ErrorChispa('"circulo": el radio no puede ser negativo', l);
        yo.io.circulo(num('circulo', a, 0, l), num('circulo', a, 1, l), r, pinta('circulo', a, 3, l));
      });
      yo.nativo('aro', (a, _i, l) => {
        revisarArgs('aro', a, 4, 5, l);
        const r = num('aro', a, 2, l);
        const grosor = num('aro', a, 4, l, 2);
        if (r < 0) throw new ErrorChispa('"aro": el radio no puede ser negativo', l);
        if (grosor < 0) throw new ErrorChispa('"aro": el grosor no puede ser negativo', l);
        yo.io.aro(num('aro', a, 0, l), num('aro', a, 1, l), r, pinta('aro', a, 3, l), grosor);
      });
      yo.nativo('brillo', (a, _i, l) => {
        revisarArgs('brillo', a, 4, 4, l);
        const r = num('brillo', a, 2, l);
        if (r < 0) throw new ErrorChispa('"brillo": el radio no puede ser negativo', l);
        yo.io.brillo(num('brillo', a, 0, l), num('brillo', a, 1, l), r, pinta('brillo', a, 3, l));
      });
      yo.nativo('linea', (a, _i, l) => {
        revisarArgs('linea', a, 5, 6, l);
        const grosor = num('linea', a, 5, l, 1);
        if (grosor < 0) throw new ErrorChispa('"linea": el grosor no puede ser negativo', l);
        yo.io.linea(num('linea', a, 0, l), num('linea', a, 1, l), num('linea', a, 2, l), num('linea', a, 3, l), pinta('linea', a, 4, l), grosor);
      });
      yo.nativo('poligono', (a, _i, l) => {
        revisarArgs('poligono', a, 2, 2, l);
        yo.io.poligono(puntos('poligono', a[0], l, 3), pinta('poligono', a, 1, l));
      });
      yo.nativo('camino', (a, _i, l) => {
        revisarArgs('camino', a, 2, 3, l);
        const grosor = num('camino', a, 2, l, 2);
        if (grosor < 0) throw new ErrorChispa('"camino": el grosor no puede ser negativo', l);
        yo.io.camino(puntos('camino', a[0], l, 2), pinta('camino', a, 1, l), grosor);
      });
      yo.nativo('texto', (a, _i, l) => {
        revisarArgs('texto', a, 5, 5, l);
        const tam = num('texto', a, 3, l);
        if (tam <= 0) throw new ErrorChispa('"texto": el tamaño debe ser mayor que cero', l);
        yo.io.texto(aTexto(a[0]), num('texto', a, 1, l), num('texto', a, 2, l), tam, pinta('texto', a, 4, l));
      });
      yo.nativo('color', (a, _i, l) => {
        revisarArgs('color', a, 3, 4, l);
        const canal = (v) => Math.round(Math.min(255, Math.max(0, v)));
        const r = canal(num('color', a, 0, l));
        const g = canal(num('color', a, 1, l));
        const b = canal(num('color', a, 2, l));
        const alfa = a.length > 3 ? Math.min(1, Math.max(0, num('color', a, 3, l))) : 1;
        return `rgba(${r}, ${g}, ${b}, ${alfa})`;
      });

      /* animación */
      yo.nativo('animar', (a, _i, l) => {
        revisarArgs('animar', a, 1, 1, l);
        const fn = comoFuncion('animar', a, 0, l);
        return yo.io.animar(fn, yo);
      });
      yo.nativo('detener', (a, _i, l) => {
        revisarArgs('detener', a, 0, 0, l);
        return yo.io.detener();
      });
    }
  }

  /* ============ 7. VERIFICADOR ESTÁTICO ============ */
  /* Revisa el programa sin ejecutarlo. Devuelve { errores, avisos }, cada uno
     una lista de { linea, mensaje }. Solo informa de errores seguros; los
     avisos (variables sin usar) no impiden ejecutar. */
  function revisar(codigo, opcionesVerificacion) {
    opcionesVerificacion = opcionesVerificacion || {};
    const opciones = opcionesVerificacion;
    const rutaActual = opcionesVerificacion.rutaArchivo || null;
    let ast;
    try {
      ast = analizar(codigo);
    } catch (e) {
      if (e instanceof ErrorChispa) return { errores: [{ linea: e.linea, mensaje: e.message }], avisos: [] };
      throw e;
    }
    const problemas = [];
    const avisos = [];
    const reportar = (linea, mensaje) => problemas.push({ linea: linea || 0, mensaje: mensaje });
    const avisar = (linea, mensaje) => avisos.push({ linea: linea || 0, mensaje: mensaje });

    function nuevoAmbito(padre, enFuncion, enBucle) {
      return {
        padre: padre || null,
        enFuncion: enFuncion === undefined ? (padre ? padre.enFuncion : false) : !!enFuncion,
        enBucle: enBucle === undefined ? (padre ? padre.enBucle : false) : !!enBucle,
        declarados: new Set(),
        estado: new Map(),
        esGlobal: !padre,
      };
    }

    function preDeclarar(lista, ambito) {
      for (const s of lista) {
        if (s.tipo === 'decl') {
          ambito.declarados.add(s.nombre);
          if (!ambito.estado.has(s.nombre)) {
            /* Se marca no fijo hasta visitar la declaración; así "fijo k = 1"
               no se acusa a sí mismo de redefinirse. */
            ambito.estado.set(s.nombre, { fijo: false, leido: false, tipo: 'variable', linea: s.linea });
          }
        } else if (s.tipo === 'funcion') {
          definirEnAmbito(s.nombre, true, s.linea, ambito, 'función');
        }
      }
      for (const s of lista) {
        if (s.tipo !== 'usar') continue;
        try {
          const fuente = resolverFuenteModulo(s.ruta, rutaActual, opciones, s.linea);
          const nombres = exportacionesEstaticas(fuente.codigo, fuente.ruta, rutaActual, opciones, s.linea);
          for (const nombre of nombres) {
            if (!ambito.declarados.has(nombre)) {
              ambito.declarados.add(nombre);
              ambito.estado.set(nombre, { fijo: true, leido: false, tipo: 'variable', linea: s.linea });
            }
          }
        } catch (e) {
          if (!(e instanceof ErrorChispa)) throw e;
          reportar(s.linea, e.message);
        }
      }
    }

    function buscarAmbito(nombre, ambito) {
      let a = ambito;
      while (a) {
        if (a.declarados.has(nombre)) return a;
        a = a.padre;
      }
      return null;
    }

    function esFijo(nombre, ambito) {
      const a = buscarAmbito(nombre, ambito);
      if (!a) return false;
      const e = a.estado.get(nombre);
      return !!(e && e.fijo);
    }

    function marcarLeido(nombre, ambito) {
      const a = buscarAmbito(nombre, ambito);
      if (!a) return;
      const e = a.estado.get(nombre);
      if (e) e.leido = true;
    }

    function definirEnAmbito(nombre, fijo, linea, ambito, tipo) {
      const previo = ambito.estado.get(nombre);
      if (previo && previo.fijo) reportar(linea, `"${nombre}" es fijo: no lo puedo definir otra vez`);
      ambito.declarados.add(nombre);
      ambito.estado.set(nombre, {
        fijo: !!fijo,
        leido: previo ? !!previo.leido : false,
        tipo: tipo || 'variable',
        linea: linea,
      });
    }

    function finalizarAmbito(ambito) {
      for (const [nombre, info] of ambito.estado) {
        if (info.leido || nombre.startsWith('_')) continue;
        if (info.tipo === 'función') avisar(info.linea, `La función "${nombre}" no se usa`);
        else if (info.tipo === 'parámetro') avisar(info.linea, `El parámetro "${nombre}" no se usa`);
        else avisar(info.linea, `La variable "${nombre}" no se usa`);
      }
    }

    function revisarLista(lista, ambito) {
      for (const s of lista) revisarSentencia(s, ambito);
    }

    function bloqueHijo(lista, padre, cambios) {
      const a = nuevoAmbito(padre);
      if (cambios) {
        if (cambios.enBucle !== undefined) a.enBucle = !!cambios.enBucle;
        if (cambios.enFuncion !== undefined) a.enFuncion = !!cambios.enFuncion;
      }
      preDeclarar(lista, a);
      revisarLista(lista, a);
      finalizarAmbito(a);
    }

    function bloqueBucle(cuerpo, padre, nombres) {
      const a = nuevoAmbito(padre, undefined, true);
      for (const nombre of [].concat(nombres)) {
        a.declarados.add(nombre);
        a.estado.set(nombre, { fijo: true, leido: false, tipo: 'variable', linea: 0 });
      }
      preDeclarar(cuerpo, a);
      revisarLista(cuerpo, a);
      finalizarAmbito(a);
    }

    function revisarFuncion(params, cuerpo, padre, linea) {
      const a = nuevoAmbito(padre, true, false);
      for (const p of params) {
        if (a.declarados.has(p)) reportar(linea, `El parámetro "${p}" está repetido`);
        else { a.declarados.add(p); a.estado.set(p, { fijo: false, leido: false, tipo: 'parámetro', linea: linea }); }
      }
      preDeclarar(cuerpo, a);
      revisarLista(cuerpo, a);
      finalizarAmbito(a);
    }

    function distanciaEdicion(a, b) {
      const m = a.length, n = b.length;
      const fila = new Array(n + 1);
      for (let j = 0; j <= n; j++) fila[j] = j;
      for (let i = 1; i <= m; i++) {
        let anterior = fila[0];
        fila[0] = i;
        for (let j = 1; j <= n; j++) {
          const actual = fila[j];
          const coste = a[i - 1] === b[j - 1] ? 0 : 1;
          fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, anterior + coste);
          anterior = actual;
        }
      }
      return fila[n];
    }

    function sugerencia(nombre, ambito) {
      if (nombre.length < 3) return '';
      const candidatos = new Set(NATIVAS.concat(CONSTANTES));
      let a = ambito;
      while (a) {
        for (const n of a.declarados) candidatos.add(n);
        a = a.padre;
      }
      const limite = nombre.length <= 4 ? 1 : 2;
      let mejor = null;
      let mejorDistancia = Infinity;
      for (const c of candidatos) {
        if (c === nombre) continue;
        const d = distanciaEdicion(nombre, c);
        if (d <= limite && d < mejorDistancia) { mejor = c; mejorDistancia = d; }
      }
      return mejor ? `. ¿Quisiste decir "${mejor}"?` : '';
    }

    function mensajeArgumentos(nombre, min, max, recibidos) {
      const espera = min === max
        ? `${min} argumento${min === 1 ? '' : 's'}`
        : `entre ${min} y ${max} argumentos`;
      return `"${nombre}" espera ${espera} y recibió ${recibidos}`;
    }

    function revisarAsignacion(s, ambito) {
      if (s.objetivo.tipo === 'variable') {
        const nombre = s.objetivo.nombre;
        if (!buscarAmbito(nombre, ambito)) {
          reportar(s.linea, `No existe la variable "${nombre}". Créala primero con "haz ${nombre} = …"${sugerencia(nombre, ambito)}`);
        } else if (esFijo(nombre, ambito)) {
          reportar(s.linea, `"${nombre}" es fijo y no se puede cambiar`);
        } else if (s.op !== '=') {
          marcarLeido(nombre, ambito);
        }
      } else {
        revisarExpresion(s.objetivo.objeto, ambito);
        revisarExpresion(s.objetivo.indice, ambito);
      }
      revisarExpresion(s.valor, ambito);
    }

    function revisarSentencia(s, ambito) {
      switch (s.tipo) {
        case 'decl':
          definirEnAmbito(s.nombre, s.fijo, s.linea, ambito);
          revisarExpresion(s.valor, ambito);
          return;
        case 'expresion':
          revisarExpresion(s.expr, ambito);
          return;
        case 'si':
          revisarExpresion(s.cond, ambito);
          bloqueHijo(s.entonces, ambito);
          if (s.sino && s.sino.length) bloqueHijo(s.sino, ambito);
          return;
        case 'mientras':
          revisarExpresion(s.cond, ambito);
          bloqueHijo(s.cuerpo, ambito, { enBucle: true });
          return;
        case 'repite':
          revisarExpresion(s.veces, ambito);
          if (s.nombre) bloqueBucle(s.cuerpo, ambito, s.nombre);
          else bloqueHijo(s.cuerpo, ambito, { enBucle: true });
          return;
        case 'para':
          revisarExpresion(s.desde, ambito);
          revisarExpresion(s.hasta, ambito);
          if (s.paso) revisarExpresion(s.paso, ambito);
          bloqueBucle(s.cuerpo, ambito, s.nombre);
          return;
        case 'paraCada':
          revisarExpresion(s.coleccion, ambito);
          bloqueBucle(s.cuerpo, ambito, s.nombre2 ? [s.nombre, s.nombre2] : s.nombre);
          return;
        case 'usar':
          /* Los nombres importados ya se añadieron en preDeclarar. */
          return;
        case 'exporta':
          for (const nombre of s.nombres) {
            if (!buscarAmbito(nombre, ambito)) reportar(s.linea, `"${nombre}" está exportado pero no existe en este ámbito`);
          }
          return;
        case 'funcion':
          revisarFuncion(s.params, s.cuerpo, ambito, s.linea);
          return;
        case 'devuelve':
          if (!ambito.enFuncion) reportar(s.linea, '"devuelve" solo funciona dentro de una función');
          if (s.valor) revisarExpresion(s.valor, ambito);
          return;
        case 'rompe':
          if (!ambito.enBucle) reportar(s.linea, '"rompe" solo funciona dentro de un bucle');
          return;
        case 'sigue':
          if (!ambito.enBucle) reportar(s.linea, '"sigue" solo funciona dentro de un bucle');
          return;
        case 'intentar':
          bloqueHijo(s.cuerpo, ambito);
          if (s.nombre) {
            const a = nuevoAmbito(ambito);
            a.declarados.add(s.nombre);
            a.estado.set(s.nombre, { fijo: true, leido: false, tipo: 'variable', linea: s.linea });
            preDeclarar(s.atrapar, a);
            revisarLista(s.atrapar, a);
            finalizarAmbito(a);
          } else {
            bloqueHijo(s.atrapar, ambito);
          }
          return;
        case 'asigna':
          revisarAsignacion(s, ambito);
          return;
        default:
          return;
      }
    }

    function revisarExpresion(e, ambito) {
      if (!e) return;
      switch (e.tipo) {
        case 'variable':
          if (!buscarAmbito(e.nombre, ambito)) reportar(e.linea, `No existe la variable "${e.nombre}"${sugerencia(e.nombre, ambito)}`);
          else marcarLeido(e.nombre, ambito);
          return;
        case 'lista':
          for (const x of e.elementos) revisarExpresion(x, ambito);
          return;
        case 'unario':
          revisarExpresion(e.expr, ambito);
          return;
        case 'binario':
        case 'logico':
          revisarExpresion(e.izq, ambito);
          revisarExpresion(e.der, ambito);
          return;
        case 'indice':
          revisarExpresion(e.objeto, ambito);
          revisarExpresion(e.indice, ambito);
          return;
        case 'llamada': {
          if (e.fn.tipo === 'variable') {
            const nombre = e.fn.nombre;
            const donde = buscarAmbito(nombre, ambito);
            if (donde && donde.esGlobal && tienePropia(ARIDADES, nombre)) {
              const firma = ARIDADES[nombre];
              if (e.args.length < firma[0] || e.args.length > firma[1]) {
                reportar(e.linea, mensajeArgumentos(nombre, firma[0], firma[1], e.args.length));
              }
            }
          }
          revisarExpresion(e.fn, ambito);
          for (const a of e.args) revisarExpresion(a, ambito);
          return;
        }
        case 'funcion':
          revisarFuncion(e.params, e.cuerpo, ambito, e.linea);
          return;
        default:
          return;
      }
    }

    const global = nuevoAmbito(null, false, false);
    for (const nombre of NATIVAS.concat(CONSTANTES)) {
      global.declarados.add(nombre);
      global.estado.set(nombre, { fijo: true, leido: true });
    }
    for (const conocido of opciones.conocidos || []) {
      const nombre = typeof conocido === 'string' ? conocido : conocido.nombre;
      const fijo = typeof conocido === 'string' ? false : !!conocido.fijo;
      if (!nombre) continue;
      global.declarados.add(nombre);
      global.estado.set(nombre, { fijo: fijo, leido: true, tipo: 'variable', linea: 0 });
    }
    preDeclarar(ast.cuerpo, global);
    revisarLista(ast.cuerpo, global);
    finalizarAmbito(global);
    problemas.sort((a, b) => a.linea - b.linea);
    avisos.sort((a, b) => a.linea - b.linea);
    return { errores: problemas, avisos: avisos };
  }

  function verificar(codigo, opcionesVerificacion) {
    return revisar(codigo, opcionesVerificacion).errores;
  }

  /* ============ 8. FORMATEADOR ============ */
  /* Formatea código Chispa con un estilo único: dos espacios por nivel,
     llaves en su propia línea, un espacio alrededor de operadores y
     comentarios conservados. Es idempotente. */
  const PALABRAS_ESPACIO_PAREN = new Set(['si', 'mientras', 'devuelve', 'para', 'en', 'repite', 'veces', 'como', 'sino', 'y', 'o', 'no']);
  const PALABRAS_CONTINUACION = new Set(['haz', 'fijo', 'si', 'sino', 'mientras', 'repite', 'veces', 'como', 'para', 'en', 'funcion', 'devuelve', 'usar', 'exporta', 'y', 'o', 'no', 'intentar', 'atrapa']);
  const OPERADORES_BINARIOS = new Set(['=', '+=', '-=', '*=', '/=', '%=', '==', '!=', '<', '>', '<=', '>=', '+', '-', '*', '/', '%', '**']);
  const OPERADORES_FORMATO = ['**', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '..', '+', '-', '*', '/', '%', '<', '>', '=', '(', ')', '{', '}', '[', ']', ','];

  function tokenizarParaFormato(codigo) {
    const tokens = [];
    const n = codigo.length;
    let i = 0;
    while (i < n) {
      const c = codigo[i];
      if (c === '\n') { tokens.push({ tipo: 'nl', valor: '\n' }); i++; continue; }
      if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
      if (c === '#') {
        let j = i;
        while (j < n && codigo[j] !== '\n') j++;
        tokens.push({ tipo: 'comentario', valor: codigo.slice(i, j) });
        i = j;
        continue;
      }
      if (c === '"') {
        let j = i + 1;
        while (j < n) {
          if (codigo[j] === '\\') { j += 2; continue; }
          if (codigo[j] === '"') { j++; break; }
          j++;
        }
        tokens.push({ tipo: 'cadena', valor: codigo.slice(i, j) });
        i = j;
        continue;
      }
      if (c >= '0' && c <= '9') {
        const m = RE_NUMERO.exec(codigo.slice(i));
        tokens.push({ tipo: 'numero', valor: m[0] });
        i += m[0].length;
        continue;
      }
      if (RE_LETRA.test(c)) {
        let j = i + 1;
        while (j < n && RE_ALNUM.test(codigo[j])) j++;
        tokens.push({ tipo: 'palabra', valor: codigo.slice(i, j) });
        i = j;
        continue;
      }
      let op = null;
      for (const candidato of OPERADORES_FORMATO) {
        if (codigo.startsWith(candidato, i)) { op = candidato; break; }
      }
      if (op) {
        tokens.push({ tipo: 'op', valor: op });
        i += op.length;
        continue;
      }
      throw new ErrorChispa(`No reconozco el símbolo "${c}"`, 1);
    }
    return tokens;
  }

  function formatear(codigo) {
    analizar(codigo); // valida la sintaxis antes de formatear
    const tokens = tokenizarParaFormato(codigo);
    const lineas = [];
    let actual = '';
    let inicioLinea = true;
    let indent = 0;
    let prev = null;
    let profundidad = 0; // paréntesis y corchetes abiertos
    let nlPendientes = 0;
    let esperandoNl = false;
    const avance = '  ';

    function contenido() { return !inicioLinea; }
    function asegurarInicio() {
      if (inicioLinea) {
        actual = avance.repeat(indent);
        inicioLinea = false;
      }
    }
    function cerrarLinea() {
      if (!inicioLinea) {
        lineas.push(actual.replace(/\s+$/, ''));
        actual = '';
        inicioLinea = true;
      }
    }
    function escribir(texto) {
      asegurarInicio();
      actual += texto;
    }
    function esMenosUnario(valor) {
      if (valor !== '-') return false;
      if (!prev) return true;
      if (prev.tipo === 'op') return prev.valor !== ')' && prev.valor !== ']';
      if (prev.tipo === 'palabra') return PALABRAS.has(prev.valor) && !LITERALES.includes(prev.valor);
      return false;
    }
    function espacioAntes(tok, unario) {
      if (!contenido()) return '';
      const v = tok.valor;
      const p = prev;
      if (!p) return '';
      if (v === ')' || v === ']' || v === ',') return '';
      if (v === '(') {
        if (p.tipo === 'op') return OPERADORES_BINARIOS.has(p.valor) ? ' ' : '';
        return (p.tipo === 'palabra' && PALABRAS_ESPACIO_PAREN.has(p.valor)) ? ' ' : '';
      }
      if (v === '[') {
        if (p.tipo === 'op') return (OPERADORES_BINARIOS.has(p.valor) || p.valor === ',') ? ' ' : '';
        if (p.tipo === 'palabra') return PALABRAS.has(p.valor) ? ' ' : '';
        return ' ';
      }
      if (v === '..' || p.valor === '..') return '';
      if (p.valor === '(' || p.valor === '[') return '';
      if (p.valor === ',') return ' ';
      if (tok.tipo === 'op' && v === '-') {
        if (unario) return (p.valor === '=' || p.tipo === 'palabra' || p.tipo === 'numero' || p.tipo === 'cadena' || p.valor === ')' || p.valor === ']' || OPERADORES_BINARIOS.has(p.valor)) ? ' ' : '';
        return ' ';
      }
      if (tok.tipo === 'op' && v !== '{' && v !== '}' && OPERADORES_BINARIOS.has(v)) return ' ';
      if (p.valor === '-') return p.unario ? '' : ' ';
      if (p.tipo === 'op' && OPERADORES_BINARIOS.has(p.valor)) return ' ';
      return ' ';
    }
    function siguienteSignificativo(pos) {
      for (let j = pos + 1; j < tokens.length; j++) {
        const t = tokens[j];
        if (t.tipo === 'nl') continue;
        return t;
      }
      return null;
    }
    function siguienteNoNl(pos) {
      for (let j = pos + 1; j < tokens.length; j++) {
        const t = tokens[j];
        if (t.tipo === 'nl' || t.tipo === 'comentario') continue;
        return t;
      }
      return null;
    }
    function empiezaSentencia(tok) {
      if (!tok) return false;
      return tok.tipo === 'palabra' || tok.tipo === 'numero' || tok.tipo === 'cadena' || tok.valor === '(' || tok.valor === '[' || tok.valor === '-';
    }

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (tok.tipo === 'nl') {
        if (profundidad > 0) continue;
        const sig = siguienteNoNl(i);
        if (contenido() && prev && (PALABRAS_CONTINUACION.has(prev.valor) || (prev.tipo === 'op' && OPERADORES_BINARIOS.has(prev.valor)) || prev.valor === '..' || prev.valor === ',')) continue;
        if (sig && sig.tipo === 'op' && (OPERADORES_BINARIOS.has(sig.valor) || sig.valor === '..' || sig.valor === ')' || sig.valor === ']' || sig.valor === ',')) continue;
        if (contenido()) {
          cerrarLinea();
          prev = null;
          nlPendientes = 1;
          esperandoNl = false;
        } else if (esperandoNl) {
          esperandoNl = false;
          nlPendientes = 1;
        } else {
          nlPendientes++;
        }
        continue;
      }
      if (tok.tipo === 'comentario') {
        if (contenido()) {
          actual += '  ' + tok.valor;
          cerrarLinea();
        } else {
          if (nlPendientes >= 2 && lineas.length && lineas[lineas.length - 1] !== '') lineas.push('');
          escribir(tok.valor);
          cerrarLinea();
        }
        prev = null;
        nlPendientes = 0;
        esperandoNl = true;
        continue;
      }
      if (tok.tipo === 'op' && tok.valor === '{') {
        escribir((contenido() ? ' ' : '') + '{');
        cerrarLinea();
        indent++;
        profundidad = 0;
        prev = { tipo: 'op', valor: '{' };
        nlPendientes = 0;
        esperandoNl = true;
        continue;
      }
      if (tok.tipo === 'op' && tok.valor === '}') {
        nlPendientes = 0;
        esperandoNl = false;
        cerrarLinea();
        if (indent > 0) indent--;
        escribir('}');
        prev = { tipo: 'op', valor: '}' };
        profundidad = 0;
        const sig = siguienteNoNl(i);
        if (sig && sig.tipo === 'palabra' && (sig.valor === 'sino' || sig.valor === 'atrapa')) {
          /* "} sino { … }" y "} atrapa e { … }" van en la misma línea. */
        } else {
          cerrarLinea();
          esperandoNl = true;
        }
        continue;
      }
      if (nlPendientes >= 2 && lineas.length && lineas[lineas.length - 1] !== '') lineas.push('');
      nlPendientes = 0;
      esperandoNl = false;
      if (prev === null && contenido()) cerrarLinea();
      const unario = tok.tipo === 'op' && tok.valor === '-' ? esMenosUnario('-') : false;
      escribir(espacioAntes(tok, unario) + tok.valor);
      if (tok.valor === '(' || tok.valor === '[') profundidad++;
      else if (tok.valor === ')' || tok.valor === ']') profundidad = Math.max(0, profundidad - 1);
      const info = { tipo: tok.tipo, valor: tok.valor, unario: unario };
      prev = info;
    }
    cerrarLinea();
    while (lineas.length && lineas[lineas.length - 1] === '') lineas.pop();
    return lineas.length ? lineas.join('\n') + '\n' : '';
  }

  function formatearError(e) {
    if (e instanceof ErrorChispa) return e.linea ? `línea ${e.linea}: ${e.message}` : e.message;
    return 'error interno: ' + (e && e.message ? e.message : String(e));
  }

  return {
    VERSION: VERSION,
    ErrorChispa: ErrorChispa,
    Funcion: Funcion,
    lexear: lexear,
    analizar: analizar,
    Interprete: Interprete,
    verificar: verificar,
    revisar: revisar,
    formatear: formatear,
    aTexto: aTexto,
    formatearError: formatearError,
    PALABRAS_CLAVE: PALABRAS_CLAVE,
    LITERALES: LITERALES,
    NATIVAS: NATIVAS,
    CONSTANTES: CONSTANTES,
    ARIDADES: ARIDADES,
  };
});
