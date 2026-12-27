/* Changing board.
   Everything decorative is drawn here, from the real layout, into one tall SVG behind the text.
   Text is ordinary HTML and never moves. Each seam has a draw(p) that takes scroll progress 0 to 1;
   with reduced motion every seam is drawn once, half-way through, and a piece rests on each stretch. */
(() => {
const NS = 'http://www.w3.org/2000/svg';
const page = document.getElementById('page');
if (!page) return;
document.documentElement.classList.add('js');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = { ink:'#2A0B30', plum:'#4B1650', lilac:'#EBC6E3', sky:'#79C8F0', skyL:'#C4E8FA', grass:'#57AE47', grassD:'#2F7F3B',
  grassL:'#A5D977', mari:'#FBB512', mariL:'#FFE08A', orange:'#EE8A0A', cherry:'#D71440', cherryD:'#A50D33', white:'#fff', line:'#B9DDEE', pencil:'#75717c' };

/* helpers */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const S = t => (t = clamp(t), t * t * (3 - 2 * t));
const rnd = (a, b = 0, c = 0) => { let n = 2166136261; for (const v of [a + 71, b + 113, c + 29]) { n = Math.imul(n ^ v, 16777619); n = Math.imul(n ^ (n >>> 15), 2246822507); n ^= n >>> 13; } n = Math.imul(n, 3266489909); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const f = n => Math.round(n * 10) / 10;
const poly = p => 'M' + p.map(q => f(q[0]) + ' ' + f(q[1])).join('L') + 'Z';
const line = p => 'M' + p.map(q => f(q[0]) + ' ' + f(q[1])).join('L');
const el = (tag, at, par) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; };
const rel = n => { const a = n.getBoundingClientRect(), b = page.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, r: a.right - b.left, b: a.bottom - b.top }; };
/* 0 inside a rectangle, rising to 1 a little way outside it: keeps loose bits off the words */
const clear = (r, x, y, pad) => { const dx = Math.max(r.x - x, 0, x - r.r), dy = Math.max(r.y - y, 0, y - r.b); return S((Math.hypot(dx, dy) - pad * .55) / (pad * .35)); };
const textBox = n => { const q = document.createRange(); q.selectNodeContents(n); const a = q.getBoundingClientRect(), b = page.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, r: a.right - b.left, b: a.bottom - b.top }; };

/* polyline with rounded corners, returned as an SVG path, a dense point list and the corner arcs */
function rounded(pts, rad) {
  let d = 'M' + f(pts[0][0]) + ' ' + f(pts[0][1]); const out = [pts[0]], arcs = [], K = .5523;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], c = pts[i], b = pts[i + 1], la = Math.hypot(a[0] - c[0], a[1] - c[1]), lb = Math.hypot(b[0] - c[0], b[1] - c[1]);
    if (la < 1 || lb < 1) continue;
    const q = Math.min(rad, la * (i === 1 ? .95 : .5), lb * (i === pts.length - 2 ? .95 : .5));
    const p1 = [c[0] + (a[0] - c[0]) / la * q, c[1] + (a[1] - c[1]) / la * q], p2 = [c[0] + (b[0] - c[0]) / lb * q, c[1] + (b[1] - c[1]) / lb * q];
    const c1 = [lerp(p1[0], c[0], K), lerp(p1[1], c[1], K)], c2 = [lerp(p2[0], c[0], K), lerp(p2[1], c[1], K)];
    const arc = `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(p2[0])} ${f(p2[1])}`;
    d += `L${f(p1[0])} ${f(p1[1])}` + arc; arcs.push(`M${f(p1[0])} ${f(p1[1])}` + arc);
    for (let k = 0; k <= 12; k++) { const t = k / 12, m = 1 - t; out.push([0, 1].map(j => m * m * m * p1[j] + 3 * m * m * t * c1[j] + 3 * m * t * t * c2[j] + t * t * t * p2[j])); }
  }
  const e = pts[pts.length - 1]; out.push(e); d += `L${f(e[0])} ${f(e[1])}`;
  return { d, pts: out, arcs };
}

let W, u, cols, mob, svg, seams, segs, forms, bounds;
const seam = (id, draw, box) => seams.push({ y: box.y, h: box.h, draw, last: -1 });

/* ---------- the big build ---------- */
function build() {
  W = page.clientWidth; mob = W < 1000; cols = mob ? 4 : 8; u = W / cols; seams = []; segs = [];
  const host = $('#board'); host.textContent = '';
  setMono(); snapRooms();
  svg = el('svg', { width: W }, null); host.appendChild(svg);
  const g = parseFloat(getComputedStyle($('.room') || page).backgroundSize) || 24;
  const s = {}; $$('.st').forEach(n => s[n.dataset.stretch] = rel(n));
  const m = [1, 2, 3, 4, 5, 6].map(i => ({ ...rel($('.seam' + i)), rule: textBox($(`.seam${i} .rule`)) }));
  $('#places').style.background = C.sky;

  const rw = mob ? W * .14 : Math.max(118, W * .0915);
  const xS = mob ? W * .956 - rw / 2 : W * .82;

  const N1 = chequer(s.about);
  const road0 = seamOne(m[0], N1, rw, xS);
  const roadEnd = track(s.night, rw, xS, road0);
  const hex = seamTwo(m[1], s.places, m[2], rw, roadEnd);
  terrain(hex);
  seamThree(m[2], hex, s.photos);
  const tileOut = tiles(s.photos, m[2]);
  seamFour(m[3], tileOut);
  const pathCards = cards(s.dates, m[3], tileOut);
  seamFive(m[4], g);
  const lane = dungeon(s.contact, g, m[4], pathCards);
  seamSix(m[5], g, lane, s.yours);

  // where the piece changes what it is
  bounds = m.map(b => [b.y + b.h * .38, b.y + b.h * .58]);
  const stay = still.matches;
  document.documentElement.classList.toggle('rm', stay);
  if (stay) resting(s);
  curY = null; tick(true);
}

/* ---------- 1. chequer ---------- */
function chequer(b) {
  const n = Math.round(b.h / u); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < cols; c++) if ((r + c) % 2) d += `M${f(c * u)} ${f(b.y + r * u)}h${f(u)}v${f(u)}h${f(-u)}z`;
  el('path', { d, fill: C.plum }, svg);
  // a few squares that already have other ideas
  const at = mob ? [['hex', 3, 6.9], ['road', 2, 7], ['card', 4, 5]] : [['card', 6, 1], ['hex', 8, 2], ['road', 6, 3], ['room', 8, 4], ['die', 7, 1]];
  for (const [k, c, r] of (mob ? [['road', 2, 8], ['hex', 3, 8]] : at)) {
    const G = el('g', { transform: `translate(${f((c - 1) * u)} ${f(b.y + (r - 1) * u)}) scale(${f(u) / 100})` }, svg);
    if (k === 'hex') { el('path', { d: 'M50 8 87 29V71L50 92 13 71V29z', fill: C.grass }, G); el('path', { d: 'M50 26 64 48H56L68 66H54V76H46V66H32L44 48H36z', fill: C.ink }, G); }
    if (k === 'card') { const K = el('g', { transform: 'rotate(-9 50 50)' }, G); el('rect', { x: 21, y: 9, width: 58, height: 82, rx: 7, fill: C.cherry }, K); el('path', { d: 'M50 24 68 50 50 76 32 50z', fill: C.white }, K); el('circle', { cx: 50, cy: 50, r: 7, fill: C.cherry }, K); }
    if (k === 'road') { el('path', { d: 'M0 0H100V100H0z', fill: C.mari }, G); el('path', { d: 'M0 34A66 66 0 0 1 66 100H34A34 34 0 0 0 0 66z', fill: C.ink }, G); el('path', { d: 'M100 0V34A34 34 0 0 1 66 0z', fill: C.grass }, G); }
    if (k === 'die') { el('path', { d: 'M50 10 86 30V70L50 90 14 70V30z', fill: C.sky }, G); el('path', { d: 'M50 50 86 30V70L50 90z', fill: C.white }, G); el('path', { d: 'M50 50 14 30V70L50 90z', fill: C.skyL }, G);
      for (const [x, y] of [[50, 30], [32, 54], [26, 66], [38, 42].map(v => v)]) el('circle', { cx: x, cy: y, r: 4.6, fill: C.ink }, G); el('circle', { cx: 68, cy: 60, r: 5.4, fill: C.cherry }, G); }
    if (k === 'room') { el('path', { d: 'M12 12H88V88H12z', fill: C.white }, G); el('path', { d: 'M27 12V88M42 12V88M58 12V88M73 12V88M12 27H88M12 42H88M12 58H88M12 73H88', stroke: C.sky, 'stroke-width': 1.4 }, G); el('path', { d: 'M42 12H12V88H88V58M88 42V12H58M42 88V58H58V42', fill: 'none', stroke: C.ink, 'stroke-width': 5 }, G); }
  }
  const at2 = (c, r) => [(c - .5) * u, b.y + (r - .5) * u];
  const stops = mob ? [[4, 4], [4, 5], [4, 6], [4, 7], [4, 8], [3, 8], [2, 8], [1, 8], [1, 9], [1, 10], [1, 11], [1, 12], [2, 12], [3, 12], [4, 12], [4, 13], [4, 14], [4, 15], [4, 16], [3, 16], [2, 16], [1, 16], [1, 17], [1, 18], [1, 19], [2, 19], [3, 19], [4, 19], [4, 20], [4, 21], [4, 22], [4, 23]]
    : [[7, 3], [7, 4], [7, 5], [6, 5], [5, 5], [5, 6], [5, 7], [5, 8], [5, 9]];
  const pts = stops.map(q => at2(...q));
  segs.push({ y0: pts[0][1], y1: b.y + n * u - u * .5, pts, hop: 1 });
  return n;
}

