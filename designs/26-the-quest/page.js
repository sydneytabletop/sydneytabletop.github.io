const menu = document.querySelector('.toggle')
const header = document.querySelector('header')
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'))
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) setMenu(false)
})
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false)
    menu.focus()
  }
})

const viewer = document.querySelector('dialog')
const image = viewer.querySelector('img')
const photos = [...document.querySelectorAll('.photos img')]
let current = 0
function showPhoto(index) {
  current = (index + photos.length) % photos.length
  image.src = photos[current].src
  image.alt = photos[current].alt
  viewer.querySelector('span').textContent = (current + 1) + ' / ' + photos.length
}
photos.forEach((photo, index) => photo.parentElement.addEventListener('click', () => {
  showPhoto(index)
  viewer.showModal()
}))
const [previous, next] = viewer.querySelectorAll('.controls button')
previous.addEventListener('click', () => showPhoto(current - 1))
next.addEventListener('click', () => showPhoto(current + 1))
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(current - 1)
  if (event.key === 'ArrowRight') showPhoto(current + 1)
})
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close()
})
