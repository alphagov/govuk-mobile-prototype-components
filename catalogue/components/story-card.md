# Story card `<govuk-app-story-card>`

GOV.UK app component. **Not in the app yet**: proposed, from a brief for editorial, full-screen stories, with a way back in to one from Home, which has no design yet.

Load: `<script type="module" src="src/components/story-card/story-card.js"></script>`

A way in to a story, on a coloured card at the top of Home, such as Turning 16: see what’s new, so the user can open it again, or for the first time if it didn’t come up by itself. The whole card is one link, and it can be closed.

Attributes:
- `href` (string, required): The story it opens: its id, after a #, such as #turning-16, to bring up a story on the same page, or the address of a page with a story on it.
- `title` (string, required): Its title, in bold, such as Turning 16: see what’s new.
- `level` (2 | 3 | 4, default 2): The title's place in the screen's outline. Drawn as h2 to h4.
- `background` (white | grey | yellow | blue | navy | green | black, default blue): Its colour, one of a story screen's, with black or white text to match. Give it the colour of the story's first screen.
- `dismissible` (boolean, default false): Shows a button to close it, which hides it.
- `name` (string): Tells the card apart when it's closed: its close button's value.

Content: What it says below its title, a sentence. Optionally, a picture beside it, such as an <img>, with slot="image".

Rules:
- Put it at the top of Home, below the header, where the app puts its banners, and only one at a time.
- Say what's in the story in its title, and why it's for the user now, such as Turning 16: see what’s new.
- Let it be closed: it's something to see, not something the user must do.
- Give it the colour of the story's first screen, so opening it feels like going into the card.

Avoid:
- For an alert or a warning, such as an emergency. Instead: `govuk-app-banner` (see ../components/banner.md)
- For a link to a page or service, such as the user's council. Instead: `govuk-app-link-card` (see ../components/link-card.md)
- For a screen in the app, among others. Instead: `govuk-app-grouped-list-row type="navigation"` (see ../components/grouped-list.md)
- For the story itself: a few short screens the user taps through. Instead: `govuk-app-story` (see ../components/story.md)

Example, On blue:
```html
<govuk-app-story-card href="#turning-16" title="Turning 16: see what’s new">A few things you can do now, in five quick screens.</govuk-app-story-card>
```

Example, On yellow, that can be closed:
```html
<govuk-app-story-card href="#turning-16" title="Turning 16: see what’s new" background="yellow" dismissible name="turning-16">A few things you can do now, in five quick screens.</govuk-app-story-card>
```

Docs: https://alphagov.github.io/govuk-mobile-prototype-components/components/story-card/