/* ---------- seam 1: the squares come loose; the middle ones queue up into a start line ---------- */
function seamOne(b, N1, rw, xS) {
  const nC = cols / 2, L = (cols - nC) / 2, H = b.h, y0 = b.y;
  const cx = y => lerp(W / 2, xS, S((y - y0 - .1 * H) / (.8 * H)));
  const sz = y => lerp(u, rw / nC, S((y - y0) / (.6 * H)));
  const at = (off, y) => { const e = 2, dx = (cx(y + e) - cx(y - e)) / (2 * e), l = Math.hypot(1, dx); return [cx(y) + off / l, y - off * dx / l]; };
  const under = el('g', {}, svg), G = el('g', {}, svg), ys = [y0]; let y = y0;
  while (y < y0 + H * .86) { y += sz(y + sz(y) / 2); ys.push(y); }
  const yR = ys[ys.length - 1]; let dP = '', dL = '';
  for (let r = 0; r < ys.length - 1; r++) for (let c = 0; c < nC; c++) {
    const a = ys[r], z = ys[r + 1], o = (c - nC / 2);
    const q = poly([at(o * sz(a), a), at((o + 1) * sz(a), a), at((o + 1) * sz(z), z), at(o * sz(z), z)]);
    ((c + L + r + N1) % 2) ? dP += q : dL += q;
  }
  el('path', { d: dL, fill: C.lilac }, G); el('path', { d: dP, fill: C.plum }, G);
  const loose = [], nr = Math.round(H / u) + 1, title = textBox($('.t-head h2'));
  for (let r = 0; r < nr; r++) for (let c = 0; c < cols; c++) if (c < L || c >= cols - L) {
    if (r > 1 && rnd(r, c, 5) < (r - 1) * .16) continue;
    loose.push({ r, c, side: c < L ? -1 : 1, p: el('path', { fill: (c + r + N1) % 2 ? C.plum : (r > 1 && rnd(c, r, 8) < .3 ? C.white : C.lilac) }, under) });
  }
  seam('1', p => {
    for (const q of loose) {
      const { r, c, side } = q, k = clamp(r / 3.4 + (p - .45) * 1.1 - .12 + rnd(r, c) * .12 * r, 0, 1.6), t = r === 0 ? k * .35 : k;
      const X = (c + .5) * u + side * t * u * (.1 + rnd(c, r, 1) * .5), Y = y0 + (r + .5) * u + t * u * (rnd(c, r, 2) - .1) * .8;
      const sc = (1 - .5 * clamp(t) * (.35 + rnd(c, r, 3))) * clear(b.rule, X, Y, u * .75) * clear(title, X, Y, u * .75), a = t * (rnd(c, r, 4) - .5) * 2.4, h = u / 2 * sc;
      const co = Math.cos(a) * h, si = Math.sin(a) * h;
      q.p.setAttribute('d', sc < .16 ? '' : poly([[X - co + si, Y - si - co], [X + co + si, Y + si - co], [X + co - si, Y + si + co], [X - co - si, Y - si + co]]));
    }
  }, b);
  const pts = []; for (let i = 0; i <= 30; i++) { const yy = lerp(y0, yR, i / 30); pts.push([cx(yy), yy]); }
  const from = segs[segs.length - 1].pts.at(-1);
  segs.push({ y0: segs[0].y1, y1: yR, pts: [from, ...pts.slice(3)] });
  return [xS, yR];
}

/* ---------- 2. track ---------- */
function track(b, rw, xS, start) {
  const li = $$('.laps li').map(rel), pit = rel($('.pit')), ol = rel($('.laps'));
  const inset = (mob ? W * .044 : W * .05) + rw / 2, xL = inset, xR = W - inset, ys = [(ol.y + li[0].y) / 2 + (mob ? 6 : 10)];
  li.forEach((q, i) => ys.push((q.b + (li[i + 1] ? li[i + 1].y : pit.y)) / 2));
  const way = [start, [xS, ys[0]]]; let left = true;
  for (let i = 0; i < li.length; i++) { const x = left ? xL : xR; way.push([x, ys[i]], [x, ys[i + 1]]); left = !left; }
  const xE = mob ? xR : W * .85, n = li.length % 2 ? 1 : 0;
  if (n) way.push([xE, ys.at(-1)]);
  way.push([xE, b.y + b.h]);
  const R = rounded(way, mob ? W * .2 : Math.min(190, W * .115)), G = el('g', { fill: 'none' }, svg), k = mob ? 7 : 13, st = mob ? 40 : 78;
  const arcs = R.arcs.join('');
  // tyre stacks on the outside of the bends
  const tyre = (x, y, r) => { el('circle', { cx: f(x), cy: f(y), r, fill: C.ink }, G); el('circle', { cx: f(x), cy: f(y), r: r * .42, fill: C.sky }, G); };
  const tr = mob ? 7 : 15;
  for (let i = 0; i < li.length; i++) { const L = i % 2 === 0, x = L ? xL - rw / 2 + tr * .6 : xR + rw / 2 - tr * .6, sg = L ? 1 : -1;
    for (const [e, v] of [[ys[i] - rw / 2, 1], [ys[i + 1] + rw / 2, -1]]) for (const [a, c] of [[0, 0], [2.1, 0], [0, 2.1], [4.2, 0]]) if (!mob || a + c < 3) tyre(x + sg * a * tr, e + v * (tr + c * tr) - v * tr * .4, tr); }
  el('path', { d: arcs, stroke: C.white, 'stroke-width': rw + k * 2 }, G);
  el('path', { d: arcs, stroke: C.cherry, 'stroke-width': rw + k * 2, 'stroke-dasharray': `${k * 1.7} ${k * 1.7}` }, G);
  el('path', { d: R.d, stroke: C.plum, 'stroke-width': rw }, G);
  let len = 0; for (let i = 1; i < R.pts.length; i++) len += Math.hypot(R.pts[i][0] - R.pts[i - 1][0], R.pts[i][1] - R.pts[i - 1][1]);
  const tot = Math.floor(len / st), tint = [C.grass, C.mari, C.lilac, C.cherry];
  for (let i = 3; i < tot; i += 4 + Math.floor(rnd(i, 3) * 4)) el('path', { d: R.d, stroke: tint[Math.floor(rnd(i, 9) * 4)], 'stroke-width': rw, 'stroke-dasharray': `${st} 1e6`, 'stroke-dashoffset': -i * st }, G);
  el('path', { d: R.d, stroke: C.skyL, 'stroke-width': rw, 'stroke-dasharray': `3 ${st - 3}` }, G);
  el('path', { d: R.d, stroke: C.skyL, 'stroke-width': 3, 'stroke-dasharray': `${st * .3} ${st * .2}` }, G);
  li.forEach((q, i) => { const x = i % 2 ? xR : xL, y = (ys[i] + ys[i + 1]) / 2, r = rw * .4;
    el('circle', { cx: f(x), cy: f(y), r: f(r), fill: C.white }, G);
    const t = el('text', { x: f(x), y: f(y + r * .5), fill: C.ink, 'text-anchor': 'middle', 'font-size': f(r * 1.45), style: 'font-weight:900;font-stretch:62%;font-family:Anybody' }, G); t.textContent = i + 1; });
  segs.push({ y0: start[1], y1: b.y + b.h, pts: R.pts, car: 1 });
  return [xE, b.y + b.h];
}

