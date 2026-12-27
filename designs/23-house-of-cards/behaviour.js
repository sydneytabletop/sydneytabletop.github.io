const menu = document.querySelector('.menu')
const nav = document.querySelector('#nav')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open))
  nav.classList.toggle('open', open)
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})
document.querySelector('header').addEventListener('focusout', event => {
  if (!event.currentTarget.contains(event.relatedTarget)) toggleMenu(false)
})

const hand = document.querySelector('.hand')
const cards = [...hand.querySelectorAll('.card')]
const ranks = {
  queen: 'Cockatoo, Queen of Spades',
  king: 'Kookaburra, King of Hearts',
  jack: 'Magpie, Jack of Clubs'
}
let dealing = false
async function shuffle() {
  if (dealing) return
  dealing = true
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  if (motion) {
    hand.classList.add('stack')
    await new Promise(resolve => setTimeout(resolve, 260))
  }
  cards.forEach(card => {
    card.dataset.place = (Number(card.dataset.place) + 1) % cards.length
  })
  const topCard = cards.find(card => card.dataset.place === '1')
  const bird = Object.keys(ranks).find(rank => topCard.classList.contains(rank))
  hand.querySelector('[role=status]').textContent = ranks[bird] + ', in front'
  hand.classList.remove('stack')
  dealing = false
}
hand.querySelector('.deal').addEventListener('click', shuffle)
