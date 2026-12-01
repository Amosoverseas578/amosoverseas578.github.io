// Portafolio de Juan Ignacio Manfredo: tema claro/oscuro, el telar de la portada, filtros y galería.
(() => {
  // navegadores viejos sin roundRect: rectángulo con esquinas redondeadas a mano
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
    };
  }
  const raiz = document.documentElement;
  const oscuroSistema = window.matchMedia('(prefers-color-scheme: dark)');
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── tema ── */
  const botonTema = document.getElementById('tema');
  const esOscuro = () => raiz.dataset.tema ? raiz.dataset.tema === 'oscuro' : oscuroSistema.matches;
  const rotularTema = () => botonTema.setAttribute('aria-label', esOscuro() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  botonTema.addEventListener('click', () => {
    raiz.dataset.tema = esOscuro() ? 'claro' : 'oscuro';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch (e) {}
    rotularTema(); telar.recolorear();
  });
  oscuroSistema.addEventListener('change', () => { rotularTema(); telar.recolorear(); });
  rotularTema();

  /* ── el telar ──
     Cada cruce de la grilla dice qué hilo queda arriba: la urdimbre (vertical) o la trama (horizontal).
     Es lo mismo que guardaba la cinta perforada del telar del C.I.T., fila por fila. */
  const telar = (() => {
    const lienzo = document.getElementById('telar');
    const filaTxt = document.getElementById('telar-fila');
    const otro = document.getElementById('telar-otro');
    const COLS = 40, FILAS = 24, FLECO = 1.6;                // abajo, los hilos sueltos de la urdimbre
    const arriba = new Uint8Array(COLS * FILAS);           // 1: trama arriba, 0: urdimbre arriba
    const marca = new Uint8Array(COLS * FILAS);            // 1: el dibujo va con trama amarilla (brocado)
    let porHilo = false;                                     // pata de gallo: el color lo da cada hilo
    // colores: u urdimbre, g trama del fondo, t trama del dibujo, o oscuro, c crudo
    const colorUrd = (c) => (porHilo ? (c % 8 < 4 ? 'o' : 'c') : 'u');
    const colorTra = (r, c) => (porHilo ? (r % 8 < 4 ? 'o' : 'c') : (marca[r * COLS + c] ? 't' : 'g'));
    let tejidas = FILAS, dibujo = 0, s = 1, ctx = null, paleta = {}, sprites = new Map(), anim = 0;

    const LETRAS = {
      J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
      M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    };
    const sarga31 = (r, c) => ((c + r) % 4 === 0 ? 1 : 0);
    const DIBUJOS = [
      { nombre: 'Iniciales en sarga', armar() {
          porHilo = false; marca.fill(0);
          for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) arriba[r * COLS + c] = sarga31(r, c);
          const estampar = (letra, c0, r0) => LETRAS[letra].forEach((fila, i) => [...fila].forEach((v, j) => {
            if (v === '1') for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const k = (r0 + i * 2 + a) * COLS + c0 + j * 2 + b; arriba[k] = 1; marca[k] = 1; }
          }));
          estampar('J', 8, 5); estampar('M', 22, 5);
        } },
      { nombre: 'Rombos', armar() {
          porHilo = false; marca.fill(0);
          for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) {
            const d = Math.abs(((c + 4) % 16) - 8) + Math.abs(((r + 4) % 16) - 8);
            const dib = d === 6 || d === 7 || d < 2;
            arriba[r * COLS + c] = dib ? 1 : sarga31(r, c); marca[r * COLS + c] = dib ? 1 : 0;
          }
        } },
      { nombre: 'Pata de gallo', armar() {
          // sarga 2/2 con hilos de a cuatro oscuros y cuatro crudos, en la urdimbre y en la trama
          porHilo = true; marca.fill(0);
          for (let r = 0; r < FILAS; r++) for (let c = 0; c < COLS; c++) arriba[r * COLS + c] = ((c + r) % 4 < 2) ? 1 : 0;
        } },
    ];

    function leerPaleta() {
      const cs = getComputedStyle(raiz);
      const v = (n) => cs.getPropertyValue(n).trim();
      paleta = { u: v('--urdimbre'), g: v('--trama-fondo'), t: v('--trama'), fondo: v('--fondo-telar'), o: v('--hilo-oscuro'), c: v('--crudo') };
      paleta.oscuro = esOscuro();
      sprites.clear();
    }
    // mezcla con negro para el hilo que queda abajo y para los bordes del hilo de arriba
    function oscurecer(hex, k) {
      const n = parseInt(hex.replace('#', ''), 16);
      const f = (x) => Math.round(x * (1 - k));
      return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
    }
    function aclarar(hex, k) {
      const n = parseInt(hex.replace('#', ''), 16);
      const f = (x) => Math.round(x + (255 - x) * k);
      return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
    }
    // un cruce dibujado una vez y reusado: hilo de abajo, hilo de arriba con brillo al medio
    function sprite(tramaArriba, cu, ct) {
      const t = Math.max(2, Math.ceil(s));
      const clave = `${tramaArriba}${cu}${ct}${t}`;
      let sp = sprites.get(clave);
      if (sp) return sp;
      sp = document.createElement('canvas'); sp.width = sp.height = t;
      const g = sp.getContext('2d');
      const ancho = t * 0.84, margen = (t - ancho) / 2, rad = t * 0.22;
      const abajo = tramaArriba ? paleta[cu] : paleta[ct];
      const encima = tramaArriba ? paleta[ct] : paleta[cu];
      g.fillStyle = oscurecer(abajo, 0.36);
      if (tramaArriba) g.fillRect(margen + t * 0.08, 0, ancho - t * 0.16, t); else g.fillRect(0, margen + t * 0.08, t, ancho - t * 0.16);
      const gr = tramaArriba ? g.createLinearGradient(0, margen, 0, margen + ancho) : g.createLinearGradient(margen, 0, margen + ancho, 0);
      gr.addColorStop(0, oscurecer(encima, 0.2)); gr.addColorStop(0.42, aclarar(encima, 0.1)); gr.addColorStop(1, oscurecer(encima, 0.24));
      g.fillStyle = gr;
      g.beginPath();
      if (tramaArriba) g.roundRect(0, margen, t, ancho, rad); else g.roundRect(margen, 0, ancho, t, rad);
      g.fill();
      sprites.set(clave, sp);
      return sp;
    }
    function x(c) { return Math.round(c * s); }
    // largo de cada hilo suelto del fleco: parejo pero no idéntico
    const largoFleco = (c) => 0.62 + 0.38 * ((Math.sin(c * 12.9898) * 43758.5453) % 1 + 1) % 1;
    function dibujar(lanzadera) {
      if (!ctx) return;
      const W = lienzo.width, H = x(FILAS);
      ctx.clearRect(0, 0, W, lienzo.height);
      // el fleco: la urdimbre que sobra abajo de la tela
      ctx.lineCap = 'round';
      for (let c = 0; c < COLS; c++) {
        const cx = x(c) + s / 2;
        ctx.strokeStyle = oscurecer(paleta[colorUrd(c)], 0.06); ctx.lineWidth = s * 0.42;
        ctx.beginPath(); ctx.moveTo(cx, H - s * 0.5); ctx.lineTo(cx + s * 0.08, H + s * FLECO * largoFleco(c) - s * 0.3); ctx.stroke();
      }
      ctx.save();
      ctx.beginPath(); ctx.roundRect(0, 0, W, H, s * 0.7); ctx.clip();
      ctx.fillStyle = paleta.fondo; ctx.fillRect(0, 0, W, H);
      const desde = FILAS - tejidas;
      // la urdimbre sola, tensa, donde todavía no pasó la trama
      for (let c = 0; c < COLS; c++) {
        const cx = x(c), cw = x(c + 1) - cx;
        ctx.fillStyle = oscurecer(paleta[colorUrd(c)], 0.15);
        ctx.fillRect(cx + cw * 0.3, 0, cw * 0.4, x(desde));
      }
      for (let r = desde; r < FILAS; r++) for (let c = 0; c < COLS; c++) {
        const sp = sprite(arriba[r * COLS + c], colorUrd(c), colorTra(r, c));
        ctx.drawImage(sp, x(c), x(r), x(c + 1) - x(c), x(r + 1) - x(r));
      }
      // la luz: entra de arriba a la izquierda y se apaga hacia la esquina opuesta
      const brillo = ctx.createRadialGradient(W * 0.2, -H * 0.05, 0, W * 0.2, -H * 0.05, W * 0.95);
      const k = paleta.oscuro ? 0.13 : 0.3;
      brillo.addColorStop(0, `rgba(255,249,236,${k})`); brillo.addColorStop(0.55, `rgba(255,249,236,${k * 0.25})`); brillo.addColorStop(1, 'rgba(255,249,236,0)');
      ctx.fillStyle = brillo; ctx.fillRect(0, 0, W, H);
      const sombra = ctx.createLinearGradient(0, 0, W, H);
      sombra.addColorStop(0.45, 'rgba(18,22,36,0)'); sombra.addColorStop(1, `rgba(18,22,36,${paleta.oscuro ? 0.3 : 0.2})`);
      ctx.fillStyle = sombra; ctx.fillRect(0, 0, W, H);
      if (lanzadera) {          // la lanzadera, cruzando la fila que se está tejiendo
        const { fila, avance, derecha } = lanzadera;
        const pos = derecha ? avance : 1 - avance;
        const y = x(fila) + s * 0.5, lx = pos * W;
        ctx.strokeStyle = paleta.t; ctx.lineWidth = Math.max(1, s * 0.3); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(derecha ? 0 : W, y); ctx.lineTo(lx, y); ctx.stroke();
        ctx.fillStyle = aclarar(paleta.t, 0.35);
        ctx.beginPath(); ctx.roundRect(lx - s * 1.6, y - s * 0.55, s * 3.2, s * 1.1, s * 0.55); ctx.fill();
      }
      ctx.restore();
    }
    function medir() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(lienzo.clientWidth * dpr);
      if (!w) return;
      lienzo.width = w; lienzo.height = Math.round(w * (FILAS + FLECO) / COLS);
      s = w / COLS; ctx = lienzo.getContext('2d'); sprites.clear();
      dibujar();
    }
    function tejer() {
      cancelAnimationFrame(anim);
      if (reducido) { tejidas = FILAS; dibujar(); return; }
      const porFila = 52, t0 = performance.now();
      tejidas = 0;
      const paso = (ahora) => {
        const total = (ahora - t0) / porFila;
        tejidas = Math.min(FILAS, Math.floor(total));
        if (tejidas >= FILAS) { dibujar(); return; }
        const fila = FILAS - 1 - tejidas;
        dibujar({ fila, avance: total - tejidas, derecha: tejidas % 2 === 0 });
        anim = requestAnimationFrame(paso);
      };
      anim = requestAnimationFrame(paso);
    }
    function mostrarFila(r) {
      if (!filaTxt) return;
      let bits = '';
      for (let c = 0; c < COLS; c++) bits += arriba[r * COLS + c] + ((c % 4 === 3 && c < COLS - 1) ? ' ' : '');
      filaTxt.innerHTML = `<b>Fila ${String(r + 1).padStart(2, '0')}</b>&ensp;${bits}`;
    }
    function celda(ev) {
      const rect = lienzo.getBoundingClientRect();
      const c = Math.floor((ev.clientX - rect.left) / rect.width * COLS);
      const r = Math.floor((ev.clientY - rect.top) / rect.height * (FILAS + FLECO));
      return (c >= 0 && c < COLS && r >= 0 && r < FILAS) ? [r, c] : null;
    }
    let pintando = -1;
    lienzo.addEventListener('pointerdown', (ev) => {
      const p = celda(ev); if (!p) return;
      cancelAnimationFrame(anim); tejidas = FILAS;
      const i = p[0] * COLS + p[1];
      arriba[i] ^= 1; pintando = arriba[i]; if (pintando) marca[i] = 1;
      lienzo.setPointerCapture(ev.pointerId);
      mostrarFila(p[0]); dibujar();
    });
    lienzo.addEventListener('pointermove', (ev) => {
      const p = celda(ev); if (!p) return;
      mostrarFila(p[0]);
      if (pintando < 0) return;
      const i = p[0] * COLS + p[1];
      if (arriba[i] !== pintando) { arriba[i] = pintando; if (pintando) marca[i] = 1; dibujar(); }
    });
    const soltar = () => { pintando = -1; };
    lienzo.addEventListener('pointerup', soltar);
    lienzo.addEventListener('pointercancel', soltar);

    otro.addEventListener('click', () => {
      dibujo = (dibujo + 1) % DIBUJOS.length;
      DIBUJOS[dibujo].armar(); mostrarFila(9);
      lienzo.setAttribute('aria-label', `Una tela tejida con el dibujo ${DIBUJOS[dibujo].nombre.toLowerCase()}. Se puede cambiar tocando los cuadros.`);
      tejer();
    });

    leerPaleta();
    DIBUJOS[0].armar();
    mostrarFila(9);
    new ResizeObserver(medir).observe(lienzo);
    medir();
    // se teje una sola vez al abrir, cuando ya están las letras
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(tejer, 150));
    return { recolorear() { leerPaleta(); dibujar(); } };
  })();

  /* ── filtros ── */
  const filtros = [...document.querySelectorAll('.filtro')];
  const items = [...document.querySelectorAll('[data-cat]')];
  const vacio = document.getElementById('vacio');
  filtros.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filtro;
    filtros.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    let visibles = 0;
    items.forEach((it) => {
      const ok = f === 'todos' || it.dataset.cat.split(' ').includes(f);
      it.hidden = !ok; if (ok) visibles++;
    });
    vacio.hidden = visibles > 0;
  }));

  /* ── galería del juego ── */
  const GALERIAS = {
    jade: [
      ['assets/img/jade-2.jpg', 'Pelea contra un jefe mientras las torres cuidan el palacio.'],
      ['assets/img/jade-3.jpg', 'Al subir de nivel se elige una mejora entre tres.'],
      ['assets/img/jade-4.jpg', 'El mapa del Reino Celestial, una de las tres dimensiones del juego.'],
      ['assets/img/jade-5.jpg', 'En el Templo de los Ancestros, los Méritos mejoran a los héroes para siempre.'],
      ['assets/img/jade-1.jpg', 'La Biblioteca cuenta la historia de cada héroe, demonio y jefe.'],
    ],
  };
  const dlg = document.getElementById('galeria');
  const img = document.getElementById('galeria-img');
  const txt = document.getElementById('galeria-txt');
  const num = document.getElementById('galeria-n');
  let lista = [], idx = 0;
  const mostrar = () => {
    const [src, desc] = lista[idx];
    img.src = src; img.alt = desc; txt.textContent = desc; num.textContent = `${idx + 1} de ${lista.length}`;
  };
  document.querySelectorAll('[data-galeria]').forEach((b) => b.addEventListener('click', () => {
    lista = GALERIAS[b.dataset.galeria]; idx = 0; mostrar(); dlg.showModal();
  }));
  document.getElementById('galeria-ant').addEventListener('click', () => { idx = (idx - 1 + lista.length) % lista.length; mostrar(); });
  document.getElementById('galeria-sig').addEventListener('click', () => { idx = (idx + 1) % lista.length; mostrar(); });
  document.getElementById('galeria-cerrar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') document.getElementById('galeria-sig').click();
    if (e.key === 'ArrowLeft') document.getElementById('galeria-ant').click();
  });
})();
