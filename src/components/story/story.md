## Where it comes from

A brief for editorial, full-screen stories that a user taps through, as Spotify Wrapped does, and mocks of one for turning 16 made with Figma Make. The mocks are only a guide: their type, buttons and progress bar aren’t the app’s. So the story follows the app where it can. It comes up as the app’s full-screen cover does. Its coloured screens are like the green screen for adding a driver and vehicles account, the same in light and dark. Its screens are written with the library’s own components.

## Moving through it

The user can:

- tap the right of a screen to go on, and the left third to go back
- press and hold a screen to pause it, and let go to carry on
- use the back, pause and close buttons at the top
- press the left and right arrow keys, and Escape to close, on a computer

A button inside a screen moves the story if it’s named `story`. Its value says where to:

| Value | What it does |
| --- | --- |
| `next` | Goes on to the next screen |
| `back` | Goes back to the screen before |
| `restart` | Goes back to the first screen |
| `close` | Closes the story |

```html
<govuk-app-button name="story" value="next">Show me what’s new</govuk-app-button>
```

With `autoplay`, each screen’s segment of the bar fills over its duration, then the story moves on. Using anything on a screen, such as a button that isn’t named `story`, or a field, pauses it until the next screen. It stops on the last screen, rather than closing.

## Opening it over Home

Put Home inside the story, with `slot="behind"`. With `present`, the story comes up over Home as the page opens, and closing it shows Home. Adding `open` brings it up again.

On a page of its own, such as a hand-written prototype, load `story-standalone.js` as well as `story.js`. With it, a link to the story’s id, such as a [story card](/components/story-card/)’s, opens it from its first screen, and `once` brings it up only the first time the page opens in a browser session:

```html
<script type="module" src="components/story/story.js"></script>
<script type="module" src="components/story/story-standalone.js"></script>
```

```html
<govuk-app-story id="turning-16" label="Turning 16" present once autoplay>
  <govuk-app-screen slot="behind">
    <govuk-app-home-header></govuk-app-home-header>
    <govuk-app-story-card href="#turning-16" title="Turning 16: see what’s new">A few things you can do now.</govuk-app-story-card>
  </govuk-app-screen>
  <govuk-app-story-screen background="blue">…</govuk-app-story-screen>
  <govuk-app-story-screen background="yellow">…</govuk-app-story-screen>
</govuk-app-story>
```

To show it again in a new research session, open the page in a new tab or a private window.

## Keeping its place

Whether it’s open, and the screen it’s on, are the prototype’s to know, so the story keeps them in its attributes and says when they change:

- `current` is the screen it’s on, counting from 1. It changes as the story moves, and sends `govuk-app-story-move`, with `detail.current`. Setting it moves the story there.
- `open` is there while it’s open. It’s added as the story opens, which sends `govuk-app-story-open`, and taken away once it has finished closing, which sends `govuk-app-story-close`. Adding it opens the story on the screen it’s on; taking it away closes it, as its close button does.

Each event is sent however the change was made: a tap, a button, a key, moving on by itself, or the attribute. A page that keeps the journey, such as a prototype drawn from a schema, listens for them, and draws the story again with `current` and `open`, so it stays where it was. Setting either attribute moves the story within what it has drawn, so its timer and focus carry on.

## Colours of your own

Each background has text, links and buttons that are readable on it. To use a colour that isn’t one of them, choose the background nearest to it, so links and buttons are drawn for a light or a dark colour, then set your own:

```html
<govuk-app-story-screen background="navy" style="--govuk-app-story-background: #4c2c92; --govuk-app-story-text: #ffffff">
```

Check that the text, links and buttons are still readable on it: nothing checks for you.

## Known differences from the designs

- The mocks draw their progress bar under the Dynamic Island. Here it’s below the status bar, with the buttons under it.
- The mocks show which screen it is, such as 2/5. Here that’s only said to screen readers, as the bar already shows it.
- The mocks’ type is bigger and tighter than the app’s, and their buttons have arrows. Here the type is the app’s Large Title and Body, and the buttons are the app’s own.
- The mocks’ green buttons on blue aren’t readable. On blue, navy and black, the main button is the app’s dark mode green, and on green it’s black, as on the app’s green screens.
- There are no illustrations, or a small capitals label with an icon, such as A little something for you: the library doesn’t have them yet. The example draws the label in Footnote, bold.
