/**
 * What a story does on a page with no app around it to keep the journey,
 * such as a hand-written prototype or the docs. Import it as well as
 * story.js. A page that keeps the journey itself, such as a prototype drawn
 * from a schema, leaves it out, and opens and closes a story by its open
 * attribute.
 *
 *   A link to a story's id, such as a story card's href="#turning-16",
 *   opens it from its first screen.
 *
 *   once, with present and an id, brings the story up only the first time
 *   the page loads in this browser session. A new tab, or a new session,
 *   such as each research participant's, starts it fresh.
 *
 * It needs nothing from story.js: each works through the story's own
 * attributes.
 */

/**
 * Whether a story with this id has come up already in this browser session,
 * and remembers that it has.
 */
function seenBefore(id) {
  const key = `govuk-app-story:${id}`
  try {
    if (sessionStorage.getItem(key)) return true
    sessionStorage.setItem(key, 'seen')
  } catch {
    // Storage can be turned off: then it comes up every time.
  }
  return false
}

// A module runs once the page is parsed, so every story is here, and story.js
// is still loading its template, so none has been drawn: one already seen
// is drawn without coming up. If one has been drawn, it goes back down.
for (const story of document.querySelectorAll('govuk-app-story[present][once][id]')) {
  if (!seenBefore(story.id)) continue
  const drawn = story.querySelector('.govuk-app-story__body')
  story.removeAttribute('present')
  if (drawn) story.removeAttribute('open')
}

document.addEventListener('click', event => {
  const link = event.target.closest?.('a[href^="#"]')
  const story = link && document.getElementById(decodeURIComponent(link.hash.slice(1)))
  if (story?.localName !== 'govuk-app-story') return
  event.preventDefault()
  // Focus goes back to the link when the story closes, and a click doesn't
  // focus a link in every browser.
  link.focus({ preventScroll: true })
  story.setAttribute('current', '1')
  story.setAttribute('open', '')
})
