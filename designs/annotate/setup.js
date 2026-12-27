// Settings for the comment tool on every design page. Loaded just before annotate.js.
window.AnnotateConfig = {
  project: 'sta-designs',
  theme: 'light',
  accent: '#1c4f8c',
  postUrl: 'https://design-feedback.sydneytabletop.org/feedback',
  note: 'Tell us what you like and what puts you off. When you’ve finished, press Send feedback. It sends your name and your comments on every design to Sydney Tabletop Association.',
  messages: {
    'Saved in this browser. Download to send your comments.': 'Only you can see these until you press Send feedback.'
  }
}
// Make "Send feedback" the main button in the comments panel.
document.head.insertAdjacentHTML('beforeend', `<style>
#__an_foot .an-footrow{flex-wrap:wrap}
#__an_foot .an-footrow .an-fbtn{flex-basis:auto;animation:none}
#__an_foot .an-footrow .an-fbtn:nth-child(3){order:-1;flex:1 0 100%;min-height:44px;font-size:15px;color:#fff;background:#1c4f8c;border-color:#1c4f8c}
#__an_foot .an-footrow .an-fbtn:nth-child(3):hover{background:#163f70}
</style>`)
