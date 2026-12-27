/* The type system.
   Each .fit line is a row of letters that always fills its box exactly. Weight runs from
   heavy to light along the row; the width axis takes up the slack. When one letter grows
   (under the pointer, or as the page scrolls) its neighbours have to budge up. */
(() => {
  const CAP = 0.716;                     // cap height of the face, in em
  const WD = [25, 45, 70, 100, 151];     // sample points on the width axis
  const WG = [80, 250, 450, 700, 1000];  // sample points on the weight axis
  const FAMILY = "'STA Flex'";
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const table = {};
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function measure(chars) {
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;visibility:hidden;top:0;left:0;width:0;height:0;overflow:hidden;font:100px/1 ${FAMILY};white-space:pre;font-kerning:none`;
    const jobs = [];
    for (const c of chars) for (const g of WG) for (const d of WD) {
      const s = document.createElement('span');
      s.style.cssText = `position:absolute;font-variation-settings:'wdth' ${d},'wght' ${g}`;
      s.textContent = c; box.append(s); jobs.push([c, s]);
    }
    document.body.append(box);
    for (const [c, s] of jobs) (table[c] ||= []).push(s.getBoundingClientRect().width / 100);
    box.remove();
  }
  const seg = (arr, v) => { let i = 0; while (i < arr.length - 2 && v > arr[i + 1]) i++; return [i, clamp((v - arr[i]) / (arr[i + 1] - arr[i]), 0, 1)]; };
  function adv(c, wd, wg) {
    const t = table[c], n = WD.length, [i, a] = seg(WD, wd), [j, b] = seg(WG, wg);
    const at = (y, x) => t[y * n + x];
    return (at(j, i) * (1 - a) + at(j, i + 1) * a) * (1 - b) + (at(j + 1, i) * (1 - a) + at(j + 1, i + 1) * a) * b;
  }
  const widthFor = (c, target, wg) => { let lo = 25, hi = 151; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; adv(c, m, wg) < target ? lo = m : hi = m; } return (lo + hi) / 2; };
  // side bearing to trim off each end, so letters sit flush with the grid; lighter letters carry more
  const bearing = (c, w) => (/[BDEFHIKLMNPRU]/.test(c) ? .03 + .03 * (1 - w / 1000) : /[CGOQS02-9]/.test(c) ? .018 + .025 * (1 - w / 1000) : .008);

  const rows = [];
  class Row {
    constructor(el) {
      this.el = el;
      this.text = el.textContent.trim();
      this.from = +(el.dataset.from || 1000); this.to = +(el.dataset.to || 90);
      this.turn = el.dataset.turn || '';            // e.g. "3:90" turns the fourth letter
      this.live = !el.hasAttribute('data-still');
      this.turns = Object.fromEntries(this.turn.split(',').filter(Boolean).map(s => s.split(':').map(Number)));
      el.textContent = '';
      this.L = [...this.text].map((c, i) => {
        const l = document.createElement('span'), g = document.createElement('i'), b = document.createElement('b');
        l.className = 'l'; b.textContent = c; g.append(b); l.append(g); el.append(l);
        if (this.turns[i]) g.style.rotate = this.turns[i] + 'deg';
        return { c, l, g, b, w: null, m: 1, x: 0 };
      });
      this.pointer = null; this.shift = 0; this.visible = true;
      el.classList.add('ready');
      this.size(); this.settle(true);
    }
    size() {
      const { el, L } = this;
      el.style.height = ''; this.W = el.clientWidth; this.H = el.clientHeight;
      // If the letters would have to squash below a comfortable width, lower the row instead.
      const n = L.length, least = L.reduce((t, o, i) => t + (this.turns[i] % 180 ? CAP + .06 : adv(o.c, 34, clamp(this.from + (this.to - this.from) * (n > 1 ? i / (n - 1) : 0) + 60, 80, 1000))), 0);
      this.H = Math.min(this.H, this.W / least * CAP);
      this.apply();
    }
    apply() { this.el.style.height = this.H + 'px'; this.fs = this.H / CAP; this.el.style.fontSize = this.fs + 'px'; }
    target(i) {
      const n = this.L.length, p = n > 1 ? i / (n - 1) : 0;
      const q = clamp(p + this.shift, 0, 1);
      let w = this.from + (this.to - this.from) * q, m = 1;
      if (this.pointer !== null) {
        const d = (this.L[i].x - this.pointer) / Math.max(this.W / n * 1.1, 1), g = Math.exp(-d * d);
        w = w * .55 + g * 900; m = .8 + g * 1.1;
      }
      return [clamp(w, 80, 1000), m];
    }
    settle(jump) {
      let moving = false;
      this.L.forEach((o, i) => {
        const [w, m] = this.target(i);
        if (jump || o.w === null) { o.w = w; o.m = m; }
        else {
          const dw = w - o.w, dm = m - o.m;
          if (Math.abs(dw) > 1.5 || Math.abs(dm) > .004) { o.w += dw * .2; o.m += dm * .2; moving = true; } else { o.w = w; o.m = m; }
        }
      });
      this.draw();
      return moving;
    }
    draw() {
      const { L, fs, H } = this; if (!this.W) return;
      const s = bearing(L[0].c, L[0].w) * (this.turns[0] ? 0 : 1), e = bearing(L.at(-1).c, L.at(-1).w) * (this.turns[L.length - 1] ? 0 : 1);
      const room = this.W / fs + s + e;
      const least = L.reduce((t, o, i) => t + (this.turns[i] % 180 ? CAP + .06 : adv(o.c, 27, o.w)), 0);
      const thin = Math.min(1, room / least);            // no room left at all: lose a little weight
      const wg = o => Math.max(80, o.w * (thin < 1 ? thin ** 2.4 : 1));
      const wdOf = (o, base) => clamp(base * o.m, 25, 151);
      let lo = 10, hi = 260, turned = 0;
      L.forEach((o, i) => { if (this.turns[i] % 180) turned += CAP + .06; });
      for (let k = 0; k < 16; k++) {
        const base = (lo + hi) / 2;
        const sum = turned + L.reduce((t, o, i) => t + (this.turns[i] % 180 ? 0 : adv(o.c, wdOf(o, base), wg(o))), 0);
        sum < room ? lo = base : hi = base;
      }
      const base = (lo + hi) / 2;
      const a = L.map((o, i) => this.turns[i] % 180 ? CAP + .06 : adv(o.c, wdOf(o, base), wg(o)));
      const k = Math.min(1, room / a.reduce((x, y) => x + y, 0));   // residual, close to 1
      let x = -s * fs;
      L.forEach((o, i) => {
        const cell = a[i] * k * fs, t = this.turns[i] % 180;
        const wd = t ? widthFor(o.c, CAP + bearing(o.c, o.w) * 2, wg(o)) : wdOf(o, base);
        o.x = x + cell / 2;
        o.l.style.transform = `translateX(${x.toFixed(2)}px)`;
        o.l.style.width = cell.toFixed(2) + 'px';
        o.b.style.fontVariationSettings = `'wdth' ${wd.toFixed(1)},'wght' ${wg(o).toFixed(0)}`;
        x += cell;
      });
    }
  }

  let raf = 0; const busy = new Set();
  const tick = () => { raf = 0; for (const r of [...busy]) if (!r.settle()) busy.delete(r); if (busy.size) raf = requestAnimationFrame(tick); };
  const wake = r => { busy.add(r); raf ||= requestAnimationFrame(tick); };

  async function start() {
    try { await document.fonts.load(`100px ${FAMILY}`); } catch {}
    const els = [...document.querySelectorAll('.fit')];
    measure(new Set(els.map(e => e.textContent.trim()).join('')));
    for (const el of els) rows.push(new Row(el));
    const byEl = new Map(rows.map(r => [r.el, r]));
    // Two halves of one headline sit side by side on wide screens and share a height.
    const level = () => document.querySelectorAll('.pairline').forEach(p => {
      const pair = [...p.children].map(c => byEl.get(c));
      if (pair[0].el.offsetTop !== pair[1].el.offsetTop) return;
      const h = Math.min(...pair.map(r => r.H));
      pair.forEach(r => { r.H = h; r.apply(); r.settle(true); });
    });
    const boxes = new Map();
    // Twice, because a turned row's length depends on the height of the rows beside it.
    const refit = () => { for (let k = 0; k < 2; k++) rows.forEach(r => { r.size(); r.settle(true); }); level(); };
    refit();
    let queued = 0;
    const ro = new ResizeObserver(es => {
      let changed = false;
      for (const e of es) {
        const key = Math.round(e.contentRect.width) + (e.target === hero ? 'x' + Math.round(e.contentRect.height) : '');
        if (boxes.has(e.target) && boxes.get(e.target) !== key) changed = true;
        boxes.set(e.target, key);
      }
      if (changed) { cancelAnimationFrame(queued); queued = requestAnimationFrame(refit); }
    });
    const hero = document.querySelector('.hero');
    ro.observe(document.body); if (hero) ro.observe(hero);
    document.documentElement.classList.add('type-ready');
    if (still) return;

    const live = rows.filter(r => r.live);

    // Scrolling slides the tipping point between heavy and light along the row.
    const onScroll = () => {
      const h = innerHeight;
      for (const r of live) {
        if (!r.visible) continue;
        const b = r.el.getBoundingClientRect(), p = (b.top + b.height / 2) / h;
        const s = p > .62 ? (p - .62) * .8 : p < .3 ? (p - .3) * .8 : 0;  // at rest mid-screen
        const v = scrollY < 4 ? 0 : clamp(s, -.35, .35);
        if (Math.abs(v - r.shift) > .005) { r.shift = v; wake(r); }
      }
    };
    const io = new IntersectionObserver(es => { es.forEach(e => { byEl.get(e.target).visible = e.isIntersecting; }); onScroll(); });
    live.forEach(r => io.observe(r.el));
    addEventListener('scroll', onScroll, { passive: true });

    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      for (const r of live) {
        r.el.addEventListener('pointermove', e => { r.pointer = e.offsetX; wake(r); });   // local coordinates, so turned rows work too
        r.el.addEventListener('pointerleave', () => { r.pointer = null; wake(r); });
      }
    }
  }
  start();
})();
