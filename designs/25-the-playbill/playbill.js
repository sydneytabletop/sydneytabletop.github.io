const menu = document.querySelector('.menu')
const closeMenu = () => menu.setAttribute('aria-expanded','false')
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true')
})
document.addEventListener('click', e => { if (!menu.contains(e.target)) closeMenu() })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu()
    menu.focus()
  }
})
document.addEventListener('focusin', e => {
  if (!e.target.closest('.mast')) closeMenu()
})

const gallery = document.querySelector('dialog')
const photos = Array.from(document.querySelectorAll('.photos a'))
let current = 0
function showPhoto(index) {
  current = (index + photos.length) % photos.length
  const image = gallery.querySelector('img')
  image.src = photos[current].href
  image.alt = photos[current].querySelector('img').alt
  gallery.querySelector('span').textContent = (current + 1) + ' / ' + photos.length
}
photos.forEach((photo, index) => photo.addEventListener('click', e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || !gallery.showModal) return
  e.preventDefault()
  showPhoto(index)
  gallery.showModal()
}))
gallery.querySelector('.close').onclick = () => gallery.close()
gallery.querySelector('.next').onclick = () => showPhoto(current + 1)
gallery.querySelector('.prev').onclick = () => showPhoto(current - 1)
gallery.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') showPhoto(current + 1)
  if (e.key === 'ArrowLeft') showPhoto(current - 1)
})
gallery.addEventListener('click', e => { if (e.target === gallery) gallery.close() })
