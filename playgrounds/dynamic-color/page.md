Dynamic color derives a scheme from a source color rather than shipping fixed
values. Content-derived and user-generated sources are shown here.

**Content-based**: a cover is the content, and its own opaque pixels go
through the official extraction path — Celebi quantization, then Score
ranking — to become a source colour, which generates the scheme. Changing the
cover changes the content, so it changes the scheme; the pixels are drawn and
extracted from the same data, never hardcoded.

**User-generated**: the person chooses a source colour, and the roles
regenerate from it at runtime. The colour field applies while Content is
`none`; a cover that is selected supplies the source instead.

Wallpaper ingestion is deferred: nsh exposes no system-wallpaper or
platform dynamic-color API, so a person's chosen colour is the real
user-generated path this platform allows. The **Variant** knob selects the
official variant algorithm; a source that is not a colour is explained rather
than generated.
