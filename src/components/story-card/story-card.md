## Where it comes from

A brief for editorial, full-screen stories, which asks for a way back in to a story from Home. There’s no design for it yet. It sits where the app puts its banners, at the top of Home, and is shaped like them, in one of a story screen’s colours.

## Opening a story

Give it the story’s id, after a `#`, to open a story on the same page over Home, with `story-standalone.js` loaded. Or give it the address of a page with a story on it. See [Story](/components/story/#opening-it-over-home).

## Closing it

Pressing its close button hides it, and adds `dismissed` to it. It sends `govuk-app-story-card-dismiss`, with its `name` as the event’s `detail.name`, as well as the button’s own click. A page that keeps the journey, such as a prototype drawn from a schema, listens for it and draws the card again with `dismissed`, so it stays closed. Give one that can be closed a `name`, to tell it apart.

## Known differences from the designs

- There’s no design yet, so all of it is ours: the size of its type, the arrow, and where the picture goes.
