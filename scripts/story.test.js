// A component may change the app's state itself only if it reflects the
// change in an attribute and announces it with an event (AGENTS.md). A page
// keeping the journey, such as the schema's engine, relies on both: it
// draws a component again from its attributes, and hears from its events.
//
// Checks, in a headless Chromium, that the story, the story card and the
// banner do: that setting their attributes moves them within what they've
// drawn, that every way of changing them sends one event, and that what only
// a page of its own needs stays out of story.js.
//
//   npm test

import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { after, before, beforeEach, describe, test } from 'node:test'

import { chromium } from 'playwright'

const root = path.resolve(import.meta.dirname, '..')
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' }

const scripts = names => names.map(name => `<script type="module" src="/src/components/${name}.js"></script>`).join('\n  ')

// A story over a screen with a link to it and a card, and a banner. Its
// screens are long, so nothing moves on by itself unless a test says so.
const page = (...names) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <script type="module" src="/src/frame/frame.js"></script>
  ${scripts(['screen/screen', 'text/text', 'button/button', 'button-stack/button-stack', 'banner/banner', 'story-card/story-card', ...names])}
</head>
<body>
  <govuk-prototype-frame>
    <govuk-app>
      <govuk-app-story id="tour" label="Tour" autoplay duration="60">
        <govuk-app-screen slot="behind">
          <govuk-app-banner title="Banner" dismissible name="a-banner">Banner text</govuk-app-banner>
          <govuk-app-story-card href="#tour" title="Take the tour" dismissible name="a-card">Three screens</govuk-app-story-card>
          <a id="link" href="#tour">Open the tour</a>
        </govuk-app-screen>
        <govuk-app-story-screen background="blue">
          <govuk-app-text>One</govuk-app-text>
          <govuk-app-button-stack slot="footer">
            <govuk-app-button name="story" value="next">Next</govuk-app-button>
          </govuk-app-button-stack>
        </govuk-app-story-screen>
        <govuk-app-story-screen>
          <govuk-app-text>Two</govuk-app-text>
          <govuk-app-button-stack slot="footer">
            <govuk-app-button name="story" value="close">Done</govuk-app-button>
          </govuk-app-button-stack>
        </govuk-app-story-screen>
        <govuk-app-story-screen>
          <govuk-app-text>Three</govuk-app-text>
        </govuk-app-story-screen>
      </govuk-app-story>
    </govuk-app>
  </govuk-prototype-frame>
</body>
</html>`

const pages = {
  '/story': page('story/story'),
  '/standalone': page('story/story', 'story/story-standalone'),
  '/once': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  ${scripts(['text/text', 'story/story', 'story/story-standalone'])}
</head>
<body>
  <govuk-app>
    <govuk-app-story id="once" label="Once" present once>
      <govuk-app-story-screen><govuk-app-text>One</govuk-app-text></govuk-app-story-screen>
    </govuk-app-story>
  </govuk-app>
</body>
</html>`
}

let server, browser, origin, tab

before(async () => {
  server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost')
    if (pages[url.pathname]) {
      response.writeHead(200, { 'content-type': 'text/html' }).end(pages[url.pathname])
      return
    }
    const file = path.join(root, decodeURIComponent(url.pathname))
    if (!file.startsWith(root) || !fs.existsSync(file)) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(response)
  })
  await new Promise(resolve => server.listen(0, resolve))
  origin = `http://localhost:${server.address().port}`
  browser = await chromium.launch()
})

after(async () => {
  await browser?.close()
  server?.close()
})

/**
 * Opens a page in a new tab, once its story and card are drawn, counting the
 * events the components send, and marking the story's body, which a redraw
 * would replace.
 */
async function load(pathname) {
  await tab?.close()
  tab = await browser.newPage({ viewport: { width: 600, height: 1000 } })
  await tab.goto(origin + pathname)
  await tab.waitForSelector('.govuk-app-story__body', { state: 'attached' })
  await tab.waitForSelector('.govuk-app-story-card')
  await tab.evaluate(() => {
    window.heard = []
    for (const type of ['govuk-app-story-move', 'govuk-app-story-open', 'govuk-app-story-close', 'govuk-app-banner-dismiss', 'govuk-app-story-card-dismiss', 'click']) {
      document.addEventListener(type, event => {
        if (type === 'click' && event.target.closest('button')?.name !== 'dismiss') return
        const button = event.target.closest('button')
        window.heard.push(type === 'click' ? { type, name: button.name, value: button.value } : { type, detail: event.detail })
      })
    }
    document.querySelector('.govuk-app-story__body').dataset.marked = ''
  })
}

