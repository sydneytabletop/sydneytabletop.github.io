// Draw-a-card prompts (optional fun) and inert forms.
const prompts = ['A game you can teach before the kettle boils.', 'Everyone is holding the same card and only one of you knows.', 'A game about packing a car for the coast.', 'Stack something that shouldn’t be stacked.', 'The loser of each round writes the next rule.', 'An RPG that fits on one index card.', 'You’re all rowing the same boat. Badly.', 'Two teams, one map, nobody allowed to point.', 'A game where the last card is always the best one.', 'Trade things you can’t see.', 'A blank one. Yours to fill in.'];
const flip = document.querySelector('.flip');
if (flip) {
  let i = 0; const text = flip.querySelector('.prompt'), still = matchMedia('(prefers-reduced-motion: reduce)');
  flip.addEventListener('click', () => {
    if (flip.classList.contains('over')) return;
    const next = () => { i = (i + 1) % prompts.length; text.textContent = prompts[i]; };
    if (still.matches) return next();
    flip.classList.add('over');
    setTimeout(() => { next(); flip.classList.remove('over'); }, 480);
  });
}
document.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => {
  e.preventDefault(); f.querySelector('.ok').textContent = f.dataset.done; f.reset();
}));
