// Portafolio de Juan Ignacio Manfredo: tema claro/oscuro, filtros y visor de capturas y certificados.
(() => {
  const raiz = document.documentElement;
  const oscuroSistema = window.matchMedia('(prefers-color-scheme: dark)');

  /* ── tema ── */
  const botonTema = document.getElementById('tema');
  const esOscuro = () => raiz.dataset.tema ? raiz.dataset.tema === 'oscuro' : oscuroSistema.matches;
  const rotularTema = () => botonTema.setAttribute('aria-label', esOscuro() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  botonTema.addEventListener('click', () => {
    raiz.dataset.tema = esOscuro() ? 'claro' : 'oscuro';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch (e) {}
    rotularTema();
  });
  oscuroSistema.addEventListener('change', rotularTema);
  rotularTema();

  /* ── filtros de proyectos ── */
  const filtros = [...document.querySelectorAll('.filtro')];
  const items = [...document.querySelectorAll('.proyecto[data-cat]')];
  const vacio = document.getElementById('vacio');
  const grilla = document.querySelector('.grilla');
  filtros.forEach((b) => b.addEventListener('click', () => {
    const f = b.dataset.filtro;
    filtros.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    let visibles = 0;
    items.forEach((it) => {
      const ok = f === 'todos' || it.dataset.cat.split(' ').includes(f);
      it.hidden = !ok; if (ok) visibles++;
    });
    vacio.hidden = visibles > 0;
    grilla.classList.toggle('filtrada', f !== 'todos');
  }));

  /* ── visor: capturas del juego y certificados ── */
  const GALERIAS = {
    jade: [
      ['assets/img/jade-2.jpg', 'Pelea contra un jefe mientras las torres cuidan el palacio.'],
      ['assets/img/jade-3.jpg', 'Al subir de nivel se elige una mejora entre tres.'],
      ['assets/img/jade-4.jpg', 'El mapa del Reino Celestial, una de las tres dimensiones del juego.'],
      ['assets/img/jade-5.jpg', 'En el Templo de los Ancestros, los Méritos mejoran a los héroes para siempre.'],
      ['assets/img/jade-1.jpg', 'La Biblioteca cuenta la historia de cada héroe, demonio y jefe.'],
    ],
    // el texto de cada certificado sale de su tarjeta, para no escribirlo dos veces
    cert: [...document.querySelectorAll('.cert')].map((b) => {
      const src = b.querySelector('img').getAttribute('src').replace('/min/', '/');
      const t = b.querySelector('.cert-txt');
      return [src, `${t.querySelector('b').textContent}. ${t.querySelector('span').textContent}, ${t.querySelector('small').textContent.toLowerCase()}.`];
    }),
  };
  const dlg = document.getElementById('galeria');
  const img = document.getElementById('galeria-img');
  const txt = document.getElementById('galeria-txt');
  const num = document.getElementById('galeria-n');
  let lista = [], idx = 0, origen = null;
  const mostrar = () => {
    const [src, desc] = lista[idx];
    img.src = src; img.alt = desc; txt.textContent = desc; num.textContent = `${idx + 1} de ${lista.length}`;
  };
  document.querySelectorAll('[data-galeria]').forEach((b) => b.addEventListener('click', () => {
    dlg.dataset.tipo = b.dataset.galeria;
    lista = GALERIAS[b.dataset.galeria]; idx = Number(b.dataset.i || 0);
    origen = b; mostrar(); dlg.showModal();
  }));
  document.getElementById('galeria-ant').addEventListener('click', () => { idx = (idx - 1 + lista.length) % lista.length; mostrar(); });
  document.getElementById('galeria-sig').addEventListener('click', () => { idx = (idx + 1) % lista.length; mostrar(); });
  document.getElementById('galeria-cerrar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { if (origen) origen.focus(); });
  dlg.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') document.getElementById('galeria-sig').click();
    if (e.key === 'ArrowLeft') document.getElementById('galeria-ant').click();
  });
})();