/* ---------- seam 2: lanes widen, slip half a space sideways, and their edges buckle into hexes ---------- */
const land = (x, y) => { const v = Math.sin(x * 1.7 + 1.1) + Math.sin(y * .9 + x * .6) + Math.sin(y * 1.9 - x) * .6 + (rnd(Math.round(x * 7), Math.round(y * 7)) - .5) * .9; return v > 1.25 ? 'D' : v > .1 ? 'G' : v > -1.15 ? 'L' : v > -1.75 ? 'M' : 'W'; };
const landC = { D: C.grassD, G: C.grass, L: C.grassL, M: C.mari, W: null };
function seamTwo(b, sec, after, rw, from) {
  const H = b.h, y0 = b.y, SS = u, T = y => (y - y0) / H;
  const size = y => lerp(rw / 2, SS, S(T(y) * 1.45)), cx = y => lerp(from[0], W / 2, S(T(y) * 1.25)), hx = y => S((T(y) - .3) / .34);
  const rows = []; let y = y0, r = 0, last = after.y + after.h;
  while (y < last) { const p = size(y) * lerp(1, .866, hx(y)); rows.push({ r, a: y, z: y + p, y: y + p / 2, p, sh: (r % 2) * .5 * S((T(y) - .08) / .2) }); y += p; r++; }
  const vert = (X, yb, dir) => { const pr = size(yb) * .866, yy = yb + dir * hx(yb) * pr / 6; return [cx(yy) + X * size(yy), yy]; };
  const cell = (q, c) => { const X = c + .5 + q.sh; return [vert(X, q.a, -1), vert(X + .5, q.a, 1), vert(X + .5, q.z, -1), vert(X, q.z, 1), vert(X - .5, q.z, -1), vert(X - .5, q.a, 1)]; };
  const mid = (q, c) => [cx(q.y) + (c + .5 + q.sh) * size(q.y), q.y];
  const G = el('g', {}, svg), list = [], n = Math.ceil(cols / 2) + 5;
  for (const q of rows) { if (q.a > b.y + H - 2) break;
    for (let c = -n; c < n; c++) { const [mx, my] = mid(q, c); if (mx < -SS || mx > W + SS) continue; const t = T(q.y), k = land(mx / SS, my / SS);
      const early = t * 1.7 - rnd(q.r, c, 6) * .55 < .28, fill = early ? (rnd(c, q.r, 2) < .2 ? C.mari : C.plum) : landC[k]; if (!fill) continue;
      list.push({ q, c, mx, my, v: cell(q, c), t, p: el('path', { fill }, G) }); } }
  seam('2', p => { for (const o of list) {
      const half = lerp(rw / 2, W * .72, S(o.t * 1.5 + (p - .5) * .5 * clamp(o.t * 3 - .15))), s = size(o.q.y);
      const live = S((half + (o.t > .02 ? rnd(o.c, o.q.r, 4) * s * 1.3 : 0) - Math.abs(o.mx - cx(o.my))) / (s * .7) + .15) * clear(b.rule, o.mx, o.my, s * .95) * .968;
      o.p.setAttribute('d', live < .4 ? '' : poly(o.v.map(w => [o.mx + (w[0] - o.mx) * live, o.my + (w[1] - o.my) * live]))); } }, b);
  // the piece rides the middle of the fan
  const pts = [from]; for (let i = 1; i <= 24; i++) { const yy = y0 + H * i / 24; pts.push([cx(yy), yy]); }
  segs.push({ y0, y1: y0 + H, pts, car: .5 });
  return { rows, cell, mid, n, SS, y0: y0 + H, sec };
}

/* ---------- 3. hexes ---------- */
function terrain(h) {
  const brk = h.brk = h.rows.findIndex(q => q.a > h.sec.y + h.sec.h + h.SS * .1), G = el('g', {}, svg), d = {};
  let trees = '', hills = '', waves = ''; const s = h.SS;
  h.rows.forEach((q, i) => { if (q.a < h.y0 - 2 || i >= brk) return;
    for (let c = -h.n; c < h.n; c++) { const [x, y] = h.mid(q, c); if (x < -s || x > W + s) continue; const k = land(x / s, y / s), a = f(s * .11);
      if (k !== 'W') d[k] = (d[k] || '') + poly(h.cell(q, c).map(w => [x + (w[0] - x) * .968, y + (w[1] - y) * .968]));
      else waves += `M${f(x - a * 2)} ${f(y)}q${a / 2} ${-a} ${a} 0t${a} 0 ${a} 0 ${a} 0`;
      if (k === 'D') for (const [dx, dy] of [[-.2, .08], [.16, .14], [.02, -.12]]) trees += `M${f(x + dx * s)} ${f(y + dy * s - s * .15)}l${f(s * .1)} ${f(s * .24)}h${f(-s * .2)}z`;
      if (k === 'M') hills += `M${f(x - s * .22)} ${f(y + s * .1)}a${f(s * .13)} ${f(s * .13)} 0 0 1 ${f(s * .26)} 0zM${f(x)} ${f(y + s * .1)}a${f(s * .1)} ${f(s * .1)} 0 0 1 ${f(s * .2)} 0z`; } });
  for (const k in d) el('path', { d: d[k], fill: landC[k] }, G);
  el('path', { d: trees, fill: C.ink }, G); el('path', { d: hills, fill: C.orange }, G); el('path', { d: waves, fill: 'none', stroke: C.white, 'stroke-width': mob ? 2 : 3.5 }, G);
  const y1 = h.rows[brk].y; let pts;
  if (mob) { pts = [[W / 2, h.y0]]; $$('.hx').map(rel).forEach((q, i) => { const x = i % 2 ? W * .068 : W * .932; pts.push([x, q.y + q.h * .16], [x, q.b - q.h * .1]); }); pts.push([W / 2, y1]); segs.push({ y0: h.y0, y1, pts: rounded(pts, 40).pts }); }
  else { pts = [[W / 2, h.y0]]; h.rows.forEach((q, i) => { if (q.y > h.y0 + 10 && i < brk && Math.abs(q.sh - .5) < .01) pts.push([W / 2, q.y]); }); pts.push([W / 2, y1]); segs.push({ y0: h.y0, y1, pts, hop: 1 }); }
}

