import { bySlot, defineComponent, headingLevel, materialSymbols } from '../../foundation/component.js'

const backgrounds = ['white', 'grey', 'yellow', 'blue', 'navy', 'green', 'black']

/** Blue unless it names another background; its title an h2 unless level says. */
function prepare(data) {
  const { image, rest } = bySlot(data.content, 'image')
  return {
    ...data,
    body: rest.some(node => node.nodeType === Node.ELEMENT_NODE || node.textContent.trim()) ? rest : [],
    image,
    background: backgrounds.includes(data.background) ? data.background : 'blue',
    tag: `h${headingLevel(data.level, [2, 3, 4])}`,
  }
}

/**
 * Pressing its close button hides it, as a banner's does. Whether it's
 * closed is the app's to know, so a card drawn again stays closed: it's
 * reflected in dismissed, and announced with govuk-app-story-card-dismiss,
 * with the card's name (AGENTS.md). The button's own click, named dismiss
 * with the card's name as its value, still bubbles too.
 */
document.addEventListener('click', event => {
  event.target.closest?.('.govuk-app-story-card__dismiss')?.closest('govuk-app-story-card')?.setAttribute('dismissed', '')
})

/**
 * Setting dismissed hides what the card drew, as hidden on its element,
 * which is display: contents, would hide nothing. Taking it away shows it.
 */
const update = {
  dismissed(card, value) {
    card.querySelector('.govuk-app-story-card')?.toggleAttribute('hidden', value !== null)
    if (value === null) return
    card.dispatchEvent(new CustomEvent('govuk-app-story-card-dismiss', { bubbles: true, detail: { name: card.getAttribute('name') } }))
  },
}

await defineComponent({
  name: 'story-card',
  template: new URL('./story-card.html', import.meta.url),
  styles: new URL('./story-card.css', import.meta.url),
  fonts: [materialSymbols],
  attributes: ['href', 'title', 'level', 'background', 'dismissible', 'dismissed', 'name'],
  prepare,
  update,
})
