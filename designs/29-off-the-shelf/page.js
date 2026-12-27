const menu = document.querySelector('#menu')
const header = document.querySelector('header')
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false')
}
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'))
})
document.addEventListener('click', event => {
  if (!header.contains(event.target) || event.target.closest('a')) closeMenu()
})
header.addEventListener('focusout', event => {
  if (!header.contains(event.relatedTarget)) closeMenu()
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu()
    menu.focus()
  }
})
const photos = [...document.querySelectorAll('.photos a')]
const dialog = document.querySelector('dialog')
const preview = dialog.querySelector('img')
const [closePhoto, previous, next] = dialog.querySelectorAll('button')
let current
function showPhoto(index) {
  current = (index + photos.length) % photos.length
  preview.src = photos[current].href
  preview.alt = photos[current].querySelector('img').alt
  dialog.querySelector('span').textContent = (current + 1) + ' / ' + photos.length
}
photos.forEach((photo, index) => photo.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || !dialog.showModal) return
  event.preventDefault()
  showPhoto(index)
  dialog.showModal()
}))
previous.addEventListener('click', () => showPhoto(current - 1))
next.addEventListener('click', () => showPhoto(current + 1))
closePhoto.addEventListener('click', () => dialog.close())
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close()
})
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(current - 1)
  if (event.key === 'ArrowRight') showPhoto(current + 1)
})