/* ---------- seam 3: each hex splits into three rhombuses, and each rhombus stands up straight into a square tile ---------- */
function seamThree(b, h, next) {
  const s = h.SS, a = s / Math.sqrt(3), q = s / 2, y1 = b.y + b.h, rows = h.rows.slice(h.brk), n0 = rows[0], K = Math.ceil((y1 - n0.y) / (.866 * s) - .25);
  const G = el('g', {}, svg), top = n0.a; let z = `M${-s} ${f(top + s)}`;
  for (let c = -h.n; c < h.n; c++) { const v = h.cell(n0, c); z += `L${f(v[5][0])} ${f(v[5][1])}L${f(v[0][0])} ${f(v[0][1])}`; }
  el('path', { d: z + `L${W + s * 2} ${f(top)}V${f(y1 + 1)}H${-s}Z`, fill: C.mari }, G);
  const face = [C.grassL, C.grassD, C.grass], tile = [C.mariL, C.white, C.orange, C.mariL, C.plum, C.white, C.grass, C.cherry], alt = { [C.mariL]: C.orange, [C.white]: C.cherry, [C.orange]: C.plum, [C.plum]: C.sky, [C.grass]: C.mariL, [C.cherry]: C.white, [C.grassL]: C.grass, [C.grassD]: C.grass };
  const deg = Math.PI / 180, list = [];
  // unit edge directions before and after
  const E = [[[-150, -90], [-30, 0]], [[-30, 0], [90, 90]], [[90, 90], [210, 180]]], M0 = [[0, -.5], [Math.sqrt(3) / 4, .25], [-Math.sqrt(3) / 4, .25]];
  for (let k = 0; k < K; k++) { const row = h.rows[h.brk + k], yN = n0.y + k * .866 * s; const sh = ((h.brk + k) % 2) * .5;
    for (let c = -h.n; c < h.n; c++) { const x = W / 2 + (c + .5 + sh) * s; if (x < -s || x > W + s) continue;
      for (let i = 0; i < 3; i++) list.push({ k, i, x, y: yN, id: rnd(c, k, i), fx: i === 0 ? x - q / 2 : x + (i === 1 ? q / 2 : -q / 2), fy: y1 - (K - 1 - k) * 2 * q - (i === 0 ? q * 1.5 : q / 2), tile: tile[Math.floor(rnd(c, k, i + 10) * 8)], turn: Math.floor(rnd(c, i, k + 3) * 4), p: el('path', {}, G), m: rnd(k, c, i + 20) < .62 ? el('path', {}, G) : null }); } }
  seam('3', p => { for (const o of list) {
      const t = S((o.k - .35 + o.id * .8) / (K - 2) + (p - .5) * .75), side = lerp(a, q, t) * lerp(.965, .94, t);
      const gap = Math.sin(t * Math.PI) * a * .16, cx = lerp(o.x + M0[o.i][0] * (a + gap), o.fx, t), cy = lerp(o.y + M0[o.i][1] * (a + gap), o.fy, t);
      const ks = clear(b.rule, cx, cy, q * 1.15), wob = Math.sin(t * Math.PI) * (o.id - .5) * 50;
      if (ks < .6) { o.p.setAttribute('d', ''); o.m && o.m.setAttribute('d', ''); continue; }
      const [e1, e2] = E[o.i].map(e => { const r = (lerp(e[0], e[1], t) + wob) * deg; return [Math.cos(r) * side * ks, Math.sin(r) * side * ks]; });
      const P = (i, j) => [cx + e1[0] * (i - .5) + e2[0] * (j - .5), cy + e1[1] * (i - .5) + e2[1] * (j - .5)];
      const fill = t > .5 ? o.tile : face[o.i]; o.p.setAttribute('d', poly([P(0, 0), P(1, 0), P(1, 1), P(0, 1)])); if (o.p.f !== fill) o.p.setAttribute('fill', o.p.f = fill);
      if (o.m) { const show = S((t - .35) / .3), pt = []; if (show < .05) { o.m.setAttribute('d', ''); continue; }
        const flip = (i, j) => o.turn === 0 ? P(i, j) : o.turn === 1 ? P(1 - i, j) : o.turn === 2 ? P(1 - i, 1 - j) : P(i, 1 - j);
        pt.push(flip(0, 0)); for (let w = 0; w <= 7; w++) { const g = w / 7 * Math.PI / 2; pt.push(flip(Math.cos(g) * .68 * show, Math.sin(g) * .68 * show)); }
        o.m.setAttribute('d', poly(pt)); const f2 = alt[fill]; if (o.m.f !== f2) o.m.setAttribute('fill', o.m.f = f2); } } }, b);
}

/* ---------- 4. tiles ---------- */
function tiles(b, before) {
  const at = (c, r) => [(c - .5) * u, b.y + (r - .5) * u];
  const run = mob ? [[1, 4], [4, 4], [4, 9], [1, 9], [1, 14], [4, 14], [4, 19], [1, 19], [1, 24], [4, 24], [4, 30]] : [[5, 1], [5, 3], [4, 3], [4, 6], [5, 6], [5, 10]];
  const road = []; for (let i = 0; i < run.length - 1; i++) { let [c, r] = run[i]; const [C2, R2] = run[i + 1]; while (c !== C2 || r !== R2) { road.push([c, r]); c += Math.sign(C2 - c); r += Math.sign(R2 - r); } } road.push(run.at(-1));
  const isRoad = new Set(road.map(String)), taken = new Set(), G = el('g', {}, svg), nR = Math.round(b.h / u);
  $$('#photos .tl').map(rel).forEach(q => { for (let r = Math.round((q.y - b.y) / u); r < Math.round((q.b - b.y) / u); r++) for (let c = Math.round(q.x / u); c < Math.round(q.r / u); c++) taken.add(`${c + 1},${r + 1}`); });
  const e = 3, bg = [C.mariL, C.orange, C.white, C.mariL], ac = [C.orange, C.plum, C.grass, C.cherry];
  for (let r = 1; r <= nR; r++) for (let c = 1; c <= cols; c++) { const key = `${c},${r}`; if (taken.has(key)) continue;
    const x = (c - 1) * u, y = b.y + (r - 1) * u, rd = isRoad.has(key), T = el('g', { transform: `translate(${f(x + e)} ${f(y + e)}) scale(${(u - 2 * e) / 100})` }, G), k = Math.floor(rnd(c, r, 2) * 4);
    el('path', { d: 'M0 0H100V100H0z', fill: rd ? C.mariL : bg[k] }, T);
    if (rd) { const t = Math.floor(rnd(c, r, 5) * 4), q = ['M0 0H26A26 26 0 0 1 0 26z', 'M100 0V26A26 26 0 0 1 74 0z', 'M100 100H74A26 26 0 0 1 100 74z', 'M0 100V74A26 26 0 0 1 26 100z']; el('path', { d: q[t], fill: C.grass }, T); el('path', { d: q[(t + 2) % 4], fill: rnd(r, c) < .5 ? C.sky : C.orange }, T); }
    else { const v = Math.floor(rnd(c, r, 7) * 3), A = ac[k];
      if (v === 0) el('path', { d: 'M0 0H100A100 100 0 0 1 0 100zM100 100H62A38 38 0 0 1 100 62z', fill: A }, T);
      if (v === 1) { el('path', { d: 'M0 50A50 50 0 0 1 100 50zM0 100A50 50 0 0 1 100 100z', fill: A }, T); }
      if (v === 2) { el('path', { d: 'M20 82V46L50 20 80 46V82z', fill: A }, T); el('path', { d: 'M42 82V58H58V82z', fill: bg[k] }, T); } } }
  const pts = run.map(q => at(...q)); pts[0] = [pts[0][0], b.y + (mob ? 3 * u : 0)]; pts.splice(1, 0, at(...run[0])); pts.at(-1)[1] = b.y + b.h;
  const R = rounded(pts, u * .5), w = u * .34;
  el('path', { d: R.d, fill: 'none', stroke: C.plum, 'stroke-width': f(w) }, G);
  el('path', { d: R.d, fill: 'none', stroke: C.mari, 'stroke-width': mob ? 2 : 3.5, 'stroke-dasharray': `${f(u * .09)} ${f(u * .07)}` }, G);
  // cut lines between the road tiles
  let cut = ''; for (const [c, r] of road) cut += `M${f((c - 1) * u)} ${f(b.y + (r - 1) * u)}h${f(u)}v${f(u)}h${f(-u)}z`;
  el('path', { d: cut, fill: 'none', stroke: C.mari, 'stroke-width': mob ? 3 : 5 }, G);
  const prev = segs.at(-1); // fill the seam above
  segs.push({ y0: prev.y1, y1: pts[0][1], pts: rounded([prev.pts.at(-1), ...(mob ? [[W / 2, before.y + before.h * .3], [W * .93, before.y + before.h * .46], [W * .93, b.y + u]] : [[W / 2, before.y + before.h * .45], [pts[0][0], before.y + before.h * .62]]), pts[0]], u).pts, sway: 1 });
  segs.push({ y0: pts[0][1], y1: b.y + b.h, pts: R.pts, sway: 1 });
  return pts.at(-1);
}

