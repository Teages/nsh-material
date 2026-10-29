/**
 * Motion transitions — catalog entry (`docs/catalog-rebuild.md` §6 "Styles").
 *
 * "Top level (fade through)" now has a real demo: the same
 * `TRANSITION_FADE_THROUGH` exit → swap → enter sequence the shell plays on
 * a single content tree (B.13). The other five examples stay demo-less:
 * container transform, lateral, enter/exit and skeleton loaders have no
 * applied pattern in the library, and "Forward and backward" (shared axis
 * X) is not used by the shell (§5) — the shell reuses fade through for
 * push/pop until it ships.
 */

import { cleanup, createMotion, signal, Text, View } from "nsh";

import { Button, TRANSITION_FADE_THROUGH } from "../../../src";
import type { Entry } from "../../model";

/** The three top-level pages the demo switches between. */
const PAGES = [
  { id: "library", title: "Library", supporting: "Your saved items, in one place." },
  { id: "settings", title: "Settings", supporting: "Account, privacy and appearance." },
  { id: "search", title: "Search", supporting: "Find anything across the app." },
] as const;

type PageId = (typeof PAGES)[number]["id"];

/** The page after `id` in the demo's cycle. */
function nextPage(id: PageId): PageId {
  const index = PAGES.findIndex((page) => page.id === id);
  return PAGES[(index + 1) % PAGES.length].id;
}

/** A self-contained fade through: the outgoing surface fades out, the
 * content swaps, the incoming surface fades in — one pane the whole time.
 *
 * `requested` updates on every press (the last thing the user asked for);
 * `showing` updates only after the exit, so the marker proves the sequence.
 * A generation guard makes rapid presses latest-wins: an older transition
 * that finishes its exit after a newer press cannot swap or fade in. */
function TopLevelDemo() {
  const showing = signal<PageId>("library");
  const requested = signal<PageId>("library");
  const pane = createMotion();
  let generation = 0;
  let disposed = false;
  cleanup(() => {
    disposed = true;
    pane.stop();
  });

  const requestPage = (id: PageId) => {
    requested.set(id);
    generation += 1;
    const mine = generation;
    void (async () => {
      await pane.play({ ...TRANSITION_FADE_THROUGH.exit });
      if (disposed || mine !== generation) return;
      showing.set(id);
      await pane.play({ ...TRANSITION_FADE_THROUGH.enter });
    })();
  };

  const cycle = () => requestPage(nextPage(requested()));
  const page = () => PAGES.find((item) => item.id === showing()) ?? PAGES[0];

  return (
    <View class="w-full flex-col gap-4">
      <View class="flex-row flex-wrap items-center gap-3">
        <Button variant="filled" label="Switch page" testID="demo-fade-through-trigger" onPress={cycle} />
        <Text class="text-md-label-md text-md-on-surface-variant">
          Showing: {showing()} · Requested: {requested()}
        </Text>
      </View>
      <View
        class="overflow-hidden rounded-md-lg border border-md-outline-variant"
        style={pane.style}
        testID="demo-fade-through-pane"
      >
        <View class="w-full flex-col gap-2 bg-md-primary-container p-6">
          <Text class="text-md-headline-sm text-md-on-primary-container">{page().title}</Text>
          <Text class="text-md-body-md text-md-on-primary-container">{page().supporting}</Text>
          <Text class="text-md-label-sm text-md-on-primary-container opacity-70">
            Fade through — exit, swap, enter.
          </Text>
        </View>
      </View>
    </View>
  );
}

export const entry: Entry = {
  id: "motion-transitions",
  section: "styles",
  group: "Motion",
  title: "Transitions",
  description:
    "Transition patterns connect screens and states so people keep their sense of place while they navigate.",
  spec: "styles/motion/transitions/transition-patterns",
  examples: [
    {
      id: "container-transform",
      title: "Container transform",
      description: "A container grows or shrinks between two states, keeping the content in view.",
      source: "spec",
    },
    {
      id: "forward-and-backward",
      title: "Forward and backward",
      description: "A shared axis X slide for moving into a detail and back out of it.",
      source: "spec",
    },
    {
      id: "lateral",
      title: "Lateral",
      description: "A shared axis slide between siblings at the same level.",
      source: "spec",
    },
    {
      id: "top-level",
      title: "Top level (fade through)",
      description:
        "The library's real fade through (out → swap → in), the same transition the shell plays for top-level section navigation.",
      source: "spec",
      Demo: TopLevelDemo,
    },
    {
      id: "enter-and-exit",
      title: "Enter and exit",
      description: "An element enters or leaves the screen on its own.",
      source: "spec",
    },
    {
      id: "skeleton-loaders",
      title: "Skeleton loaders",
      description: "Placeholder shapes that stand in for content while it loads.",
      source: "spec",
    },
  ],
};
