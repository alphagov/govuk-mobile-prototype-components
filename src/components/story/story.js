import { bySlot, defineComponent, linkOrButton, materialSymbols } from '../../foundation/component.js'

const backgrounds = ['page', 'white', 'grey', 'yellow', 'blue', 'navy', 'green', 'black']
// The backgrounds the status bar is white over, and black over. Over page,
// it follows the app's colour scheme, as on any other screen.
const darkBackgrounds = ['blue', 'navy', 'green', 'black']
const lightBackgrounds = ['white', 'grey', 'yellow']
const aligns = ['start', 'center', 'end']

// How long each screen shows, in seconds, if the story doesn't say: long
// enough to read a heading and a few lines.
const defaultDuration = 8

// How long a press is held before it pauses the story, rather than being a
// tap, in milliseconds.
const holdDelay = 200

// What can be used inside a screen. A tap on one is for it, not to move the
// story on.
const interactive = 'a[href], button, input, select, textarea, label, summary, [contenteditable], [tabindex]:not([tabindex="-1"])'

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

/**
 * Where each story is, by its element. Drawn again, such as for a new label,
 * it picks up from here, rather than its first screen.
 *   open, presenting   whether it's open, and whether it came up as it did
 *   closing            going down off the page, still open until it's gone
 *   current            the screen it's on, from 0
 *   paused             paused with the pause button, or by using a screen
 *   holding            paused while a press is held
 *   opener             what opened it, to give focus back to when it closes
 *
 * Whether it's open and the screen it's on are the app's to know: a page
 * keeping the journey draws the story again from them. So they're reflected
 * in its open and current attributes, and each change is announced with an
 * event from the element (AGENTS.md). Setting either attribute moves the
 * story within what it has drawn, rather than drawing it again, which would
 * restart its timer and lose focus.
 */
const states = new WeakMap()

/** A number of seconds above 0, or `fallback`. */
function seconds(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : fallback
}

function isScreen(node) {
  return node.nodeType === Node.ELEMENT_NODE && node.localName === 'govuk-app-story-screen'
}

/** The screen an attribute names, counting from 1, as an index from 0, or NaN. */
function index(value) {
  return Math.trunc(Number(value)) - 1
}

/** Sends a story's event, govuk-app-story-WHAT, up from its element. */
function announce(story, what, detail) {
  story.dispatchEvent(new CustomEvent(`govuk-app-story-${what}`, { bubbles: true, detail }))
}

/**
 * Sets a story's open and current attributes from its state. Their own
 * update, below, finds the state already there, so does nothing.
 */
function reflect(story) {
  const state = states.get(story)
  story.toggleAttribute('open', state.open)
  // Left off, it's on its first screen, so that needs no attribute.
  const current = story.hasAttribute('current') || state.current > 0 ? String(state.current + 1) : null
  if (current !== null && story.getAttribute('current') !== current) story.setAttribute('current', current)
}

/**
 * Sorts what was written between the tags: slot="behind" is the screen the
 * story opens over, and the rest are its screens. Draws a segment of the
 * progress bar for each screen, filling over that screen's duration.
 */
function prepareStory(data, element) {
  const { behind, rest } = bySlot(data.content, 'behind')
  const screens = rest.filter(isScreen)
  if (!states.has(element)) {
    const presenting = Boolean(data.present)
    const start = index(data.current)
    states.set(element, {
      open: Boolean(data.open) || presenting,
      presenting,
      // Coming up as it's drawn is opening it, so it says so once it's drawn.
      opening: presenting,
      closing: false,
      current: Math.min(Math.max(Number.isFinite(start) ? start : 0, 0), Math.max(screens.length - 1, 0)),
      paused: false,
      holding: false,
      opener: null,
    })
  }
  const state = states.get(element)
  const duration = seconds(data.duration, defaultDuration)
  const segments = screens.map(screen => {
    const segment = document.createElement('li')
    segment.className = 'govuk-app-story__segment'
    segment.style.setProperty('--govuk-app-story-duration', `${seconds(screen.getAttribute('duration'), duration)}s`)
    const fill = document.createElement('span')
    fill.className = 'govuk-app-story__fill'
    segment.append(fill)
    return segment
  })
  // Once it's drawn, show the screen it's on.
  queueMicrotask(() => {
    show(element)
    if (state.open && state.presenting) element.querySelector('.govuk-app-story__body')?.focus({ preventScroll: true })
    if (state.opening) {
      state.opening = false
      reflect(element)
      announce(element, 'open')
    }
  })
  return {
    ...data,
    behind,
    screens: rest,
    segments,
    open: state.open,
    presenting: state.presenting,
    autoplay: Boolean(data.autoplay),
    ...linkOrButton(data.closeHref),
    position: '',
  }
}

