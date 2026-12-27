// Settings for the comment tool on every design page. Loaded just before annotate.js.
// Comments wait in the browser and go to the inbox every few minutes, or when
// someone presses Send feedback.
window.AnnotateConfig = {
  project: 'sta-designs',
  reviewId: 'sta-designs',
  api: 'https://design-feedback.sydneytabletop.org',
  autosave: 3 * 60 * 1000,
  pollInterval: 3 * 60 * 1000,
  pageWatch: false,
  theme: 'light',
  accent: '#1c4f8c',
  note: 'Tell us what you like and what puts you off. Your comments go to Sydney Tabletop Association every few minutes, or straight away when you press Send feedback.',
  messages: {
    "Your name appears on every comment so collaborators know who said what. Saved on this device — you won't be asked again.":
      'We’ll see this name on your comments. Use the same name on another device to find them again. Anyone else who types it can see and change them too, so pick one that’s yours.',
    'Sending to the review…': 'Saved in this browser. Sends every few minutes, or when you press Send feedback.',
    'Sent to the review. The author sees your comments as you post them; there is nothing to submit.': 'Everything is sent. Nothing is waiting.',
    'Offline — changes are kept here and sent when the connection returns.': 'You’re offline. Your comments are saved here and will send when you’re back online.',
    'Offline — changes are queued and will sync later': 'You’re offline. Your comments are saved here and will send later',
    'Not signed in to the review — changes are kept on this device.': 'Couldn’t reach the inbox. Your comments are saved in this browser.',
    'All changes saved to the review': 'Feedback sent. Thank you!',
    'Could not save to the review: {error}': 'Not sent yet: {error}',
    'The review owner updated {count} of your comments': {
      one: 'Sydney Tabletop Association replied to or updated {count} of your comments',
      other: 'Sydney Tabletop Association replied to or updated {count} of your comments'
    }
  }
}
// Make "Send feedback" the main button in the comments panel.
document.head.insertAdjacentHTML('beforeend', `<style>
#__an_foot .an-exportlbl{display:none}
#__an_foot .an-footrow{flex-wrap:wrap}
#__an_foot .an-footrow .an-fbtn{flex-basis:auto;animation:none}
#__an_foot .an-footrow .an-fbtn:nth-child(3){order:-1;flex:1 0 100%;min-height:44px;font-size:15px;color:#fff;background:#1c4f8c;border-color:#1c4f8c}
#__an_foot .an-footrow .an-fbtn:nth-child(3):hover{background:#163f70}
</style>`)
// Comments made before 27 December 2026's change stayed in the browser until
// someone pressed Send feedback, so ask before sending any that are left.
try {
  const key = 'annotate:sta-designs', name = localStorage.getItem('an-author')
  const mine = (JSON.parse(localStorage.getItem(key))?.comments ?? []).filter(c => c.author === name)
  if (mine.length && !sessionStorage.getItem('sta-asked')) {
    sessionStorage.setItem('sta-asked', '1')
    if (confirm(`You have ${mine.length === 1 ? 'a comment' : mine.length + ' comments'} on these designs from earlier. Send ${mine.length === 1 ? 'it' : 'them'} to Sydney Tabletop Association?`)) {
      const store = 'annotate:remote:sta-designs', queue = 'annotate:queue:sta-designs'
      const saved = JSON.parse(localStorage.getItem(store)) ?? { comments: [] }, waiting = JSON.parse(localStorage.getItem(queue)) ?? []
      for (const c of mine.filter(c => !saved.comments.some(s => s.id === c.id))) {
        saved.comments.push(c)
        waiting.push({ t: 'put', id: c.id, f: ['*'], key: crypto.randomUUID() })
        for (const r of c.replies) waiting.push({ t: 'reply', id: c.id, r, key: crypto.randomUUID() })
      }
      localStorage.setItem(store, JSON.stringify(saved))
      localStorage.setItem(queue, JSON.stringify(waiting))
      localStorage.setItem(key + ':sent', localStorage.getItem(key))
      localStorage.removeItem(key)
    }
  }
} catch {}
