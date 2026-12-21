(() => {
  const f = document.getElementById('cform'); if (!f) return;
  const ENDPOINT = window.CONTACT_ENDPOINT || '/api/stages-contact';
  const note = document.getElementById('cnote'), btn = document.getElementById('csend');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (!d.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim()) || d.message.trim().length < 3) {
      note.className = 'c-note bad'; note.textContent = 'Please add your name, a valid email, and a short message.'; return;
    }
    btn.disabled = true; note.className = 'c-note'; note.textContent = 'Sending...';
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'fail');
      f.reset(); note.className = 'c-note good'; note.textContent = 'Sent. Thomas will get back to you within 24 hours.';
    } catch (err) {
      note.className = 'c-note bad';
      note.textContent = (err.message && !['fail', 'Failed to fetch'].includes(err.message)) ? err.message : 'We could not send that just now. Please email or call instead.';
    }
    btn.disabled = false;
  });
})();
