/**
 * Containers showcase page: Card (elevated/filled/outlined), Chip (assist,
 * filter, suggestion, input), Linear/Circular progress (determinate +
 * indeterminate), the M3 Expressive wavy indicators (linear bar and
 * circular ring), the M3 Expressive LoadingIndicator (shape-morphing),
 * Badge (pill, dot, 99+ cap) and Divider — interactive where the component
 * takes input.
 */

import { signal, token } from "nsh";
import { Scroll, Text, View } from "nsh";
import { Card } from "../../md3/card";
import { Chip } from "../../md3/chip";
import {
  CircularWavyProgress,
  CircularProgress,
  LinearProgress,
  WavyLinearProgress,
} from "../../md3/progress";
import { ContainedLoadingIndicator, LoadingIndicator } from "../../md3/loading-indicator";
import { Badge } from "../../md3/badge";
import { Divider } from "../../md3/divider";
import { IconButton } from "../../md3/button";
import { Icon } from "../../md3/icon";
import { DemoSection, Row } from "../ui";

const RECIPIENTS = ["alice@example.com", "bob@example.com", "carol@example.com"];

/** Icon stroke for a standard IconButton's unselected state. */
const ICON_UNSELECTED = "md-on-surface-variant";

export function ContainersPage() {
  // Cards.
  const cardPresses = signal(0);

  // Chips.
  const assistPresses = signal(0);
  const filterSale = signal(true);
  const filterFree = signal(false);
  const suggestionPresses = signal(0);
  const recipientsRemoved = signal(0);
  const recipientIndex = signal(0);

  // Badges: press the icon to clear the count, press again to restore.
  const bellCount = signal(3);
  const personCount = signal(99);

  return (
    <Scroll class="flex-1">
      <View class="flex-col gap-8 p-4 pb-8">
        <DemoSection
          title="Cards"
          description="Elevated (shadow), filled (highest container) and outlined. The elevated card is pressable."
        >
          <View class="flex-col gap-3">
            <Card
              variant="elevated"
              onPress={() => cardPresses.update((n) => n + 1)}
              testID="demo-card-elevated"
            >
              <View class="gap-1">
                <Text class="text-md-title-md text-md-on-surface">Elevated card</Text>
                <Text class="text-md-body-md text-md-on-surface-variant">
                  Pressable — with a real state layer on press.
                </Text>
              </View>
            </Card>
            <Card variant="filled" testID="demo-card-filled">
              <View class="gap-1">
                <Text class="text-md-title-md text-md-on-surface">Filled card</Text>
                <Text class="text-md-body-md text-md-on-surface-variant">
                  A static surface for grouped content.
                </Text>
              </View>
            </Card>
            <Card variant="outlined" testID="demo-card-outlined">
              <View class="gap-1">
                <Text class="text-md-title-md text-md-on-surface">Outlined card</Text>
                <Text class="text-md-body-md text-md-on-surface-variant">
                  Surface fill with an outline-variant border.
                </Text>
              </View>
            </Card>
          </View>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Elevated card pressed {cardPresses()} {cardPresses() === 1 ? "time" : "times"}
          </Text>
        </DemoSection>

        <DemoSection
          title="Chips"
          description="Assist opens a shortcut, filters toggle, suggestions answer, input chips are removable."
        >
          <Row>
            <Chip
              variant="assist"
              label="Add to calendar"
              icon={<Icon name="event" size={18} color={token("md-on-surface-variant")} />}
              onPress={() => assistPresses.update((n) => n + 1)}
              testID="demo-chip-assist"
            />
          </Row>
          <Row>
            <Chip
              variant="filter"
              label="On sale"
              selected={filterSale()}
              onPress={() => filterSale.update((v) => !v)}
              testID="demo-chip-filter-1"
            />
            <Chip
              variant="filter"
              label="Free delivery"
              selected={filterFree()}
              onPress={() => filterFree.update((v) => !v)}
              testID="demo-chip-filter-2"
            />
          </Row>
          <Row>
            <Chip
              variant="suggestion"
              label="Sounds good!"
              onPress={() => suggestionPresses.update((n) => n + 1)}
              testID="demo-chip-suggestion"
            />
          </Row>
          <Row>
            <Chip
              variant="input"
              label={RECIPIENTS[recipientIndex()]}
              onDelete={() => {
                recipientsRemoved.update((n) => n + 1);
                recipientIndex.update((i) => (i + 1) % RECIPIENTS.length);
              }}
              testID="demo-chip-input"
            />
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Assist pressed {assistPresses()}× · suggestion {suggestionPresses()}× · {recipientsRemoved()} recipients removed
          </Text>
        </DemoSection>

        <DemoSection
          title="Progress"
          description="Linear and circular indicators: determinate at 25 / 60 / 90 / 70%, plus indeterminate loops. The wavy bar and ring are the M3 Expressive variants — the wave travels one wavelength per second; the wavy ring's indeterminate is the official rotating wavy arc (6 s rotation + sweep choreography)."
        >
          <View class="flex-col w-full gap-3">
            <LinearProgress value={0.25} testID="demo-progress-linear-25" />
            <LinearProgress value={0.6} testID="demo-progress-linear-60" />
            <LinearProgress value={0.9} testID="demo-progress-linear-90" />
            <LinearProgress testID="demo-progress-linear-indeterminate" />
            <WavyLinearProgress testID="demo-wavyprogress" />
          </View>
          <Row>
            <View class="items-center gap-2">
              <CircularProgress value={0.7} size={48} testID="demo-progress-circular-70" />
              <Text class="text-md-label-md text-md-on-surface-variant">70%</Text>
            </View>
            <View class="items-center gap-2">
              <CircularProgress size={48} testID="demo-progress-circular-indeterminate" />
              <Text class="text-md-label-md text-md-on-surface-variant">Indeterminate</Text>
            </View>
            <View class="items-center gap-2">
              <CircularWavyProgress testID="demo-circularwavy" />
              <Text class="text-md-label-md text-md-on-surface-variant">Wavy ring</Text>
            </View>
          </Row>
        </DemoSection>

        <DemoSection
          title="Badges"
          description="Count pills and the small dot, pinned to icon buttons. Tap the bell or person icon to clear its badge; tap again to restore."
        >
          <Row>
            <Badge count={bellCount()} testID="demo-badge-bell">
              <IconButton
                variant="standard"
                icon={<Icon name="bell" size={24} color={token(ICON_UNSELECTED)} />}
                onPress={() => bellCount.update((n) => (n > 0 ? 0 : 3))}
              />
            </Badge>
            <Badge dot testID="demo-badge-mail">
              <IconButton
                variant="standard"
                icon={<Icon name="mail" size={24} color={token(ICON_UNSELECTED)} />}
              />
            </Badge>
            <Badge count={personCount()} testID="demo-badge-person">
              <IconButton
                variant="standard"
                icon={<Icon name="person" size={24} color={token(ICON_UNSELECTED)} />}
                onPress={() => personCount.update((n) => (n > 0 ? 0 : 99))}
              />
            </Badge>
          </Row>
          <Text class="text-md-body-sm text-md-on-surface-variant">
            Bell: {bellCount() > 0 ? String(bellCount()) : "hidden"} · person: {personCount() > 0 ? String(personCount()) : "hidden"}
          </Text>
        </DemoSection>

        <DemoSection
          title="Dividers"
          description="A full-width hairline, then an inset one (72pt indent, aligned with list leading icons)."
        >
          <View class="flex-col w-full gap-3">
            <Text class="text-md-body-md text-md-on-surface">
              Content above a full-width divider.
            </Text>
            <Divider testID="demo-divider-full" />
            <Text class="text-md-body-md text-md-on-surface">
              Content below it, then an inset divider aligned to a 72pt list gutter.
            </Text>
            <Divider inset="start" testID="demo-divider-inset" />
            <Text class="text-md-body-md text-md-on-surface">
              And a final line after the inset divider.
            </Text>
          </View>
        </DemoSection>

        <DemoSection
          title="Loading indicator"
          description="The M3 Expressive shape-morphing indicator: the official seven-shape morph (SoftBurst → Cookie9Sided → Pentagon → Pill → Sunny → Cookie4Sided → Oval) at the androidx 650 ms cadence, with a 90° quarter-turn per morph on a slow global spin. The contained variant wraps the same morph in a filled circle with a track ring."
        >
          <Row>
            <View class="items-center gap-2">
              <LoadingIndicator testID="demo-loadindicator" />
              <Text class="text-md-label-md text-md-on-surface-variant">Default</Text>
            </View>
            <View class="items-center gap-2">
              <LoadingIndicator
                color={token("md-tertiary")}
                testID="demo-loadindicator-tertiary"
              />
              <Text class="text-md-label-md text-md-on-surface-variant">Tertiary</Text>
            </View>
            <View class="items-center gap-2">
              <ContainedLoadingIndicator testID="demo-loadindicator-contained" />
              <Text class="text-md-label-md text-md-on-surface-variant">Contained</Text>
            </View>
          </Row>
        </DemoSection>
      </View>
    </Scroll>
  );
}
