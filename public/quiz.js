(() => {
  // a = stuck in the same fight, b = close but on autopilot, c = ready to start something new
  const Q = [
    ['When something tense comes up between you, what usually happens first?',
      ['We both start explaining ourselves, faster or louder.', 'One of us goes quiet and it passes, until next time.', 'We can usually pause, though I would like better tools for it.']],
    ['Think of your last real disagreement. How did it end?',
      ['It did not really end. It just stopped, and the same thing is still there.', 'We moved on and did not talk about it again.', 'We worked it out, but it took more effort than I wish it did.']],
    ['How do the two of you usually spend an ordinary evening?',
      ['In the same room, but in different worlds.', 'We are comfortable, but it is mostly routine.', 'We make an effort to connect, and I want more of it.']],
    ['When you think about a year from now, what do you notice?',
      ['I worry it will look the same, or worse.', 'I picture more of the same, pleasant but flat.', 'I feel hopeful and want to be ready for it.']],
    ['How does it feel to tell your partner what you actually need?',
      ['It usually turns into an argument, so I hold back.', 'I am not sure I know how to say it, or I assume they should know.', 'I can say it, and I want to do it with more care.']],
    ['What do you most want your partner to understand about you?',
      ['That I am not the problem.', 'That I miss how we used to be.', 'That I am still choosing us, and I want to grow together.']],
    ['How do you feel about getting some help?',
      ['Relieved, honestly. We have tried on our own.', 'Curious, but a little unsure we need it.', 'Ready. I would rather start before it gets hard.']],
    ['What would feel like a good first step right now?',
      ['Stopping the cycle, so we can finally hear each other.', 'Waking up the connection we have let slide.', 'Learning new habits together while things are good.']]
  ];

  const R = {
    a: {
      t: 'Stuck in the same fight',
      l: 'You are not failing at love. You are caught in a loop, and loops are very common in good relationships.',
      b: `<p><strong>What this usually looks like.</strong> The same argument keeps returning in new clothes. You each explain, defend, or pull away, and neither of you feels heard.</p>
          <p><strong>What is happening underneath.</strong> Most of the time it is not a lack of love. It is two people running habits that protect them in the moment and cost them closeness over time.</p>
          <h2>What tends to help</h2>
          <ul><li>Seeing the pattern between you, instead of deciding whose fault it is.</li><li>Learning one different response and practicing it when things are calm.</li><li>Having someone honest in the room who takes neither side.</li></ul>`
    },
    b: {
      t: 'Close, but running on autopilot',
      l: 'Nothing is wrong, and something is missing. That quiet distance is easy to miss, and it is very fixable.',
      b: `<p><strong>What this usually looks like.</strong> You are kind to each other, but connection has become logistics. Hard things go unsaid because it is easier to keep the peace.</p>
          <p><strong>What is happening underneath.</strong> Comfort has slowly replaced curiosity. You may know each other so well that you have stopped asking.</p>
          <h2>What tends to help</h2>
          <ul><li>Saying the things you have been keeping gentle and unspoken.</li><li>Small rituals that are just for the two of you.</li><li>Remembering what you each longed for when you chose each other.</li></ul>`
    },
    c: {
      t: 'Ready to start something new together',
      l: 'You have a good base and you want to build on it. That is the best time to begin.',
      b: `<p><strong>What this usually looks like.</strong> You communicate fairly well, and you can feel there is more available. You would rather grow now than repair later.</p>
          <p><strong>What is happening underneath.</strong> You have the willingness that most couples only find after a crisis.</p>
          <h2>What tends to help</h2>
          <ul><li>A shared language for the harder moments before they come.</li><li>Practices that deepen trust and playfulness.</li><li>A clear idea of what you are building toward, together.</li></ul>`
    }
  };

  const $ = id => document.getElementById(id);
  const intro = $('intro'), quiz = $('quiz'), res = $('result');
  const field = $('field'), opts = $('opts'), qtext = $('qtext'), count = $('count'), bar = $('bar'), prev = $('prev');
  let i = 0, ans = [];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const show = el => { [intro, quiz, res].forEach(s => s.hidden = s !== el); window.scrollTo(0, 0); };

  function render() {
    const [q, o] = Q[i];
    qtext.textContent = q;
    opts.innerHTML = '';
    o.forEach((text, k) => {
      const v = 'abc'[k];
      const lab = document.createElement('label');
      lab.className = 'q-opt';
      lab.innerHTML = `<input type="radio" name="q" value="${v}"><span></span>`;
      lab.querySelector('span').textContent = text;
      if (ans[i] === v) lab.querySelector('input').checked = true;
      lab.querySelector('input').addEventListener('change', () => pick(v));
      opts.appendChild(lab);
    });
    count.textContent = `${i + 1} of ${Q.length}`;
    bar.setAttribute('aria-valuenow', i + 1);
    bar.firstElementChild.style.transform = 'scaleX(' + ((i + 1) / Q.length) + ')';
    prev.disabled = i === 0;
    field.classList.remove('swap'); void field.offsetWidth; field.classList.add('swap');
  }

  function pick(v) {
    ans[i] = v;
    setTimeout(() => { if (i < Q.length - 1) { i++; render(); opts.querySelector('input').focus({ preventScroll: true }); } else finish(); }, reduce ? 0 : 320);
  }

  function finish() {
    const t = { a: 0, b: 0, c: 0 };
    ans.forEach(v => t[v]++);
    // tie: lean toward the gentler description (b), then a
    const best = ['b', 'a', 'c'].reduce((m, k) => t[k] > t[m] ? k : m, 'b');
    history.replaceState(null, '', '#r=' + best);
    showResult(best);
  }

  function showResult(k) {
    const r = R[k];
    $('res-h').textContent = r.t;
    $('res-lede').textContent = r.l;
    $('res-body').innerHTML = r.b;
    show(res);
    $('res-h').setAttribute('tabindex', '-1'); $('res-h').focus({ preventScroll: true });
  }

  $('start').addEventListener('click', () => { i = 0; ans = []; show(quiz); render(); });
  prev.addEventListener('click', () => { if (i > 0) { i--; render(); } });
  $('retake').addEventListener('click', () => { history.replaceState(null, '', location.pathname); i = 0; ans = []; show(intro); });

  // endpoint for the optional emailed link; set window.QUIZ_MAIL_ENDPOINT on the live site
  const ENDPOINT = window.QUIZ_MAIL_ENDPOINT || "/api/stages-quiz-result";
  $("mail").addEventListener("submit", async e => {
    e.preventDefault();
    const em = $("em"), note = $("mailnote"), btn = $("send");
    const r = (location.hash.match(/r=([abc])/) || [])[1];
    if (!em.validity.valid || !em.value.trim()) { note.textContent = "Please enter a valid email address."; note.className = "mail-note bad"; em.focus(); return; }
    btn.disabled = true; note.className = "mail-note"; note.textContent = "Sending...";
    try {
      const resp = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: em.value.trim(), result: r }) });
      const d = await resp.json().catch(() => ({}));
      if (!resp.ok || !d.ok) throw new Error(d.error || "fail");
      note.textContent = "Sent. Check your inbox in a minute (and your spam folder, just in case)."; em.value = "";
    } catch (err) {
      note.className = "mail-note bad"; note.textContent = (err.message && err.message !== "fail" && err.message !== "Failed to fetch") ? err.message : "We could not send that just now. Please try again in a moment.";
    }
    btn.disabled = false;
  });

  const m = location.hash.match(/r=([abc])/);
  if (m) showResult(m[1]);
})();
