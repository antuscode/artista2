// Idioma, visor de obras y aparición al hacer scroll para las páginas internas.
// Cada página define antes window.EN_PAGINA con sus textos en inglés.
(function () {
  const EN = Object.assign({
    'Obra': 'Work', 'Sobre mí': 'About', 'Contacto': 'Contact',
    '← Volver': '← Back',
    'Noe Pottes · Todas las obras son originales': 'Noe Pottes · All works are original',
    'Sello Original Artwork — Noe Pottes': 'Original Artwork stamp — Noe Pottes',
    'Obra ampliada': 'Enlarged artwork', 'Cerrar': 'Close',
    'Próximamente': 'Coming soon'
  }, window.EN_PAGINA || {});

  document.getElementById('anio').textContent = new Date().getFullYear();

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
    textos.forEach(t => t.n.nodeValue = en ? t.crudo.replace(t.es, EN[t.es]) : t.crudo);
    atributos.forEach(t => t.el.setAttribute(t.a, en ? EN[t.es] : t.es));
    document.title = en ? (EN[tituloEs] || tituloEs) : tituloEs;
    document.documentElement.lang = id;
    document.querySelectorAll('.idioma').forEach(b => {
      b.textContent = en ? 'ES' : 'EN';
      b.setAttribute('aria-label', en ? 'Ver en español' : 'View in English');
    });
    try { localStorage.setItem('idioma', id); } catch (e) {}
  }
  document.querySelectorAll('.idioma').forEach(b => b.addEventListener('click', () => ponerIdioma(document.documentElement.lang === 'en' ? 'es' : 'en')));
  let guardado = 'es';
  try { guardado = localStorage.getItem('idioma') || 'es'; } catch (e) {}
  ponerIdioma(guardado);

  // Visor (solo si la página lo tiene)
  const visor = document.getElementById('visor');
  if (visor) {
    const vImg = visor.querySelector('img'), vTxt = visor.querySelector('p');
    let ultimo = null;
    document.querySelectorAll('.pieza[data-src]').forEach(p => p.addEventListener('click', () => {
      ultimo = p;
      vImg.src = p.dataset.src; vImg.alt = p.dataset.titulo; vTxt.textContent = p.dataset.titulo;
      visor.classList.add('abierto');
      visor.querySelector('button').focus();
    }));
    const cerrar = () => { visor.classList.remove('abierto'); if (ultimo) ultimo.focus(); };
    visor.addEventListener('click', cerrar);
    addEventListener('keydown', e => { if (e.key === 'Escape' && visor.classList.contains('abierto')) cerrar(); });
  }

  // Aparición al hacer scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll('.revelar').forEach(el => io.observe(el));
})();
document.addEventListener("DOMContentLoaded", function () {

    const boton = document.getElementById("botonEntrar");
    const portada = document.getElementById("inicio");
    const contenido = document.getElementById("contenido");

    boton.addEventListener("click", function () {

        portada.style.display = "none";
        contenido.hidden = false;

        document.body.classList.remove("bienvenida");

        window.scrollTo(0, 0);

    });

});