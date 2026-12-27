// Programme filter
document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.filters button').forEach(o => o.setAttribute('aria-pressed', o === b));
  document.querySelectorAll('.ev').forEach(e => { e.hidden = b.dataset.f !== 'all' && e.dataset.kind !== b.dataset.f; });
}));

// "Add to calendar" builds a real calendar file for the row it sits in
document.querySelectorAll('.ics').forEach(b => b.addEventListener('click', () => {
  const e = b.closest('.ev'), title = e.querySelector('h3').textContent;
  const place = e.querySelector('address').innerText.replace(/\s*\n\s*/g, ', ').replace(/,/g, '\\,');
  const tz = 'BEGIN:VTIMEZONE\r\nTZID:Australia/Sydney\r\nBEGIN:DAYLIGHT\r\nDTSTART:20261004T020000\r\nTZOFFSETFROM:+1000\r\nTZOFFSETTO:+1100\r\nEND:DAYLIGHT\r\nEND:VTIMEZONE';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sydney Tabletop Association//Programme//EN', tz, 'BEGIN:VEVENT',
    `UID:${e.dataset.start}@sydneytabletop.org`, 'DTSTAMP:20261227T000000Z',
    `DTSTART;TZID=Australia/Sydney:${e.dataset.start}`, `DTEND;TZID=Australia/Sydney:${e.dataset.end}`,
    `SUMMARY:${title}`, `LOCATION:${place}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: `sta-${e.dataset.start.slice(0, 8)}.ics` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}));

// Partner button picks the right topic in the contact form
document.querySelectorAll('[data-topic]').forEach(a => a.addEventListener('click', () => { document.getElementById('w').value = a.dataset.topic; }));

// Forms are inert in this mockup, and say so
document.querySelectorAll('form.inert').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault(); f.querySelector('.said').textContent = 'This is a design mockup, so nothing was sent.';
}));

// Mobile menu closes after a choice, or on Escape
const menu = document.querySelector('.bar details');
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
