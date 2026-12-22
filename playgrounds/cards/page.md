# Cards

A card groups the content and actions about one subject, in one of the
container treatments: **filled**, **elevated** and **outlined**.

## Static and pressable

Supplying `onPress` is what makes a card a press host; without it the card is a
static, role-less surface. A pressable card becomes one accessibility element
named by its content, so it must hold no buttons, links or other actionable
children — a card with actions inside is a static card.

`onLongPress` is the single-pointer alternative to a drag or a swipe: the caller
opens its own menu there, and the long press never fires `onPress` as well.
`role` picks between a `button` and a `link` press host.
