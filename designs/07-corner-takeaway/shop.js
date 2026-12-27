// Upcoming events. In the real site this list comes from one source and every
// platform link hangs off the same event, however many there are.
const MEETUP = ["Meetup", "https://www.meetup.com/sydney-tabletop-tuesdays/"];
const FB = ["Facebook", "https://www.facebook.com/groups/sydneytabletoptuesdays/"];
const AG = ["Aftergame", "https://aftergame.app/groups/sta"];
const tue = { title: "Tabletop Tuesdays", kind: "Playtest night", where: "5–10pm at Game Plus, Ultimo", wd: "Tue" };
const wed = { title: "Playtesting @ Fortress", kind: "Showcase", where: "6–10pm at Fortress Sydney", wd: "Wed" };
const EVENTS = [
  { ...wed, d: 13, mo: "Jan", iso: "2027-01-13", links: [MEETUP, FB, AG] },
  { ...tue, d: 26, mo: "Jan", iso: "2027-01-26", links: [MEETUP, FB, AG] },
  { ...wed, d: 10, mo: "Feb", iso: "2027-02-10", links: [MEETUP, FB, AG] },
  { ...tue, d: 23, mo: "Feb", iso: "2027-02-23", usual: true, links: [MEETUP, FB, AG] },
  { ...wed, d: 10, mo: "Mar", iso: "2027-03-10", usual: true, links: [MEETUP, FB, AG] },
  { ...tue, d: 30, mo: "Mar", iso: "2027-03-30", usual: true, links: [MEETUP, FB, AG] },
];
const list = document.getElementById("events");
if (list) list.innerHTML = EVENTS.map(e => `
  <li class="ev">
    <span class="wd" aria-hidden="true">${e.wd}</span>
    <span class="dt"><img src="assets/signs/date-${e.d}.svg" alt="" height="56"></span>
    <span class="mo" aria-hidden="true">${e.mo}</span>
    <div class="what"><h3><time class="vh" datetime="${e.iso}">${e.wd} ${e.d} ${e.mo}:</time> ${e.title}</h3><p>${e.kind}, ${e.where}</p></div>
    <div class="links">${e.usual ? "<span>Our usual date. Not posted yet, so keep an eye on</span>" : ""}${e.links.map(([n, u]) => `<a href="${u}">${n}</a>`).join(" ")}</div>
  </li>`).join("");

// Order from the menu board and the dockets are rewritten to suit.
const APP = '<a href="https://playtesting.sydneytabletop.org">playtesting app</a>';
const IN = `You’re at Game Plus, 22 Mountain St, Ultimo. Check in on the ${APP} when you arrive.`;
const ORDERS = {
  scribble: ["a scribble", [
    ["Come in, check in", IN],
    ["Put it on the list", "Add it to the app with a player count and rough length. If you’re guessing, guess. No name yet? “Card thing” will do."],
    ["Pick a table and play", "Get it in front of someone, even for ten minutes. You can make up a rule on the spot and cross it out again."],
    ["Ask what happened", "You ask, the table answers. Try “which bit did you want more of?” It’s about the game, not about you."],
    ["Swap around", "Go and play someone else’s. It’s the quickest way to see how rough everybody’s is."]]],
  broken: ["something broken", [
    ["Come in, check in", IN],
    ["Put it on the list", "Add it to the app with a player count and rough length. If it runs long, say you only want to test the middle."],
    ["Pick a table and play", "Watch where it stalls. You can stop once you’ve seen the problem. Nobody needs to finish."],
    ["Ask what happened", "You ask, the table answers. They’ll spot where it broke. How you fix it is still up to you."],
    ["Swap around", "Go and play someone else’s. Their problem is always easier to solve than yours."]]],
  nearly: ["a nearly finished game", [
    ["Come in, check in", IN],
    ["Put it on the list", "Add it to the app with a player count and the length on the box. Tonight you find out if that’s true."],
    ["Pick a table and play", "Hand over the rulebook and sit on your hands. Write down every question they ask."],
    ["Ask what happened", "You ask, the table answers. Keep a note of what they got wrong, because the next lot will too."],
    ["Swap around", "Then have a think about the <a href=\"#showcases\">Fortress showcase</a>, where strangers get a turn."]]],
};
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const dockets = $$(".docket");
if (dockets.length) {
  ORDERS.yourself = ["just yourself", dockets.map(d => [d.querySelector("h3").innerHTML, d.querySelector("p").innerHTML])];
  const buttons = $$(".item .btn");
  buttons.forEach(b => b.addEventListener("click", () => {
    buttons.forEach(x => x.setAttribute("aria-pressed", x === b));
    const [name, steps] = ORDERS[b.closest(".item").dataset.order];
    document.getElementById("bringing").textContent = name;
    dockets.forEach((d, i) => {
      d.querySelector("h3").innerHTML = steps[i][0]; d.querySelector("p").innerHTML = steps[i][1];
      d.classList.remove("print"); void d.offsetWidth; d.style.animationDelay = i * 70 + "ms"; d.classList.add("print");
    });
    document.getElementById("night").scrollIntoView({ block: "start" });
  }));
}

// Plastic strip curtain: each strip is a damped pendulum you can brush aside.
const strips = document.querySelector(".strips");
if (strips) {
  const cols = ["#d9303af2", "#ffd65af2", "#2f57c9f2", "#f7fbfbee", "#35a37ff2"];
  const S = Array.from({ length: 13 }, (_, i) => {
    const el = document.createElement("i"); el.style.setProperty("--c", cols[(i * 2 + (i > 6)) % 5]); strips.append(el);
    const rest = [.5, -.4, .2, -.9, .6, 0, -.5, .9, -.2, .4, -.7, .3, -.4][i];
    el.style.transform = `rotate(${rest}deg)`;
    return { el, a: rest, v: 0, rest };
  });
  const door = document.querySelector(".doorway");
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
    let px = null, last = null, run = false;
    const tick = () => {
      let live = false;
      const r = strips.getBoundingClientRect(), w = r.width / S.length;
      S.forEach((s, i) => {
        const x = r.left + w * (i + .5);
        let push = s.rest;
        if (px !== null) { const d = x - px; push = Math.sign(d || 1) * -Math.max(0, 1 - Math.abs(d) / 95) * 9 + s.rest; }
        s.v += (push - s.a) * .05; s.v *= .9; s.a += s.v;
        s.el.style.transform = `rotate(${s.a.toFixed(2)}deg)`;
        if (Math.abs(s.v) > .01 || Math.abs(push - s.a) > .05) live = true;
      });
      run = live; if (live) requestAnimationFrame(tick);
    };
    const go = () => { if (!run) { run = true; requestAnimationFrame(tick); } };
    door.addEventListener("pointermove", e => { px = e.clientX; go(); });
    door.addEventListener("pointerleave", () => { px = null; go(); });
  }
}

// Small-screen navigation, and forms that go nowhere.
const burger = document.querySelector(".burger"), nav = document.getElementById("nav");
const setNav = o => { nav.classList.toggle("open", o); burger.setAttribute("aria-expanded", o); burger.textContent = o ? "Close" : "Menu"; };
burger.addEventListener("click", () => setNav(!nav.classList.contains("open")));
nav.addEventListener("click", e => e.target.closest("a") && setNav(false));
addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { setNav(false); burger.focus(); } });
$$("form").forEach(f => f.addEventListener("submit", e => { e.preventDefault(); f.querySelector(".done").textContent = f.dataset.done; }));
