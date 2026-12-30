/* Chispa ✦ — interfaz: editor, resaltado, consola y lienzo */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const editor = $('editor');
  const resaltado = $('resaltado');
  const lineas = $('lineas');
  const marcaError = $('marcaError');
  const consola = $('consola');
  const lienzo = $('lienzo');
  const ctx = lienzo.getContext('2d');
  const btnEjecutar = $('btnEjecutar');
  const btnIcono = $('btnIcono');
  const btnTexto = $('btnTexto');
  const btnGuia = $('btnGuia');
  const selEjemplo = $('ejemplo');
  const modal = $('modal');

  const FUENTE_LIENZO = '"Segoe UI", system-ui, "Helvetica Neue", Arial, sans-serif';
  const MAX_LINEAS_CONSOLA = 300;

  let W = 0, H = 0, dpr = 1;
  let animacion = null;
  let ultimoCodigo = null;
  let temporizadorResize = 0;

  /* ---------- consola ---------- */
  function registrar(texto, tipo) {
    const linea = document.createElement('div');
    linea.className = 'linea' + (tipo ? ' linea-' + tipo : '');
    linea.textContent = texto;
    consola.appendChild(linea);
    while (consola.childElementCount > MAX_LINEAS_CONSOLA) consola.removeChild(consola.firstChild);
    consola.scrollTop = consola.scrollHeight;
  }

  function limpiarConsola() { consola.innerHTML = ''; }

  function reportar(e) {
    if (e instanceof Chispa.ErrorChispa) marcarError(e.linea);
    registrar('✖ ' + Chispa.formatearError(e), 'error');
  }

  /* ---------- marca de línea con error ---------- */
  let lineaError = null;

  function limpiarMarcaError() {
    lineaError = null;
    marcaError.hidden = true;
  }

  function alturaLineaEditor() {
    const cs = getComputedStyle(editor);
    let lh = parseFloat(cs.lineHeight);
    if (!lh || Number.isNaN(lh)) lh = 1.65;
    if (lh < 4) lh *= parseFloat(cs.fontSize) || 14;
    return lh || 23.1;
  }

  function pintarMarcaError() {
    if (lineaError === null) { marcaError.hidden = true; return; }
    const lh = alturaLineaEditor();
    const top = 16 + (lineaError - 1) * lh - editor.scrollTop;
    const alto = editor.clientHeight;
    if (top + lh <= 0 || top >= alto) { marcaError.hidden = true; return; }
    marcaError.style.top = top + 'px';
    marcaError.style.height = lh + 'px';
    marcaError.hidden = false;
  }

  function marcarError(linea) {
    if (!linea || linea < 1) { limpiarMarcaError(); return; }
    lineaError = linea;
    const lh = alturaLineaEditor();
    const top = 16 + (linea - 1) * lh - editor.scrollTop;
    if (top < 16 || top + lh > editor.clientHeight - 8) {
      const total = editor.value.split('\n').length;
      const objetivo = Math.min(Math.max(1, linea), Math.max(1, total));
      editor.scrollTop = Math.max(0, 16 + (objetivo - 1) * lh - editor.clientHeight / 3);
      sincronizarScroll();
    }
    pintarMarcaError();
  }

  /* ---------- lienzo ---------- */
  function pintaFondoInicial() {
    ctx.save();
    ctx.fillStyle = '#04070f';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function ajustarLienzo(forzar) {
    const r = lienzo.getBoundingClientRect();
    const nuevoW = Math.max(1, Math.round(r.width));
    const nuevoH = Math.max(1, Math.round(r.height));
    const nuevoDpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!forzar && nuevoW === W && nuevoH === H && nuevoDpr === dpr) return false;
    W = nuevoW; H = nuevoH; dpr = nuevoDpr;
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    pintaFondoInicial();
    return true;
  }

  /* ---------- animación ---------- */
  function ponerBoton(corriendo) {
    btnEjecutar.classList.toggle('corriendo', corriendo);
    btnIcono.textContent = corriendo ? '■' : '▶';
    btnTexto.textContent = corriendo ? 'Detener' : 'Ejecutar';
  }

  function detenerAnimacion() {
    if (animacion) {
      cancelAnimationFrame(animacion.id);
      animacion = null;
    }
    ponerBoton(false);
  }

  function iniciarAnimacion(fn, interp) {
    detenerAnimacion();
    const a = { id: 0, fn, interp, inicio: performance.now() };
    animacion = a;
    ponerBoton(true);
    const cuadro = (ahora) => {
      if (animacion !== a) return;
      interp.pasos = 0;
      try {
        interp.llamar(fn, [(ahora - a.inicio) / 1000], 0);
      } catch (e) {
        if (animacion === a) detenerAnimacion();
        reportar(e);
        return;
      }
      if (animacion === a) a.id = requestAnimationFrame(cuadro);
    };
    a.id = requestAnimationFrame(cuadro);
  }

  /* ---------- salida del lenguaje ---------- */
  const io = {
    ancho: () => W,
    alto: () => H,
    imprimir: (t) => registrar(t),
    fondo(color) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
    rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    },
    circulo(x, y, r, color) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    },
    aro(x, y, r, color, grosor) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.lineWidth = grosor;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.restore();
    },
    linea(x1, y1, x2, y2, color, grosor) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineWidth = grosor;
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.restore();
    },
    camino(pts, color, grosor) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.lineWidth = grosor;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.restore();
    },
    poligono(pts, color) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    },
    brillo(x, y, r, color) {
      if (r <= 0) return;
      ctx.save();
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(0.45, color);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
    texto(cad, x, y, tam, color) {
      ctx.save();
      ctx.font = '600 ' + tam + 'px ' + FUENTE_LIENZO;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = color;
      ctx.fillText(cad, x, y);
      ctx.restore();
    },
    animar(fn, interp) { iniciarAnimacion(fn, interp); },
    detener() { detenerAnimacion(); },
  };

  /* ---------- ejecutar ---------- */
  function correr(codigo, opciones) {
    opciones = opciones || {};
    detenerAnimacion();
    limpiarMarcaError();
    if (!opciones.conservarConsola) limpiarConsola();
    ultimoCodigo = codigo;
    ajustarLienzo(true);
    const revision = Chispa.revisar(codigo);
    if (revision.errores.length) {
      for (const p of revision.errores) registrar('✖ ' + Chispa.formatearError(new Chispa.ErrorChispa(p.mensaje, p.linea)), 'error');
      marcarError(revision.errores[0].linea);
      return;
    }
    for (const a of revision.avisos) registrar('⚠ ' + Chispa.formatearError(new Chispa.ErrorChispa(a.mensaje, a.linea)), 'aviso');
    const interp = new Chispa.Interprete(io, { limitePasos: 2500000, maxProfundidad: 1200 });
    try {
      interp.ejecutar(codigo);
    } catch (e) {
      detenerAnimacion();
      reportar(e);
    }
  }

  btnEjecutar.addEventListener('click', () => {
    if (animacion) { detenerAnimacion(); return; }
    correr(editor.value);
  });

  /* ---------- resaltado de sintaxis ---------- */
  /* Las listas vienen del núcleo para no duplicarlas. */
  const PALABRAS_CLAVE = new Set(Chispa.PALABRAS_CLAVE);
  const LITERALES = new Set(Chispa.LITERALES);
  const NATIVAS = new Set(Chispa.NATIVAS.concat(Chispa.CONSTANTES));

  const RE_TOKENES = /("(?:\\.|[^"\\])*"?)|(#.*)|(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([\p{L}_][\p{L}\p{N}_]*)|(\*\*|==|!=|<=|>=|\+=|-=|\*=|\/=|%=|\.\.|[+\-*\/%<>=!])/gu;

  function escaparHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function resaltar(codigo) {
    let html = '';
    let ultimo = 0;
    RE_TOKENES.lastIndex = 0;
    let m;
    while ((m = RE_TOKENES.exec(codigo)) !== null) {
      if (m.index > ultimo) html += escaparHtml(codigo.slice(ultimo, m.index));
      const texto = m[0];
      let clase = '';
      if (m[1] !== undefined) clase = 'tk-cad';
      else if (m[2] !== undefined) clase = 'tk-com';
      else if (m[3] !== undefined) clase = 'tk-num';
      else if (m[4] !== undefined) {
        if (PALABRAS_CLAVE.has(texto)) clase = 'tk-kw';
        else if (LITERALES.has(texto)) clase = 'tk-lit';
        else if (NATIVAS.has(texto)) clase = 'tk-bib';
      } else if (m[5] !== undefined) clase = 'tk-op';
      html += clase ? '<span class="' + clase + '">' + escaparHtml(texto) + '</span>' : escaparHtml(texto);
      ultimo = m.index + texto.length;
    }
    if (ultimo < codigo.length) html += escaparHtml(codigo.slice(ultimo));
    return html;
  }

  function sincronizarScroll() {
    resaltado.scrollTop = editor.scrollTop;
    resaltado.scrollLeft = editor.scrollLeft;
    lineas.scrollTop = editor.scrollTop;
  }

  function refrescarResaltado() {
    limpiarMarcaError();
    const codigo = editor.value;
    resaltado.innerHTML = resaltar(codigo) + '\n\u00a0';
    const total = codigo.split('\n').length;
    let nums = '';
    for (let k = 1; k <= total; k++) nums += k + '\n';
    /* Una línea vacía extra: así el margen de números llega tan abajo como el editor, que reserva la barra horizontal. */
    lineas.textContent = nums + '\n';
    sincronizarScroll();
  }

  editor.addEventListener('scroll', () => {
    sincronizarScroll();
    pintarMarcaError();
  });
  editor.addEventListener('input', refrescarResaltado);

  /* ---------- teclado del editor ---------- */
  function insertarTexto(texto) {
    let ok = false;
    try { ok = document.execCommand('insertText', false, texto); } catch (err) { ok = false; }
    if (!ok) {
      const ini = editor.selectionStart;
      const fin = editor.selectionEnd;
      editor.setRangeText(texto, ini, fin, 'end');
      editor.dispatchEvent(new Event('input'));
    }
  }

  editor.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      correr(editor.value);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      insertarTexto('  ');
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const inicio = editor.value.lastIndexOf('\n', editor.selectionStart - 1) + 1;
      const actual = editor.value.slice(inicio, editor.selectionStart);
      let sangria = (/^[ \t]*/.exec(actual) || [''])[0];
      const antes = editor.value.slice(0, editor.selectionStart).trimEnd();
      if (antes.endsWith('{')) sangria += '  ';
      e.preventDefault();
      insertarTexto('\n' + sangria);
    }
  });

  /* ---------- ejemplos ---------- */
  function cargarCodigo(codigo) {
    editor.value = codigo;
    editor.scrollTop = 0;
    editor.scrollLeft = 0;
    refrescarResaltado();
  }

  function cargarEjemplo(indice, ejecutar) {
    const ej = window.EJEMPLOS[indice];
    if (!ej) return;
    cargarCodigo(ej.codigo);
    if (ejecutar) correr(ej.codigo);
  }

  window.EJEMPLOS.forEach((ej, k) => {
    const op = document.createElement('option');
    op.value = String(k);
    op.textContent = ej.nombre;
    selEjemplo.appendChild(op);
  });

  selEjemplo.addEventListener('change', () => {
    cargarEjemplo(Number(selEjemplo.value), true);
  });

  /* ---------- guía ---------- */
  function abrirGuia(abrir) {
    modal.hidden = !abrir;
    if (abrir) {
      const cerrar = modal.querySelector('.modal-cerrar');
      if (cerrar) cerrar.focus();
    }
  }
  btnGuia.addEventListener('click', () => abrirGuia(true));
  modal.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-cerrar')) abrirGuia(false);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) abrirGuia(false);
  });

  /* ---------- cambio de tamaño ---------- */
  const observador = new ResizeObserver(() => {
    clearTimeout(temporizadorResize);
    temporizadorResize = setTimeout(() => {
      const cambio = ajustarLienzo(false);
      if (cambio && ultimoCodigo !== null) correr(ultimoCodigo, { conservarConsola: true });
    }, 180);
  });
  observador.observe(lienzo);

  /* ---------- arranque ---------- */
  cargarEjemplo(0, false);
  correr(editor.value);
})();
