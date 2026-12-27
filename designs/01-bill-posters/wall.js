/* Torn paper, the peel-back poster, tear-off tabs. Everything reads fine without it. */
(() => {
  const root = document.documentElement; root.classList.add('js');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const seeded = s => () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);

  // One edge of a sheet: fractal 1-D noise, coarse rips plus fine fibre.
  function edge(len, amp, rnd, step = 6) {
    const n = Math.max(4, Math.round(len / step)), oct = [[90, .6], [28, .28], [7, .22]].map(([w, a]) => {
      const k = Array.from({ length: Math.ceil(len / w) + 3 }, rnd);
      return t => { const x = t * len / w, i = Math.floor(x), f = x - i; return a * (k[i] + (k[i + 1] - k[i]) * f * f * (3 - 2 * f)); };
    });
    return Array.from({ length: n }, (_, i) => { const t = (i + (i ? (rnd() - .5) * .7 : 0)) / n; return [t * len, amp * oct.reduce((s, f) => s + f(t), 0)]; });
  }
  // tear = [top,right,bottom,left] in px; cor = {tr:80,...} ripped corners. Returns paper outline and a slightly smaller print outline.
  function sheet(W, H, tear, cor, seed) {
    const rnd = seeded(seed * 7919 + 13), out = [], inn = [];
    const sides = [[W, tear[0], (d, a) => [d, a]], [H, tear[1], (d, a) => [W - a, d]], [W, tear[2], (d, a) => [W - d, H - a]], [H, tear[3], (d, a) => [a, H - d]]];
    const names = ['tl', 'tr', 'br', 'bl'];
    const rim = (len, amp) => amp < 3 ? null : edge(len, amp * .95, rnd, 6);
    sides.forEach(([len, amp, map], i) => {
      const e = edge(len, amp, rnd, amp < 3 ? 26 : 6), r = rim(len, amp), a = cor[names[i]] || 0, b = cor[names[(i + 1) % 4]] || 0;
      e.forEach(([d, v], j) => { if (d < a || d > len - b * .8) return; out.push(map(d, v)); inn.push(map(d, v + (r ? Math.max(0, r[j][1] - amp * .28) : 0))); });
      if (b) { // rip across the corner to the next side
        const nx = sides[(i + 1) % 4], P = map(len - b * .8, amp * .5), Q = nx[2](b, nx[1] * .5), L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), nxv = [-(Q[1] - P[1]) / L, (Q[0] - P[0]) / L];
        const w = edge(L, 16, rnd, 5), k = edge(L, 15, rnd, 5);
        w.forEach(([d, v], j) => { const t = d / L, x = P[0] + (Q[0] - P[0]) * t, y = P[1] + (Q[1] - P[1]) * t, o = v - 8, q = o + 3 + k[j][1]; out.push([x + nxv[0] * o, y + nxv[1] * o]); inn.push([x + nxv[0] * q, y + nxv[1] * q]); });
      }
    });
    return { out, inn };
  }
  const css = p => p.length > 2 ? 'polygon(' + p.map(([x, y]) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px').join() + ')' : 'polygon(0 0,0 0,0 0)';
  const opts = el => ({ tear: (el.dataset.tear || '1.5 1.5 1.5 1.5').split(' ').map(Number), cor: Object.fromEntries((el.dataset.rip || '').split(' ').filter(Boolean).map(s => { const [k, v] = s.split(':'); return [k, +v]; })) });

  const onSize = new Map(), ro = new ResizeObserver(es => es.forEach(e => onSize.get(e.target)?.()));
  const watch = (el, fn) => { onSize.set(el, fn); fn(); ro.observe(el); };
  let peel = null;

  document.querySelectorAll('.bill').forEach((bill, i) => {
    const print = bill.querySelector(':scope>.print'), stock = document.createElement('div'), paper = document.createElement('i');
    stock.className = 'stock'; stock.setAttribute('aria-hidden', 'true'); stock.append(paper); bill.insertBefore(stock, print);
    const { tear, cor } = opts(bill);
    watch(print, () => {
      const W = print.offsetWidth, H = print.offsetHeight, small = innerWidth < 821 ? .62 : 1;
      const s = sheet(W, H, tear.map(v => v < 3 ? v : v * small), Object.fromEntries(Object.entries(cor).map(([k, v]) => [k, v * small])), i + 3);
      if (bill.id === 'dates') { peel ||= makePeel(bill, print, paper); peel.set(W, H, s); }
      else { paper.style.clipPath = css(s.out); print.style.clipPath = css(s.inn); }
    });
  });
  document.querySelectorAll('.scrap').forEach((el, i) => {
    const paper = document.createElement('i'); el.prepend(paper);
    const s = sheet(el.offsetWidth, el.offsetHeight, [22, 22, 22, 22], opts(el).cor, i + 71);
    paper.style.clipPath = css(s.out); el.querySelector('b').style.clipPath = css(s.inn);
  });
  document.querySelectorAll('.strip-in').forEach(el => watch(el, () => { el.style.clipPath = css(sheet(el.offsetWidth, el.offsetHeight, [0, 0, 7, 0], {}, 5).out); }));

  /* ---- Peel: fold the sheet along the line halfway between the corner and where you've dragged it ---- */
  function makePeel(bill, print, paper) {
    const old = bill.querySelector('.old'), btn = bill.querySelector('.peelbtn'), flap = document.createElement('div'), back = document.createElement('i');
    flap.className = 'flap'; flap.setAttribute('aria-hidden', 'true'); flap.append(back); print.after(flap);
    const grab = document.createElement('div'); grab.className = 'grab'; grab.setAttribute('aria-hidden', 'true'); flap.after(grab);
    let W, H, S, pos, open = false, raf = 0;
    const cut = (poly, M, n, keep) => { // Sutherland-Hodgman against one line
      const r = [], d = p => ((p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]) * keep;
      poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = d(p), b = d(q); if (a <= 0) r.push(p); if ((a < 0) !== (b < 0)) { const t = a / (a - b); r.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
      return r;
    };
    const shutAt = () => { const k = innerWidth < 821 ? 74 : 108; return [W - k, H - k * .86]; };
    const openAt = () => { const band = old.querySelector('.old-in').offsetHeight + (innerWidth < 821 ? 128 : 142), dy = 2 * (band + .1 * W); return [W - .1 * dy, H - dy]; };
    function draw([x, y]) {
      pos = [x, y];
      let n = [W - x, H - y]; const L = Math.hypot(...n) || 1; n = [n[0] / L, n[1] / L];
      const M = [(W + x) / 2, (H + y) / 2];
      paper.style.clipPath = css(cut(S.out, M, n, 1)); print.style.clipPath = css(cut(S.inn, M, n, 1));
      back.style.clipPath = css(cut(S.out, M, n, -1).map(p => { const d = 2 * ((p[0] - M[0]) * n[0] + (p[1] - M[1]) * n[1]); return [p[0] - d * n[0], p[1] - d * n[1]]; }));
      const g = [-n[0], -n[1]], len = Math.abs(W * g[0]) + Math.abs(H * g[1]), at = (M[0] - W / 2) * g[0] + (M[1] - H / 2) * g[1] + len / 2, w = Math.min(120, L / 2);
      back.style.background = `url(assets/tex/crumple.webp) 50% 100%/900px,linear-gradient(${Math.atan2(g[0], -g[1])}rad,#8f979c ${at}px,#cfd4d6 ${at + w * .12}px,#fbfcfb ${at + w * .34}px,#dfe3e3 ${at + w * .7}px,#e9ebea ${at + w}px),#e9ebea`;
    }
    function go(to) { cancelAnimationFrame(raf); if (still) return draw(to); const from = pos, t0 = performance.now(), T = 620;
      const tick = t => { const k = Math.min(1, (t - t0) / T), e = 1 - Math.pow(1 - k, 3); draw([from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e]); if (k < 1) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
    function set(v) { open = v; btn.setAttribute('aria-expanded', v); btn.textContent = v ? 'Stick it back down' : 'Peel back for past events'; old.inert = !v; grab.hidden = v; go(v ? openAt() : shutAt()); }
    btn.addEventListener('click', () => set(!open));
    let drag = null;
    [back, grab].forEach(el => {
    el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, p: pos.slice(), moved: 0 }; el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved = Math.max(drag.moved, Math.hypot(dx, dy)); draw([Math.min(W - 24, drag.p[0] + dx), Math.min(H - 24, drag.p[1] + dy)]); });
    el.addEventListener('pointerup', () => drop()); el.addEventListener('pointercancel', () => drop());
    });
    const drop = () => { if (!drag) return; const m = drag.moved; drag = null; m < 6 ? set(!open) : set(H - pos[1] > (H - openAt()[1]) * (open ? .8 : .28)); };
    old.inert = true;
    return { set(w, h, s) { W = w; H = h; S = s; draw(open ? openAt() : shutAt()); } };
  }

  /* ---- Menu, forms ---- */
  const strip = document.querySelector('.strip'), menu = document.querySelector('.menu');
  const toggle = v => { strip.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); menu.textContent = v ? 'Close' : 'Menu'; };
  menu?.addEventListener('click', () => toggle(!strip.classList.contains('open')));
  strip?.addEventListener('click', e => e.target.closest('nav a') && toggle(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && strip?.classList.contains('open')) { toggle(false); menu.focus(); } });
  document.querySelectorAll('form').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); f.querySelector('.said').textContent = f.dataset.said;
    const t = f.closest('.bill').querySelector('.blank'); t && t.classList.add('fall');
  }));
  document.querySelectorAll('[data-topic]').forEach(a => a.addEventListener('click', () => { const s = document.getElementById('topic'); if (s) s.value = a.dataset.topic; }));
})();
