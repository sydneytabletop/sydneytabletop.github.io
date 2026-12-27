const menu = document.querySelector('.menu-button')
const mast = document.querySelector('.masthead')
const stops = [...mast.querySelectorAll('nav a')]
const sections = stops.map(link => document.querySelector(link.hash))

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'))
document.addEventListener('click', e => {
  if (!mast.contains(e.target) || e.target.closest('a')) setMenu(false)
})
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false)
    menu.focus()
  }
})
mast.addEventListener('focusout', e => {
  if (e.relatedTarget && !mast.contains(e.relatedTarget)) setMenu(false)
})

function syncStops() {
  const bottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2
  const index = bottom ? stops.length - 1 :
    Math.max(0, sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .34))
  if (!stops[index].hasAttribute('aria-current')) {
    stops.forEach(link => link.removeAttribute('aria-current'))
    stops[index].setAttribute('aria-current', 'location')
  }
}
window.addEventListener('scroll', syncStops, { passive: true })
window.addEventListener('resize', syncStops)
syncStops()

const filters = [...document.querySelectorAll('.filters button')]
const dates = [...document.querySelectorAll('.timetable li')]
filters.forEach(button => button.addEventListener('click', () => {
  const type = button.dataset.type
  filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)))
  dates.forEach(row => { row.hidden = type !== 'all' && row.dataset.type !== type })
  const count = dates.filter(row => !row.hidden).length
  document.getElementById('matches').textContent = count + ' upcoming ' + (count === 1 ? 'event' : 'events')
  syncStops()
}))

const pictures = [...document.querySelectorAll('.album img')]
function photoViewer(container, start) {
  let current = start
  const view = container.querySelector('.view')
  function show(index) {
    current = (index + pictures.length) % pictures.length
    view.alt = pictures[current].alt
    view.src = pictures[current].src
    container.querySelector('.counter').textContent =
      String(current + 1).padStart(2, '0') + ' / ' + String(pictures.length).padStart(2, '0')
  }
  container.querySelector('.prev').addEventListener('click', () => show(current - 1))
  container.querySelector('.next').addEventListener('click', () => show(current + 1))
  container.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(current - 1)
    if (e.key === 'ArrowRight') show(current + 1)
  })
  return show
}
photoViewer(document.querySelector('.intro'), 0)
const dialog = document.querySelector('dialog')
const openPhoto = photoViewer(dialog, 0)
pictures.forEach((img, index) => {
  img.parentElement.addEventListener('click', () => {
    openPhoto(index)
    dialog.showModal()
  })
})
dialog.querySelector('.close').addEventListener('click', () => dialog.close())
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })

// Keep a direct Meetup link as the fallback when scripts are disabled.
const eventDetails = document.querySelectorAll('.event-detail')
dates.forEach((row,index) => {
  const detail = eventDetails[index]
  row.querySelector('.rsvp').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    detail.showModal()
  })
  detail.querySelector('.close').addEventListener('click', () => detail.close())
})