/** Sorts a screen's content: slot="footer" is pinned below the rest. */
function prepareScreen(data) {
  const { footer, rest } = bySlot(data.content, 'footer')
  return {
    ...data,
    body: rest,
    footer,
    background: backgrounds.includes(data.background) ? data.background : 'page',
    align: aligns.includes(data.align) ? data.align : 'start',
  }
}

function parts(story) {
  const body = story.querySelector('.govuk-app-story__body')
  if (!body) return null
  return {
    body,
    behind: story.querySelector('.govuk-app-story__behind'),
    screens: [...body.querySelector('.govuk-app-story__screens').children].filter(isScreen),
    segments: [...body.querySelectorAll('.govuk-app-story__segment')],
    pause: body.querySelector('.govuk-app-story__pause'),
    position: body.querySelector('.govuk-app-story__position'),
  }
}

/**
 * Draws where a story is, from its state, on what it has drawn: which screen
 * shows, how far the progress bar is, whether it's paused, and the colour of
 * the bar and the status bar over the screen. `restart` starts the current
 * screen's timer again, even if it's the one already showing.
 */
function show(story, { restart = false } = {}) {
  const state = states.get(story)
  const drawn = parts(story)
  if (!state || !drawn) return
  const { body, behind, screens, segments, pause, position } = drawn
  const current = state.current
  const place = index => (index < current ? 'before' : index === current ? 'current' : 'after')

  screens.forEach((screen, index) => {
    screen.dataset.state = place(index)
    screen.inert = index !== current
  })
  segments.forEach((segment, index) => {
    if (restart && index === current) {
      // Taking its state away and back starts its animation again.
      delete segment.dataset.state
      void segment.offsetWidth
    }
    segment.dataset.state = place(index)
  })

  const screen = screens[current]
  const background = screen?.getAttribute('background')
  body.dataset.background = backgrounds.includes(background) ? background : 'page'
  // A screen's own colour for its text, if the page gave it one, for the bar.
  const text = screen ? getComputedStyle(screen).getPropertyValue('--govuk-app-story-text').trim() : ''
  if (text) body.style.setProperty('--govuk-app-story-bar-text', text)
  else body.style.removeProperty('--govuk-app-story-bar-text')

  body.toggleAttribute('data-open', state.open)
  body.toggleAttribute('data-first', current === 0)
  body.toggleAttribute('data-paused', state.paused || state.holding || document.hidden)
  if (behind) behind.inert = state.open

  if (pause) {
    pause.setAttribute('aria-label', state.paused ? 'Play' : 'Pause')
    pause.querySelector('.govuk-app-story__icon').textContent = state.paused ? 'play_arrow' : 'pause'
  }
  if (position) position.textContent = state.open && screens.length ? `Screen ${current + 1} of ${screens.length}` : ''

  // The frame's status bar is white over a dark screen, and black over a
  // light one, while the story is open.
  const tone = darkBackgrounds.includes(background) ? 'light' : lightBackgrounds.includes(background) ? 'dark' : null
  if (state.open && tone) story.dataset.statusBar = tone
  else delete story.dataset.statusBar
}

/**
 * Shows the screen at `to`, from 0, if it has one, and plays it from its
 * start, even if it's the one showing, as restart does on the first.
 */
