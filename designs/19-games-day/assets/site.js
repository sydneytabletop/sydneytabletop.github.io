(() => {
  const D = window.ROOM, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const [RW, RH] = D ? D.size : [1, 1], calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pct = (v, t) => (v / t * 100) + '%';

  // menu
  const menu = $('.menu'), nav = $('#nav');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', nav.classList.toggle('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); } });

  // forms don't send anything in this mock-up
  $$('form').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); $('.sent', f).textContent = 'Thanks! (This is a design mock-up, so nothing was sent.)'; }));
  if (!$('.tour')) return; // the rest is the big room on the home page


  // look and find: the same eight things, in the big room and in each table's own picture
  const names = {}, found = new Set(), tally = $('.tally');
  $$('.finds li').forEach(li => {
    const k = li.dataset.find; names[k] = li.textContent.trim();
    const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `Show me<span class="vh">: ${names[k]}</span>`; b.onclick = () => reveal(k); li.append(b);
  });
  const mark = k => {
    found.add(k); $$(`.hot[data-k=${k}]`).forEach(h => h.classList.add('got')); $(`.finds li[data-find=${k}]`).classList.add('got');
    const n = found.size; tally.textContent = n === 8 ? 'All eight. Excellent eyes. Come and use them on a prototype.' : `${n} found, ${8 - n} to go.`;
  };
  const hot = (host, k, x, y, w, h) => {
    const f = D.finds[k], b = document.createElement('button');
    b.type = 'button'; b.className = 'hot'; b.dataset.k = k; b.tabIndex = -1; b.setAttribute('aria-label', names[k]);
    b.style.cssText = `left:${pct(x, w)};top:${pct(y, h)};width:${pct(f.r * 2, w)};aspect-ratio:1`; b.onclick = () => mark(k); host.append(b);
  };
  const room = $('.room'), heroRoom = room.parentNode;
  for (const k in D.finds) {
    const f = D.finds[k], box = D.groups[f.group].box, fig = $(`[data-fig=${f.group}]`);
    hot(room, k, f.x, f.y, RW, RH);
    if (fig) { let w = $('.pic', fig); if (!w) { w = document.createElement('div'); w.className = 'pic'; w.append($('img', fig)); fig.append(w); } hot(w, k, f.x - box[0], f.y - box[1], box[2], box[3]); }
  }

  $$('[data-topic]').forEach(a => a.addEventListener('click', () => { $('#t').value = a.dataset.topic; }));

  // ---- the walk: one big room, and a camera that goes where you're reading ----
  const tour = $('.tour'), stage = document.createElement('div'); stage.className = 'stage hall';
  const cells = [['quiet', 0, 0, '#A9C3DF', '#first-time'], ['tower', 1, 0, '#CDEADD', '#just-play'], ['door', 2, 0, '#4F9A7F', '#whats-on'], ['rpg', 0, 1, '#CDAFC9', '#how-it-works'], ['sprawl', 1, 1, '#8FD0B5', '#host', 2], ['party', 0, 2, '#F0705A', '#contact'], ['duel', 1, 2, '#41699E', '#showcases'], ['making', 2, 2, '#F9C4B6', '#making']];
  const dia = (x, y, w = 1) => { const p = (a, b) => [(a - b) * 20 + 66, (a + b) * 10 + 4], q = [p(x + .1, y + .1), p(x + w - .1, y + .1), p(x + w - .1, y + .9), p(x + .1, y + .9)]; return 'M' + q.map(v => v.join()).join('L') + 'Z'; };
  const label = { quiet: 'First time?', tower: 'Just here to play', door: 'What’s on', rpg: 'How it works', sprawl: 'Host a showcase', party: 'Say hello', duel: 'Showcases', making: 'Making a game' };
  stage.innerHTML = `<nav class="plan" aria-label="Floor plan"><svg viewBox="0 0 132 68">${cells.map(([k, x, y, c, h, w]) => `<a href="${h}" data-k="${k}" aria-label="${label[k]}"><title>${label[k]}</title><path d="${dia(x, y, w)}" fill="${c}"/></a>`).join('')}</svg><a class="back" href="#room">Whole room</a></nav>`;
  let on = false, cur = null, held = null;
  const put = (s, x, y) => {
    room.style.transform = `translate(${x}px,${y}px) scale(${s})`; room.style.setProperty('--k', 1 / s); room.style.setProperty('--bw', Math.max(3, 4 / s));
  };
  const view = key => {
    const W = stage.clientWidth, H = stage.clientHeight, side = cur && cur.classList.contains('right') ? 'right' : 'left';
    stage.dataset.side = side; stage.classList.toggle('hall', key === 'hall' && cur.id === 'room');
    $$('.plan a[data-k]', stage).forEach(a => a.classList.toggle('on', a.dataset.k === key));
    if (key === 'hall') {
      if (cur.id === 'room') { const s = Math.min(H / 1742, W * .93 / 2600); const x = Math.min(W - 2600 * s + 8, (W - 2600 * s) * .56 + 60), y = (H - 1760 * s) / 2 + 2;
        // the welcome text runs down the slope of the floor's front edge
        const t = $('.hero-text'), L = parseFloat(getComputedStyle(t).left), w0 = Math.min(210, W * .15), cy = y + 1104 * s;
        const ty = Math.min(H - t.offsetHeight - 22, Math.max(cy - 40, cy + (L + w0 + 34 - x - 24 * s) / 2));
        t.style.setProperty('--ty', ty + 'px'); t.style.setProperty('--tx', x + 24 * s + 2 * (ty - cy) - L - 58 + 'px');
        return put(s, x, y); }
      const free = W - Math.min(W * .44, 610) - 64, s = Math.max(free / 2600, .2); return put(s, (free - 2600 * s) / 2, (H - 1760 * s) / 2);
    }
    const b = D.groups[key].box, pw = Math.min(W * .44, 610) + Math.max(16, Math.min(W * .04, 64)), fw = W - pw;
    const s = Math.min(fw / (b[2] * .97), H / (b[3] * 1.06)), cx = side === 'right' ? fw / 2 : pw + fw / 2;
    put(s, cx - (b[0] + b[2] / 2) * s, H / 2 - (b[1] + b[3] / 2) * s);
  };
  const zoomTo = k => {
    const f = D.finds[k], W = stage.clientWidth, H = stage.clientHeight, pw = Math.min(W * .44, 610) + 64, s = 2.1; stage.classList.remove('hall');
    put(s, (W - pw) / 2 - f.x * s, H / 2 - f.y * s);
  };
  function reveal(k) {
    const pulse = el => { el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 1800); };
    mark(k);
    if (on) { held = k; zoomTo(k); pulse($(`.hot[data-k=${k}]`, room)); }
    else { const el = $(`figure .hot[data-k=${k}]`); el.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); pulse(el); }
  }
  const stops = $$('[data-stop]');
  const links = $$('#nav a[href^="#"]');
  const track = () => {
    const mid = innerHeight * .5; let s = stops[0];
    for (const t of stops) if (t.getBoundingClientRect().top <= mid) s = t;
    if (s === cur) return; cur = s; held = null;
    links.forEach(a => a.getAttribute('href') === '#' + s.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (on) view(s.dataset.stop);
  };
  const setup = () => {
    const want = innerWidth >= 1000 && innerHeight >= 560 && !calm.matches;
    if (want !== on) {
      on = want; document.body.classList.toggle('walk', on);
      if (on) { tour.prepend(stage); stage.prepend(room); } else { heroRoom.append(room); room.removeAttribute('style'); stage.remove(); }
    }
    if (on) { stage.classList.add('snap'); cur = null; track(); void room.offsetWidth; requestAnimationFrame(() => stage.classList.remove('snap')); } else { cur = null; track(); }
  };
  let tick = 0; addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(() => { tick = 0; track(); }); }, { passive: true });
  addEventListener('resize', setup); calm.addEventListener('change', setup); setup();
})();
