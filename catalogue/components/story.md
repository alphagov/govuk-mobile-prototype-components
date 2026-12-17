# Story `<govuk-app-story>`

GOV.UK app component. **Not in the app yet**: proposed, from a brief for editorial, full-screen stories, and Figma Make mocks of one for turning 16, which are only a guide: their type, buttons and progress bar aren't the app's.

Load: `<script type="module" src="src/components/story/story.js"></script>`

Takes over the whole screen to tell the user something in a few short, bold screens they tap through, one at a time, as Spotify Wrapped does, such as what changes when they turn 16. A bar at the top shows how far through they are. It can move on by itself, and the user can go back, pause or close it.

Attributes:
- `label` (string): Its name for screen readers, such as Turning 16.
- `open` (boolean, default false): Shows it already open, as on a page of its own, or to show one of its screens in a screenshot.
- `present` (boolean, default false): Brings it up from the bottom when the page loads, over the screen with slot="behind", such as Home the first time the app opens.
- `once` (boolean, default false): With present, brings it up only the first time the page loads in this browser session, remembered by the story's id, which it needs. Each research participant, in a new tab or browser, sees it come up again.
- `autoplay` (boolean, default false): Moves on to the next screen by itself once the current one's segment of the bar fills, and draws a pause button. Without it, the user moves on themselves. It never moves on by itself for a user who has asked their device to reduce motion.
- `duration` (string, default 8): With autoplay, how many seconds each screen shows before it moves on, such as 6. A screen can have its own.
- `current` (string, default 1): The screen it starts on, counting from 1. Opened from a link or a card, it starts from the first.
- `close-href` (string): Makes its close button a link to this page, for a story on a page of its own. Without it, closing takes it down off the screen behind.

Content: Its screens, <govuk-app-story-screen> elements, in order. Optionally, the screen it opens over, a <govuk-app-screen> with slot="behind", such as Home with a story card that opens it again.

Part `<govuk-app-story-screen>`: One screen of the story: anything from the library, at its top, middle or bottom, on one of GOV.UK's colours, with buttons with slot="footer" pinned below. A button inside it with name="story" moves the story by its value: next, back, restart or close.

Attributes:
- `background` (page | white | grey | yellow | blue | navy | green | black, default page): Its colour. page is the app's own, light or dark. The others are GOV.UK's colours, the same in light and dark, with black or white text to match, and links and buttons readable on them: on green the main button is black, as on the app's green screens. To use a colour of the prototype's own, set --govuk-app-story-background and --govuk-app-story-text in its style, as well as the background nearest to it, for its links and buttons: then whether they're readable is up to the prototype.
- `align` (start | center | end, default start): Where its content sits in the room it has: start at the top, below the bar, center in the middle, and end at the bottom, above its footer.
- `duration` (string): How many seconds this screen shows before the story moves on, in place of the story's duration, such as 12 for one with more to read.
- `label` (string): The screen's name for screen readers. Leave it off if it has a heading.

Rules:
- Keep it short: five or six screens, each one idea, with a heading and a line or two. It's read at a glance, not studied.
- Give the first screen a button to start, such as Show me what's new, and the last a way out, such as Done, with close, or to see it again, with restart.
- With autoplay, give each screen long enough to read: 8 seconds for a heading and a line, more for a screen with more on it. Using anything on a screen pauses it.
- Open it from a link to its id, such as a story card's href="#turning-16", to bring it up over the screen behind.
- Don't rely on colour to say anything: say it in the screen's words too.
- Write each screen's content with the library's components: heading, text, grouped list, button stack. Its colours, and the type, are the story's to set.

Avoid:
- For one screen that takes over the app until it's finished, such as adding an account. Instead: `govuk-app-full-screen-cover` (see ../components/full-screen-cover.md)
- For a task the user finishes or cancels before going back, such as agreeing to terms. Instead: `govuk-app-sheet` (see ../components/sheet.md)
- For something the user must read, or act on, to carry on. Instead: Put it in a screen of the journey itself, which doesn't move on by itself
- For a way in to a story from Home. Instead: `govuk-app-story-card` (see ../components/story-card.md)

Example, A screen on blue, moving on by itself:
```html
<govuk-app-story open autoplay current="1" label="Turning 16">
  <govuk-app-story-screen background="blue" align="end">
    <govuk-app-heading level="1" size="large-title">You’re turning 16 soon</govuk-app-heading>
    <govuk-app-text>That means there are some new things you can do. Let’s take a look.</govuk-app-text>
    <govuk-app-button-stack slot="footer">
      <govuk-app-button name="story" value="next">Show me what’s new</govuk-app-button>
    </govuk-app-button-stack>
  </govuk-app-story-screen>
  <govuk-app-story-screen>
    <govuk-app-heading level="1" size="large-title">What to expect</govuk-app-heading>
  </govuk-app-story-screen>
  <govuk-app-story-screen background="yellow">
    <govuk-app-heading level="1" size="large-title">Your free bus pass</govuk-app-heading>
  </govuk-app-story-screen>
</govuk-app-story>
```

Example, The last screen, on green, centred:
```html
<govuk-app-story open current="2" label="Turning 16">
  <govuk-app-story-screen background="blue">
    <govuk-app-heading level="1" size="large-title">You’re turning 16 soon</govuk-app-heading>
  </govuk-app-story-screen>
  <govuk-app-story-screen background="green" align="center">
    <govuk-app-heading level="1" size="large-title" align="center">Ready for 16</govuk-app-heading>
    <govuk-app-text align="center">You’ve got the essentials. We’ll be here when you’re ready for the next step.</govuk-app-text>
    <govuk-app-button-stack slot="footer">
      <govuk-app-button name="story" value="close">Done</govuk-app-button>
      <govuk-app-button variant="grouped-secondary" name="story" value="restart">See it again</govuk-app-button>
    </govuk-app-button-stack>
  </govuk-app-story-screen>
</govuk-app-story>
```

Docs: https://alphagov.github.io/govuk-mobile-prototype-components/components/story/
