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
 * Pressing its close button hides it, as a banner's does. It hides what the
 * card drew, as hidden on its element, which is display: contents, would
 * hide nothing. The page can listen for the click too, by the button's
 * name, dismiss, and its value, the card's name.
 */
document.addEventListener('click', event => {
  const card = event.target.closest?.('.govuk-app-story-card__dismiss')?.closest('.govuk-app-story-card')
  if (card) card.hidden = true
})

await defineComponent({
  name: 'story-card',
  template: new URL('./story-card.html', import.meta.url),
  styles: new URL('./story-card.css', import.meta.url),
  fonts: [materialSymbols],
  attributes: ['href', 'title', 'level', 'background', 'dismissible', 'name'],
  prepare,
})
