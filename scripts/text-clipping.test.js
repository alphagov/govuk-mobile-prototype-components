// One-line text that's cut off with an ellipsis must clip only sideways. iOS's
// UILabel is as tall as its font and doesn't clip glyphs, so the tails of g,
// j, p, q and y show below a title's line, even where the line is tight and
// even in a font with long descenders.
//
// Draws each such text in a headless Chromium, as the library has it and then
// with nothing clipped at all, and fails if the two pictures differ.
//
//   npm test

import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { after, before, test } from 'node:test'

import { chromium } from 'playwright'

const root = path.resolve(import.meta.dirname, '..')
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' }

// A whole screen in the phone's frame, so each text is as wide as in a
// prototype. Short titles, which fit, so any difference is the clip's alone.
const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <script type="module" src="/src/frame/frame.js"></script>
  <script type="module" src="/src/components/screen/screen.js"></script>
  <script type="module" src="/src/components/nav-bar/nav-bar.js"></script>
  <script type="module" src="/src/components/tab-bar/tab-bar.js"></script>
  <style>
    /* A line no taller than its text, which leaves the descenders past
       it, as a font with longer ones than the system's does, such as a
       handwriting font. The same on any machine, whatever its fonts. */
    .tight { line-height: 1 !important; }
    /* A root that isn't a screen, as the docs draw a component's examples
       in: a grid, which would let a title grow to its text's width. */
    .grid { display: grid; width: 302px; }
  </style>
</head>
<body>
  <govuk-prototype-frame>
    <govuk-app>
      <govuk-app-screen>
        <govuk-app-nav-bar title="Driving gjpqy" large-title back-href="#"></govuk-app-nav-bar>
        <govuk-app-nav-bar title="Paying gjpqy" back-href="#"></govuk-app-nav-bar>
        <govuk-app-nav-bar title="A long title, going past the edge of the screen, that iOS cuts off" large-title data-long></govuk-app-nav-bar>
        <govuk-app-tab-bar>
          <govuk-app-tab-bar-item icon="home" href="#" selected>Home</govuk-app-tab-bar-item>
          <govuk-app-tab-bar-item icon="settings" href="#">Settings</govuk-app-tab-bar-item>
        </govuk-app-tab-bar>
      </govuk-app-screen>
    </govuk-app>
  </govuk-prototype-frame>
  <govuk-app class="grid">
    <govuk-app-nav-bar title="A long title, going past the edge of the screen, that iOS cuts off" large-title back data-long>
      <govuk-app-nav-bar-item name="edit">Edit</govuk-app-nav-bar-item>
    </govuk-app-nav-bar>
    <govuk-app-nav-bar title="A long title, going past the edge of the screen, that iOS cuts off" back data-long>
      <govuk-app-nav-bar-item name="edit">Edit</govuk-app-nav-bar-item>
    </govuk-app-nav-bar>
  </govuk-app>
</body>
</html>`

let server, browser, tab

before(async () => {
  server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost')
    if (url.pathname === '/') {
      response.writeHead(200, { 'content-type': 'text/html' }).end(page)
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
  browser = await chromium.launch()
  tab = await browser.newPage({ viewport: { width: 600, height: 1000 } })
  await tab.goto(`http://localhost:${server.address().port}/`)
  await tab.waitForSelector('.govuk-app-tab-bar-item__label')
  await tab.evaluate(() => document.fonts.ready)
})

after(async () => {
  await browser?.close()
  server?.close()
})

// The text as drawn, and with nothing clipped, from well above its box to well
// below it, where a descender's tail would be. Only as wide as its box: the
// ellipsis needs it clipped at the sides, which may take a sliver of a
// glyph that leans past its end, as the y of a title that fits does.
async function clipped(selector, index = 0) {
  const element = tab.locator(selector).nth(index)
  await element.scrollIntoViewIfNeeded()
  const box = await element.boundingBox()
  const clip = { x: Math.ceil(box.x), y: box.y - 16, width: Math.floor(box.width) - 1, height: box.height + 32 }
  const drawn = await tab.screenshot({ clip, animations: 'disabled' })
  await element.evaluate(node => { node.style.overflow = 'visible' })
  const unclipped = await tab.screenshot({ clip, animations: 'disabled' })
  await element.evaluate(node => { node.style.overflow = '' })
  return !drawn.equals(unclipped)
}

// Each in its own font, and again with its line as tight as the font's size,
// as a font with longer descenders than the system's would leave it.
async function check(selector, index = 0) {
  assert.equal(await clipped(selector, index), false, `${selector} cuts off its descenders`)
  await tab.locator(selector).nth(index).evaluate(node => node.classList.add('tight'))
  try {
    assert.equal(await clipped(selector, index), false, `${selector} cuts off its descenders when its line is tight`)
  } finally {
    await tab.locator(selector).nth(index).evaluate(node => node.classList.remove('tight'))
  }
}

test('a large title shows its descenders', () => check('.govuk-app-nav-bar__large-title'))

test('a title in the bar shows its descenders', () => check('h1.govuk-app-nav-bar__title'))

test('a tab’s label shows its descenders', () => check('.govuk-app-tab-bar-item__label', 1))

test('a large title is still as tall as its line', async () => {
  const sizes = await tab.locator('.govuk-app-nav-bar__large-title').evaluateAll(titles => titles.map(title => {
    const style = getComputedStyle(title)
    return { height: title.getBoundingClientRect().height, line: parseFloat(style.paddingTop) + parseFloat(style.lineHeight) }
  }))
  for (const { height, line } of sizes) assert.equal(height, line)
})

// Clipped by overflow: hidden, a title in a flex or grid layout could shrink
// below its text's width. Clipped by overflow: clip, it can't unless told to,
// and would push the bar's actions off the screen.
test('a title too long to fit is cut off with an ellipsis, and the bar stays on the screen', async () => {
  const titles = await tab.locator('govuk-app-nav-bar[data-long]').evaluateAll(bars => bars.map(bar => {
    const root = bar.closest('govuk-app')
    const edge = (root.querySelector('.govuk-prototype-frame__phone') || root.closest('.govuk-prototype-frame__phone') || root).getBoundingClientRect().right
    const title = bar.hasAttribute('large-title')
      ? bar.querySelector('.govuk-app-nav-bar__large-title')
      : bar.querySelector('.govuk-app-nav-bar__title')
    const parts = [...bar.querySelectorAll('.govuk-app-nav-bar, .govuk-app-nav-bar__large-title, .govuk-app-nav-bar__actions')]
    return {
      where: `${bar.hasAttribute('large-title') ? 'large' : 'inline'} title in ${root.className || 'a screen'}`,
      cutOff: title.scrollWidth > title.clientWidth,
      textOverflow: getComputedStyle(title).textOverflow,
      within: parts.every(part => part.getBoundingClientRect().right <= edge + 0.5)
    }
  }))
  assert.equal(titles.length, 3)
  for (const title of titles) {
    assert.ok(title.cutOff, `the ${title.where} runs past its box`)
    assert.equal(title.textOverflow, 'ellipsis', `the ${title.where} ends with an ellipsis`)
    assert.ok(title.within, `the ${title.where} keeps the bar on the screen`)
  }
})
