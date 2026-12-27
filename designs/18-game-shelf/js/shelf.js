(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const shelf = $('#shelf'), books = $('.books');

  // menu
  const mb = $('.menu-btn'), nav = $('#nav');
  const menu = (open) => { nav.classList.toggle('open', open); mb.setAttribute('aria-expanded', open); };
  mb.addEventListener('click', () => menu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && menu(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); mb.focus(); } });
  if (!books) return;

  // every bay gets a way back
  $$('.bay').forEach(b => {
    const a = document.createElement('a');
    a.className = 'back-link'; a.href = '#shelf'; a.textContent = 'Put it back on the shelf';
    a.addEventListener('click', e => { e.preventDefault(); putBack(b.id); });
    b.append(a);
  });
  function putBack(id) {
    const link = $(`.box[data-to="${id}"] .vol`);
    scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', location.pathname);
    link.focus({ preventScroll: true });
    if (calm.matches) return;
    const lean = getComputedStyle(link.parentNode).getPropertyValue('--lean') || '0deg';
    link.animate([{ transform: `rotate(${lean}) translateZ(340px)` }, { transform: `rotate(${lean}) translateZ(340px)`, offset: .45 }, { transform: `rotate(${lean}) translateZ(0)` }], { duration: 1500, easing: 'cubic-bezier(.3,0,.2,1)' });
  }

  // arrow keys walk along the shelf
  const vols = $$('.vol');
  books.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const i = vols.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); vols[(i + d + vols.length) % vols.length].focus();
  });

  // choose a spine: slide out, turn to the cover, lift the lid, land in the open box
  let flying = null;
  const arrive = (sec) => {
    history.pushState(null, '', '#' + sec.id);
    $('h2', sec).focus({ preventScroll: true });
  };
  const jump = (sec) => scrollTo({ top: sec.getBoundingClientRect().top + scrollY - $('.top').offsetHeight - 6, behavior: 'instant' });

  vols.forEach(v => v.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || flying) return;
    e.preventDefault();
    const li = v.parentNode, sec = document.getElementById(li.dataset.to);
    if (calm.matches || !v.animate) { jump(sec); arrive(sec); return; }
    open(li, sec);
  }));

  async function open(li, sec) {
    const r = books.getBoundingClientRect(), b = { x: li.offsetLeft, y: li.offsetTop, w: li.offsetWidth, h: li.offsetHeight };
    const u = b.w / +getComputedStyle(li).getPropertyValue('--w'), d = +getComputedStyle(li).getPropertyValue('--d') * u;
    const flat = li.classList.contains('flat'), cs = getComputedStyle(books);
    const fly = document.createElement('div'); fly.className = 'fly';
    const secCS = getComputedStyle(sec);
    ['--t1', '--t2', '--t3', '--t4', '--floor'].forEach(p => fly.style.setProperty(p, secCS.getPropertyValue(p)));
    fly.innerHTML = '<div class="fly-bg"></div>';
    const st = document.createElement('ul'); st.className = 'books'; st.setAttribute('aria-hidden', 'true');
    Object.assign(st.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', perspective: cs.perspective });
    const c = li.cloneNode(true); $('a', c).tabIndex = -1; $('a', c).removeAttribute('href'); st.append(c); fly.append(st);
    document.body.append(fly); li.style.visibility = 'hidden';

    const anims = []; let done = false;
    const A = (el, k, o) => { const a = el.animate(k, { fill: 'both', ...o }); anims.push(a); if (done) a.finish(); return a.finished.catch(() => {}); };
    const skip = () => { done = true; anims.forEach(a => a.finish()); };
    const key = (e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skip(); } };
    fly.addEventListener('click', skip); addEventListener('keydown', key); flying = fly;

    try {
      const vol = $('.vol', c), bg = $('.fly-bg', fly), lean = getComputedStyle(li).getPropertyValue('--lean').trim() || '0deg';
      c.style.transformOrigin = flat ? '0 100%' : '0 0';
      // rubber band pings off the white box
      const bands = $$('.band', c);
      if (bands.length) { bands.forEach(x => A(x, [{ transform: 'none' }, { transform: 'scaleX(2.6) translateY(-8%)', offset: .3 }, { transform: 'translateY(-60vh) rotate(70deg)', opacity: 0 }], { duration: 420, easing: 'ease-in' })); await new Promise(f => setTimeout(f, done ? 0 : 180)); }

      // 1. out of the row
      const T = (x, y, s, z, ry, rx) => `translate3d(${x}px,${y}px,0) scale3d(${s},${s},${s}) translateZ(${z}px) rotateY(${ry}deg) rotateX(${rx}deg)`;
      const out = d * .82;
      A(vol, [{ transform: `rotate(${lean}) translateZ(74px)` }, { transform: 'rotate(0deg) translateZ(0px)' }], { duration: 380, easing: 'ease-out' });
      await A(c, [{ transform: T(0, 0, 1, 0, 0, 0) }, { transform: T(0, 0, 1, out, 0, 0) }], { duration: 360, easing: 'cubic-bezier(.5,0,.4,1)' });

      // 2. turn to the cover, square on, in the middle of the window
      const vw = innerWidth, vh = innerHeight, cw = flat ? b.w : d, ch = flat ? d : b.h;
      const s = Math.min(vw * .78 / cw, (vh - 150) / ch, 480 / Math.min(cw, ch));
      const cx = (vw - cw * s) / 2, cy = (vh - ch * s) / 2 + 24;
      const dx = cx - (r.left + b.x), dy = flat ? (cy + ch * s) - (r.top + b.y + b.h) : cy - (r.top + b.y);
      A(bg, [{ opacity: 0 }, { opacity: 1 }], { duration: 620, delay: 120 });
      await A(c, [{ transform: T(0, 0, 1, out, 0, 0) }, { transform: flat ? T(dx, dy, s, 0, 0, -90) : T(dx, dy, s, -b.w, -90, 0) }], { duration: 700, easing: 'cubic-bezier(.45,.05,.2,1)' });

      // 3. the page underneath moves to the open box; swap 3D box for lid + tray
      jump(sec);
      const lid = $('.lid', sec), tray = $('.tray,.spread', sec);
      const lr = { width: lid.offsetWidth, height: lid.offsetHeight }, mid = lid.getBoundingClientRect(), tr = tray.getBoundingClientRect();
      const fl = document.createElement('div'); fl.className = 'fly-lid ' + sec.className.replace('bay', '');
      const face = lid.cloneNode(true); Object.assign(face.style, { transform: 'none', margin: 0, maxWidth: 'none', boxShadow: 'none' });
      const im = $('img', face); im.loading = 'eager'; im.style.width = '100%'; fl.append(face);
      fl.style.width = lr.width + 'px';
      const ft = document.createElement('div'); ft.className = 'fly-tray'; ft.style.cssText = `width:${cw * s}px;height:${ch * s}px;transform:translate(${cx}px,${cy}px)`;
      fly.append(ft, fl); lid.style.visibility = 'hidden';
      const s0 = cw * s / lr.width;
      const rot = sec.classList.contains('white') ? -1.6 : 0, a = rot * Math.PI / 180;
      const lx = (mid.left + mid.right) / 2 - (lr.width * Math.cos(a) - lr.height * Math.sin(a)) / 2;
      const ly = (mid.top + mid.bottom) / 2 - (lr.width * Math.sin(a) + lr.height * Math.cos(a)) / 2;
      await im.decode().catch(() => {});
      st.remove();
      const L = (x, y, k, rx, rz) => `translate(${x}px,${y}px) perspective(1400px) scale(${k}) rotateX(${rx}deg) rotateZ(${rz}deg)`;
      await A(fl, [{ transform: L(cx, cy, s0, 0, 0) }, { transform: L(cx, cy - vh * .05, s0 * 1.02, 26, -2) }], { duration: done ? 0 : 340, easing: 'cubic-bezier(.3,0,.3,1)' });
      // 4. lid to its resting place, tray opens out to full size
      const top = Math.max(tr.top, 0), th = Math.min(tr.bottom, vh + 60) - top, off = tr.top > vh - 40;
      A(bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 200 });
      A(ft, [{ transform: `translate(${cx}px,${cy}px)`, width: cw * s + 'px', height: ch * s + 'px', opacity: 1 }, { opacity: 1, offset: .55 }, { transform: `translate(${tr.left}px,${off ? vh : top}px)`, width: tr.width + 'px', height: (off ? 200 : th) + 'px', opacity: 0 }], { duration: 640, easing: 'cubic-bezier(.4,0,.2,1)' });
      await A(fl, [{ transform: L(cx, cy - vh * .05, s0 * 1.02, 26, -2) }, { transform: L(lx, ly, 1, 0, rot) }], { duration: 640, easing: 'cubic-bezier(.4,0,.2,1)' });
      lid.style.visibility = '';
    } finally {
      $('.lid', sec).style.visibility = ''; li.style.visibility = '';
      fly.remove(); removeEventListener('keydown', key); flying = null; arrive(sec);
    }
  }

  // the white box: write your own title on it
  const f = $('.name'), input = $('#gname'), was = $$('.was'), said = $('.said');
  let title = 'My game';
  const write = (t) => {
    // long working titles go onto two lines, broken at the space nearest the middle
    const gaps = [...t.matchAll(/ /g)].map(m => m.index).sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2));
    const lines = t.length > 11 && gaps.length ? [t.slice(0, gaps[0]), t.slice(gaps[0] + 1)] : [t];
    const fit = Math.min(lines.length > 1 ? .68 : 1, 7.6 / Math.max(...lines.map(l => l.length)));
    $$('[data-title]').forEach(m => { m.textContent = lines.join('\n'); m.style.setProperty('--fit', fit.toFixed(3)); });
    title = t;
  };
  f.addEventListener('submit', () => {
    const t = input.value.trim(); if (!t || t === title) return;
    was.forEach(w => { const s = document.createElement('s'); s.textContent = title; w.replaceChildren(...[...w.children, s].slice(-2)); });
    write(t); said.textContent = `Done. ${t} is on the lid, and on the shelf.`; input.value = '';
    if (!calm.matches) $('.white .lid .marker').animate([{ clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% -5% -20% 0)' }], { duration: 700, easing: 'steps(14)' });
  });
})();
