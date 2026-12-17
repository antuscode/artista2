// JS compartido del sitio: idioma (ES/EN), menú, cabecera y visor de obras.
// Cada página define antes window.EN_PAGINA con sus textos en inglés (clave: texto en español).
(function () {
  const EN = Object.assign({
    // Menú y pie
    'Obras': 'Works', 'Bocetos': 'Sketches', 'El universo Arkelyon': 'The Arkelyon universe',
    'Prints': 'Prints', 'Acerca de': 'About', 'Bio': 'Bio', 'Fotos mías': 'Photos of me',
    'Contacto': 'Contact', 'Menú': 'Menu', 'Principal': 'Main',
    'Mostrar submenú': 'Show submenu', 'Email': 'Email',
    'Academia de Arte Noe Pottes': 'Noe Pottes Art Academy',
    // Visor
    'Obra ampliada': 'Enlarged artwork', 'Cerrar': 'Close',
    // Varios
    'Próximamente': 'Coming soon', 'Escribime': 'Get in touch'
  }, window.EN_PAGINA || {});

  const anio = document.getElementById('anio');
  if (anio) anio.textContent = new Date().getFullYear();

  // ---------- Idioma ----------
  const ATRIBUTOS = ['alt', 'aria-label', 'data-titulo'];
  const textos = [], atributos = [];
  const caminante = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = caminante.nextNode());) {
    const es = n.nodeValue.trim();
    if (EN[es] && !n.parentElement.closest('script, style')) textos.push({ n, es, crudo: n.nodeValue });
  }
  document.querySelectorAll('[alt], [aria-label], [data-titulo]').forEach(el => ATRIBUTOS.forEach(a => {
    const es = el.getAttribute(a);
    if (es && EN[es]) atributos.push({ el, a, es });
  }));
  const tituloEs = document.title;

  function ponerIdioma(id) {
    const en = id === 'en';
    textos.forEach(t => { t.n.nodeValue = en ? t.crudo.replace(t.es, EN[t.es]) : t.crudo; });
    atributos.forEach(t => t.el.setAttribute(t.a, en ? EN[t.es] : t.es));
    document.title = en ? (EN[tituloEs] || tituloEs) : tituloEs;
    document.documentElement.lang = id;
    document.querySelectorAll('.idioma').forEach(b => {
      b.textContent = en ? 'ES' : 'EN';
      b.setAttribute('aria-label', en ? 'Ver en español' : 'View in English');
    });
    try { localStorage.setItem('idioma', id); } catch (e) {}
  }
  document.querySelectorAll('.idioma').forEach(b => b.addEventListener('click', () => {
    ponerIdioma(document.documentElement.lang === 'en' ? 'es' : 'en');
  }));
  let guardado = 'es';
  try { guardado = localStorage.getItem('idioma') || 'es'; } catch (e) {}
  ponerIdioma(guardado);

  // ---------- Cabecera ----------
  const cab = document.getElementById('cabecera');
  if (cab) {
    // En la página principal la cabecera flota sobre las imágenes y se vuelve sólida al bajar
    const marcarScroll = () => { if (cab.classList.contains('flotante')) cab.classList.toggle('solido', scrollY > 60); };
    addEventListener('scroll', marcarScroll, { passive: true });
    marcarScroll();

    // Menú en pantallas chicas
    const btn = cab.querySelector('.menu-btn');
    function menu(abrir) {
      cab.classList.toggle('menu-abierto', abrir);
      document.body.classList.toggle('sin-scroll', abrir);
      if (btn) btn.setAttribute('aria-expanded', abrir);
    }
    if (btn) btn.addEventListener('click', () => menu(!cab.classList.contains('menu-abierto')));
    cab.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => menu(false)));

    // Submenús al tocar la flechita (con el mouse se abren al pasar)
    cab.querySelectorAll('.sub-btn').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation();
      const li = b.closest('.tiene-sub');
      const abrir = !li.classList.contains('abierto');
      cab.querySelectorAll('.tiene-sub.abierto').forEach(o => { o.classList.remove('abierto'); o.querySelector('.sub-btn').setAttribute('aria-expanded', 'false'); });
      li.classList.toggle('abierto', abrir);
      b.setAttribute('aria-expanded', abrir);
    }));
    document.addEventListener('click', () => cab.querySelectorAll('.tiene-sub.abierto').forEach(o => {
      o.classList.remove('abierto'); o.querySelector('.sub-btn').setAttribute('aria-expanded', 'false');
    }));
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      menu(false);
      cab.querySelectorAll('.tiene-sub.abierto').forEach(o => { o.classList.remove('abierto'); o.querySelector('.sub-btn').setAttribute('aria-expanded', 'false'); });
    });
  }

  // ---------- Visor de obras (solo en las páginas que lo tienen) ----------
  const visor = document.getElementById('visor');
  if (visor) {
    const vImg = visor.querySelector('img'), vTxt = visor.querySelector('p');
    let ultimo = null;
    document.querySelectorAll('[data-src]').forEach(p => p.addEventListener('click', () => {
      ultimo = p;
      vImg.src = p.dataset.src; vImg.alt = p.dataset.titulo; vTxt.textContent = p.dataset.titulo;
      visor.classList.add('abierto');
      visor.querySelector('button').focus();
    }));
    const cerrar = () => { visor.classList.remove('abierto'); if (ultimo) ultimo.focus(); };
    visor.addEventListener('click', cerrar);
    addEventListener('keydown', e => { if (e.key === 'Escape' && visor.classList.contains('abierto')) cerrar(); });
  }
})();
