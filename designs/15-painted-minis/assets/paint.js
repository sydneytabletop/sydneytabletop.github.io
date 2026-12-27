/* Primer to painted. Every picture is two renders of the same model, one in grey primer and one painted.
   A hidden "coverage" canvas records where the brush has been and the painted render shows through it.
   Scrolling, a pot or a dragged brush all add coverage; nothing on the page depends on it. */
(() => {
  const PARTS = {
    1: { id: "brick", c: "#a9502f", pot: "Brick", t: "The corner shop with its light on.", href: "#on-the-night", link: "How a night works" },
    2: { id: "cream", c: "#e9c98a", pot: "Cream", t: "The walls: somebody’s got to have a room.", href: "#hosting", link: "Host a showcase" },
    3: { id: "iron", c: "#1f6a4c", pot: "Iron green", t: "The lacework, out on the street for all to see.", href: "#showcases", link: "Showcases" },
    4: { id: "jacaranda", c: "#8a5bbf", pot: "Jacaranda", t: "The jacaranda. It took its time as well.", href: "#making", link: "Making a game" },
    5: { id: "sky", c: "#4e9ccb", pot: "Sky", t: "The bus shelter, timetable and all.", href: "#dates", link: "All the dates" },
    6: { id: "ibis", c: "#fffdf6", pot: "Ibis white", t: "The bin chicken, and someone with a shoebox.", href: "#first-visit", link: "Your first visit" },
    7: { id: "ground", c: "#8c9a3c", pot: "Verge", t: "The grass, the road and the way in.", href: "#hello", link: "Say hello" } };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a), canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  // bristly dabs, made once
  const dabs = Array.from({ length: 6 }, () => { const s = 128, c = canvas(s, s), x = c.getContext("2d"); x.translate(64, 64); for (let i = 0; i < 210; i++) { const o = Math.pow(Math.random(), .75) * 48, a = rand(0, 7), len = rand(9, 24) * (1 - o / 90); x.globalAlpha = rand(.35, .95); x.beginPath(); x.ellipse(Math.cos(a) * o * .9, Math.sin(a) * o, len * .62, rand(1.6, 4.4), 0, 0, 7); x.fill(); } return c; });

  // one check per frame, and anything already scrolled past counts, so a fast flick never leaves grey behind
  const watchers = []; let queued = 0; const check = () => { queued = 0; watchers.forEach(f => f()); }; const onScroll = f => { watchers.push(f); f(); };
  for (const t of ["scroll", "resize"]) addEventListener(t, () => { queued ||= requestAnimationFrame(check); }, { passive: true });

  class Model {
    constructor(el) {
      this.el = el; this.base = $("img", el); this.cv = canvas(+el.dataset.w, +el.dataset.h); this.x = this.cv.getContext("2d"); this.cv.setAttribute("aria-hidden", "true"); el.append(this.cv);
      this.cov = canvas(this.cv.width / 2, this.cv.height / 2); this.cx = this.cov.getContext("2d"); this.ready = load(el.dataset.painted).then(i => { this.img = i; }); this.dirty = null; this.p = 0;
    }
    dab(x, y, r, a = 1, mask, ang = rand(-.3, .3)) { // x, y, r in coverage pixels
      const d = dabs[Math.random() * 6 | 0], X = Math.floor(x - r) - 1, Y = Math.floor(y - r) - 1, S = Math.ceil(r * 2) + 2; let src = d;
      const put = (g, ox, oy) => { g.save(); g.globalAlpha = a; g.translate(x - ox, y - oy); g.rotate(ang); g.drawImage(d, -r, -r, r * 2, r * 2); g.restore(); };
      if (mask) { const t = this.tmp ||= canvas(400, 400), g = t.getContext("2d"); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, S, S); put(g, X, Y); g.globalCompositeOperation = "destination-in"; g.drawImage(mask, X, Y, S, S, 0, 0, S, S); this.cx.drawImage(t, 0, 0, S, S, X, Y, S, S); } else put(this.cx, 0, 0);
      const q = this.dirty; this.dirty = q ? [Math.min(q[0], X), Math.min(q[1], Y), Math.max(q[2], X + S), Math.max(q[3], Y + S)] : [X, Y, X + S, Y + S]; this.ask();
    }
    ask() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.draw(); }); }
    draw() { if (!this.img || !this.dirty) return; const [a, b, c, d] = this.dirty.map(v => v * 2), x = this.x; this.dirty = null; x.save(); x.beginPath(); x.rect(a, b, c - a, d - b); x.clip(); x.clearRect(a, b, c - a, d - b); x.drawImage(this.cov, 0, 0, this.cv.width, this.cv.height); x.globalCompositeOperation = "source-in"; x.drawImage(this.img, 0, 0, this.cv.width, this.cv.height); x.restore(); }
    all() { this.dirty = [0, 0, this.cov.width, this.cov.height]; this.ask(); }
    fill(mask) { if (mask) this.cx.drawImage(mask, 0, 0, this.cov.width, this.cov.height); else this.cx.fillRect(0, 0, this.cov.width, this.cov.height); this.all(); }
    clear() { this.cx.clearRect(0, 0, this.cov.width, this.cov.height); this.all(); }
    at(e) { const r = this.cv.getBoundingClientRect(), W = this.cov.width, H = this.cov.height, k = Math.max(r.width / W, r.height / H); return { x: (e.clientX - r.left - (r.width - W * k) / 2) / k, y: (e.clientY - r.top - (r.height - H * k) / 2) / k, k }; }
  }

  // the brush that follows the pointer
  const brush = document.createElement("div"); brush.className = "brush"; brush.innerHTML = '<svg viewBox="0 0 96 96" width="96" height="96" aria-hidden="true"><path class="tip" d="M6 90c2-10 5-17 12-21l9 9c-4 7-11 10-21 12z"/><path d="M18 69l10-10 9 9-10 10z" fill="#6b4a35"/><path d="M28 59l13-13 9 9-13 13z" fill="#c9ccca"/><path d="M31 56l9 9M37 50l9 9" stroke="#8f9492" stroke-width="1.5"/><path d="M41 46C55 28 72 14 90 4c3-1 4 1 3 3C83 25 68 42 50 55z" fill="#26413a"/><path d="M46 44C58 30 72 18 86 9" stroke="#fff" stroke-opacity=".25" stroke-width="2" fill="none"/></svg>'; document.body.append(brush); const tip = $(".tip", brush);
  const drive = (m, { r = 26, partAt, onStroke } = {}) => { // drag to paint, without ever holding the page
    let down = false, last = null; const el = m.el;
    const show = e => { if (e.pointerType !== "mouse") return; const p = m.at(e), part = partAt ? partAt(p) : 1, on = down || part > 0; el.classList.toggle("live", on); brush.classList.toggle("on", on); brush.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; tip.setAttribute("fill", partAt ? (PARTS[part] || PARTS[4]).c : el.dataset.c || PARTS[4].c); };
    const go = e => { const p = m.at(e), rr = Math.max(r, 17 / p.k); if (last) { const d = Math.hypot(p.x - last.x, p.y - last.y), n = Math.ceil(d / (rr * .32)), a = Math.atan2(p.y - last.y, p.x - last.x); for (let i = 1; i <= n; i++) m.dab(last.x + (p.x - last.x) * i / n, last.y + (p.y - last.y) * i / n, rr, .5, null, a); if (d > 1) onStroke?.(p, rr); } else m.dab(p.x, p.y, rr, .6); last = p; };
    el.addEventListener("pointerdown", e => { if (e.button) return; if (e.pointerType === "mouse") e.preventDefault(); down = true; last = null; m.touched = true; try { el.setPointerCapture(e.pointerId); } catch {} go(e); });
    el.addEventListener("pointermove", e => { show(e); if (down) go(e); }); const up = () => { down = false; last = null; }; el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", () => { brush.classList.remove("on"); el.classList.remove("live"); });
  };
  const lids = new Map($$(".lid[data-p]").map(l => [+l.dataset.p, l])); const lidOn = n => lids.get(n)?.classList.add("on");

  // close-ups: painted in long strokes as they scroll up the screen
  $$(".paint[data-painted]:not(#street)").forEach(el => { const m = new Model(el), W = m.cov.width, H = m.cov.height, path = [], r = H * .17, rows = 6;
    for (let j = 0; j <= rows; j++) { const n = 26; for (let i = 0; i <= n; i++) { const u = j % 2 ? 1 - i / n : i / n; path.push([u * (W + r) - r / 2, H * (1 - j / rows) + (u - .5) * -H * .1 + rand(-7, 7)]); } } let k = 0;
    const step = () => { if (m.done) return; const b = el.getBoundingClientRect(), v = innerHeight, t = Math.min(1, Math.max(0, (v * .9 - b.top) / (Math.min(b.height, v) * .62 + v * .18))); const want = Math.floor(t * path.length); for (; k < want; k++) m.dab(...path[k], r, 1, null, k % 2 ? .1 : -.1); if (k >= path.length && !m.done) { m.done = true; m.cx.globalAlpha = 1; m.fill(); lidOn(+el.dataset.part); } };
    m.ready.then(() => { m.all(); if (calm) { m.fill(); lidOn(+el.dataset.part); return; } onScroll(step); }); if (!calm) drive(m, { r: 34 }); });

  // the street
  const el = $("#street"); if (!el) return; const m = new Model(el), map = window.STREET_MAP, gh = map.length, gw = map[0].length, sx = m.cov.width / gw, sy = m.cov.height / gh, cells = {}, seen = {}, masks = {}, say = $("#pot-note"), done = new Set();
  map.forEach((row, y) => { for (let x = 0; x < gw; x++) { const p = +row[x]; if (p) (cells[p] ||= []).push([x, y]); } });
  const partAt = p => +(map[Math.floor(p.y / sy)]?.[Math.floor(p.x / sx)] || 0);
  const finish = n => { if (done.has(n)) return; done.add(n); lidOn(n); if (done.size === 7) m.fill(); };
  const maskOf = n => masks[n] ||= load(`assets/model/mask-${PARTS[n].id}.webp`);
  const strokes = async (n, ms = 1500) => { if (done.has(n)) return; const mask = await maskOf(n); await m.ready; if (calm || !ms) { m.fill(mask); finish(n); return; }
    const r = 30, band = 5, list = cells[n].filter(([x, y]) => y % 3 === 1 && x % 2 === 0).sort((a, b) => { const A = Math.floor(a[1] / band), B = Math.floor(b[1] / band); return A - B || (A % 2 ? b[0] - a[0] : a[0] - b[0]); }); if (!list.length) return finish(n); let i = 0; const t0 = performance.now();
    await new Promise(ok => { const tick = t => { const want = Math.min(list.length, Math.ceil((t - t0) / ms * list.length)); for (; i < want; i++) { const [x, y] = list[i]; m.dab((x + .5) * sx + rand(-4, 4), (y + .5) * sy + rand(-4, 4), r * rand(.85, 1.15), .95, mask); } if (i < list.length) requestAnimationFrame(tick); else ok(); }; requestAnimationFrame(tick); }); m.fill(mask); finish(n); };
  const onStroke = (p, r) => { const x0 = Math.floor((p.x - r * .7) / sx), x1 = Math.floor((p.x + r * .7) / sx), y0 = Math.floor((p.y - r * .7) / sy), y1 = Math.floor((p.y + r * .7) / sy); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const n = +(map[y]?.[x] || 0), k = y * gw + x; if (n && !(seen[n] ||= new Set()).has(k)) { seen[n].add(k); if (seen[n].size > cells[n].length * .72) maskOf(n).then(q => { m.fill(q); finish(n); }); } } };
  if (!calm) drive(m, { r: 24, partAt, onStroke });
  const pots = $$(".pot"); const note = n => { const p = PARTS[n]; say.innerHTML = `<strong>${p.pot}.</strong> ${p.t} <a href="${p.href}">${p.link}</a>`; pots.forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.p === n))); };
  pots.forEach(b => b.addEventListener("click", () => { const n = +b.dataset.p, top = el.getBoundingClientRect().top; if (top < -40) scrollBy({ top: top - 40, behavior: calm ? "auto" : "smooth" }); note(n); strokes(n); }));
  $("#lot").addEventListener("click", async () => { for (const n of [7, 5, 1, 2, 3, 6, 4]) strokes(n, 1700); say.innerHTML = "<strong>All seven.</strong> One coat each. That’ll do for today."; pots.forEach(b => b.setAttribute("aria-pressed", "false")); });
  $("#strip").addEventListener("click", () => { done.clear(); for (const k in seen) delete seen[k]; m.cx.globalAlpha = 1; m.clear(); lids.forEach(l => l.classList.remove("on")); say.textContent = "Back to grey. Everybody does this at least once."; pots.forEach(b => b.setAttribute("aria-pressed", "false")); });
  m.ready.then(() => strokes(4, 1300)); // the tree goes first
  let left = $$("section[data-part]"); onScroll(() => { left = left.filter(q => { if (q.getBoundingClientRect().top > innerHeight * .6) return true; strokes(+q.dataset.part, 0); return false; }); });
})();
(() => { const t = document.querySelector(".top"), b = document.querySelector(".menu"), n = document.querySelector(".top nav"); const f = () => t.classList.toggle("stuck", scrollY > 40); addEventListener("scroll", f, { passive: true }); f();
  const set = o => { n.classList.toggle("open", o); t.classList.toggle("menuopen", o); b.setAttribute("aria-expanded", o); }; b.addEventListener("click", () => set(!n.classList.contains("open"))); n.addEventListener("click", e => e.target.closest("a") && set(false)); addEventListener("keydown", e => { if (e.key === "Escape" && n.classList.contains("open")) { set(false); b.focus(); } });
  document.querySelectorAll("form").forEach(f => f.addEventListener("submit", e => { e.preventDefault(); let p = f.querySelector(".done"); if (!p) { p = document.createElement("p"); p.className = "done"; p.setAttribute("role", "status"); f.append(p); } p.textContent = "Thanks. This is a design mockup, so nothing was sent."; })); })();