/* ---------- seam 4: tiles stretch, round their corners, turn over, and are picked up as a hand ---------- */
const cardBack = (G, w, h, max) => { el('path', { class: 'pat', d: (() => { let d = ''; const q = w / 6; for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const x = -w / 2 + w * .5 + (i - 1.5) * q * 1.12, y = -h / 2 + w * .27 + j * q * 1.12; if (y + h / 2 > max) continue; d += `M${f(x)} ${f(y - q * .4)}L${f(x + q * .4)} ${f(y)}L${f(x)} ${f(y + q * .4)}L${f(x - q * .4)} ${f(y)}Z`; } return d; })(), fill: C.cherryD }, G); };
function seamFour(b, out) {
  const y1 = b.y + b.h, G = el('g', {}, svg), nR = Math.max(3, Math.round(b.h / u) - 1), list = [];
  const tint = [C.mariL, C.white, C.orange, C.mariL];
  for (let r = 0; r < nR; r++) for (let c = 0; c < cols; c++) {
    const q = el('g', {}, G), rc = el('rect', {}, q), on = r === 0 && Math.abs((c + .5) * u - out[0]) < 2, k = on ? 0 : Math.floor(rnd(c, r, 31) * 4), mark = el('path', { d: ['M-50-50H18A68 68 0 0 1-50 18z', 'M-50 0A50 50 0 0 1 50 0z', 'M0-32 26 0 0 32-26 0z', 'M50 50V-18A68 68 0 0 0-18 50z'][k] }, q); if (on) mark.setAttribute('d', 'M-17-50H17V6A17 17 0 0 1-17 6z');
    list.push({ r, c, q, rc, mark, a: tint[k], b: on ? C.plum : [C.orange, C.plum, C.cherry, C.grass][k] }); }
  const Rf = W * 1.02, cwF = u * 1.42, chF = cwF * 1.42, tipY = y1 - u * 1.62, py = tipY + Rf, fan = [];
  // cherry behind the hand, so the fan becomes the next stretch
  const th = Math.asin(Math.min(.98, W * .56 / Rf)), arc = Rf - u * .28;
  const back = el('path', { d: `M${f(W / 2 - Math.sin(th) * arc)} ${f(py - Math.cos(th) * arc)}A${f(arc)} ${f(arc)} 0 0 1 ${f(W / 2 + Math.sin(th) * arc)} ${f(py - Math.cos(th) * arc)}V${f(y1 + 1)}H${f(W / 2 - Math.sin(th) * arc)}Z`, fill: C.cherry }, svg);
  const F = el('g', {}, svg), nF = cols + (mob ? 3 : 3), rr = cwF * .09;
  for (let i = 0; i < nF; i++) { const q = el('g', {}, F), drop = Rf * (1 - Math.cos((i - (nF - 1) / 2) * (mob ? 13.2 : 7.2) * Math.PI / 180)), leg = Math.max(u * .3, Math.min(chF * (.5 + rnd(i, 4) * .25), u * 1.5 - drop)); el('rect', { x: f(-cwF / 2), y: 0, width: f(cwF), height: f(chF * .82), rx: f(rr), fill: C.cherry }, q); const inn = el('g', { transform: `translate(0 ${f(chF / 2)})` }, q); cardBack(inn, cwF, chF, u * 1.45 - drop);
    el('path', { d: `M${f(-cwF / 2)} ${f(leg)}V${f(rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(-cwF / 2 + rr)} 0H${f(cwF / 2 - rr)}A${f(rr)} ${f(rr)} 0 0 1 ${f(cwF / 2)} ${f(rr)}V${f(leg * .8)}`, fill: 'none', stroke: C.white, 'stroke-width': mob ? 3 : 5, 'stroke-linecap': 'round' }, q); fan.push({ q, i }); }
  seam('4', p => {
    for (const o of list) { const t = S((o.r - .3 + rnd(o.c, o.r, 3) * .7) / (nR - 1.6) + (p - .5) * .6), X = (o.c + .5) * u + (rnd(o.r, o.c, 4) - .5) * u * .34 * t, Y = b.y + (o.r + .5) * u + t * (rnd(o.c, o.r, 6) - .35) * u * .5;
      const w = u * lerp(.967, .74, t), h = u * lerp(.967, 1.05, t), a = ((o.c - (cols - 1) / 2) / cols * 34 + (rnd(o.c, o.r, 5) - .5) * 26) * t, k = clear(b.rule, X, Y, u * .8) < .7 ? 0 : 1, turn = Math.abs(Math.cos(clamp((t - .4) / .5) * Math.PI)), over = t > .65;
      o.q.setAttribute('transform', `translate(${f(X)} ${f(Y)}) rotate(${f(a)}) scale(${f(k * Math.max(.05, turn) * 100) / 100} ${f(k * 100) / 100})`);
      o.q.style.display = k < .05 ? 'none' : '';
      o.rc.setAttribute('x', f(-w / 2)); o.rc.setAttribute('y', f(-h / 2)); o.rc.setAttribute('width', f(w)); o.rc.setAttribute('height', f(h)); o.rc.setAttribute('rx', f(u * .1 * t));
      o.rc.setAttribute('fill', over ? C.cherry : o.a); o.rc.setAttribute('stroke', over ? C.white : 'none'); o.rc.setAttribute('stroke-width', mob ? 3 : 5);
      o.mark.setAttribute('fill', over ? C.white : o.b); o.mark.setAttribute('transform', over ? `scale(${f(w / 220 * 100) / 100})` : `scale(${f(w) / 100})`); if (o.over !== over) { o.over = over; o.mark.setAttribute('d', over ? 'M0-46 32 0 0 46-32 0z' : o.mark.dataset.d || (o.mark.dataset.d = o.mark.getAttribute('d'))); } }
    const sp = lerp(.80, 1.02, S(p * 1.5));
    for (const { q, i } of fan) { const a = (i - (nF - 1) / 2) * (mob ? 13.200 : 7.200) * sp * (mob ? 1 : 1), rad = a * Math.PI / 180, lift = i === Math.round(nF * .66) ? u * .3 * S(p * 2 - .3) : 0;
      q.setAttribute('transform', `translate(${f(W / 2 + Math.sin(rad) * (Rf + lift))} ${f(py - Math.cos(rad) * (Rf + lift))}) rotate(${f(a)})`); } }, b);
}

/* ---------- 5. cards ---------- */
function cards(b, before, from) {
  const hd = rel($('.c-head')), hand = rel($('.hand')), big = rel($('.card.big')), ds = rel($('.discard'));
  const pts = mob ? [from, [W * .9, before.y + before.h * .8], [W * .9, big.y + 30], [W * .5, big.b + 13], [W * .5, hand.b], [W * .92, hand.b + 20], [W * .92, b.y + b.h]]
    : [from, [W * .86, before.y + before.h * .75], [W * .86, hd.b + W * .01], [W * .425, hd.b + W * .02], [W * .425, big.b - 60], [W * .955, hand.b + W * .02], [W * .955, b.y + b.h]];
  segs.push({ y0: from[1], y1: b.y + b.h, pts: rounded(pts, u * .6).pts });
  return pts.at(-1);
}

