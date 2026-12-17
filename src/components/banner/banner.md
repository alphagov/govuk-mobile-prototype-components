## Proposed: the warning

The yellow `warning` comes from the future driving designs, not the app, which we have only as a screenshot for now. It may change, or never ship, and its sizes are approximate. Its yellow is GovKit’s `yellowTint80`, as in the designs. They show only light mode, so in dark mode it’s the app’s own dark pair for that yellow, from its state label: dark blue, with yellow text.

The designs’ icon is a steering wheel with a warning sign, which Material Symbols doesn’t have; `warning` is the closest.

## Closing it

Pressing its close button hides it, and adds `dismissed` to it. It sends `govuk-app-banner-dismiss`, with its `name` as the event’s `detail.name`, as well as the button’s own click. A page that keeps the journey, such as a prototype drawn from a schema, listens for it and draws the banner again with `dismissed`, so it stays closed. Give one that can be closed a `name`, to tell it apart.

## Known differences from the app

- Closing a banner hides it straight away: the app’s fades out.
