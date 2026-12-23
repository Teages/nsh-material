---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "NSH Material"
  text: "Material 3 Expressive for nsh"
  tagline: "A pure-TSX Material Design 3 Expressive component library and reactive token system for nsh apps, with live native-identical playgrounds."
  actions:
    - theme: brand
      text: Get Started
      link: /guide/
    - theme: alt
      text: Components
      link: /components/
    - theme: alt
      text: Styles
      link: /styles/
    - theme: alt
      text: Foundations
      link: /foundations/

features:
  - title: Pure TSX nshm
    details: No build step, zero runtime dependencies, no bundled fonts or assets, and no capabilities required. Side-effect-free modules are tree-shakeable, so apps bundle only what they import.
  - title: Reactive md.* tokens & dynamic color
    details: Full md.ref, md.sys and md.comp token tree with HCT/CAM16 color schemes, contrast layers, baseline and emphasized typescale roles, morphable shapes, and expressive springs.
  - title: Live native-identical playgrounds
    details: Every entry embeds the same nsh app compiled for the web, behind knobs and URL-addressable state, so what you see is what iOS, Android and the desktops render.
---
