const toggle = document.querySelector('.toggle')
const menu = document.querySelector('#menu')
function setOpen(open) {
  toggle.setAttribute('aria-expanded', String(open))
}
toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'))
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setOpen(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setOpen(false)
    toggle.focus()
  }
})
menu.addEventListener('focusout', e => {
  if (!menu.contains(e.relatedTarget) && e.relatedTarget !== toggle) setOpen(false)
})

function bindControls(root, count, render) {
  let index = 0
  function select(n) {
    index = (n + count) % count
    render(index)
  }
  for (const button of root.querySelectorAll('[data-step]')) {
    button.addEventListener('click', () => select(index + Number(button.dataset.step)))
  }
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') select(index - 1)
    if (e.key === 'ArrowRight') select(index + 1)
  })
  return select
}

const scenes = document.querySelectorAll('.spread')
bindControls(document.querySelector('.feature'), scenes.length, current => {
  scenes.forEach((scene, i) => { scene.hidden = i !== current })
})

const album = document.querySelectorAll('.album figure')
const viewer = document.querySelector('dialog')
const large = viewer.querySelector('img')
const zoom = bindControls(viewer, album.length, current => {
  const photo = album[current].querySelector('img')
  large.src = photo.src
  large.alt = photo.alt
  viewer.querySelector('figcaption').textContent = album[current].querySelector('figcaption').textContent
})
album.forEach((figure, i) => {
  figure.querySelector('a').addEventListener('click', e => {
    if (!viewer.showModal || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    zoom(i)
    viewer.showModal()
  })
})
viewer.querySelector('.close').addEventListener('click', () => viewer.close())
viewer.addEventListener('click', e => {
  if (e.target !== viewer) return
  const bounds = viewer.getBoundingClientRect()
  if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) viewer.close()
})

// Local concept only. No named form fields or network requests.
document.querySelector('#newsletter').addEventListener('submit', event => {
  event.preventDefault()
  event.currentTarget.reset()
  event.currentTarget.querySelector('small').textContent = 'Signup preview complete. No address was sent or saved.'
})