/* ---------- seam 5: loose cards square up edge to edge and turn out to be a floor plan ---------- */
function seamFive(b, g) {
  const nG = Math.round(W / g), cg = nG < 24 ? 3 : nG < 40 ? 5 : 6, hg = Math.round(cg * 1.34), cw = cg * g, ch = hg * g, nx = Math.ceil(W / cw - .02), ny = Math.ceil(b.h / ch), y1 = b.y + b.h;
  const df = el('defs', {}, svg), pt = el('pattern', { id: 'gp', width: g, height: g, patternUnits: 'userSpaceOnUse', x: 0, y: 0 }, df); el('path', { d: `M0 0H${g}M0 0V${g}`, stroke: C.line, 'stroke-width': 2, fill: 'none' }, pt);
  const cp = el('clipPath', { id: 'c5' }, df); el('rect', { x: 0, y: b.y, width: W, height: b.h + .5 }, cp);
  const G = el('g', { 'clip-path': 'url(#c5)' }, svg), list = [];
  for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) { const fr = (ny - 1 - r), live = [1, 1, .92, .7, .45, .3, .2][Math.min(6, fr)]; if (rnd(r, c, 41) > live) continue;
    const q = el('g', {}, G), rc = el('rect', { x: -.6, y: -.6, width: f(cw + 1.6), height: f(ch + 1.6), fill: C.white }, q), gr = el('rect', { width: f(cw), height: f(ch), fill: 'url(#gp)' }, q);
    const k = Math.floor(rnd(c, r, 43) * 5), a = g, wall = [`M0 0V${a}M0 ${a * 2.4}V${ch}`, `M0 0H${a}M${a * 2.4} 0H${cw}`, `M0 0V${ch}`, `M0 ${ch}V0H${cw * .5}`, ''][k];
    if (r) el('path', { d: wall, stroke: C.ink, 'stroke-width': mob ? 4 : 6, fill: 'none', 'stroke-linecap': 'square' }, q);
    const s = rnd(r, c, 44); let sy = '';
    if (s < .14) for (let i = 0; i < 5; i++) sy += `M${g * (1 + i * .4)} ${g}V${g * 2.4}`; else if (s < .3) sy = `M${cw / 2 - g * .4} ${ch / 2}a${g * .4} ${g * .4} 0 1 0 ${g * .8} 0a${g * .4} ${g * .4} 0 1 0 ${-g * .8} 0`;
    if (sy) el('path', { d: sy, stroke: C.ink, 'stroke-width': mob ? 2.5 : 4, fill: 'none' }, q);
    list.push({ r, c, q, rc, gr }); }
  seam('5', p => { for (const o of list) { const t = S((o.r + .35 + rnd(o.c, o.r, 45) * .5) / (ny - 1.5) + (p - .5) * .55), m = 1 - t, X = (o.c + .5) * cw + (rnd(o.c, o.r, 46) - .5) * cw * .9 * m, Y = Math.max(b.y + ch * .72 * Math.min(1, m * 4), y1 - (ny - o.r - .5) * ch + (rnd(o.r, o.c, 47) - .5) * ch * .7 * m), k = (clear(b.rule, X, Y, ch * .8) < .7 ? 0 : 1) * lerp(.86, 1, t);
      o.q.setAttribute('transform', `translate(${f(X)} ${f(Y)}) rotate(${f((rnd(o.r, o.c, 48) - .5) * 76 * m)}) scale(${Math.round(k * 1000) / 1000}) translate(${f(-cw / 2)} ${f(-ch / 2)})`); o.q.style.display = k < .05 ? 'none' : ''; o.rc.setAttribute('rx', f(cw * .1 * m)); } }, b);
}

/* ---------- 6. dungeon plan ---------- */
function snapRooms() { const rs = $$('.room'); rs.forEach(r => r.style.minHeight = ''); if (!rs.length) return; const g = parseFloat(getComputedStyle(rs[0]).backgroundSize) || 24; rs.map(r => r.getBoundingClientRect().height).forEach((h, i) => rs[i].style.minHeight = Math.ceil(h / g - .02) * g + 'px'); }
function dungeon(b, g, before, from) {
  const y0 = b.y, nx = Math.round(W / g), ny = Math.round(b.h / g), floor = new Set(), add = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) floor.add(i + ',' + j); };
  const rooms = $$('.room').map(n => { const q = rel(n); return { x: Math.round(q.x / g), y: Math.round((q.y - y0) / g), w: Math.round(q.w / g), h: Math.round(q.h / g) }; });
  rooms.forEach(q => add(q.x, q.y, q.w, q.h));
  const G = el('g', {}, svg), doors = [], pts = [from]; let lane;
  el('rect', { x: 0, y: f(y0), width: W, height: f(b.h), fill: C.white }, G);
  const gd = el('g', { transform: `translate(0 ${f(y0)})` }, G); el('rect', { width: W, height: f(b.h), fill: 'url(#gp)' }, gd);
  if (mob) { let px = nx - 6; rooms.forEach((q, i) => { const top = i ? rooms[i - 1].y + rooms[i - 1].h : 0; px = i % 2 ? 3 : nx - 5; if (q.y > top) { add(px, top, 2, q.y - top); if (i) doors.push([px, top + 1, 2, 0]); } pts.push([(px + 1) * g, y0 + top * g], [(px + 1) * g, y0 + q.y * g]); }); const e = rooms.at(-1), t = e.y + e.h; lane = Math.floor(nx / 2) - 1; add(lane, t, 2, ny - t); pts.push([(lane + 1) * g, y0 + t * g], [(lane + 1) * g, b.y + b.h]); }
  else { lane = Math.round(nx / 2) - 1; add(lane, 0, 2, ny); pts.push([(lane + 1) * g, y0], [(lane + 1) * g, b.y + b.h]);
    rooms.forEach(q => { const y = q.y + 3; if (q.x < lane) { add(q.x + q.w, y, lane - q.x - q.w, 2); doors.push([q.x + q.w + 1, y, 0, 2]); } else { add(lane + 2, y, q.x - lane - 2, 2); doors.push([q.x - 1, y, 0, 2]); } }); }
  if (!mob || lane) { const lx = mob ? nx - 5 : lane; el('path', { d: `M0 0H${lx * g}M${(lx + 2) * g} 0H${W}`, stroke: C.ink, 'stroke-width': mob ? 5 : 7 }, el('g', { id: 'topwall' }, gd)); }
  const F = (i, j) => floor.has(i + ',' + j) || j < 0 || j >= ny;
  let wall = '', hatch = '', dots = '';
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (F(i, j)) { if (!F(i, j - 1)) wall += `M${i * g} ${j * g}h${g}`; if (!F(i, j + 1)) wall += `M${i * g} ${(j + 1) * g}h${g}`; if (!F(i - 1, j)) wall += `M${i * g} ${j * g}v${g}`; if (!F(i + 1, j)) wall += `M${(i + 1) * g} ${j * g}v${g}`; }
    else { let near = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (F(i + a, j + c)) near = 1; if (!near && rnd(i, j, 51) < .3) for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (F(i + a, j + c)) near = 1;
      if (near) for (let k = 0; k < 2; k++) { const an = rnd(i, j, 52 + k) * Math.PI, cx = (i + .28 + k * .46) * g, cy = (j + .3 + rnd(i, j, 60 + k) * .4) * g, l = g * .42, dx = Math.cos(an), dy = Math.sin(an); for (let n = -1; n <= 1; n++) { const ox = -dy * n * g * .2, oy = dx * n * g * .2, L = l * (.75 + rnd(i * 3 + n, j, k) * .5); hatch += `M${f(cx + ox - dx * L)} ${f(cy + oy - dy * L)}L${f(cx + ox + dx * L)} ${f(cy + oy + dy * L)}`; } } } }
  el('path', { d: hatch, stroke: C.ink, 'stroke-width': mob ? 1.3 : 1.7, 'stroke-linecap': 'round', opacity: .7 }, gd);
  // white out hatching that strayed over the floor, put the grid back, then the walls
  let fl = ''; floor.forEach(k => { const [i, j] = k.split(','); fl += `M${i * g} ${j * g}h${g}v${g}h${-g}z`; });
  el('path', { d: fl, fill: C.white, stroke: C.white, 'stroke-width': 1 }, gd); el('path', { d: fl, fill: 'url(#gp)' }, gd);
  el('path', { d: wall, stroke: C.ink, 'stroke-width': mob ? 7 : 9, 'stroke-linecap': 'square' }, gd);
  gd.appendChild($('#topwall'));
  for (const [x, y, w, h] of doors) w ? el('rect', { x: (x + .25) * g, y: (y + .15) * g, width: g * 1.5, height: g * .55, fill: C.mari, stroke: C.ink, 'stroke-width': 3 }, gd) : el('rect', { x: (x + .2) * g, y: (y + .25) * g, width: g * .55, height: g * 1.5, fill: C.cherry, stroke: C.ink, 'stroke-width': 3 }, gd);
  segs.push({ y0: b.y - before.h, y1: b.y + b.h, pts: rounded(pts, g * 1.5).pts, step: 1 });
  return (lane + 1) * g;
}

