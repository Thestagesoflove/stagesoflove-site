// webinars: video pops up in a window; each webinar has its own shareable link (webinars.html#trust)
(() => {
  const dlg = document.getElementById('wbDialog'); if (!dlg) return;
  const frame = dlg.querySelector('.wb-frame'), cap = dlg.querySelector('.wb-cap');
  function open(li, push) {
    frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + li.dataset.id + '?autoplay=1&rel=0" title="' + li.dataset.title + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    cap.textContent = li.dataset.title;
    if (!dlg.open) dlg.showModal();
    if (push) history.replaceState(null, '', '#' + li.id);
  }
  function close() { dlg.close(); }
  dlg.addEventListener('close', () => { frame.innerHTML = ''; history.replaceState(null, '', location.pathname); });
  dlg.querySelector('.wb-close').addEventListener('click', close);
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  document.querySelectorAll('.wb').forEach(li => {
    li.querySelectorAll('.wb-play, .wb-watch').forEach(b => b.addEventListener('click', () => open(li, true)));
    li.querySelector('.wb-copy').addEventListener('click', e => {
      const url = location.origin + location.pathname + '#' + li.id;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).catch(() => {}).finally(() => {
        const b = e.currentTarget; b.textContent = 'Link copied'; setTimeout(() => (b.textContent = 'Copy link'), 1800);
      });
    });
  });
  const hit = id => { const li = id && document.getElementById(id); if (li && li.classList.contains('wb')) { li.scrollIntoView({ block: 'center' }); open(li, false); } };
  hit(location.hash.slice(1));
})();
