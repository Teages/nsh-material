import antfu from '@antfu/eslint-config'

export default antfu({
  ignores: [
    '.agents/skills/**/*',
    // Visual-test reports: Markdown with prose and code samples, not linted code.
    'issues/**/*',
  ],
  gitignore: { recursive: true },
  typescript: true,
}, {
  // Specs keep the suite's existing voice: `test(...)` and the titles already
  // documented in AGENTS.md and the ownership audit. The test lint presets'
  // `it`/lowercase preferences would rewrite ~900 call sites and every
  // reported test name for no behavioural gain.
  files: [
    'tests/**/*.test.{ts,tsx}',
    'playground/tests/**/*.test.{ts,tsx}',
    'screenshots/**/*.test.{ts,tsx}',
  ],
  rules: {
    'test/consistent-test-it': 'off',
    'test/prefer-lowercase-title': 'off',
  },
}, {
  // Keep JSX text and its interpolations on one line: splitting them drops
  // the literal space between them ("Level: {n}" would render "Level:n").
  rules: {
    'style/jsx-one-expression-per-line': 'off',
  },
}, {
  // The token tree and its resolvers are the ONLY place a colour may live.
  // A hex literal in a renderer (or in a definition that should read a role)
  // drops that row out of the theme silently, and the headless suite no longer
  // probes rendered colours to catch it (AGENTS.md: never test the wiring).
  //
  // NOTE: the scope is EVERY file under components/, not `index.tsx` + the
  // token tables it used to be. A family is split by layer (CONVENTIONS.md
  // "Repo layout"), so the renderers now live in `<layer>.tsx` and the
  // resolvers in `data.ts`/`layout.ts`/`styles.ts` — a file-name scope would
  // let exactly the code this rule guards leave the guard.
  files: ['src/components/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
        message: 'Hard-coded colour: read it from the token tree (md.sys.color.* / md.comp.* / colorRef) instead.',
      },
      // The focus ring is the KEYBOARD cue (src/CONVENTIONS.md: "The ring is
      // the KEYBOARD cue"). `focusStyle` is the focus on ANY keyboard focus and
      // `hoverStyle`/`activeStyle` are no focus at all, so a ring there shows
      // after a mouse click (the menu-row bug this rule keeps out).
      {
        selector: 'JSXAttribute[name.name=/^(hoverStyle|focusStyle|activeStyle|focusWithinStyle|disabledStyle)$/] Property[key.name=\'outlineWidth\']',
        message: 'A focus ring belongs in `focusVisibleStyle` (the keyboard\'s cue), never in another state style.',
      },
      {
        selector: 'JSXAttribute[name.name=/^(hoverStyle|focusStyle|activeStyle|focusWithinStyle|disabledStyle)$/] Property[key.name=\'outlineStyle\'][value.value=\'solid\']',
        message: 'A focus ring belongs in `focusVisibleStyle` (the keyboard\'s cue), never in another state style.',
      },
      {
        selector: 'JSXAttribute[name.name=/^(hoverStyle|focusStyle|activeStyle|focusWithinStyle|disabledStyle)$/] SpreadElement > CallExpression[callee.name=/[Ff]ocus(Indicator|Cue|Ring)$/]',
        message: 'A focus ring belongs in `focusVisibleStyle` (the keyboard\'s cue), never in another state style.',
      },
      // `transitionProperty` holds CSS names the engine maps to its transition
      // groups (colour, opacity, transform, shadow, shape, clip-path). A layout
      // property is not one of them, and naming it makes the WHOLE value an
      // invalid style — the colour/shape half it was bundled with goes dead too
      // (the text-field underline's and the standard button-group's did).
      {
        selector: 'Property[key.name=\'transitionProperty\'] Literal[value=/(^|,\\s*)(min-|max-)?(width|height|top|right|bottom|left|margin|padding|flex|gap)(\\s*,|$)/]',
        message: '`transitionProperty` has no layout group: name only the mapped CSS properties (color/background-color/border-color, opacity, transform, box-shadow, border-radius, border-width, clip-path) — a layout name invalidates the whole value.',
      },
    ],
  },
})
