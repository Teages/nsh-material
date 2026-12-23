import antfu from '@antfu/eslint-config'
import nshMaterial from './tools/eslint-rules/index.mjs'
import nshMaterialPlaygrounds from './tools/eslint-rules/playgrounds.mjs'

export default antfu({
  ignores: [
    '.agents/skills/**/*',
    // Visual-test reports: Markdown with prose and code samples, not linted code.
    'issues/**/*',
  ],
  gitignore: { recursive: true },
  typescript: true,
}, {
  // The tool spec suites (ESLint rule specs, the standalone manifest checker's
  // specs) and the release scripts' specs run on Node's built-in runner
  // (`node --test`), not on vitest: `test(...)` from `node:test` is the one form
  // that runs.
  files: [
    'tools/eslint-rules/**/*.test.mjs',
    'tools/manifest/**/*.test.mjs',
    'tools/nsh/**/*.test.mjs',
    '.github/release/**/*.test.ts',
  ],
  rules: {
    'test/consistent-test-it': 'off',
    'test/no-import-node-test': 'off',
  },
}, {
  // Specs keep the suite's existing voice: `test(...)` and the titles already
  // documented in the suite.
  files: [
    'tests/**/*.test.{ts,tsx}',
    'playgrounds/**/*.test.{ts,tsx}',
    'tools/screenshots/**/*.test.{ts,tsx}',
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
  // Component style & engine-footgun guards:
  // - colours and spring stiffness come from the token tree, not literals;
  // - focus rings live in `focusVisibleStyle` (keyboard cue only);
  // - `flexBasis: 0` on a padded node cannot shrink in Taffy;
  // - layout properties in `transitionProperty` invalidate the whole value.
  files: ['src/components/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
        message: 'Hard-coded colour: read it from the token tree (md.sys.color.* / md.comp.* / colorRef) instead.',
      },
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
      {
        selector: 'JSXAttribute[name.name=\'style\'] CallExpression[callee.name=/(?:[Ff]ocus(?:Indicator|Cue|Ring)|Ring)(?:Style)?$/]',
        message: 'A focus ring belongs in `focusVisibleStyle` (the keyboard\'s cue), never in the resting style.',
      },
      {
        selector: 'JSXAttribute[name.name=\'class\'] Literal[value=/focus:(outline|ring)-/]',
        message: 'A focus ring belongs in `focusVisibleStyle` (the keyboard\'s cue), never in a `focus:` utility.',
      },
      {
        selector: 'ObjectExpression:has(> Property[key.name=\'flexBasis\'][value.value=0]):has(> Property[key.name=/^(?:padding|padding(?:Top|Right|Bottom|Left|Start|End|Horizontal|Vertical)|border(?:Top|Right|Bottom|Left|Start|End)Width)$/])',
        message: '`flexBasis: 0` on a PADDED node cannot shrink (Taffy floors the basis at the content): put the grow weight on a padding-free shell.',
      },
      {
        selector: 'Property[key.name=\'stiffness\'][value.type=\'Literal\']',
        message: 'A spring\'s stiffness comes from the token tree (`md.sys.motion.spring.*`), never a literal.',
      },
      {
        selector: 'Property[key.name=\'transitionProperty\'] Literal[value=/(^|,\\s*)(min-|max-)?(width|height|top|right|bottom|left|margin|padding|flex|gap)(\\s*,|$)/]',
        message: '`transitionProperty` has no layout group: name only the mapped CSS properties (color/background-color/border-color, opacity, transform, box-shadow, border-radius, border-width, clip-path) — a layout name invalidates the whole value.',
      },
    ],
  },
}, {
  // The baseline colour table is the one place in `foundation/` a hex literal
  // lives.
  files: ['src/foundation/**/*.{ts,tsx}'],
  ignores: ['src/foundation/theme/tokens/color.ts'],
  rules: {
    'no-restricted-syntax': [
      'error',
      {
        selector: 'Literal[value=/^#[0-9a-fA-F]{3,8}$/]',
        message: 'Hard-coded colour: read it from the token tree (md.sys.color.* / md.comp.* / colorRef) instead.',
      },
    ],
  },
}, {
  files: ['src/**/*.{ts,tsx}'],
  rules: {
    'no-console': 'error',
  },
}, {
  // Path-scoped repository boundary and nsh/MD3E correctness rules.
  name: 'nsh-material/rules',
  plugins: { 'nsh-material': nshMaterial },
  rules: {
    'nsh-material/family-graph': 'error',
    'nsh-material/foundation-independent': 'error',
    'nsh-material/import-allowlist': 'error',
    'nsh-material/layout-animation-guard': 'error',
    'nsh-material/manual-clock': 'error',
    'nsh-material/no-prop-destructuring': 'error',
    'nsh-material/no-src-import': 'error',
    'nsh-material/no-theme-token-import': 'error',
  },
}, {
  // Playground contract rules.
  name: 'nsh-material-playgrounds/rules',
  plugins: { 'nsh-material-playgrounds': nshMaterialPlaygrounds },
  rules: {
    'nsh-material-playgrounds/entry-type-imports': 'error',
    'nsh-material-playgrounds/no-sibling-entry-imports': 'error',
    'nsh-material-playgrounds/render-scope': 'error',
    'nsh-material-playgrounds/render-test-id': 'error',
  },
})
