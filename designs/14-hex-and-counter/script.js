(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Menu closes when a link is followed */
  $$('.menu a').forEach(a => a.addEventListener('click', () => a.closest('details').open = false));

  /* Inert forms */
  $$('form').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); $('.said', f).textContent = f.dataset.said; f.reset(); }));
  $$('[data-topic]').forEach(a => a.addEventListener('click', () => { $('select[name=topic]').value = a.dataset.topic; }));

  /* Turn track, map counters and orders */
  const map = $('.map');
  if (map) {
    const { W, H, R, g } = window.HEX, RH = R * Math.sqrt(3), scroller = $('.scroller'), ring = $('.ring'), mine = $('.mine');
    const cen = (c, r) => [R + (c - 1) * R * 1.5, RH / 2 + (r - 1) * RH + (c % 2 ? 0 : RH / 2)];
    const id = (c, r) => String(c).padStart(2, '0') + String(r).padStart(2, '0');
    const at = (el, x, y) => { el.style.setProperty('--x', x / W * 100 + '%'); el.style.setProperty('--y', y / H * 100 + '%'); };
    const show = key => {
      $$('.orders article').forEach(a => a.hidden = a.id !== 'o-' + key);
      const turn = $(`.track [data-show=${key}]`);
      $$('.track button').forEach(b => b.setAttribute('aria-pressed', b === turn));
      $$('.map .ctr').forEach(b => b.setAttribute('aria-pressed', turn ? b.dataset.hex === turn.dataset.hex : b.dataset.show === key));
      const hex = turn ? turn.dataset.hex : key === 'lib' ? '0211' : '';
      ring.style.display = hex ? '' : 'none';
      if (hex) at(ring, ...cen(+hex.slice(0, 2), +hex.slice(2)));
      return hex;
    };
    const pan = (hex, smooth = true) => {
      const x = cen(+hex.slice(0, 2), 1)[0] / W * map.offsetWidth;
      scroller.scrollTo({ left: x - scroller.clientWidth / 2, behavior: smooth && !still ? 'smooth' : 'instant' });
    };
    $$('.map .ctr').forEach(b => { if (b.dataset.show === 't1') b.dataset.hex = '1609'; if (b.dataset.show === 't2') b.dataset.hex = '1710'; });
    $$('[data-show]').forEach(b => b !== mine && b.addEventListener('click', () => { const h = show(b.dataset.show); if (h && !b.closest('.map')) pan(h); }));
    $$('[data-jump]').forEach(b => b.addEventListener('click', () => pan(b.dataset.jump)));
    pan('1509', false);

    /* Your game: drag it, or move it with the arrow keys */
    const say = {
      h: 'Harbour. Cardboard doesn’t float. Please retrieve your game and dry it flat under some books.',
      p: 'Park. Very pleasant. Index cards and wind don’t get along, so keep moving.',
      t: 'Terraces. Somebody in this street has a games cupboard. Knock another time.',
      c: 'City. Plenty of people and nowhere to sit down.',
      s: 'Quiet streets. A good place to rethink the scoring.',
      r: 'On the train. Resist explaining the rules to the carriage.',
      1609: 'Objective reached. Last Tuesday of the month, usually 5–10pm. Somebody here will play it with you.',
      1710: 'Broadway. Second Wednesday of the month, 6–10pm. Apply first, then let whoever walks in have a go.',
      '0211': 'Ashfield Library. Showcases happen here now and then, and it’s worth being ready.'
    };
    let pos = null;
    const drop = (c, r) => {
      pos = [Math.max(1, Math.min(25, c)), Math.max(1, Math.min(15, r))];
      const h = id(...pos), t = g[h];
      at(mine, ...cen(...pos)); show('mine');
      $('#mine-msg').textContent = `Hex ${h}. ` + (say[h] || say[t[1] || t[0]]);
      const mx = cen(...pos)[0] / W * map.offsetWidth, s = scroller;
      if (mx < s.scrollLeft + 30 || mx > s.scrollLeft + s.clientWidth - 30) pan(h);
    };
    const nearest = (x, y) => {
      let best = [1e9];
      for (let c = 1; c <= 25; c++) for (let r = 1; r <= 15; r++) { const [a, b] = cen(c, r), d = Math.hypot(a - x, b - y); if (d < best[0]) best = [d, c, r]; }
      return best.slice(1);
    };
    let moved = false, last;
    mine.addEventListener('pointerdown', e => { if (e.button) return; mine.setPointerCapture(e.pointerId); mine.classList.add('drag'); moved = false; last = [e.clientX, e.clientY]; });
    mine.addEventListener('pointermove', e => {
      if (!mine.classList.contains('drag')) return;
      if (Math.hypot(e.clientX - last[0], e.clientY - last[1]) > 4) moved = true;
      if (!moved) return;
      const b = map.getBoundingClientRect();
      at(mine, Math.max(0, Math.min(W, (e.clientX - b.left) / b.width * W)), Math.max(0, Math.min(H, (e.clientY - b.top) / b.height * H)));
    });
    const up = e => {
      if (!mine.classList.contains('drag')) return;
      mine.classList.remove('drag');
      if (!moved) return;
      const b = map.getBoundingClientRect(); drop(...nearest((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H));
    };
    mine.addEventListener('pointerup', up); mine.addEventListener('pointercancel', up);
    mine.addEventListener('click', () => { if (!moved) show('mine'); moved = false; });
    mine.addEventListener('keydown', e => {
      const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
      if (!d) return; e.preventDefault();
      const [c, r] = pos || [2, 14]; drop(c + d[0], r + d[1]);
    });
  }

  /* Playtest results table */
  const roll = $('.roll');
  if (roll) {
    const pips = { 1: [[25, 25]], 2: [[14, 14], [36, 36]], 3: [[14, 14], [25, 25], [36, 36]], 4: [[14, 14], [36, 14], [14, 36], [36, 36]], 5: [[14, 14], [36, 14], [25, 25], [14, 36], [36, 36]], 6: [[14, 12], [36, 12], [14, 25], [36, 25], [14, 38], [36, 38]] };
    const face = n => $('#pips').innerHTML = pips[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.6"/>`).join('');
    let col = 0, prev = 6;
    const heads = $$('.rt thead button');
    const pick = b => {
      $$('.rt .hit').forEach(t => t.classList.remove('hit')); b.closest('td').classList.add('hit');
      $('#res-h').textContent = $('b', b).textContent + ': ' + $('span', b).textContent; $('#res-p').textContent = b.dataset.why;
    };
    const setCol = c => { col = c; heads.forEach((h, i) => h.setAttribute('aria-pressed', i === c)); $$('.rt td').forEach(t => t.classList.toggle('col', +t.dataset.c === c)); };
    heads.forEach((h, i) => h.addEventListener('click', () => setCol(i)));
    const rows = $$('.rt tbody tr');
    rows.forEach((tr, r) => $$('td button', tr).forEach((b, c) => b.addEventListener('click', () => { setCol(c); face(r + 1); pick(b); })));
    face(6); pick($$('td button', rows[5])[0]);
    roll.addEventListener('click', () => {
      let n; do n = 1 + Math.floor(Math.random() * 6); while (n === prev); prev = n;
      roll.classList.remove('go'); void roll.offsetWidth; roll.classList.add('go'); face(n); pick($$('td button', rows[n - 1])[col]);
    });
  }

  /* Counter sheet */
  const note = $('#note');
  $$('.cut .ctr').forEach(c => {
    const tell = () => { note.innerHTML = c.dataset.note; };
    c.addEventListener('mouseenter', tell); c.addEventListener('focus', tell);
    if (c.tagName === 'BUTTON') c.addEventListener('click', () => { $$('.cut button').forEach(o => o.setAttribute('aria-pressed', o === c && o.getAttribute('aria-pressed') !== 'true')); tell(); });
  });
})();
