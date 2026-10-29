/**
 * `SpecRef` — where a detail page's checklist comes from (§4.2): the m3
 * mirror path as plain text. No link: the app has no browser page to send
 * people to, and the path is the provenance record.
 */

import { Text } from "nsh";

export function SpecRef(props: { spec: string }) {
  return (
    <Text class="text-md-body-sm text-md-on-surface-variant" testID="spec-ref">
      m3.material.io/{props.spec}
    </Text>
  );
}
