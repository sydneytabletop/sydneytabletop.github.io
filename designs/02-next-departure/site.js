// Mockup only: "today" is fixed at Sunday 27 December 2026.
const GP = "Game Plus, 22 Mountain St, Ultimo NSW", FO = "Fortress Sydney, Level 2, Central Park Mall, 28 Broadway, Chippendale NSW";
const EVENTS = {
  "2026-12-29": { name: "Tabletop Tuesdays: Holiday Edition", when: "In 2 days", s: ["TUE 29 DEC", "10AM–10PM", "TABLETOP TUESDAYS", "HOLIDAY EDITION", "GAME PLUS, ULTIMO"], h: [10, 22], at: GP, tue: 1 },
  "2027-01-13": { name: "Playtesting @ Fortress", when: "In 17 days", s: ["WED 13 JAN", "6PM–10PM", "PLAYTESTING @ FORTRESS", "LOCAL GAMES ON SHOW", "FORTRESS, CHIPPENDALE"], h: [18, 22], at: FO },
  "2027-01-26": { name: "Tabletop Tuesdays", when: "In 30 days", s: ["TUE 26 JAN", "5PM–10PM", "TABLETOP TUESDAYS", "PLAYTEST NIGHT", "GAME PLUS, ULTIMO"], h: [17, 22], at: GP, tue: 1 },
  "2027-02-10": { name: "Playtesting @ Fortress", when: "In 45 days", s: ["WED 10 FEB", "6PM–10PM", "PLAYTESTING @ FORTRESS", "LOCAL GAMES ON SHOW", "FORTRESS, CHIPPENDALE"], h: [18, 22], at: FO },
};
const STOPS = ["FIRST SCRIBBLE", "BROKEN MIDDLE", "NEARLY FINISHED", "NO GAME AT ALL"];
const facesFor = (e) => [...e.s, ...STOPS.map((t, i) => (e.tue || i > 1 ? t : ""))];
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];

// Menu
const menu = $(".menu"), nav = $(".top nav");
menu?.addEventListener("click", () => menu.setAttribute("aria-expanded", nav.classList.toggle("open")));
nav?.addEventListener("click", (e) => { if (e.target.closest("a")) { nav.classList.remove("open"); menu.setAttribute("aria-expanded", "false"); } });

// Indicator: each slat is a painted board with two faces. The hidden face is lettered, then the slat turns.
const slats = $$(".slat");
if (slats.length) {
  // Signwriters squeezed long names to fit the board; so do we.
  const fit = (sp) => { sp.style.transform = ""; const cs = getComputedStyle(sp.parentNode); const room = sp.parentNode.clientWidth - parseFloat(cs.paddingLeft) * 2; const k = Math.min(1, room / sp.offsetWidth); sp.style.transform = k < 1 ? `scaleX(${k})` : ""; };
  slats.forEach((s, i) => {
    const t = s.textContent.trim();
    s.innerHTML = `<div class="prism"><div class="face a"><span></span></div><div class="face b"><span></span></div><div class="edge t"></div><div class="edge u"></div></div>`;
    $(".a span", s).textContent = t;
    s.style.setProperty("--gx", `${-(i * 137) % 700}px`); s.style.setProperty("--gy", `${-(i * 31) % 120}px`);
    s.turn = 0;
  });
  const fitAll = () => $$(".face span").forEach(fit);
  document.fonts.ready.then(fitAll); addEventListener("resize", fitAll);
  let current = "2026-12-29";
  const show = (id) => {
    const e = EVENTS[id]; current = id;
    let n = 0;
    facesFor(e).forEach((t, i) => {
      const s = slats[i], shown = $(s.turn % 2 ? ".b span" : ".a span", s), hidden = $(s.turn % 2 ? ".a span" : ".b span", s);
      if (shown.textContent === t) return;
      hidden.textContent = t; fit(hidden); s.turn++;
      s.style.setProperty("--d", `${n++ * 75}ms`); s.style.setProperty("--r", `${s.turn * -180}deg`);
    });
    $(".when").textContent = e.when;
    $(".cab-head h2").textContent = id === "2026-12-29" ? "Next departure" : "Later departure";
    $("#said-board").textContent = `${e.name}, ${e.s[0]}, ${e.s[1]}, ${e.at}. ${e.when}.`;
    $("#map-link").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(e.at);
  };
  $$(".lever input").forEach((r) => r.addEventListener("change", () => show(r.value)));
  $("#cal").addEventListener("click", () => {
    const e = EVENTS[current], d = current.replaceAll("-", ""), z = (h) => `${d}T${String(h).padStart(2, "0")}0000`;
    const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//STA//Mockup//EN", "BEGIN:VEVENT", `UID:${d}@sta-mockup`, `DTSTAMP:20261227T000000Z`, `DTSTART;TZID=Australia/Sydney:${z(e.h[0])}`, `DTEND;TZID=Australia/Sydney:${z(e.h[1])}`, `SUMMARY:${e.name}`, `LOCATION:${e.at.replaceAll(",", "\\,")}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = `sta-${current}.ics`; a.click();
  });
}

// Line map: the pawn walks to whichever stop you pick.
const stops = $$(".stop");
if (stops.length) {
  const pawn = $(".pawn");
  const go = (b) => {
    stops.forEach((s) => { const on = s === b; s.setAttribute("aria-expanded", on); document.getElementById(s.getAttribute("aria-controls")).classList.toggle("on", on); });
    pawn.style.setProperty("--i", stops.indexOf(b));
    pawn.classList.toggle("low", b === stops[0]);
  };
  stops.forEach((b) => b.addEventListener("click", () => go(b)));
}

$$("form").forEach((f) => f.addEventListener("submit", (e) => { e.preventDefault(); $(".said", f).textContent = f.dataset.said; }));
