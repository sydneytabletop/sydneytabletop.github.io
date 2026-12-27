(() => {
  const root = document.documentElement, $ = (s) => document.querySelector(s);
  const STOPS = [0.1, 0.7, 1.0], key = (n) => n.toFixed(1);
  const SAY = {
    "0.1": "One card, one pen. Already enough to show someone.",
    "0.7": "You are here. Taped together, mostly works, wants playing with.",
    "1.0": "Where it might end up. Same idea, fewer arguments on the page.",
  };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const range = $("#v"), hero = $(".hero"), say = $(".v-say"), pocket = $(".pocket");
  const layers = hero ? [...hero.querySelectorAll(".layer")] : [];
  let raf = 0;

  const settle = (n) => {
    const v = key(n);
    root.dataset.v = v;
    try { sessionStorage.setItem("sta-v", v); } catch {}
    if (range) { range.value = n; range.setAttribute("aria-valuetext", `Version ${v}. ${SAY[v]}`); }
    if (say) say.textContent = SAY[v];
    document.querySelectorAll(".vnow").forEach((e) => { e.textContent = v; });
    document.querySelectorAll("[data-to]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.to === v)));
    hero?.classList.remove("wiping");
  };
  // Drag position -> how much of each later version has been laid over the one before.
  const wipe = (n) => {
    if (!hero) return;
    const a = Math.min(1, Math.max(0, (n - 0.1) / 0.6)), b = Math.min(1, Math.max(0, (n - 0.7) / 0.3));
    layers.forEach((l) => l.style.backgroundPosition = `0 ${-(hero.offsetTop + l.offsetTop)}px`);
    hero.style.setProperty("--x1", a * 100 + "%");
    hero.style.setProperty("--x2", b * 100 + "%");
    hero.style.setProperty("--ex", (b > 0 ? b : a) * 100 + "%");
    hero.classList.add("wiping");
  };
  const glide = (from, to) => {
    cancelAnimationFrame(raf);
    if (calm || !hero || from === to) return settle(to);
    const t0 = performance.now(), ms = 260 + Math.abs(to - from) * 700;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / ms), e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, n = from + (to - from) * e;
      if (range) range.value = n;
      wipe(n);
      p < 1 ? (raf = requestAnimationFrame(step)) : settle(to);
    };
    raf = requestAnimationFrame(step);
  };
  const nearest = (n) => STOPS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));

  if (range) {
    range.addEventListener("input", () => { cancelAnimationFrame(raf); wipe(+range.value); });
    range.addEventListener("change", () => glide(+range.value, nearest(+range.value)));
    range.addEventListener("keydown", (e) => {
      const i = STOPS.indexOf(+root.dataset.v);
      const go = { ArrowLeft: i - 1, ArrowDown: i - 1, PageDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, PageUp: i + 1, Home: 0, End: 2 }[e.key];
      if (go === undefined) return;
      e.preventDefault();
      glide(+root.dataset.v, STOPS[Math.min(2, Math.max(0, go))]);
    });
    new IntersectionObserver(([e]) => pocket.classList.toggle("on", !e.isIntersecting)).observe($(".ruler"));
  } else pocket?.classList.add("on");
  document.querySelectorAll("[data-to]").forEach((b) => b.addEventListener("click", () => {
    // From the pocket switch the opening is off screen, so skip the wipe and keep the reader's place.
    if (b.closest(".pocket")) {
      const mark = [...document.querySelectorAll("main > section")].find((s) => s.getBoundingClientRect().bottom > 80);
      const before = mark?.getBoundingClientRect().top;
      settle(+b.dataset.to);
      if (mark) scrollBy({ top: mark.getBoundingClientRect().top - before, behavior: "instant" });
    } else glide(+root.dataset.v, +b.dataset.to);
  }));

  let start = new URLSearchParams(location.search).get("v");
  try { start ??= sessionStorage.getItem("sta-v"); } catch {}
  settle(STOPS.includes(+start) ? +start : 0.7);

  const nav = $(".nav"), menu = $(".menu-btn");
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", String(nav.classList.toggle("open"))));
  const shut = () => { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); };
  nav.addEventListener("click", (e) => e.target.closest("a") && shut());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { shut(); menu.focus(); } });

  document.querySelectorAll("[data-topic]").forEach((a) => a.addEventListener("click", () => { $("#topic").value = a.dataset.topic; }));
  document.querySelectorAll("form").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    f.querySelector(".said").textContent = "Thanks, but this is a mockup, so nothing was sent. That bit's on the list.";
  }));
})();
