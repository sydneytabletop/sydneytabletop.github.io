(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------- foil that follows the light ---------- */
  const foils = [];
  const addFoil = (sel, opt) => { const c = $(sel); if (!c) return null; const f = window.Foil && Foil(c, opt); if (!f) { c.remove(); return null; } const o = { c, f, x: .08, y: .1 }; f.light(o.x, o.y); foils.push(o); return o; };
  const packFoil = addFoil('.pk-foil', { mode: 0, holo: .85 });
  /* a fainter copy of the same light sits over the ink, so the print still looks like it is on foil */
  const gloss = $('.pk-gloss'), gx = gloss && gloss.getContext('2d');
  const shine = () => { if (packFoil && gx) gx.drawImage(packFoil.c, 0, 0); };
  if (gloss && !packFoil) gloss.remove(); shine();
  addFoil('.bk-foil', { mode: 1, holo: .7, amount: .9 });
  addFoil('.mp-foil', { mode: 1, holo: .8, amount: .8 });

  let mx = innerWidth * .55, my = innerHeight * .4, queued = false;
  const paint = () => {
    queued = false;
    for (const o of foils) {
      const r = o.c.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      const x = clamp((mx - r.left - r.width / 2) / innerWidth, -1, 1) * 1.1, y = clamp((my - r.top - r.height / 2) / innerHeight, -1, 1);
      if (Math.abs(x - o.x) + Math.abs(y - o.y) > .004) { o.f.light(x, y); o.x = x; o.y = y; if (o === packFoil) shine(); }
    }
    /* holo cards shimmer as they pass up the screen, or as the pointer moves */
    for (const el of holo) { const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue;
      el.style.setProperty('--hx', clamp(50 + (r.top + r.height / 2 - innerHeight / 2) / innerHeight * 70 + (mx / innerWidth - .5) * 60, 0, 100).toFixed(1) + '%');
      el.style.setProperty('--hy', (my / innerHeight * 100).toFixed(1) + '%'); }
  };
  const holo = $$('.holo,.loader');
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  if (!calm.matches) {
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mx = e.clientX; my = e.clientY; ask(); } }, { passive: true });
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
    addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = innerWidth * (.5 + e.gamma / 60); my = innerHeight * (.5 + (e.beta - 45) / 80); ask(); });
    for (const el of $$('.card,.loader,.pack')) {
      el.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = el.getBoundingClientRect(), k = el.id ? 14 : 7;
        el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * k + 'deg'); el.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * k + 'deg'); });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
    }
    ask();
  }

  /* ---------- the pack ---------- */
  const pack = $('#pack'), hero = $('#open');
  if (pack) {
    const front = $('.pk-front'), inside = $('.pk-inside'), strip = $('.strip3d'), H = 1.568, S = .123;
    const teeth = (y, up) => { const n = 46, a = []; for (let i = 0; i <= n; i++) a.push([i / n * 100, (y + (i % 2 ? (up ? 1 : -1) * .85 : 0))]); return a; };
    const rip = (y, j) => { const a = []; for (let i = 0; i <= 40; i++) a.push([i / 40 * 100, y + (rnd() - .5) * j + Math.sin(i * .5) * .25]); return a; };
    const poly = a => 'polygon(' + a.map(p => p[0].toFixed(2) + '% ' + p[1].toFixed(2) + '%').join(',') + ')';
    const top = teeth(0, true), bot = teeth(100, false).reverse(), torn = rip(S / H * 100, .85), backEdge = rip(S / H * 100 - 1.7, 1);
    const side = (x, from, to) => { const a = []; for (let i = 1; i < 14; i++) a.push([x + (x ? -1 : 1) * Math.abs(Math.sin(i * 1.7)) * .55, from + (to - from) * i / 14]); return a; };
    front.style.clipPath = poly([...top, ...side(100, 0, 100), ...bot, ...side(0, 100, 0)]);
    const tornClip = poly([...torn, ...side(100, 8, 100), ...bot, ...side(0, 100, 8)]);
    inside.style.clipPath = poly([...backEdge, [99, 60], [1, 60]]);

    /* cut the crimp off as a strip of narrow linked slices, so it can curl */
    const N = 22, slices = [];
    const texture = () => {
      const w = 880, h = Math.round(w * S) + 14, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
      const px = p => [p[0] / 100 * w, p[1] / 100 * w * H];
      x.beginPath(); [...top, ...torn.slice().reverse()].forEach((p, i) => { const q = px(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); x.clip();
      x.fillStyle = '#cbd0dc'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ff2f87'; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.2832, b = (i + .5) / 13 * 6.2832; x.beginPath(); x.moveTo(440, 744); x.lineTo(440 + 1240 * Math.cos(a), 744 + 1240 * Math.sin(a)); x.lineTo(440 + 1240 * Math.cos(b), 744 + 1240 * Math.sin(b)); x.fill(); }
      if (packFoil) { x.globalCompositeOperation = 'hard-light'; x.drawImage(packFoil.c, 0, 0, w, h, 0, 0, w, h); }
      return ['url(' + c.toDataURL() + ')', h / w];
    };
    let parent = strip;
    for (let k = N - 1; k >= 0; k--) { const d = document.createElement('div'); d.className = 'sl'; if (k === N - 1) { d.style.width = 100 / N + '%'; d.style.right = 0; } else { d.style.width = '100%'; d.style.right = 'calc(100% - .6px)'; } parent.append(d); slices[k] = d; parent = d; }
    let p = 0, state = 'sealed', raf;
    const start = () => { if (state !== 'sealed') return; state = 'tearing'; const [url, r] = texture(), W = pack.offsetWidth;
      slices.forEach((d, k) => { d.style.backgroundImage = url; d.style.backgroundSize = W + 'px ' + W * r + 'px'; d.style.backgroundPosition = -k * W / N + 'px 0'; d.style.height = k === N - 1 ? W * r + 'px' : '100%'; });
      front.style.clipPath = tornClip; pack.classList.add('torn'); };
    const pose = v => { p = clamp(v, 0, 1); slices.forEach((d, k) => { const j = (k + 1) / N, a = clamp((p * 1.12 - j) * 7, 0, 1); d.style.transform = k === N - 1 && p < 1 ? '' : `rotateZ(${a * 5.2}deg) rotateY(${a * 11}deg)`; }); };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const run = (from, to, ms) => new Promise(done => { const t0 = performance.now(); cancelAnimationFrame(raf); const f = t => { const u = clamp((t - t0) / ms, 0, 1); pose(from + (to - from) * (u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u))); u < 1 ? raf = requestAnimationFrame(f) : done(); }; raf = requestAnimationFrame(f); });

    const spill = $('#spill'), btn = $('#tear'), title = $('#sp-t');
    const open = async (focus) => {
      if (state === 'open' || state === 'opening') return; start(); state = 'opening';
      if (!calm.matches) {
        await run(p, 1, 900 * (1 - p) + 60);
        await strip.animate([{ transform: 'none' }, { transform: 'translate(190px,-130px) rotate(38deg)', opacity: 1, offset: .5 }, { transform: 'translate(330px,140px) rotate(120deg)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.3,.5,.6,1)' }).finished;
        pack.classList.add('gone');
        await $('.pk-peek').animate([{ transform: 'none' }, { transform: 'translateY(-42%)' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'none' }).finished;
      }
      pack.classList.add('gone', 'opened');
      const from = pack.getBoundingClientRect();
      hero.classList.add('open'); spill.hidden = false; btn.setAttribute('aria-expanded', 'true'); state = 'open';
      const y = hero.getBoundingClientRect().top; if (y < -20) scrollTo({ top: scrollY + y, behavior: 'instant' });
      $('.fan').scrollLeft = 0; ask();
      if (!calm.matches) {
        const to = pack.getBoundingClientRect();
        pack.animate([{ transform: `translate(${from.left - to.left}px,${from.top - to.top}px) rotate(3.5deg) scale(1)`, transformOrigin: '0 0' }, { transform: getComputedStyle(pack).transform }], { duration: 620, easing: 'cubic-bezier(.3,.7,.2,1)' });
        $$('.slot').forEach((s, i) => { const r = s.getBoundingClientRect(), dx = from.left + from.width / 2 - r.left - r.width / 2, dy = from.top + 120 - r.top - r.height / 2;
          s.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${i * 8 - 12}deg) scale(.8)`, opacity: 0 }, { transform: `translate(${dx}px,${dy - 60}px) rotate(${i * 9 - 16}deg) scale(.86)`, opacity: 1, offset: .18 }, { transform: `rotate(${i % 2 ? 4 : -4}deg) scale(1.03)`, offset: .82 }, { transform: getComputedStyle(s).transform }], { duration: 760 + i * 40, delay: i * 95 + (i === 4 ? 160 : 0), easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'backwards' }); });
      }
      if (focus) title.focus({ preventScroll: true });
    };
    const close = () => { hero.classList.remove('open'); spill.hidden = true; pack.classList.remove('gone', 'opened', 'torn'); front.style.clipPath = poly([...top, ...side(100, 0, 100), ...bot, ...side(0, 100, 0)]); pose(0); state = 'sealed'; btn.setAttribute('aria-expanded', 'false'); btn.focus({ preventScroll: true }); ask(); };
    btn.addEventListener('click', () => open(true)); $('#again').addEventListener('click', close);
    const grab = $('.grab'); let x0 = null, p0 = 0;
    grab.addEventListener('pointerdown', e => { x0 = e.clientX; p0 = p; grab.setPointerCapture(e.pointerId); });
    grab.addEventListener('pointermove', e => { if (x0 === null || state === 'opening' || state === 'open') return; const d = (e.clientX - x0) / pack.offsetWidth; if (d < .02 && state === 'sealed') return; start(); pose(Math.max(p, p0 + d * 1.15)); if (p > .93) { x0 = null; open(false); } });
    const drop = () => { if (x0 === null) return; x0 = null; if (state === 'sealed' || p > .55) open(false); };
    grab.addEventListener('pointerup', drop); grab.addEventListener('pointercancel', () => x0 = null);
    window.__pack = { start, pose, open };
  }

  /* zigzag edge on the footer foil */
  const back = $('.back');
  if (back) { const n = 90, a = []; for (let i = 0; i <= n; i++) a.push(`${(i / n * 100).toFixed(2)}% ${i % 2 ? 12 : 0}px`); back.style.clipPath = `polygon(${a.join(',')},100% 100%,0 100%)`; }

  /* ---------- binder ---------- */
  const tabs = $$('.tabs a'), bar = $('.tabs');
  if (tabs.length) {
    const map = new Map(tabs.map(t => [t.getAttribute('href').slice(1), t]));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      tabs.forEach(t => t.removeAttribute('aria-current'));
      const t = map.get(e.target.id); t.setAttribute('aria-current', 'true');
      if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: t.offsetLeft - 60, behavior: calm.matches ? 'auto' : 'smooth' });
    }), { rootMargin: '-35% 0px -60% 0px' });
    $$('.page[id]').forEach(s => io.observe(s));
  }
  /* card rows only need a keyboard stop where they actually scroll (phones) */
  const rows = $$('.flick'), stops = () => rows.forEach(r => r.scrollWidth > r.clientWidth + 2 ? r.tabIndex = 0 : r.removeAttribute('tabindex'));
  stops(); addEventListener('resize', stops);
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v ? localStorage.setItem(k, 1) : localStorage.removeItem(k); } catch {} } };
  $$('[data-tick]').forEach(b => { const k = 'sta-tick-' + b.dataset.tick; b.checked = !!store.get(k); b.addEventListener('change', () => store.set(k, b.checked)); });
  const rule = $('#rule');
  if (rule) { const said = $('#said'), plain = said.textContent; let t; rule.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => said.textContent = rule.value.trim().length > 7 ? 'That’s a prototype. We’re not joking. Bring it on Tuesday 29 December.' : plain, 500); }); $('#write').addEventListener('submit', e => e.preventDefault()); }
  $$('[data-topic]').forEach(a => a.addEventListener('click', () => { $('#topic').value = a.dataset.topic; }));
  $$('form[data-inert]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); $('.ok', f).textContent = f.dataset.inert; }));
})();
