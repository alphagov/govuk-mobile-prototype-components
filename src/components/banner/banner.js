import { defineComponent, headingLevel, materialSymbols } from '../../foundation/component.js'

const types = ['information', 'local-emergency', 'national-emergency', 'notable-death', 'warning']

/** Information unless it names another type; its title an h2 unless level says. */
function prepare(data) {
  const level = headingLevel(data.level, [2, 3, 4])
  return {
    ...data,
    type: types.includes(data.type) ? data.type : 'information',
    tag: `h${level}`,
    linkText: data.link,
  }
}

/**
 * Pressing a banner's close button hides it, as the app's does. Whether it's
 * closed is the app's to know, so a banner drawn again stays closed: it's
 * reflected in dismissed, and announced with govuk-app-banner-dismiss, with
 * the banner's name (AGENTS.md). The button's own click, named dismiss with
 * the banner's name as its value, still bubbles too.
 */
document.addEventListener('click', event => {
  event.target.closest?.('.govuk-app-banner__dismiss')?.closest('govuk-app-banner')?.setAttribute('dismissed', '')
})

/**
 * Setting dismissed hides what the banner drew, as hidden on its element,
 * which is display: contents, would hide nothing. Taking it away shows it.
 */
const update = {
  dismissed(banner, value) {
    banner.querySelector('.govuk-app-banner')?.toggleAttribute('hidden', value !== null)
    if (value === null) return
    banner.dispatchEvent(new CustomEvent('govuk-app-banner-dismiss', { bubbles: true, detail: { name: banner.getAttribute('name') } }))
  },
}

await defineComponent({
  name: 'banner',
  template: new URL('./banner.html', import.meta.url),
  styles: new URL('./banner.css', import.meta.url),
  fonts: [materialSymbols],
  attributes: ['type', 'title', 'level', 'dismissible', 'dismissed', 'link', 'href', 'name', 'icon'],
  prepare,
  update,
})
