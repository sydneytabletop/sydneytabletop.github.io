const menu = document.querySelector('.menu');
const nav = document.querySelector('#main-nav');
function closeNav() {
  menu.setAttribute('aria-expanded', 'false');
}
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) closeNav();
});
document.addEventListener('focusin', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) closeNav();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeNav();
    menu.focus();
  }
});

function wireControls(container, move) {
  container.querySelectorAll('[data-move]').forEach(button => {
    button.addEventListener('click', () => move(Number(button.dataset.move)));
  });
  container.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') move(1);
    if (event.key === 'ArrowLeft') move(-1);
  });
}

const slides = document.querySelectorAll('.slides img');
const counter = document.querySelector('#current');
const progress = document.querySelector('.progress');
let current = 0;
wireControls(document.querySelector('.cover-controls'), step => {
  current = (current + step + slides.length) % slides.length;
  slides.forEach((slide, index) => {
    slide.classList.toggle('active', index === current);
    slide.setAttribute('aria-hidden', String(index !== current));
  });
  counter.textContent = String(current + 1).padStart(2, '0');
  progress.style.setProperty('--progress', (current + 1) * 100 / slides.length + '%');
});

const viewer = document.querySelector('dialog');
const fullImage = viewer.querySelector('img');
const prints = document.querySelectorAll('.prints img');
let selected = 0;
function showPhoto(index) {
  selected = (index + prints.length) % prints.length;
  fullImage.src = prints[selected].src;
  fullImage.alt = prints[selected].alt;
  viewer.querySelector('.viewer-foot span').textContent = (selected + 1) + ' / ' + prints.length;
}
prints.forEach((photo, index) => {
  photo.parentElement.addEventListener('click', () => {
    showPhoto(index);
    viewer.showModal();
  });
});
wireControls(viewer, step => showPhoto(selected + step));
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
