/**
 * The Carousel's measurement-table constants and its pure keyline geometry (the AndroidX `KeylineList`
 * / arrangement-search port), kept free of the renderer, the ripple and the theme. The family's
 * keyline surface is this file; the modules below hold the code.
 *
 * References:
 * - .agents/skills/material-design/references/components/carousel/
 *   {specs,guidelines,accessibility}.md
 * - .agents/skills/material-implementation/source/androidx-material3/carousel/
 *   {Carousel,Keylines,KeylineList,Arrangement,CarouselParallaxScrollEffect}.kt
 */

export * from './keyline-aligned'
export * from './keyline-arrangement'
export * from './keyline-full-screen'
export * from './keyline-hero'
export * from './keyline-list'
export * from './keyline-multi-browse'
export * from './keyline-uncontained'