/* ---------- seam 6 and 7: the ruling stops, the ink stops, and someone has left a pencil ---------- */
const wob = (x1, y1, x2, y2, k) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 34)), p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([lerp(x1, x2, t) + (rnd(i, k, 1) - .5) * 3.2, lerp(y1, y2, t) + (rnd(i, k, 2) - .5) * 3.2]); } return line(p); };
function seamSix(b, g, lx, sec) {
  const G = el('g', {}, svg), H = b.h, y0 = b.y, nx = Math.round(W / g), ny = Math.floor(H / g); const vs = [], hs = [];
  for (let i = 0; i <= nx; i++) vs.push([i * g, .06 + rnd(i, 71) * .74, el('path', { stroke: C.line, 'stroke-width': 1.2 }, G)]);
  for (let j = 1; j < ny * .8; j++) { const t = j / (ny * .8); hs.push([j * g, rnd(j, 72) * .3 * t + t * t * .3, 1 - rnd(j, 73) * .3 * t - t * t * .35, el('path', { stroke: C.line, 'stroke-width': 1.2 }, G)]); }
  const ink = { stroke: C.ink, 'stroke-width': mob ? 4 : 5, 'stroke-linecap': 'round', fill: 'none' }, pen = { stroke: C.pencil, 'stroke-width': mob ? 1.8 : 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' };
  el('path', { d: `M${lx - g} ${y0}v${g * 1.4}M${lx + g} ${y0}v${g * .7}`, ...ink }, G);
  const sk = rel($('[data-sketch]')), A = [lx, y0], q = mob ? .19 * W : .068 * W;
  const way = mob ? [A, [lx, y0 + H * .2], [W * .2, y0 + H * .42], [W * .2, y0 + H * .8], [W * .5, y0 + H + 10], [W * .5, sk.y - 40], [W * .5, sk.y + sk.h * .12], [W * .5, sk.y + sk.h * .2], [W * .78, sk.y + sk.h * .34], [W * .74, sk.y + sk.h * .62], [W * .3, sk.y + sk.h * .66]]
    : [A, [lx, y0 + H * .3], [W * .68, y0 + H * .62], [W * .86, y0 + H * .84], [W * .87, sk.y + sk.h * .14], [W * .68, sk.y + sk.h * .3], [W * .60, sk.y + sk.h * .48], [W * .74, sk.y + sk.h * .66]];
  const P = rounded(way, mob ? 60 : 130).pts, cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = d => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const t = clamp((d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); return [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t), Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0])]; };
  // spaces pencilled along the route, each a little less finished than the last
  let d = '', dash = ''; const tot = cum.at(-1), n = Math.floor((tot - g * 2) / q); const txt = $('.b-text') && mob ? rel($('.b-text')) : null;
  for (let i = 0; i < n; i++) { const e = i / n * (mob ? .74 : 1), cor = (dd, s) => { const [x, y, a] = at(dd); return [x - Math.sin(a) * s * q * .5, y + Math.cos(a) * s * q * .5]; }, a = g * 1.6 + i * q, c = [cor(a, -1), cor(a + q, -1), cor(a + q, 1), cor(a, 1)];
    const mx = at(a + q / 2); if (txt && mx[1] > txt.y - q * .3 && mx[1] < txt.b + q * .5) continue;
    if (clear(b.rule, mx[0], mx[1], q * .9) < .5) continue;
    [[0, 1], [3, 2], [0, 3]].forEach(([s, t], k) => { const cut = e > .55 ? 1 - (e - .5) * (.8 + rnd(i, k, 5)) : 1; if (e > .72 && rnd(i, k, 77) < (e - .6) * 1.7) return; const s1 = c[s], t1 = c[t], end = [lerp(s1[0], t1[0], cut), lerp(s1[1], t1[1], cut)]; d += wob(...s1, ...end, i * 5 + k); if (e < .5) d += wob(s1[0] + 1.5, s1[1] - 1, end[0] - 1, end[1] + 2, i * 7 + k); });
    if (i % 4 === 2 && e < .8) d += wob(c[0][0], c[0][1], c[2][0], c[2][1], i + 90) + wob(c[1][0], c[1][1], c[3][0], c[3][1], i + 91); }
  el('path', { d: `M${lx - g} ${y0 + g * 1.4}` + '', ...pen }, G); el('path', { d, ...pen }, G);
  const last = mob ? [W * .34, sk.y + sk.h * .95] : at(g * 1.6 + n * q + q * .4), L = (mob ? .5 : .24) * W, ang = mob ? -7 : 24;
  const pc = el('g', { transform: `translate(${f(last[0])} ${f(last[1])}) rotate(${ang}) scale(${f(L / 3.6) / 100})` }, G);
  el('path', { d: 'M14 26 60 4V48z', transform: 'translate(-14 -26)', fill: '#F3D3A0' }, pc); el('path', { d: 'M0 0 14-6.700V6.700z', fill: C.ink }, pc); el('path', { d: 'M46-22H290V-7H50z', fill: C.mari }, pc); el('path', { d: 'M50-7H290V8H50z', fill: '#FFCB4D' }, pc); el('path', { d: 'M50 8H290V22H46z', fill: C.orange }, pc); el('path', { d: 'M290-22H318V22H290z', fill: C.line }, pc); el('path', { d: 'M297-22V22M304-22V22M311-22V22', stroke: C.ink, 'stroke-width': 2 }, pc); el('path', { d: 'M318-22H338A12 12 0 0 1 350-10V10A12 12 0 0 1 338 22H318z', fill: C.cherry }, pc);
  seam('6', p => { const k = lerp(.55, 1.12, S(p * 1.4)); for (const [x, e, n] of vs) n.setAttribute('d', `M${f(x)} ${f(y0)}V${f(y0 + H * Math.min(.92, e * k))}`); for (const [y, a, z, n] of hs) n.setAttribute('d', `M${f(W * a * (2 - k))} ${f(y0 + y)}H${f(W * (1 - (1 - z) * (2 - k)))}`); }, b);
  const cutAt = tot - q * (mob ? .8 : 2.2), pp = P.filter((_, i) => cum[i] < cutAt); pp.push(at(cutAt).slice(0, 2));
  segs.push({ y0, y1: pp.at(-1)[1], pts: pp, step: 1 });
}

/* ---------- one letter per square ---------- */
const widths = {};
function setMono() {
  const hs = $$('.mono'); if (!hs.length) return;
  hs.forEach(h => { if (h.dataset.t) return; const t = h.dataset.t = h.textContent.trim(); h.textContent = ''; const v = document.createElement('span'); v.className = 'vh'; v.textContent = t; h.appendChild(v); const a = document.createElement('span'); a.setAttribute('aria-hidden', 'true');
    t.split(' ').forEach((w, i, all) => { const ws = document.createElement('span'); ws.className = 'wd'; for (const c of w + (i < all.length - 1 ? ' ' : '')) { const s = document.createElement('span'); s.className = 'c'; s.textContent = c; ws.appendChild(s); } a.appendChild(ws); }); h.appendChild(a); });
  const pr = document.createElement('span'); pr.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:850 100px Anybody'; document.body.appendChild(pr);
  const w = (c, st) => { pr.style.fontStretch = st + '%'; pr.textContent = c; return pr.getBoundingClientRect().width; };
  $$('.mono .c').forEach(s => { const c = s.textContent; if (c === ' ') return; if (!widths[c]) { const pts = [50, 75, 100, 125, 150].map(k => [k, w(c, k)]), goal = 78; let r = 150; if (pts[0][1] >= goal) r = 50; else for (let i = 1; i < 5; i++) if (pts[i][1] >= goal) { r = lerp(pts[i - 1][0], pts[i][0], (goal - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1])); break; } widths[c] = Math.round(r); } s.style.fontStretch = widths[c] + '%'; });
  pr.remove();
}

