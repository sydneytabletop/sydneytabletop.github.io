// The menu is open in the HTML so it works without JavaScript; fold it on small screens.
const menu = document.querySelector(".nav details");
const small = matchMedia("(max-width:820px)");
const fit = () => { menu.open = !small.matches; };
fit();
small.addEventListener("change", fit);
menu.addEventListener("click", (e) => { if (small.matches && e.target.closest("a")) menu.open = false; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && small.matches) menu.open = false; });

// Forms are inert in this mockup.
for (const form of document.querySelectorAll("form[data-said]")) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    form.querySelector(".said").textContent = form.dataset.said;
  });
}
