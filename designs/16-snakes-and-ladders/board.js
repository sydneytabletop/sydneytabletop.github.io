// The board as a game. Entirely optional: every caption and link is plain HTML and works without this file.
(() => {
  const board = document.querySelector('.board'); if (!board) return;
  const spin = document.querySelector('.spin'), wheel = spin.querySelector('svg'), out = document.querySelector('.tray output');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), tallQ = matchMedia('(max-width: 1120px)');
  const wait = (ms) => new Promise((r) => setTimeout(r, calm.matches ? 0 : ms));
  const cells = [...document.querySelectorAll('.sq li')], text = (n) => cells[n - 1].querySelector('p, a')?.textContent || '';
  const SNAKE = { 14: 'The tree snake', 28: 'The death adder', 33: 'The bandy-bandy', 34: 'The coral snake', 43: 'The red-bellied black', 46: 'The diamond python' };
  const LADDER = { 3: 'Up the pencils', 8: 'Up the rulers', 13: 'Up the cards', 23: 'Up the tape measure', 25: 'Up the dice', 38: 'Up the string and paddle-pop sticks' };
  const QUIET = ['Nothing happens here. Some weeks are like that.', 'A quiet square. You sharpen something.', 'You move a thing one centimetre to the left. Better.', 'You lose a counter and find a different one.'];
  let at = 1, turn = 0, quiet = 0, colour = 'tomato', pals = [];
  const tok = (c, pal) => { const d = document.createElement('div'); d.className = 'tok' + (pal ? ' pal' : ''); d.innerHTML = `<img src="assets/small/pawn-${c}.svg" alt="">`; board.append(d); return d; };
  const me = tok(colour);
  const spot = (n) => { const t = tallQ.matches, [cols, rows] = t ? [3, 16] : [8, 6], r = Math.floor((n - 1) / cols), c = (n - 1) % cols; return [((r % 2 ? cols - 1 - c : c) + (n === 1 ? 0.17 : 0.24)) / cols * 100, (rows - 1 - r + 0.64) / rows * 100]; };
  const put = (el, [x, y]) => { el.style.left = x + '%'; el.style.top = y + '%'; };
  const palSpots = (p) => { const k = tallQ.matches ? 9 : 3.2; pals.forEach((e, i) => put(e, [p[0] + (i ? k : -k), p[1] + 1])); };
  const settle = () => { put(me, spot(at)); palSpots(spot(at)); cells.forEach((c, i) => c.classList.toggle('on', i === at - 1)); };
  const follow = () => { const b = me.getBoundingClientRect(), tray = document.querySelector('.tray').getBoundingClientRect().height; if (b.top < tray + 120 || b.bottom > innerHeight - 70) scrollTo({ top: scrollY + b.top - (innerHeight + tray) * 0.5, behavior: calm.matches ? 'auto' : 'smooth' }); };
  const glide = (line, ms) => new Promise((done) => {
    if (calm.matches) return done(); const L = [0]; for (let i = 1; i < line.length; i++) L.push(L[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const where = (d) => { d = Math.max(0, Math.min(L.at(-1), d)); let i = 1; while (i < L.length - 1 && L[i] < d) i++; const t = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return line[i].map((v, k) => line[i - 1][k] + (v - line[i - 1][k]) * t); };
    const t0 = performance.now(); let n = 0; const step = (now) => { const t = Math.min(1, (now - t0) / ms), e = t * t * (3 - 2 * t), gap = tallQ.matches ? 2.2 : 3.4; put(me, where(e * L.at(-1))); pals.forEach((p, i) => put(p, where(e * L.at(-1) - gap * (i + 1)))); if (n++ % 12 === 0) follow(); t < 1 ? requestAnimationFrame(step) : done(); }; requestAnimationFrame(step);
  });
  async function go() {
    spin.disabled = true; document.querySelector('.game').classList.add('play');
    if (at === 48) { at = 1; pals.forEach((p) => p.remove()); pals = []; settle(); follow(); spin.querySelector('span').textContent = 'Spin'; out.textContent = 'Back to the start, with a new half an idea.'; await wait(300); spin.disabled = false; return; }
    follow(); const n = 1 + Math.floor(Math.random() * 6); turn += 3 + Math.floor(Math.random() * 2);
    wheel.style.transform = `rotate(${turn * 360 - (n - 1) * 60 - 30}deg)`; await wait(1050);
    for (let i = 0; i < n && at < 48; i++) { at++; settle(); me.classList.remove('hop'); void me.offsetWidth; me.classList.add('hop'); await wait(230); }
    follow(); let say = `You spun a ${n}. ` + (text(at) || QUIET[quiet++ % QUIET.length]);
    const j = window.BOARD[tallQ.matches ? 'tall' : 'wide'][at];
    if (j) {
      out.textContent = say; await wait(1300); const snake = SNAKE[at], name = snake || LADDER[at];
      if (snake && !pals.length) { pals = ['tomato', 'corn', 'leaf', 'butter'].filter((c) => c !== colour).slice(0, 2).map((c) => tok(c, true)); palSpots(spot(at)); say = `${snake} takes you down to square ${j.to}, and two of the others come too. `; }
      else say = snake ? `${snake} takes you all down to square ${j.to}. ` : `${name} to square ${j.to}. `;
      await glide([spot(at), ...j.line.slice(1, -1), spot(j.to)], snake ? 1900 : 1300); at = j.to; settle(); follow(); say += text(at);
    }
    if (at === 48) { out.innerHTML = '<span>You made it. Now for the real one: <a href="#dates">Tuesday 29 December</a>.</span>'; spin.querySelector('span').textContent = 'Again'; }
    else out.textContent = say;
    spin.disabled = false;
  }
  spin.addEventListener('click', go);
  document.querySelector('.pick').addEventListener('change', (e) => { colour = e.target.value; me.firstChild.src = `assets/small/pawn-${colour}.svg`; pals.forEach((p) => p.remove()); if (pals.length) { pals = ['tomato', 'corn', 'leaf', 'butter'].filter((c) => c !== colour).slice(0, 2).map((c) => tok(c, true)); settle(); } });
  tallQ.addEventListener('change', settle); settle();
})();
document.querySelectorAll('form[data-inert]').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); f.querySelector('[role=status]').textContent = 'Thanks. This is a design mockup, so nothing was sent.'; }));
document.querySelectorAll('.menu').forEach((m) => { const q = matchMedia('(min-width: 961px)'), s = () => { m.open = q.matches; }; q.addEventListener('change', s); s(); m.addEventListener('click', (e) => { if (e.target.closest('a') && !q.matches) m.open = false; }); });
