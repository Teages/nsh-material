/**
 * Test fixture for src/scrollbar.test.tsx — the real-scroll ScrollArea.
 * Long content overflows and drives the scrollbar; short content fits and
 * draws none. Captions echo the REAL ScrollEvent offset/content/viewport
 * and the scrollbar's effective visibility, so the headless suite can
 * assert the fade state without reading View opacity.
 */

import { Text, View, mount, signal } from "nsh";

import { ScrollArea } from "../../src";

function Caption(props: { testID: string; children?: unknown }) {
  return (
    <View testID={props.testID}>
      <Text>{props.children as never}</Text>
    </View>
  );
}

function Rows(props: { count: number }) {
  return (
    <View class="flex-col gap-1 p-2">
      {Array.from({ length: props.count }, (_, i) => (
        <View class="rounded-md-sm border border-md-outline-variant p-2">
          <Text>{`Scroll row ${i + 1}`}</Text>
        </View>
      ))}
    </View>
  );
}

function ScrollbarApp() {
  const offset = signal(0);
  const content = signal(0);
  const viewport = signal(0);
  const barVisible = signal(false);
  const shortOffset = signal(0);
  const shortVisible = signal(false);
  const horizontalOffset = signal(0);
  const horizontalVisible = signal(false);

  return (
    <View class="flex-1 flex-col gap-3 p-4">
      <View testID="sb-area-wrap" style={{ height: 240 }}>
        <ScrollArea
          testID="sb-area"
          scrollbarTestID="sb-bar"
          onScroll={(e) => {
            offset.set(e.offset.y);
            content.set(e.contentSize.height);
            viewport.set(e.size.height);
          }}
          onScrollbarVisibilityChange={(next) => barVisible.set(next)}
        >
          <Rows count={30} />
        </ScrollArea>
      </View>
      <Caption testID="sb-caption">
        offset:{Math.round(offset())} content:{Math.round(content())} viewport:{Math.round(viewport())} visible:
        {barVisible() ? "yes" : "no"}
      </Caption>

      <View testID="sb-short-wrap" style={{ height: 180 }}>
        <ScrollArea
          testID="sb-short-area"
          scrollbarTestID="sb-short-bar"
          onScroll={(e) => shortOffset.set(e.offset.y)}
          onScrollbarVisibilityChange={(next) => shortVisible.set(next)}
        >
          <Rows count={2} />
        </ScrollArea>
      </View>
      <Caption testID="sb-short-caption">
        offset:{Math.round(shortOffset())} visible:{shortVisible() ? "yes" : "no"}
      </Caption>

      <View testID="sb-horizontal-wrap" style={{ height: 100 }}>
        <ScrollArea
          testID="sb-horizontal"
          horizontal
          scrollbarTestID="sb-horizontal-bar"
          onScroll={(e) => horizontalOffset.set(e.offset.x)}
          onScrollbarVisibilityChange={(next) => horizontalVisible.set(next)}
        >
          <View class="flex-row gap-2 p-2">
            {Array.from({ length: 16 }, (_, i) => (
              <View class="h-20 w-24 items-center justify-center rounded-md-md border border-md-outline-variant">
                <Text>{`Card ${i + 1}`}</Text>
              </View>
            ))}
          </View>
        </ScrollArea>
      </View>
      <Caption testID="sb-horizontal-caption">
        offset:{Math.round(horizontalOffset())} visible:{horizontalVisible() ? "yes" : "no"}
      </Caption>
    </View>
  );
}

mount(ScrollbarApp);