const story = () => tab.locator('govuk-app-story')
const heard = type => tab.evaluate(type => window.heard.filter(event => event.type === type), type)
const forget = () => tab.evaluate(() => { window.heard = [] })
const current = () => tab.evaluate(() =>
  [...document.querySelectorAll('govuk-app-story-screen')].findIndex(screen => screen.dataset.state === 'current') + 1)
// Whether the story's body is the one it drew first: drawing the story
// again would replace it, restarting its timer and losing focus.
const sameBody = () => tab.evaluate(() => document.querySelector('.govuk-app-story__body').hasAttribute('data-marked'))
const focusInStory = () => tab.evaluate(() => document.querySelector('.govuk-app-story__body').contains(document.activeElement))

/** Opens the story by its attribute, and waits until it's up. */
async function open() {
  await story().evaluate(element => element.setAttribute('open', ''))
  await tab.waitForFunction(() => document.querySelector('.govuk-app-story__body').getAnimations().length === 0)
}

/** Waits for the story to finish closing, by its close event. */
const closed = () => tab.waitForFunction(() => window.heard.some(event => event.type === 'govuk-app-story-close'))

describe('the story', () => {
  beforeEach(() => load('/story'))

  test('setting current moves it to that screen, without drawing it again', async () => {
    await open()
    await forget()
    await story().evaluate(element => element.setAttribute('current', '3'))
    assert.equal(await current(), 3)
    assert.ok(await sameBody(), 'it was drawn again')
    assert.ok(await focusInStory(), 'focus left the story')
    assert.deepEqual(await heard('govuk-app-story-move'), [{ type: 'govuk-app-story-move', detail: { current: 3 } }])
  })

  test('adding open opens it, and taking it away closes it, without drawing it again', async () => {
    await open()
    assert.ok(await sameBody(), 'opening drew it again')
    assert.ok(await focusInStory(), 'opening didn’t give it focus')
    assert.equal((await heard('govuk-app-story-open')).length, 1)
    await story().evaluate(element => element.removeAttribute('open'))
    await closed()
    assert.ok(await sameBody(), 'closing drew it again')
    assert.equal(await tab.locator('.govuk-app-story__body').isVisible(), false)
    assert.equal((await heard('govuk-app-story-close')).length, 1)
  })

  test('it reflects the screen it moves to in current, and whether it’s open in open', async () => {
    await open()
    await tab.click('.govuk-app-story-screen button[value="next"]')
    assert.equal(await story().getAttribute('current'), '2')
    assert.ok(await sameBody(), 'reflecting current drew it again')
    await tab.click('.govuk-app-story__control[value="close"]')
    await closed()
    assert.equal(await story().getAttribute('open'), null)
  })

  test('each way of moving it sends one move event', async () => {
    await open()
    const box = await tab.locator('.govuk-app-story__body').boundingBox()
    const ways = {
      'a button in a screen': () => tab.click('.govuk-app-story-screen button[value="next"]'),
      'the back button': () => tab.click('.govuk-app-story__back'),
      'a tap on the right': () => tab.mouse.click(box.x + box.width * 0.8, box.y + box.height / 2),
      'a tap on the left third': () => tab.mouse.click(box.x + box.width * 0.1, box.y + box.height / 2),
      'the right arrow': () => tab.keyboard.press('ArrowRight'),
      'the left arrow': () => tab.keyboard.press('ArrowLeft'),
      'its current attribute': () => story().evaluate(element => element.setAttribute('current', '2')),
      // Its segment filling up, made quick, rather than waiting a minute.
      'moving on by itself': async () => {
        await tab.evaluate(() => document.querySelector('.govuk-app-story__segment[data-state="current"]').style.setProperty('--govuk-app-story-duration', '0.2s'))
        await tab.waitForFunction(() => window.heard.some(event => event.type === 'govuk-app-story-move'))
      }
    }
    let at = 1
    for (const [way, move] of Object.entries(ways)) {
      await forget()
      await move()
      const moves = await heard('govuk-app-story-move')
      const now = await current()
      assert.equal(moves.length, 1, `${way} sent ${moves.length} move events`)
      assert.notEqual(now, at, `${way} didn’t move it`)
      assert.deepEqual(moves[0].detail, { current: now }, `${way} sent the wrong screen`)
      at = now
    }
  })

  test('each way of closing it sends one close event, once it has closed, and opening sends one open event', async () => {
    const ways = {
      'its close button': () => tab.click('.govuk-app-story__control[value="close"]'),
      'a button in a screen named story with the value close': async () => {
        await story().evaluate(element => element.setAttribute('current', '2'))
        await tab.click('.govuk-app-story-screen button[value="close"]')
      },
      'Escape': () => tab.keyboard.press('Escape'),
      'taking away its open attribute': () => story().evaluate(element => element.removeAttribute('open'))
    }
    for (const [way, close] of Object.entries(ways)) {
      await forget()
      await open()
      assert.equal((await heard('govuk-app-story-open')).length, 1, `opening before ${way}`)
      await close()
      if (!way.includes('attribute')) assert.equal(await story().getAttribute('open'), '', `${way} took away open before it had closed`)
      await closed()
      // Long enough for a second event, if one were coming.
      await tab.waitForTimeout(100)
      assert.equal((await heard('govuk-app-story-close')).length, 1, way)
      assert.equal(await story().getAttribute('open'), null, way)
    }
  })

  test('reflecting current doesn’t restart the screen’s timer', async () => {
    await open()
    await tab.click('.govuk-app-story-screen button[value="next"]')
    const elapsed = () => tab.evaluate(() =>
      document.querySelector('.govuk-app-story__segment[data-state="current"] .govuk-app-story__fill').getAnimations()[0].currentTime)
    await tab.waitForTimeout(500)
    const before = await elapsed()
    assert.ok(before >= 300, `its timer had run for ${before}ms, not 500ms, since it moved`)
    // As a page keeping the journey would, drawing it again where it is.
    await story().evaluate(element => element.setAttribute('current', '2'))
    assert.ok(await elapsed() >= before, 'setting current to the screen it’s on restarted its timer')
    assert.equal((await heard('govuk-app-story-move')).length, 1, 'setting current to the screen it’s on sent a move event')
  })

  test('on its own, story.js doesn’t open a story from a link to its id', async () => {
    await tab.click('#link')
    await tab.waitForTimeout(100)
    assert.equal(await story().getAttribute('open'), null)
    assert.equal(await tab.locator('.govuk-app-story__body').isVisible(), false)
    assert.equal(new URL(tab.url()).hash, '#tour', 'the link didn’t go to its id')
  })
})

