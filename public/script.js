(() => {
  document.documentElement.classList.add('js');

  // mobile menu
  const menu = document.getElementById('menu'), nav = document.getElementById('nav');
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); } });

  // scroll reveal on headings and key blocks
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('section:not(.hero) h2, .signs li, .plans li, .q, .videos li, .shelf li, .results li, .portrait, .turn-grid > *')
    .forEach(el => { el.classList.add('rv'); io.observe(el); });

  // the travelling heart: seven stages of love down the page
  const stages = ['H.I.G.H.', 'Coming Down', 'Reality or Choice', 'The Brain Dance', 'Co-Creating', 'The Itch', 'The Awakening'];
  const rail = document.getElementById('rail'), heart = document.getElementById('rail-heart'),
        fill = document.getElementById('rail-fill'), label = document.getElementById('rail-label'),
        stops = document.getElementById('rail-stops');
  if (!rail) return;
  stages.forEach((s, i) => { const li = document.createElement('li'); li.style.top = (i / (stages.length - 1) * 100) + '%'; stops.appendChild(li); });
  const dots = [...stops.children];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const update = () => {
    const h = rail.clientHeight;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = Math.min(1, Math.max(0, scrollY / max));
    const y = p * h;
    heart.style.transform = `translateY(${y}px) scale(${1 + Math.sin(p * Math.PI * 14) * .06})`;
    label.style.transform = `translateY(${y}px)`;
    fill.style.height = y + 'px';
    const idx = Math.min(stages.length - 1, Math.round(p * (stages.length - 1)));
    label.textContent = stages[idx];
    dots.forEach((d, i) => d.classList.toggle('on', i <= idx));
  };
  let tick = false;
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(() => { update(); tick = false; }); } }, { passive: true });
  addEventListener('resize', update);
  update();
})();

// play video testimonials in place
document.querySelectorAll('.vid').forEach(b => b.addEventListener('click', () => {
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.id + '?autoplay=1&rel=0';
  f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
  f.title = b.getAttribute('aria-label').replace('Play video testimonial: ', '');
  b.parentElement.appendChild(f);
}));
