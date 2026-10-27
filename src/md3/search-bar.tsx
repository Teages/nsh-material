/**
 * MD3 search bar for nsh: `SearchBar`, the persistent search field of the
 * top app bar area (.agents/skills/material-3/references/component-catalog.md
 * §Search — "search bar" pattern; implemented with MD3 shape, color and
 * elevation tokens as the catalog suggests for custom stacks).
 *
 * Look: 56 high pill (`rounded-md-full`) on `md-surface-container-high`
 * with a level-1 shadow (`shadow-sm`); `hint` upgrades it to the elevated
 * look (`shadow-md`). A leading `search` icon in `md-on-surface-variant`,
 * a transparent single-line input (`md-on-surface` text, return key
 * labeled "search"), and — only while the value is non-empty — a trailing
 * clear button (a 32px circular target, hitSlop 4 → 40pt effective) that
 * calls `onChange?.("")`.
 *
 * The bar itself is not pressable; it hosts the base `Input` directly
 * (role="search" on the container for assistive tech).
 */

import { token } from "nsh";
import { Input } from "nsh/base";
import { View } from "nsh";
import { Icon } from "./icon";

export interface SearchBarProps {
  /** The controlled query text. */
  value: string;
  /** Called with the next text on every edit (and with "" on clear). */
  onChange?: (next: string) => void;
  /** Shown while the query is empty. */
  placeholder?: string;
  /** Elevated look: a stronger shadow (`shadow-md`; default `shadow-sm`). */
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
      class={`h-14 flex-row items-center gap-3 rounded-md-full bg-md-surface-container-high px-4 ${
        props.hint ? "shadow-md" : "shadow-sm"
      } ${props.class ?? ""}`}
      style={props.style}
    >
      <Icon name="search" size={24} color={token("md-on-surface-variant")} />
      <Input
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder}
        returnKeyType="search"
        class="min-w-0 flex-1 bg-transparent text-md-body-lg text-md-on-surface placeholder:text-md-on-surface-variant"
      />
      <If when={props.value !== ""}>
        <View
          role="button"
          accessibilityLabel="Clear search"
          hitSlop={4}
          onPress={() => props.onChange?.("")}
          testID={props.testID != null ? `${props.testID}-clear` : undefined}
          class="h-8 w-8 items-center justify-center rounded-md-full active:bg-md-on-surface/12"
        >
          <Icon name="close" size={20} color={token("md-on-surface-variant")} />
        </View>
      </If>
    </View>
  );
}
