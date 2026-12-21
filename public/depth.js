(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const els = [...document.querySelectorAll('[data-parallax]')];
  if (!els.length) return;
  let t = false;
  const run = () => {
    els.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > innerHeight + 100) return;
      const mid = r.top + r.height / 2 - innerHeight / 2;
      el.style.transform = `translateY(${(-mid * parseFloat(el.dataset.parallax)).toFixed(1)}px)`;
    });
    t = false;
  };
  addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(run); } }, { passive: true });
  addEventListener('resize', run); run();
})();