/* ---------- the piece ---------- */
const FORMS = window.PIECES;
const N = 72;
FORMS.forEach(o => { const p = el('path', { d: o.d }); const L = p.getTotalLength(); o.p = Array.from({ length: N }, (_, i) => { const q = p.getPointAtLength(L * i / N); return [q.x, q.y]; }); o.rgb = [1, 3, 5].map(i => parseInt((o.c.length === 4 ? '#' + o.c.slice(1).replace(/./g, '$&$&') : o.c).slice(i, i + 2), 16)); });
const detail = (o, par) => { const g = el('g', {}, par); for (const [d, fill, st] of o.x) el('path', { d, fill, ...(st ? { stroke: st, 'stroke-width': 3 } : {}) }, g); return g; };
const size = () => clamp(W * .068, mob ? 60 : 84, mob ? 78 : 128);
const pieceBox = $('#piece'), psvg = el('svg', { viewBox: '0 0 100 100' }, pieceBox), shadow = el('ellipse', { cx: 50, cy: 96, rx: 40, ry: 7, fill: C.ink, opacity: .28 }, psvg), rim = el('g', {}, psvg), body = el('path', { stroke: C.ink, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, rim), details = FORMS.map(o => detail(o, rim));
let curY = null, raf = 0, shape = -1;

function prep(sg) { if (sg.cum) return; // travel cost counts sideways moves for less, so the piece stays on screen
  let e = 0; sg.cum = [0]; const k = sg.car ? .3 : .3; for (let i = 1; i < sg.pts.length; i++) { e += Math.abs(sg.pts[i][1] - sg.pts[i - 1][1]) + k * Math.abs(sg.pts[i][0] - sg.pts[i - 1][0]); sg.cum.push(e || 1e-3); } }
function locate(Y) {
  let sg = segs[0]; for (const q of segs) if (Y >= q.y0) sg = q; prep(sg);
  const E = clamp((Y - sg.y0) / (sg.y1 - sg.y0)) * sg.cum.at(-1); let i = 1; while (i < sg.pts.length - 1 && sg.cum[i] < E) i++;
  let t = clamp((E - sg.cum[i - 1]) / (sg.cum[i] - sg.cum[i - 1] || 1)), hop = 0; if (sg.hop) { t = S((t - .22) / .56); hop = Math.sin(Math.PI * t); }
  const a = sg.pts[i - 1], b = sg.pts[i]; return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), hop, sg, dx: b[0] - a[0], ang: Math.atan2(b[1] - a[1], b[0] - a[0]), E };
}
let dir = 1, ang = Math.PI / 2;
function drawPiece(Y) {
  const q = locate(Y), z = size(); let i = 0, m = 0; bounds.forEach(([a, b], k) => { if (Y >= b) i = k + 1; else if (Y > a) { i = k; m = (Y - a) / (b - a); } });
  const o = FORMS[i], n = FORMS[i + 1], key = m ? i + m : i;
  if (key !== shape) { shape = key; if (m) { const t = S(m); body.setAttribute('d', poly(o.p.map((a, k) => [lerp(a[0], n.p[k][0], t), lerp(a[1], n.p[k][1], t)]))); body.setAttribute('fill', `rgb(${o.rgb.map((v, k) => Math.round(lerp(v, n.rgb[k], t)))})`); } else { body.setAttribute('d', o.d); body.setAttribute('fill', o.c); }
    details.forEach((g, k) => { const s = k === i ? clamp(1 - m * 6) : k === i + 1 ? clamp((m - .84) / .16) : 0; g.style.display = s ? '' : 'none'; g.setAttribute('transform', s < 1 ? `translate(50 50) scale(${s}) translate(-50 -50)` : ''); }); }
  // steering: only the car turns to face the way it's going
  let ta = Math.PI / 2; const car = (i === 1 ? 1 - m : i === 0 ? m : 0); if (car > 0) ta = q.ang; let da = ta - ang; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; ang += da * .3;
  let r = 0; if (car > 0) { let v = ang - Math.PI / 2; while (v > Math.PI) v -= 2 * Math.PI; while (v < -Math.PI) v += 2 * Math.PI; r = v * 57.3 * car; }
  if (i === 3 && !m) { r = Math.sin(q.E / 17) * 6; if (Math.abs(q.dx) > 2) dir = q.dx < 0 ? 1 : -1; }
  if (i === 4) r = -8 + Math.sin(Y / 160) * 10 * (1 - m);
  if ((i === 5 || i === 6) && q.sg.step) r = Math.sin(q.E / 20) * 4;
  const flip = i === 3 ? dir : 1, flat = i === 1 && !m, low = flat || i === 4 ? .5 : .82;
  shadow.setAttribute('opacity', flat || i === 4 ? 0 : .28); shadow.setAttribute('rx', f(38 - q.hop * 12));
  rim.setAttribute('transform', `translate(0 ${f(-q.hop * 26)}) rotate(${f(r)} 50 50) translate(50 0) scale(${flip} 1) translate(-50 0)`);
  pieceBox.style.width = z + 'px'; pieceBox.style.transform = `translate3d(${f(q.x - z / 2)}px,${f(q.y - z * low)}px,0)`;
}

/* reduced motion: a piece at rest on each stretch */
function resting(s) {
  const z = size(), ids = ['about', 'night', 'places', 'photos', 'dates', 'contact', 'yours'], G = el('g', {}, svg);
  ids.forEach((id, i) => { const Y = i === 0 ? segs[0].y0 : i === 6 ? segs.at(-1).y1 : s[id].y + Math.min(s[id].h * .3, i === 4 ? W * .3 : 9e9), q = locate(Y), o = FORMS[i], r = i === 1 ? q.ang * 57.3 - 90 : 0; const g = el('g', { transform: `translate(${f(q.x - z / 2)} ${f(q.y - z * (i === 1 || i === 4 ? .5 : .82))}) scale(${z / 100}) rotate(${f(r)} 50 50)` }, G); if (i !== 1 && i !== 4) el('ellipse', { cx: 50, cy: 96, rx: 38, ry: 7, fill: C.ink, opacity: .28 }, g); el('path', { d: o.d, fill: o.c, stroke: C.ink, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g); detail(o, g); });
}

/* ---------- scroll: read only, never steered ---------- */
const links = $$('#jump a');
function tick(force) {
  raf = 0; const top = -page.getBoundingClientRect().top, vh = innerHeight;
  if (still.matches) { if (force === true) seams.forEach(s => s.draw(.55)); }
  else {
    for (const s of seams) { const p = clamp((top + vh - s.y) / (s.h + vh)), on = s.y < top + vh * 1.3 && s.y + s.h > top - vh * .3; if ((on || s.last < 0 || (force === true)) && Math.abs(p - s.last) > .0008) { s.draw(p); s.last = p; } }
    const want = Math.max(segs[0].y0, top + vh * (mob ? .56 : .6)); if (curY === null || Math.abs(want - curY) > vh * 1.6) curY = want; else curY += (want - curY) * .2;
    drawPiece(curY); if (Math.abs(want - curY) > .4) raf = requestAnimationFrame(tick);
  }
  let now = links[0]; links.forEach(a => { const n = $(a.getAttribute('href')); if (n && rel(n).y - top < vh * .5) now = a; });
  links.forEach(a => a === now ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
let rs, lastW = 0; const again = () => { clearTimeout(rs); rs = setTimeout(() => { build(); }, 120); };
new ResizeObserver(() => { const k = page.clientWidth + ':' + Math.round(page.scrollHeight / 4); if (k !== lastW) { const first = !lastW; lastW = k; if (!first) again(); } }).observe(page);
still.addEventListener('change', build);
build(); document.fonts && document.fonts.ready.then(() => { for (const k in widths) delete widths[k]; build(); lastW = page.clientWidth + ':' + Math.round(page.scrollHeight / 4); });

/* jump menu on the narrow board */
const btn = $('.m-open'), menu = $('#jump'), shut = () => { menu.classList.remove('on'); btn.setAttribute('aria-expanded', 'false'); };
btn.addEventListener('click', () => { const on = menu.classList.toggle('on'); btn.setAttribute('aria-expanded', on); });
menu.addEventListener('click', shut); addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('on')) { shut(); btn.focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.marker')) shut(); });

/* blank card: draw on it, mouse or pen only so touch still scrolls */
const cv = $('#doodle');
if (cv && matchMedia('(pointer:fine) and (min-width:1000px)').matches) {
  const x = cv.getContext('2d'), fit = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight; }; fit(); addEventListener('resize', fit); $('.draw').hidden = false; cv.style.cursor = 'crosshair'; let a = null;
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; a = [e.offsetX, e.offsetY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!a) return; const b = [e.offsetX, e.offsetY]; x.strokeStyle = 'rgba(74,70,82,.8)'; x.lineCap = 'round'; x.lineWidth = 1.7 + Math.random() * 1.2; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); a = b; });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, () => a = null)); $('#rub').addEventListener('click', () => x.clearRect(0, 0, cv.width, cv.height));
}
})();
