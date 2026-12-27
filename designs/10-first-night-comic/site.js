// Small conveniences only. The story switch, menu and links all work without this file.
document.querySelectorAll("form[data-inert]").forEach((f) => f.addEventListener("submit", (e) => {
  e.preventDefault();
  f.querySelector(".sent").textContent = "This is a design mockup, so nothing was sent. Nice letter, though.";
}));
const menu = document.querySelector(".menu");
menu?.addEventListener("click", (e) => { if (e.target.closest("a")) menu.open = false; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu?.open) { menu.open = false; menu.querySelector("summary").focus(); } });
