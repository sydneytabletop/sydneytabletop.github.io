const toggle = document.querySelector('.toggle')
const menu = document.querySelector('#menu')
const closeMenu = () => toggle.setAttribute('aria-expanded','false')
toggle.addEventListener('click', () => {
  toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'))
})
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) closeMenu()
})
document.addEventListener('focusin', e => {
  if (!menu.contains(e.target) && e.target !== toggle) closeMenu()
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    closeMenu()
    toggle.focus()
  }
})

const viewer = document.querySelector('dialog')
const photos = Array.from(document.querySelectorAll('.photos a'))
let current = 0
function showPhoto(index) {
  current = (index + photos.length) % photos.length
  const source = photos[current].querySelector('img')
  const image = viewer.querySelector('img')
  image.src = source.src
  image.alt = source.alt
  viewer.querySelector('span').textContent = (current+1) + ' / ' + photos.length
}
photos.forEach((photo, index) => {
  photo.addEventListener('click', e => {
    if (!viewer.showModal || e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    showPhoto(index)
    viewer.showModal()
  })
})
viewer.querySelector('.close').addEventListener('click', () => viewer.close())
viewer.querySelector('div button:first-child').addEventListener('click', () => showPhoto(current - 1))
viewer.querySelector('div button:last-child').addEventListener('click', () => showPhoto(current + 1))
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') showPhoto(current - 1)
  if (e.key === 'ArrowRight') showPhoto(current + 1)
})
viewer.addEventListener('click', e => {
  if (e.target === viewer) viewer.close()
})
