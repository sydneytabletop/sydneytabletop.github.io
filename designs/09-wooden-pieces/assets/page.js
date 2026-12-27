// Small page behaviour. The heavy toy scene (wood.js) loads after everything else.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const mb = $('.menu-btn'), nav = $('#nav');
  mb?.addEventListener('click', () => mb.setAttribute('aria-expanded', nav.classList.toggle('open')));
  nav?.addEventListener('click', (e) => { if (e.target.closest('a')) { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav?.classList.contains('open')) { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); mb.focus(); } });
  // reading an event lifts its peg
  $$('.ev').forEach((ev) => { const peg = $(`.cal a[href="#${ev.id}"]`); const on = (v) => () => peg?.classList.toggle('lift', v); ev.addEventListener('pointerenter', on(true)); ev.addEventListener('pointerleave', on(false)); ev.addEventListener('focusin', on(true)); ev.addEventListener('focusout', on(false)); });
  // forms are inert in this mockup
  $$('form').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); $('.done', f).hidden = false; }));

  const toys = $('.toys'); if (!toys) return;
  const bar = $('.play'), wake = $('[data-wake]'), live = $('[data-live]'), say = $('[data-say]');
  let begun = false;
  const begin = () => { if (begun) return; begun = true; const s = document.createElement('script'); s.src = 'assets/wood.js'; s.onload = () => STAWood.start(toys).then((api) => {
      window.toys = api; toys.classList.add('live'); live.hidden = false; wake.hidden = true; say.textContent = 'Go on, move something.';
      $('[data-topple]').onclick = api.topple; $('[data-tidy]').onclick = api.tidy; $('[data-sound]').onclick = (e) => { const on = api.sound(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Sound is on' : 'Sound'; };
    }).catch(() => { bar.hidden = true; }); s.onerror = () => { bar.hidden = true; }; document.body.append(s); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { wake.hidden = false; say.textContent = 'These can be picked up.'; wake.onclick = begin; }
  else if (document.readyState === 'complete') begin(); else addEventListener('load', begin);
})();