function go(story, to) {
  const state = states.get(story)
  const drawn = parts(story)
  if (!state || !drawn || to < 0 || to >= drawn.screens.length) return
  // Focus in the screen being left would be lost when it's hidden, so it
  // goes to the story itself.
  const hadFocus = drawn.screens[state.current]?.contains(document.activeElement)
  const moved = to !== state.current
  state.current = to
  state.paused = false
  show(story, { restart: true })
  if (hadFocus) drawn.body.focus({ preventScroll: true })
  if (!moved) return
  reflect(story)
  announce(story, 'move', { current: to + 1 })
}

/**
 * Opens a story on the screen it's on, coming up over the page, and takes
 * focus, to give back to `opener` when it closes.
 */
function open(story, opener) {
  const state = states.get(story)
  const drawn = parts(story)
  if (!state || !drawn || (state.open && !state.closing)) return
  Object.assign(state, { open: true, presenting: true, closing: false, paused: false, opener })
  delete drawn.body.dataset.closing
  delete drawn.body.dataset.present
  void drawn.body.offsetWidth
  drawn.body.dataset.present = ''
  show(story, { restart: true })
  drawn.body.focus({ preventScroll: true })
  reflect(story)
  announce(story, 'open')
}

/** Closes a story, going down off the page, then gives focus back. */
function close(story) {
  const state = states.get(story)
  const drawn = parts(story)
  if (!state || !drawn || !state.open || state.closing) return
  state.closing = true
  if (reducedMotion.matches) closed(story)
  else drawn.body.dataset.closing = ''
}

/** Once it's gone, it's closed: it says so, and gives focus back. */
function closed(story) {
  const state = states.get(story)
  const drawn = parts(story)
  if (!state || !drawn || !state.closing) return
  Object.assign(state, { open: false, presenting: false, closing: false })
  delete drawn.body.dataset.closing
  delete drawn.body.dataset.present
  show(story)
  state.opener?.focus({ preventScroll: true })
  state.opener = null
  reflect(story)
  announce(story, 'close')
}

/**
 * What setting its open and current attributes does, from outside or as it
 * reflects its own state, which finds it already there.
 */
const update = {
  open(story, value) {
    const state = states.get(story)
    if (!state) return
    if (value === null) {
      close(story)
    } else if (!state.open || state.closing) {
      // What has focus opened it, such as a link to it on the screen
      // behind, unless nothing has.
      const focused = document.activeElement
      const body = story.querySelector('.govuk-app-story__body')
      open(story, focused && focused !== document.body && !body?.contains(focused) ? focused : null)
    }
  },
  current(story, value) {
    const state = states.get(story)
    const drawn = parts(story)
    const to = index(value)
    if (!state || !drawn || !Number.isFinite(to)) return
    const clamped = Math.min(Math.max(to, 0), drawn.screens.length - 1)
    if (clamped !== state.current) go(story, clamped)
  },
}

/** What a button with name="story" does, by its value. */
function act(story, action) {
  const state = states.get(story)
  if (!state) return
  if (action === 'next') go(story, state.current + 1)
  else if (action === 'back') go(story, state.current - 1)
  else if (action === 'restart') go(story, 0)
  else if (action === 'close') close(story)
  else if (action === 'pause') {
    state.paused = !state.paused
    show(story)
  }
}

/** Pauses a story while someone uses something on its screen. */
function pauseForUse(story) {
  const state = states.get(story)
  if (!state || state.paused) return
  state.paused = true
  show(story)
}

/** The open story an event is in, if it's in one. */
function openStory(target) {
  const story = target.closest?.('govuk-app-story')
  return story && states.get(story)?.open ? story : null
}

/** Whether an event is in a story's screens, rather than its bar, or the page behind. */
function inScreens(target) {
  return Boolean(target.closest?.('.govuk-app-story__screens'))
}

