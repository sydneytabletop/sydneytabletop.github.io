(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), wide = matchMedia('(min-width: 1001px)');

  // contents menu on small screens
  const btn = $('.bar-btn'), nav = $('#nav');
  const menu = o => { nav.classList.toggle('open', o); btn.setAttribute('aria-expanded', o); };
  btn.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && menu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); btn.focus(); } });

  // ---- the map ----
  const pawn = $('#pawn'), here = $('#here');
  const prefix = pawn ? 'room-' : 'place-';
  const rooms = Object.fromEntries($$(`[id^="${prefix}"][data-name]`).map(el => [el.id.slice(prefix.length), el]));
  const marks = Object.fromEntries($$('#plan .rm').map(a => [a.dataset.room, a]));
  const spot = { 0: [400, 82], 1: [336, 164], 2: [578, 186], 3: [474, 376], 4: [82, 268], s: [62, 524], 5: [574, 350], 6: [338, 524], 7: [347, 682], 8: [574, 572], 9: [90, 655], 10: [584, 722] };
  const roads = [ // corridors, as the bends you walk through
    [0, 1, [400, 82], [400, 140]], [1, 2, [450, 180], [560, 180]], [1, 3, [400, 200], [400, 310]], [3, 4, [320, 345], [240, 345]],
    [3, 5, [485, 360], [560, 360]], [2, 5, [650, 230], [650, 330]], [4, 's', [75, 420], [75, 500]], [4, 6, [200, 420], [200, 525], [335, 525]],
    [5, 6, [600, 425], [600, 477], [450, 477]], [6, 7, [400, 585], [400, 660]], [6, 8, [465, 555], [560, 555]], [6, 9, [354, 575], [250, 640]], [8, 10, [650, 625], [650, 700]]];
  let at = '0', pos = spot[0], anim = 0;
  const route = (a, b) => {
    const q = [[a, []]], seen = new Set([a]);
    while (q.length) {
      const [n, p] = q.shift(); if (n === b) return p;
      for (const [x, y, ...way] of roads) for (const [f, t, w] of [[String(x), String(y), way], [String(y), String(x), [...way].reverse()]])
        if (f === n && !seen.has(t)) { seen.add(t); q.push([t, [...p, ...w]]); }
    }
    return [];
  };
  const put = p => { pos = p; pawn.setAttribute('transform', `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)})`); };
  const walk = to => {
    const pts = [pos, ...route(at, to), spot[to]]; at = to; cancelAnimationFrame(anim);
    if (calm.matches) return put(spot[to]);
    const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), total = len.reduce((a, b) => a + b, 0) || 1;
    const time = Math.min(1100, 260 + total * 1.3), t0 = performance.now();
    const step = t => {
      const u = Math.min(1, (t - t0) / time), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; let d = e * total, i = 0;
      while (i < len.length - 1 && d > len[i]) d -= len[i++];
      const k = len[i] ? Math.min(1, d / len[i]) : 1, a = pts[i], b = pts[i + 1], hop = Math.abs(Math.sin(e * total / 26)) * 5 * (u < 1);
      put([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - hop]);
      if (u < 1) anim = requestAnimationFrame(step); else put(spot[to]);
    };
    anim = requestAnimationFrame(step);
  };

  let now = null;
  const enter = id => {
    if (id === now || !rooms[id]) return; now = id;
    const el = rooms[id];
    for (const [k, a] of Object.entries(marks)) { a.classList.toggle('on', k === id); k === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }
    marks[id]?.classList.add('seen');
    if (pawn) walk(id);
    $('.here-n', here).textContent = `${id.toUpperCase()}. ${el.dataset.name}`;
    $('.here-r', here).textContent = ($('.aloud', el) || $('.say', el))?.textContent.trim() ?? '';
    const x = $('.here-x', here); x.replaceChildren();
    const read = document.createElement('a'); read.href = '#' + el.id; read.textContent = pawn ? 'Read this room' : 'Read about it'; read.className = 'read';
    if (!wide.matches) x.append(read);
    let exits = $$('.exits a', el).map(a => [a.getAttribute('href'), a.textContent]);
    if (!pawn) { const ids = Object.keys(rooms), i = ids.indexOf(id); exits = [ids[i - 1], ids[i + 1]].filter(Boolean).map(n => ['#' + prefix + n, wide.matches ? `${+n < +id ? 'Back' : 'On'} to ${n}` : `${n} ${rooms[n].dataset.name}`, rooms[n].dataset.name]); }
    for (const [href, label, full] of exits) { const a = document.createElement('a'); a.href = href; a.dataset.room = href.slice(prefix.length + 1); a.textContent = wide.matches && exits.length > 3 ? label.split(' ')[0] : label; a.title = full || label; if (a.textContent !== a.title) a.setAttribute('aria-label', full ? `${label}, ${full}` : label); x.append(a); }
  };

  // While a jump is scrolling, don't let the rooms it passes grab the marker.
  let locked = 0;
  const jump = id => { locked = performance.now() + 1500; enter(id); };
  addEventListener('scrollend', () => { locked = 0; });
  document.addEventListener('click', e => {
    const a = e.target.closest(`a[href^="#${prefix}"]`); if (!a) return;
    const id = a.getAttribute('href').slice(prefix.length + 1); if (!rooms[id]) return;
    // On a phone the map is somewhere you wander: the room is described under it, and "Read this room" takes you there.
    if (!wide.matches && a.closest('#map') && !a.classList.contains('read')) {
      e.preventDefault(); const refocus = a.closest('.here'); enter(id);
      if (refocus) $('.here-x a', here)?.focus({ preventScroll: true });
      return;
    }
    jump(id);
    if (a.dataset.topic) $('#tp').value = a.dataset.topic;
  });

  const list = $$(`[id^="${prefix}"][data-name]`).map(el => [el.id.slice(prefix.length), el]); const tomap = $('.tomap'), mapEl = $('#map'); let due = 0;
  const ending = $('.back, .unmapped'); // forms live here, so the floating button gets out of the way
  const look = () => {
    due = 0;
    tomap.classList.toggle('show', mapEl.getBoundingClientRect().bottom < 60 && !(ending && ending.getBoundingClientRect().top < innerHeight));
    if (performance.now() < locked || !wide.matches) return;
    const line = innerHeight * .42; let cur = null;
    for (const [id, el] of list) if (el.getBoundingClientRect().top < line) cur = id;
    if (cur) enter(cur);
    else if (now) { // back on the footpath
      now = null; Object.values(marks).forEach(a => { a.classList.remove('on'); a.removeAttribute('aria-current'); });
      if (pawn) walk('0'); here.innerHTML = start;
    }
  };
  const start = here.innerHTML;
  addEventListener('scroll', () => { due ||= requestAnimationFrame(look); }, { passive: true });
  look();

  // ---- the encounter table ----
  const roll = $('#roll');
  roll?.addEventListener('click', () => {
    const n = 1 + Math.floor(Math.random() * 12), rows = $$('#encounters tbody tr');
    roll.classList.remove('rolling'); void roll.offsetWidth; roll.classList.add('rolling');
    rows.forEach(r => r.classList.remove('hit-row')); $('.roll-n', roll).textContent = '';
    setTimeout(() => {
      $('.roll-n', roll).textContent = n; const r = rows[n - 1]; r.classList.add('hit-row');
      $('#rolled').textContent = `You rolled ${n}. ${r.cells[1].textContent}. ${r.cells[2].textContent}`;
      const b = r.getBoundingClientRect(); if (b.bottom > innerHeight - 20) r.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    }, calm.matches ? 0 : 420);
  });

  // inert forms
  $$('form.slip').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); $('.done', f).textContent = f.dataset.done; }));
})();
