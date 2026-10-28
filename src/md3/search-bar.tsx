/**
 * MD3 search bar for nsh: `SearchBar`, the persistent search field of the
 * top app bar area (.agents/skills/material-3/references/component-catalog.md
 * §Search — "search bar" pattern; implemented with MD3 shape, color and
 * elevation tokens as the catalog suggests for custom stacks).
 *
 * Look: 56 high pill (`rounded-md-full`) on `md-surface-container-high`,
 * resting at M3 Level 3 — the dual key+ambient `ELEVATION.L3` shadow
 * (./tokens; mapping table §276, L3 row "search") in BOTH states: the
 * official hint elevation for search is the same Level 3, so the old
 * `shadow-sm`/`shadow-md` hint dual-tier is gone. A leading `search` icon
 * in `md-on-surface-variant`,
 * a transparent single-line input (`md-on-surface` text, return key
 * labeled "search"), and — only while the value is non-empty — a trailing
 * clear button (a 32px circular target, hitSlop 4 → 40pt effective) that
 * calls `onChange?.("")`.
 *
 * The bar itself is not pressable; it hosts the base `Input` directly
 * (role="search" on the container for assistive tech).
 *
 * State layer (audit FIX-1b): the container carries a hover-only MD3 state
 * layer — an `md-on-surface` 8% tint on an absolute overlay clipped to the
 * pill (`duration-150` = DURATION.short3). No focus/pressed tint: focus is
 * already expressed by the native input, and the bar itself takes no
 * presses. (The clear button keeps its correct 12% pressed tint.)
 */

import { token } from "nsh";
import { Input } from "nsh/base";
import { View } from "nsh";
import { Icon } from "./icon";
import { ELEVATION, rippleColor } from "./tokens";
import { TYPESCALE, typeStyle } from "./typography";

export interface SearchBarProps {
  /** The controlled query text. */
  value: string;
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (next: string) => void;
  /** Shown while the query is empty. */
  placeholder?: string;
  /** Legacy hint state. The official hint elevation is the same M3 Level 3
   * as the rest state, so this prop no longer changes the look (kept for
   * API compatibility; see the header's elevation note). */
  hint?: boolean;
  /** Extra classes, merged after the component's own (can override). */
  class?: string;
  /** Extra style, merged over the component's own. */
  style?: any;
  testID?: string;
}

/** The MD3 search bar: a pill-shaped query field with a clear button. */
export function SearchBar(props: SearchBarProps) {
  return (
    <View
      role="search"
      testID={props.testID}
      class={`group h-14 flex-row items-center gap-3 rounded-md-full bg-md-surface-container-high px-4 ${
        props.class ?? ""
      }`}
      // Elevation (mapping table §276, L3 row "search"): rest = M3 Level 3
      // (ELEVATION.L3, ./tokens — dual key+ambient shadow) in BOTH states;
      // the official hint elevation is the same level, so no hint tier.
      style={[{ boxShadow: ELEVATION.L3 }, props.style]}
    >
      <View
        pointerEvents="none"
        class="absolute inset-0 rounded-md-full bg-md-on-surface/0 transition-colors duration-150 group-hover:bg-md-on-surface/8"
      />
      <Icon name="search" size={24} color={token("md-on-surface-variant")} />
      <Input
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder}
        returnKeyType="search"
        class="min-w-0 flex-1 bg-transparent text-md-body-lg text-md-on-surface placeholder:text-md-on-surface-variant"
        style={typeStyle(TYPESCALE.bodyLg)}
      />
      <If when={props.value !== ""}>
        <View
          role="button"
          accessibilityLabel="Clear search"
          hitSlop={4}
          onPress={() => props.onChange?.("")}
          testID={props.testID != null ? `${props.testID}-clear` : undefined}
          class="h-8 w-8 items-center justify-center rounded-md-full hover:bg-md-on-surface/8 focus:bg-md-on-surface/12 active:bg-md-on-surface/12"
          android={{ ripple: { color: rippleColor("md-on-surface"), foreground: true } }}
        >
          <Icon name="close" size={20} color={token("md-on-surface-variant")} />
        </View>
      </If>
    </View>
  );
}
