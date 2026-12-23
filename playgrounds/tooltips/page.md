`Tooltip` is the short single-line label pill for an element. `RichTooltip` is the larger card with an optional headline, body text, at most two text actions and an inline link.

## Usage

```tsx
import { signal } from 'nsh'
import { Button, RichTooltip, Tooltip } from 'nsh-material'

function ArchiveActions() {
  const open = signal(false)
  return (
    <>
      <Tooltip
        label="Archive photo"
        trigger="controlled"
        open={open()}
        onDismiss={() => open.set(false)}
      >
        <Button label="Archive" onPress={() => open.set(!open())} />
      </Tooltip>
      <RichTooltip
        headline="Photo archived"
        text="Moved to your archive."
        action={{ label: 'Undo', onPress: undo }}
        anchorLabel="Archive status"
      >
        <Button label="View details" />
      </RichTooltip>
    </>
  )
}
```

## Behavior

- **Reveal**: both tooltips share long press, hover and keyboard focus reveals, plus a quick tap for a persistent rich tooltip. Drive either from the caller with `trigger="controlled"` and `open`. `RichTooltip` also supports `trigger="hover"` for pointer-only reveals, and `Tooltip` accepts a caller `reveal` flag.
- **Wrapper modes**: `wrapper="anchor"` (the default) makes the wrapper one accessibility element that offers the tooltip as a labeled action. `wrapper="neutral"` keeps the wrapper out of the accessibility tree and Tab order so a control inside keeps its own role and focus. A `trigger="longpress"` tooltip on a neutral wrapper is pointer/touch-only by design — use the `anchor` wrapper or `controlled` when keyboard activation is needed.
- **Timing**: `Tooltip`'s hover reveal waits `delay` (default 400ms); `RichTooltip` reveals at once by default (`delay` 0ms). The delay is skipped when the pointer moves on from another tooltip that just closed.
- **Only one at a time**: another tooltip taking the slot asks the first to hide through `onDismiss`.
- **Persistence**: a rich tooltip with an action or link stays until dismissed. Without one it auto-hides after 1500ms by default (`autoHideMs`), and a hover reveal ends when the pointer leaves instead. A plain tooltip is transient the same way unless `persistent` is set: once revealed by hover, focus, long press or the controlled `open`, it stays up until Escape, a press outside or on the anchor, another tooltip taking the slot, or the `open` flag dismisses it.
- **Caret and placement**: `caret` is opt-in and takes `above`, `below`, `start` or `end`. A caret pill keeps its anchor-relative frame; a caret-less pill is an overlay, so no container clips it, it stays inside the window, and an over-long plain label wraps (at 320dp at most) instead of running past the viewport.

## Accessibility

- While a pill is mounted, the trigger is named by `accessibilityDescribedBy` so screen readers read the tooltip after the trigger's name. In `anchor` mode the wrapper carries it; in `neutral` mode the control inside describes itself through a shared scope that `Button`, `IconButton` and `Fab` read.
- An empty tooltip, or one whose text matches the trigger's accessible name after trimming, is skipped to avoid redundant speech. Use `anchorLabel` on a `RichTooltip` whose anchor has no readable text (an icon-only tile); for a `content` body with no headline or text, pass `RichTooltip`'s `accessibilityLabel`.
- Keyboard focus stays on the control the tooltip describes.
