// Menu, inert forms, and marking the current section's tab. The page works without any of it.
const nav=document.getElementById('nav'),btn=document.querySelector('.menu');
btn.addEventListener('click',()=>{const o=nav.classList.toggle('open');btn.setAttribute('aria-expanded',o);btn.textContent=o?'Close':'Menu'});
nav.addEventListener('click',e=>{if(e.target.closest('a')&&nav.classList.contains('open'))btn.click()});
document.querySelectorAll('form[data-mock]').forEach(f=>f.addEventListener('submit',e=>{e.preventDefault();f.querySelector('.said').textContent='This is a design mockup, so nothing was sent.'}));
document.querySelectorAll('[data-topic]').forEach(a=>a.addEventListener('click',()=>{document.getElementById('topic').value=a.dataset.topic}));
const links=new Map([...nav.querySelectorAll('a[href^="#"]')].map(a=>[a.hash.slice(1),a]));
if(links.size){const io=new IntersectionObserver(es=>es.forEach(e=>{const a=links.get(e.target.id);if(e.isIntersecting){links.forEach(l=>l.removeAttribute('aria-current'));a?.setAttribute('aria-current','true')}}),{rootMargin:'-35% 0px -60% 0px'});
  document.querySelectorAll('main section[id],.hero').forEach(s=>io.observe(s))}
