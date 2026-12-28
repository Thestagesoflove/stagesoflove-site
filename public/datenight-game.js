/* The Date Night Project game: four slots, punch each one to draw a card. Cards come from datenight-cards.js. */
(function () {
  var CARDS = window.DN_CARDS || {};
  
  var sounds = {
    roll: 'assets/dn/sound/roll.mp3', done: 'assets/dn/sound/done.mp3',
    click: 'assets/dn/sound/click.mp3', punch: 'assets/dn/sound/punch.mp3'
  };
  var DECKS = [
    { key: 'DATE', head: 'Date Theme', desc: 'What kind of evening it will be.' },
    { key: 'CONVERSATION', head: 'Conversation Starter', desc: 'Something to talk about together.' },
    { key: 'CREATIVITY', head: 'Creativity', desc: 'A twist to make it your own.' },
    { key: 'BYTE', head: 'Love Byte', desc: 'A small way to show you care.' }
  ];
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPIN = calm ? 500 : 2000, TICK = calm ? 250 : 100;
  var root = document.getElementById('dn-game'); if (!root) return;
  var muted = false, audio = {};
  function play(name, loop) {
    if (muted) return null;
    try { var a = audio[name] || (audio[name] = new Audio(sounds[name])); a.loop = !!loop; a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () {}); return a; } catch (e) { return null; }
  }
  function stop(name) { if (audio[name]) { audio[name].pause(); audio[name].currentTime = 0; } }

  var el = function (t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
  var slots = [], live = root.querySelector('#dn-live'), board = root.querySelector('#dn-board'), start = root.querySelector('#dn-start');

  DECKS.forEach(function (d, i) {
    var s = el('div', 'dn-slot'); s.dataset.deck = d.key;
    var h = el('h3', null, d.head), p = el('p', 'dn-desc', d.desc);
    var stage = el('div', 'dn-stage');
    var img = el('img', 'dn-img'); img.alt = ''; img.hidden = true; img.decoding = 'async';
    var punch = el('button', 'dn-punch', 'Punch'); punch.type = 'button';
    stage.append(img, punch);
    var again = el('button', 'dn-again', 'Roll again'); again.type = 'button'; again.hidden = true;
    s.append(h, p, stage, again); board.querySelector('.dn-slots').append(s);
    var o = { d: d, s: s, img: img, punch: punch, again: again, stage: stage, timer: null, rolling: false, last: -1 };
    punch.addEventListener('click', function () { play('click'); draw(o); });
    again.addEventListener('click', function () { play('click'); draw(o); });
    slots.push(o);
  });

  function pick(o) {
    var list = CARDS[o.d.key] || []; if (!list.length) return null;
    var n; do { n = Math.floor(Math.random() * list.length); } while (list.length > 1 && n === o.last); o.last = n; return list[n];
  }
  function draw(o, quiet) {
    if (o.rolling) return; o.rolling = true;
    o.punch.hidden = true; o.again.hidden = true; o.img.hidden = false; o.stage.classList.add('rolling'); o.s.classList.add('has');
    if (!quiet) play('roll', true);
    var list = CARDS[o.d.key] || [], final = pick(o);
    if (final) { var pre = new Image(); pre.src = final; }
    o.timer = setInterval(function () { o.img.src = list[Math.floor(Math.random() * list.length)]; }, TICK);
    setTimeout(function () {
      clearInterval(o.timer); o.rolling = false; o.stage.classList.remove('rolling');
      if (final) o.img.src = final;
      o.img.alt = o.d.head + ' card';
      o.again.hidden = false;
      if (!quiet) { stop('roll'); play('done'); }
      live.textContent = o.d.head + ' card drawn.';
      o.img.classList.remove('pop'); void o.img.offsetWidth; o.img.classList.add('pop');
    }, SPIN);
  }
  function reset() {
    slots.forEach(function (o) { clearInterval(o.timer); o.rolling = false; o.stage.classList.remove('rolling'); o.img.hidden = true; o.img.removeAttribute('src'); o.again.hidden = true; o.punch.hidden = false; o.s.classList.remove('has'); o.last = -1; });
    stop('roll');
  }
  function show(which) {
    if (!start) return;
    start.hidden = which !== 'start'; board.hidden = which !== 'board';
    if (which === 'board') board.querySelector('.dn-slots').scrollIntoView({ block: 'nearest' });
  }
  if (start) root.querySelector('#dn-go').addEventListener('click', function () { play('click'); play('done'); reset(); show('board'); });
  root.querySelector('#dn-all').addEventListener('click', function () { play('click'); stop('roll'); play('roll', true); slots.forEach(function (o) { draw(o, true); }); setTimeout(function () { stop('roll'); play('done'); }, SPIN); });
  root.querySelector('#dn-new').addEventListener('click', function () { play('click'); reset(); });
  if (start) root.querySelector('#dn-quit').addEventListener('click', function () { play('punch'); reset(); show('start'); });
  var mb = root.querySelector('#dn-mute'); mb.addEventListener('click', function () { muted = !muted; if (muted) { stop('roll'); } mb.textContent = muted ? 'Sound: off' : 'Sound: on'; mb.setAttribute('aria-pressed', String(muted)); });
}());