describe('the story with story-standalone.js', () => {
  beforeEach(() => load('/standalone'))

  test('a link to its id opens it from its first screen, and focus goes back to the link when it closes', async () => {
    await story().evaluate(element => element.setAttribute('current', '3'))
    await tab.click('#link')
    await tab.waitForFunction(() => document.querySelector('.govuk-app-story__body').getAnimations().length === 0)
    assert.equal(await story().getAttribute('open'), '')
    assert.equal(await current(), 1)
    assert.ok(await sameBody(), 'opening drew it again')
    assert.equal((await heard('govuk-app-story-open')).length, 1)
    await tab.keyboard.press('Escape')
    await closed()
    assert.equal(await tab.evaluate(() => document.activeElement.id), 'link')
  })

  test('with once, it comes up only the first time in a session', async () => {
    await tab.goto(`${origin}/once`)
    await tab.waitForSelector('.govuk-app-story__body[data-open]', { state: 'attached' })
    assert.equal(await story().getAttribute('open'), '')
    await tab.reload()
    await tab.waitForSelector('.govuk-app-story__body', { state: 'attached' })
    await tab.waitForTimeout(100)
    assert.equal(await tab.locator('.govuk-app-story__body[data-open]').count(), 0)
    assert.equal(await story().getAttribute('open'), null)
  })
})

describe('closing a banner or story card', () => {
  beforeEach(() => load('/story'))

  for (const [name, element, event, value] of [
    ['banner', 'govuk-app-banner', 'govuk-app-banner-dismiss', 'a-banner'],
    ['story card', 'govuk-app-story-card', 'govuk-app-story-card-dismiss', 'a-card']
  ]) {
    test(`its close button hides the ${name}, reflects it in dismissed and says so, as well as clicking`, async () => {
      await tab.click(`.${element}__dismiss`)
      assert.equal(await tab.locator(`.${element}`).isVisible(), false)
      assert.equal(await tab.locator(element).getAttribute('dismissed'), '')
      assert.deepEqual(await heard(event), [{ type: event, detail: { name: value } }])
      assert.deepEqual(await heard('click'), [{ type: 'click', name: 'dismiss', value }])
    })

    test(`a ${name} drawn with dismissed starts hidden, and taking it away shows it`, async () => {
      await tab.evaluate(element => {
        const drawn = document.querySelector(element)
        drawn.insertAdjacentHTML('afterend', `<${element} title="Again" href="#tour" dismissible dismissed>Drawn again</${element}>`)
        drawn.remove()
      }, element)
      assert.equal(await tab.locator(`.${element}`).isVisible(), false)
      await tab.locator(element).evaluate(drawn => drawn.removeAttribute('dismissed'))
      assert.equal(await tab.locator(`.${element}`).isVisible(), true)
      assert.deepEqual(await heard(event), [])
    })
  }
})