document.addEventListener('click', event => {
  const story = openStory(event.target)
  if (!story || !event.target.closest('.govuk-app-story__body')) return
  const state = states.get(story)

  const button = event.target.closest('button[name="story"]')
  if (button) {
    act(story, button.value)
    return
  }
  if (!inScreens(event.target)) return
  // The end of a press held to pause, which isn't a tap.
  if (state.held) {
    state.held = false
    return
  }
  if (event.target.closest(interactive)) {
    pauseForUse(story)
    return
  }
  // A tap: on the left third, back, and anywhere else, on.
  const box = story.querySelector('.govuk-app-story__body').getBoundingClientRect()
  go(story, state.current + (event.clientX - box.left < box.width / 3 ? -1 : 1))
})

// Pressing and holding on a screen pauses it, until it's let go.
document.addEventListener('pointerdown', event => {
  const story = openStory(event.target)
  if (!story || !event.isPrimary || event.button !== 0 || !inScreens(event.target) || event.target.closest(interactive)) return
  const state = states.get(story)
  clearTimeout(state.holdTimer)
  state.holdTimer = setTimeout(() => {
    state.holding = true
    state.held = true
    show(story)
  }, holdDelay)
})

for (const type of ['pointerup', 'pointercancel']) {
  document.addEventListener(type, event => {
    const story = openStory(event.target)
    const state = story && states.get(story)
    if (!state) return
    clearTimeout(state.holdTimer)
    if (state.holding) {
      state.holding = false
      show(story)
    }
  })
}

// Using something on a screen, such as a field, pauses it.
document.addEventListener('focusin', event => {
  const story = openStory(event.target)
  if (story && inScreens(event.target) && event.target.matches(interactive)) pauseForUse(story)
})

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
  // With focus in a story, or one brought up over the page, which takes
  // focus but can't while the page is still hidden as it loads. Keys on the
  // rest of a page showing several open, such as the docs, are left alone.
  const story = (event.target.closest?.('.govuk-app-story__body') && openStory(event.target))
    || [...document.querySelectorAll('govuk-app-story')].find(each => states.get(each)?.open && states.get(each).presenting)
  if (!story) return
  if (event.key === 'Escape') {
    event.preventDefault()
    const link = story.querySelector('a.govuk-app-story__control')
    if (link) link.click()
    else close(story)
    return
  }
  // Arrows move through the story, except in a field, where they move
  // through its text.
  if (event.target.closest('input, textarea, select, [contenteditable]')) return
  const state = states.get(story)
  if (event.key === 'ArrowRight') go(story, state.current + 1)
  else if (event.key === 'ArrowLeft') go(story, state.current - 1)
  else return
  event.preventDefault()
})

// A screen's segment filling up moves the story on, until its last screen.
// Its coming down off the page closes it.
document.addEventListener('animationend', event => {
  const story = event.target.closest?.('govuk-app-story')
  const state = story && states.get(story)
  if (!state) return
  if (event.animationName === 'govuk-app-story-fill' && event.target.closest('.govuk-app-story__segment')?.dataset.state === 'current') {
    go(story, state.current + 1)
  } else if (event.animationName === 'govuk-app-story-dismiss' && event.target.classList.contains('govuk-app-story__body')) {
    closed(story)
  } else if (event.animationName === 'govuk-app-story-present' && state.open && !story.querySelector('.govuk-app-story__body').contains(document.activeElement)) {
    // Brought up as the page loaded, it may have been hidden until the page
    // was ready, when focus can't go to it: so it goes once it's up.
    story.querySelector('.govuk-app-story__body').focus({ preventScroll: true })
  }
})

// Out of sight, such as in another tab, it waits.
document.addEventListener('visibilitychange', () => {
  for (const story of document.querySelectorAll('govuk-app-story')) show(story)
})

// Both elements share one stylesheet, and the icons' font.
const styles = new URL('./story.css', import.meta.url)

await Promise.all([
  defineComponent({
    name: 'story',
    template: new URL('./story.html', import.meta.url),
    styles,
    fonts: [materialSymbols],
    attributes: ['label', 'open', 'present', 'autoplay', 'duration', 'current', 'close-href'],
    prepare: prepareStory,
    update,
  }),
  defineComponent({
    name: 'story-screen',
    template: new URL('./story-screen.html', import.meta.url),
    styles,
    attributes: ['background', 'align', 'duration', 'label'],
    prepare: prepareScreen,
  }),
])
