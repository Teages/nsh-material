# MD3E Catalog rebuild — adviser specification (verbatim) + coordinator contract

This document is the single source of truth for rebuilding the example app
(`App.tsx`) into an m3.material.io-shaped catalog. Section A is the adviser's
specification, reproduced verbatim (Chinese). Section B is the coordinator
contract: concrete file/API decisions, engine rules and phase plan that all
worker agents must follow. Read both fully before editing anything.

---

## A. Adviser specification

# MD3E Catalog 设计规格

## 1. 目标与原则

- **目录结构对齐 m3.material.io**：顶层是 Foundations / Styles / Components；Motion 在 Styles 下面；Components 按官网的六个分组排列。
- **完整列出，如实标注**：官网上有的条目和 catalog 里有的条目全部列出。没有实现的内容，在页面级或示例级显示 "Not implemented"。
- **注册表是唯一的数据源**：导航、索引、详情、占位页和测试都从注册表生成；状态由数据推算，不手写。
- **app 本身也按 M3 实现**：用自己的组件库，采用 M3 window size class 的自适应布局。
- **不动测试夹具**：`playground/fixtures/` 下的组件 fixture（含 `library.tsx`、`button-role.tsx`）保持原样，和 catalog 没有依赖关系。

## 2. 信息架构

### 2.1 顶层

顺序按官网：Foundations、Styles、Components。启动时落在 **Components 索引**。

### 2.2 三层结构

| 层级 | 内容 | 对应官网 |
|---|---|---|
| Section | 顶层目的地 | 顶部导航 |
| Group | 索引页里的分组小标题 | 左侧导航的一级条目 |
| Entry | 详情页 | 具体文档页 |
| Example | 详情页里的一个 section | catalog 的一个 sample，或 spec 里的一种变体 |

### 2.3 Components（分组和顺序同官网）

**Actions**
- Buttons：示例里包含 toggle buttons。
- Button groups
- Extended FAB
- FAB
- FAB menu
- Icon buttons
- Segmented buttons：页面显示 Expressive 已经弃用这个组件的提示，提示用 2.6 节的 `note` 字段表达。
- Split button

**Communication**
- Badges
- Loading indicator
- Progress indicators
- Pull to refresh ✓（catalog only）
- Snackbar
- Tooltips

**Containment**
- Bottom sheets
- Cards
- Carousel ✓
- Dialogs
- Divider
- Lists：示例里包含 swipe to dismiss。
- Scrollbar ✓（catalog only）
- Side sheets ✓

**Navigation**
- App bars：只放 top app bar。
- Navigation bar
- Navigation drawer
- Navigation rail
- Tabs
- Toolbars：floating toolbar，以及 docked toolbar（即 catalog 里的 Bottom app bar）。

**Selection**
- Checkbox
- Chips
- Date pickers：包含 date input 和 date range picker。
- Menus：包含 exposed dropdown menu。
- Radio button
- Scroll field ✓（catalog only）
- Sliders
- Switch
- Time pickers

**Text inputs**
- Search：包含 search bar 和 search view。
- Text fields

### 2.4 Styles（group 是官网的一级条目，entry 是它下面的子页）

| Group | Entries |
|---|---|
| Color | Color roles、Baseline scheme、Dynamic color ✓、Custom brand color ✓ |
| Elevation | Elevation levels（含 Surface） |
| Icons | Icons |
| Motion | Overview（spring 的 motion scheme）、Easing and duration、Transitions |
| Shape | Corner radius scale、Shape library、Shape morph |
| Spacing | Spacing ✓（`md-space-*` 14 个官方 token + demo） |
| Typography | Type scale、Emphasized type ✓（`styles/emphasized-type.tsx` 用 `typeStyle(role, "emphasized")` 渲染全部 15 个角色，可切回 baseline） |

### 2.5 Foundations

| Group | Entries |
|---|---|
| Layout | Window size classes、Canonical layouts、Navigation suite ✓ |
| Interaction | States（hover / focus / pressed / dragged、ripple） |

### 2.6 归入其他条目的 catalog 内容

| catalog 条目 | 去向 |
|---|---|
| ToggleButtons | Buttons 的示例 |
| Bottom App Bar | Toolbars 的示例（docked toolbar） |
| Exposed dropdown | Menus 的示例 |
| Swipe to dismiss | Lists 的示例 |
| Adaptive、Navigation Suite Scaffold | Foundations › Layout |
| Ripple | Foundations › Interaction › States |
| Surface | Styles › Elevation |
| Transitions | Styles › Motion › Transitions |
| Typography | Styles › Typography › Type scale |
| Themes.kt（catalog 的主题切换器） | 不收录（它是工具，不是规范内容）；可以以后再加 |

## 3. 数据模型

```ts
type Section = "foundations" | "styles" | "components";

type Example = {
  id: string;                 // kebab-case，在条目内唯一
  title: string;
  description?: string;
  source: "catalog" | "spec"; // 清单来源，便于追溯
  Demo?: Component;           // 没有 Demo 就显示 "Not implemented"
};

type Entry = {
  id: string;                 // 全局唯一，例如 "buttons"、"motion-transitions"
  section: Section;
  group: string;              // 例如 "Actions"、"Motion"
  title: string;
  description: string;        // 一句话，按官网的 overview 改写
  spec: string;               // 镜像里的相对路径，例如 "components/buttons"
  catalogOnly?: boolean;      // 官网没有单独页面
  note?: string;              // 例如 Segmented buttons 的弃用提示
  examples: Example[];        // 清单永远要写全，即使整个条目都没有实现
};

type Status = "ready" | "partial" | "missing";
// 推算规则：所有示例都有 Demo 为 ready，部分有为 partial，都没有为 missing
```

约束：
- **组件级缺失也要写完整的示例清单**。这样 Carousel 的占位页也能列出它应该有的 6 个示例。
- **只用 `examples` 为空的条目只在一种情况下允许**：清单还没整理好。测试会把它当作待办报告，不算通过。
- **顺序就是显示顺序**：注册表里 group 和 entry 的书写顺序就是显示顺序，不再单独排序。

## 4. 页面规格

### 4.1 Section 索引页

- **结构**：一个 `List`，按 group 分节，每节以 group 名作为 subheader。
- **列表项内容**：
  - headline：条目标题。
  - supporting：一句话描述，下面是覆盖度，例如 "5 of 12 examples"。
  - trailing：状态标签。ready 不显示；partial 显示 "Partial"；missing 显示 "Not implemented"。`catalogOnly` 条目另外显示一个 "Catalog only" 标签。
- **Section 顶部**可以显示该 section 的总覆盖度，例如 "31 of 38 entries implemented"。

### 4.2 详情页

1. **页头**：标题、描述、`note`（如果有）、spec 引用（以文本显示 `m3.material.io/<spec>`，不做外链），以及覆盖度。
2. **示例 section**：每个示例一节。
   - 节标题和说明。
   - 有 Demo 时，放在 `surface-container-low`、`rounded-md-lg` 的展示面板里。
   - 没有 Demo 时，显示示例级占位（见 4.3 节）。
3. **整个条目都没有实现时**，页头下方先显示页面级占位块，然后照常列出所有示例，每一项都是示例级占位。

### 4.3 两种占位

| 种类 | 外观 | 文案 |
|---|---|---|
| 页面级 | `surface-container-highest` 卡片，配图标和 headline | "Not implemented"，下面一行 "This component is part of Material 3 but not yet in this library." |
| 示例级 | 虚线描边（`outline-variant`）的面板，高度和普通示例面板一致 | "Not implemented" |

两种占位都用固定的 testID（见第 7 节）。

### 4.4 Overlay 类示例

Dialog、Sheet、Menu、Snackbar 这类示例，在面板里放一个触发按钮。overlay 本身挂在 app 根节点下。测试夹具已经验证过这种挂法。

## 5. 自适应外壳

断点采用 M3 window size class，替换现在的 768。

| 宽度 | 外壳 |
|---|---|
| Compact（< 600） | 底部 `NavigationBar`，3 个目的地。在索引页上点击条目，以压栈方式进入详情页；详情页顶部是带返回按钮的 `TopAppBar`。 |
| Medium（600–839） | `NavigationRail`，单栏，压栈方式和 Compact 相同。 |
| Expanded（≥ 840） | `NavigationRail`，加上 list-detail 两栏：左栏固定 360pt 显示索引，右栏显示详情。没有选中条目时，右栏显示 section 概览，包括覆盖度和未实现条目的列表。 |

**导航状态**：

```ts
{ section: Section; entry: string | null }
```

- 每个 section 各自记住上一次打开的条目。
- 窄屏下点返回会清空 `entry`。
- 宽屏下切换 section 会恢复该 section 上一次打开的条目。

**过渡动画**：
- 切换 section 用 fade through（top level）。
- 窄屏压栈和返回用 shared axis X（forward and backward）。这个动画如果还没实现，先退回到 fade through。同时 Motion › Transitions 页里 "Forward and backward" 这一项保持 "Not implemented"，两边保持一致。

**其他**：
- safe area 只在根节点处理一次。
- 只挂载一套外壳和一个内容树。沿用现在 `<If>` 互斥挂载的做法。

## 6. 示例清单

清单来自 catalog 或 spec。每一项的状态以“是否有真实 Demo + 库行为”为准（有 Demo 不等于符合规范，见 `docs/expressive-matrix.md` 的逐条 delta）。上一轮遗留的 9 个整组件/整条目缺失项（Carousel、Pull to refresh、Scrollbar、Side sheets、Scroll field 入口、Dynamic color、Custom brand color、Spacing tokens、Navigation suite）现均已实现为真实库 API + 真实 Demo，清单中不再有 **✗**；本轮逐条结论、证据边界与门禁见 `docs/acceptance-2026-10-31.md`，25 条 partial 基线的旧结论仍在 `docs/acceptance-2026-10-30.md`。

### Actions
- **Buttons**
  - Filled、Elevated、Tonal、Outlined、Text
  - Square shape、Animated shape（按下时形状变化）
  - Sizes：XS、S、M、L、XL
  - With icon
  - Toggle buttons：filled、elevated、tonal、outlined，带图标的版本，以及各尺寸
- **Button groups**：Standard group、Custom item、Connected single-select、Connected multi-select、Vertical ✓
- **Extended FAB**：Small、Medium、Large、Text only、Animated expand/collapse
- **FAB**：Small、Medium（baseline）、Large、Animated，以及 color variants（primary、secondary、tertiary、surface）
- **FAB menu**：Basic
- **Icon buttons**
  - Standard、Filled、Tonal、Outlined
  - Toggle versions（每种样式各一个）
  - Tinted
  - Widths：narrow、uniform、wide
  - Sizes：XS 到 XL
  - Animated shape
- **Segmented buttons**：Single-select、Multi-select
- **Split button**：Filled、Tonal、Elevated、Outlined、Uncheckable trailing、With dropdown menu、Text only、Icon only、Sizes：XS 到 XL

### Communication
- **Badges**：Small dot、Large with count、Max count overflow、On navigation item
- **Loading indicator**：Indeterminate、Contained、Determinate、Determinate contained
- **Progress indicators**：Linear、Linear wavy、Circular、Circular wavy，每种都分 determinate 和 indeterminate
- **Pull to refresh**：Basic ✓、With loading indicator ✓、Scaling ✓、Custom indicator ✓
- **Snackbar**：Simple、With action、Indefinite、Multi-line、With dismiss action、Custom
- **Tooltips**
  - Plain、Plain manual invocation
  - Plain with caret（above、below、start、end）✓
  - Rich、Rich manual invocation、Rich with caret ✓

### Containment
- **Bottom sheets**：Modal、Standard、Nested scroll
- **Cards**：Filled、Elevated、Outlined，每种都分 static 和 clickable
- **Carousel** ✓：Multi-browse、Uncontained、Hero、Multi-aspect、Fading（库扩展，hub 无此布局）、With "show all"
- **Dialogs**：Basic、With icon、Custom content、Full-screen ✓
- **Divider**：Horizontal full-width、Inset、Vertical
- **Lists**
  - One-line、two-line、three-line
  - Clickable、Clickable with child action
  - Single selection、Multi selection
  - Segmented ✓、Segmented with expansion ✓
  - Long-press mode change ✓
  - Swipe to dismiss ✓（中途禁用后的复位路径不能 headless 步进，见 docs/expressive-matrix.md）
- **Scrollbar** ✓：Vertical
- **Side sheets** ✓：Standard、Modal

### Navigation
- **App bars**
  - Small、Small with subtitle
  - Center-aligned、Center-aligned with subtitle
  - Adaptive actions
  - Pinned on scroll、Enter-always
  - Medium collapsing、Large collapsing
  - Medium flexible ✓、Large flexible ✓
  - Custom two rows ✓
- **Navigation bar**：Standard、Short ✓、Short with horizontal items ✓、With badges
- **Navigation drawer**：Modal、Standard（permanent）、Dismissible
- **Navigation rail**：Collapsed、Expanded、Modal、Dismissible modal、Responsive、Arrangements（top、center、bottom）、Horizontal
- **Tabs**
  - Primary text、primary icon
  - Secondary text、secondary icon
  - Text with icon、Leading icon
  - Scrollable primary、Scrollable secondary
  - Custom indicator ✓
- **Toolbars**
  - Floating：horizontal、vertical，分 expandable、overflowing、scrollable 三种，以及 with FAB、centered with FAB
  - Docked（bottom app bar）✓：simple、with FAB、overflow、exit-always、arrangements、vibrant（Compose 无 docked 对应物，按 MD3 站点规范实现）

### Selection
- **Checkbox**：Basic、With label、Tri-state、Error、Rounded strokes
- **Chips**
  - Assist、Elevated assist
  - Filter、Elevated filter、Filter with leading or trailing icon
  - Input、Input with avatar
  - Suggestion、Elevated suggestion
  - Corner morphing ✓（androidx ChipShapes 阶梯；hub 无声，默认仍为 hub 的静态 8dp）
  - Chip group：single line、reflow
- **Date pickers**：Docked、Modal dialog、Selectable-dates constraint、Date input ✓、Date range
- **Menus**
  - Basic、Grouped、Cascading ✓、Scrollable
  - Exposed dropdown ✓、Editable exposed dropdown ✓、Multi-autocomplete ✓
- **Radio button**：Single、Radio group
- **Scroll field** ✓：Basic、Time、Unit（通用 `ScrollField` 已抽出；`TimeScroll` 改为组合它，Time pickers 家族继续使用同一实现）
- **Sliders**
  - Continuous、Discrete（steps）
  - Custom thumb、Custom track and thumb
  - Track icons、Centered
  - Range、Range with steps
  - Vertical ✓、Vertical centered ✓
  - Sizes：XS 到 XL
- **Switch**：Basic、With thumb icon
- **Time pickers**
  - Dial ✓、Input、Switchable
  - Vibrant ✓、Vibrant input ✓、Vibrant switchable ✓、Vibrant scroll ✓
  - Uncontained ✓

### Text inputs
- **Search**：Search bar、Full-screen search view、Docked search view
- **Text fields**
  - Filled、Outlined
  - 两种样式各有：icons、placeholder、prefix and suffix、supporting text、error、password、multi-line（text area）
  - Character counter
  - Connected fields ✓

### Styles
- **Color roles**：Primary、Secondary、Tertiary、Error 四组色族；Surface 和各级 surface container；Inverse；Outline。在浅色和深色下并排显示。
- **Baseline scheme**：色板。
- **Dynamic color** ✓：Content-based（真实内容像素 → Celebi + Score）、User-generated（用户选色；系统壁纸源在 nsh 上 DEFERRED）。
- **Custom brand color** ✓：Custom brand。
- **Elevation levels**：Level 0 到 5；Surface tonal elevation。
- **Icons**：Icon set、Sizes（20、24、40、48）。
- **Motion › Overview**：Spatial springs（fast、default、slow）、Effects springs、Standard vs expressive scheme ✓（`createMotionScheme("standard"|"expressive")` 在同一实例上对照，demo 已挂；**全局 theme-level scheme switch 仍缺失**，见 `docs/expressive-matrix.md` 的 MaterialExpressiveTheme + MotionScheme 行——这是两件不同的事：组件级 scheme 可选用已实现，全局主题切换未实现）。
- **Motion › Easing and duration**：Emphasized set、Standard set、Suggested pairs、Duration tokens。
- **Motion › Transitions**：Container transform ✓、Forward and backward ✓、Lateral ✓、Top level（fade through）、Enter and exit ✓、Skeleton loaders ✓。
- **Shape**：Corner radius scale；Shape library；Shape morph。
- **Type scale**：15 个字号角色。

### Foundations
- **Window size classes**：Live readout，实时显示当前宽度所属的 class。
- **Canonical layouts**：List-detail、Supporting pane ✓、Feed ✓（`foundations/canonical-layouts.tsx` 三个示例都有真实 Demo）。
- **Navigation suite** ✓：随窗口宽度在 bar、rail、drawer 之间自动切换（expanded 用 permanent drawer 是项目约定；androidx NavigationSuiteScaffold 在该宽度用 rail，已在 README/验收报告中记录）。
- **States**：Hover、Focus、Pressed、Dragged ✓、Ripple。Dragged 由库自己的拖动控件承载（`foundations/states.tsx` 的真实 `Slider` 拖动手柄：拖动时手柄收窄、value indicator 跟随），不是占位；**Card 专属边界**：Card 的 dragged state-layer token 仍为 `notExposed`（`src/card.test.tsx:316-323` 记录，见 `docs/expressive-matrix.md`）。

## 7. 文件布局与命名

```
playground/
  App.tsx                      # 入口：mount(shell 的 App)；根 App.tsx 只是转发到这里的 stub
  shell.tsx                    # 外壳、导航状态、过渡动画
  model.ts                     # 类型、computeStatus、coverage
  registry/
    index.ts                   # SECTIONS：顺序、标题、图标
    components.ts styles.ts foundations.ts
  entries/
    foundations/<entry-id>.tsx styles/<entry-id>.tsx components/<entry-id>.tsx
                                 # 导出 entry: Entry，Demo 写在同一个文件里；
                                 # 目录按路由 section 分层
  ui/
    index-page.tsx detail-page.tsx
    demo-panel.tsx placeholder.tsx
    status-chip.tsx spec-ref.tsx
```

- **注册表文件只引入各条目文件导出的 `examples`**，自己不写 JSX。
- **testID 约定**：
  - 顶层目的地：`nav-<section>`
  - 索引项：`entry-<id>`
  - 示例 section：`example-<entry>-<example>`
  - 页面级占位：`not-implemented-page`
  - 示例级占位：`not-implemented-<entry>-<example>`
  - 返回按钮：`back`
- **迁移完成后删除 `src/showcase/`**。`src/showcase/ui.tsx` 里的 `DemoSection` 改成 `ui/demo-panel.tsx`。

## 8. 测试

1. **`playground/registry.test.ts`**（纯数据，不打开 app）：
   - id 全局唯一，示例 id 在条目内唯一。
   - 每个条目都有非空的 `examples`。
   - status 推算正确。
   - Segmented buttons 的 `note` 存在。
2. **`App.test.tsx`**：
   - 启动后落在 Components 索引，能看到六个分组的标题。
   - 打开一个 ready 条目（Buttons）：不出现任何 `not-implemented-*`。
   - 打开一个已 ready 的整组件（Carousel）：不出现 `not-implemented-page`，6 个示例都有真实 Demo。
   - 打开一个 partial 条目：示例级占位的数量等于注册表里没有 Demo 的示例数。
   - 窄屏下压栈后返回，回到索引页。
   - 切换到 Styles，能看到 Motion 分组的 3 个条目。
3. **冒烟测试**：遍历所有 entry 打开一遍，检查不抛错。如果耗时太长，按 section 拆成几个测试文件。
4. **现有的 `src/library.test.tsx` 和 `src/*.test.tsx`** 继续使用原来的夹具，不受影响。

## 9. 实施阶段（每一阶段在 `nsh check` 和 `nsh test` 通过后提交一次）

1. **骨架**：`model.ts`、三个注册表文件（只写完整清单，全部不带 Demo）、外壳、索引页、详情页、两种占位、`registry.test.ts`、新的 `App.test.tsx`。到这一步 app 能跑，所有页面都显示 "Not implemented"。
2. **迁移 Actions 分组**：把 `buttons.tsx` 里的 demo 拆进各个条目文件，然后补齐已有组件能直接写出来的示例。
3. **迁移其余组件分组**：Communication 和 Containment、Navigation、Selection 和 Text inputs，每组一次提交。
4. **迁移 Styles 和 Foundations**：来源是 `theme.tsx`、`motion.tsx` 和现有外壳里的 fade through。
5. **清理**：删除 `src/showcase/`，更新 README 里的截图和说明。

## 10. 验收标准

- 官网 `docs/components/` 下的每个组件，以及 2.3 节列出的 catalog only 条目，都能在 app 里找到。
- 每个页面都满足下面三种情况之一：所有示例都有 Demo；部分示例显示示例级占位；整页显示页面级占位，并列出完整的示例清单。
- 状态标签和覆盖度数字全部由注册表推算，代码里没有手写的状态。
- Compact、Medium、Expanded 三档布局在 390pt、700pt、1200pt 宽度下各截一张图检查，浅色和深色都要截。

---

## B. Coordinator contract

Decisions that refine (not contradict) section A. Follow these exactly.

### B.1 Layout deviation

Entries live in section-routed subdirectories,
`playground/entries/<section>/<entry-id>.tsx` (mirroring the three
destinations Foundations / Styles / Components). Entry ids are globally
unique, so imports stay unambiguous while the tree matches the routes.

Foundations **is** included (section A default), with the two groups from §2.5.

### B.2 Files and ownership

```
playground/App.tsx          # mount(App) from ./shell — the real entry
playground/
  model.ts                  # types, status/coverage helpers (no JSX, no data)
  shell.tsx                 # adaptive shell, nav state, transitions
  registry/
    index.ts                # SECTIONS + GROUPS ordering; imports group modules
    group-actions.ts        # one module per group: exports GROUP: CatalogGroup
    group-communication.ts  group-containment.ts  group-navigation.ts
    group-selection.ts      group-text-inputs.ts
    group-color.ts group-elevation.ts group-icons.ts group-motion.ts
    group-shape.ts group-spacing.ts group-typography.ts
    group-layout.ts group-interaction.ts
  entries/<section>/<entry-id>.tsx
                            # ONE module per entry: exports `entry: Entry`
  ui/
    index-page.tsx  detail-page.tsx  demo-panel.tsx
    placeholder.tsx  status-chip.tsx  spec-ref.tsx
  registry.test.ts          # pure-data tests (no app mount)
```

Rules:
- A group module imports its entry modules and lists them in display order:
  `export const GROUP: CatalogGroup = { id: "actions", section: "components", title: "Actions", entries: [buttons, buttonGroups, ...] };`
- `registry/index.ts` imports the group modules and defines
  `export const GROUPS: CatalogGroup[]` (section A display order) plus
  `export const SECTIONS: CatalogSection[]` ({ id, title, icon }) in
  Foundations → Styles → Components order, and derived helpers
  (`groupsOf(section)`, `entryById(id)`, `findEntry`). Adding/removing an
  entry touches exactly one group module.
- Entry module shape (the only convention that matters for migration):

```tsx
// playground/entries/components/buttons.tsx
import type { Entry } from "../model";

function FilledDemo() { return <Row>...</Row>; }

export const entry: Entry = {
  id: "buttons",
  section: "components",
  group: "Actions",
  title: "Buttons",
  description: "Buttons let people take action and make choices with one tap.",
  spec: "components/buttons",
  examples: [
    { id: "filled", title: "Filled", source: "catalog", Demo: FilledDemo },
    { id: "vertical-group", title: "Vertical group", source: "catalog" }, // no Demo => placeholder
  ],
};
```

- `examples` must ALWAYS be the complete checklist from section A §6, in its
  order — even when the whole entry is unimplemented. Where §6 compresses a
  list that §2.4/§2.3 declares as separate entries (Shape), the §2 entry
  split wins: one entry module per entry id, with its own examples. `Demo` is added only
  when the demo actually renders; never add a `Demo` that throws or is a stub.
- `status` is never written by hand: `computeStatus(entry)` derives
  `"ready" | "partial" | "missing"` from `examples`.

### B.3 model.ts (authoritative sketch)

```ts
export type SectionId = "foundations" | "styles" | "components";
export type ExampleSource = "catalog" | "spec";
export type Status = "ready" | "partial" | "missing";

export type CatalogExample = {
  id: string;
  title: string;
  description?: string;
  source: ExampleSource;
  Demo?: Component;
};

export type Entry = {
  id: string;
  section: SectionId;
  group: string;
  title: string;
  description: string;
  spec: string;
  catalogOnly?: boolean;
  note?: string;
  examples: CatalogExample[];
};

export type CatalogGroup = { id: string; section: SectionId; title: string; entries: Entry[] };
export type CatalogSection = { id: SectionId; title: string; icon: IconName };

export const computeStatus = (entry: Entry): Status => ...;
export const demoCount = (entry: Entry): number;      // examples with Demo
export const statusLabel = (status: Status): string;  // "Partial" | "Not implemented" | ""
export const coverageLabel = (entry: Entry): string;  // "5 of 12 examples"
```

No JSX in model.ts. `App.test.tsx`/`registry.test.ts` may import it directly.

### B.4 Shell (section A §5)

- Nav state: `signal<{ section: SectionId; entry: string | null }>` with a
  per-section memory of the last open entry (a plain object map is fine).
- Breakpoints: compact `< 600`, medium `600–839`, expanded `>= 840`, from
  `windowSize()`. Exactly one chrome mounts at a time (mirrored `<If>` with
  function children, as `src/showcase/shell.tsx` already does).
- Compact: `TopAppBar` (back button when an entry is open) + content +
  `NavigationBar` with 3 destinations (testIDs `nav-foundations`,
  `nav-styles`, `nav-components`).
- Medium: `NavigationRail` (testIDs `rail-<section>`) + content, push/pop.
- Expanded: `NavigationRail` + 360pt index column + detail column. No entry
  selected → detail column shows the section overview (coverage + missing
  entries). Index selection does not push.
- Section switch plays fade through (`TRANSITION_FADE_THROUGH` from
  `../../md3/motion`); push/pop on compact/medium may reuse fade through —
  shared axis X stays "Not implemented" in the registry until implemented.
- Safe-area insets only on the root View. One content tree, one overlay host.

### B.5 UI primitives (section A §4)

- `IndexPage({ section })`: `Scroll` → per group a heading + `List` of
  `ListItem`s (headline = title, supporting = description + coverage,
  trailing = `StatusChip`). Section header shows section coverage.
- `DetailPage({ entry })`: header (title, description, `note`, `SpecRef`,
  coverage), then one section per example inside `DemoPanel`; missing
  examples render `ExamplePlaceholder`; `status === "missing"` entries also
  render `PagePlaceholder` under the header.
- `StatusChip({ status, catalogOnly })`: Text-only pill; `ready` renders
  nothing.
- Overlay demos (dialog/sheet/menu/snackbar/tooltip) mount their own host at
  the demo root, as the current showcase pages do.

### B.6 testIDs (must match)

`nav-<section>`, `rail-<section>`, `entry-<entry-id>`, `example-<entry>-<example>`,
`not-implemented-page`, `not-implemented-<entry>-<example>`, `back`,
`index-column` (expanded), `detail-column` (expanded).

### B.7 Engine rules (from src/CONVENTIONS.md — non-negotiable)

- nsh, not React: `View`, `Text`, `Scroll`, `signal`, `computed`, `effect`,
  `Each`, `If`, `mount`, `windowSize`, `token`. All text inside `Text`.
- Component bodies run once: every reactive read must sit inside a JSX
  expression or a `computed()`.
- `class` is layout-only for md3 components; visual overrides go through
  `style`. Never invent style keys outside nsh-core's whitelist.
- Do not touch `src/**`, `playground/` (test fixtures and the catalog),
  `theme.json`, `nsh.json`. The catalog only *consumes* `src`.

### B.8 Migration map (current showcase pages → new entries)

| current page | entries |
|---|---|
| `pages/buttons.tsx` | buttons, icon-buttons, fab, fab-menu, extended-fab, segmented-buttons, split-button, button-groups |
| `pages/selection.tsx` | checkbox, radio-button, switch, slider, chips (also `chips` lives here) |
| `pages/containers.tsx` | cards, badges, divider, progress-indicators, loading-indicator |
| `pages/inputs.tsx` | text-fields, search |
| `pages/navigation.tsx` | app-bars, navigation-bar, navigation-rail, navigation-drawer, tabs, toolbars |
| `pages/lists.tsx` | lists |
| `pages/overlays.tsx` | dialogs, bottom-sheets, snackbar, menus, tooltips, date-pickers, time-pickers |
| `pages/theme.tsx` | styles: color-roles, baseline-scheme, elevation-levels, shape, type-scale, icons |
| `pages/motion.tsx` | styles: motion-overview, motion-easing, motion-transitions |

Demos are copied/adapted, not rewritten from scratch. Keep working demo
logic; only the page chrome and grouping change.

### B.9 Phases (each ends green on the FULL gate, then one commit)

**Commit gate (non-negotiable):** a commit requires the complete `nsh check`
AND the complete `nsh test` (whole repo, currently 426+ tests, ~7 min) to exit
0. Targeted runs (`nsh test App.test.tsx`, `nsh test playground/registry.test.ts`)
are for iteration only and never authorize a commit. Preserve real exit codes
(`set -o pipefail` or `cmd; echo "EXIT:$?"`) — a piped `tail` must not hide a
failure. One designated verifier/committer worker performs full-gate
verification and the commit; during parallel phases nobody else runs
`git commit`, and never push.

1. **P1 skeleton** — model.ts, ui/, shell.tsx, registry/* (all group modules
   pre-created, only the Actions group populated), `registry/inventory.ts`
   (the fixed 58-entry inventory from B.11), every entry module for the
   **Actions** group with its complete example checklist and zero Demos,
   `registry.test.ts`, rewritten `App.test.tsx`, `App.tsx` repointed.
   Commit: `Rebuild catalog skeleton with m3 ia`.
2. **P2 styles + foundations stubs** — remaining entry modules (checklists
   only), style/foundations group modules wired, plus the completeness test
   (all 15 groups populated with their full inventory).
   Commit: `Add styles and foundations catalog entries`.
3. **P3 components demos** — migrate demos for Components section, in
   parallel batches by group; each batch is its own commit, e.g.
   `Migrate actions demos into catalog`.
4. **P4 styles + foundations demos** — `Migrate styles demos into catalog`,
   `Migrate foundations demos into catalog`.
5. **P5 cleanup** — delete `src/showcase/`, update README's screenshot/IA
   section, final full-gate run.
   Commit: `Remove legacy showcase`.

Never bump `version`/`build`. Never commit `.nsh/` or `target/`.

Display-order correction: **Extended FAB precedes FAB** in the Actions group
(inventory.ts, group-actions.ts and the index page). The Actions migration
batch owns that fix; it must keep inventory and group order identical.

### B.12 Example granularity and honest status

A compound §6 row ("Sizes: XS…XL", "Toggle versions", "Widths: narrow /
uniform / wide", "Toggle buttons: filled, elevated, tonal, outlined, with
icon, every size") may stay ONE example **only if its single Demo visibly
renders every sub-item that row's description names** (a Sizes demo shows all
five sizes; a Widths demo shows all three widths). Otherwise the row MUST be
split into one example per visually distinct variant, so the honest gaps stay
visible as example-level placeholders. Never attach one ordinary demo to a
compound row to make the whole family read as implemented.

Splitting a compound row is explicitly allowed during migration: example ids
are free, only entry ids are frozen by B.11. Keep every §6 sub-item
represented in the entry, and keep catalog order.

### B.13 Motion: fade through needs its exit

The shell currently plays only `TRANSITION_FADE_THROUGH.enter`; the exit
phase is missing, so a swap is fade-in rather than fade-through. The shell is
shared, so this is its own task (not part of any parallel demo batch): keep
the single content tree, fade the outgoing pane out, swap, fade the incoming
pane in (a crossfade of two panes would need two live trees and is out of
scope). Untilthen the Motion › Transitions "Top level (fade through)"
example must not be marked ready with a note claiming full fade through;
either implement the exit or leave the gap visible.

### B.10 Done criteria for every phase

- `nsh check` and the full `nsh test` both exit 0 (report the exact tallies).
- No handwritten status labels; every number/label derives from the registry.
- No entry silently loses an example from its checklist.

### B.11 Fixed entry inventory (58 entries — the expected list, NOT derived from the registry)

`Components` — 39
- Actions (8): buttons, button-groups, **extended-fab, fab**, fab-menu, icon-buttons, segmented-buttons, split-button
- Communication (6): badges, loading-indicator, progress-indicators, pull-to-refresh, snackbar, tooltips
- Containment (8): bottom-sheets, cards, carousel, dialogs, divider, lists, scrollbar, side-sheets
- Navigation (6): app-bars, navigation-bar, navigation-drawer, navigation-rail, tabs, toolbars
- Selection (9): checkbox, chips, date-pickers, menus, radio-button, scroll-field, sliders, switch, time-pickers
- Text inputs (2): search, text-fields

`Styles` — 15
- Color (4): color-roles, baseline-scheme, dynamic-color, custom-brand-color
- Elevation (1): elevation-levels
- Icons (1): icons
- Motion (3): motion-overview, motion-easing, motion-transitions
- Shape (3): corner-radius-scale, shape-library, shape-morph
- Spacing (1): spacing
- Typography (2): type-scale, emphasized-type

`Foundations` — 4
- Layout (3): window-size-classes, canonical-layouts, navigation-suite
- Interaction (1): states

`playground/registry/inventory.ts` exports this map
(`EXPECTED_ENTRY_IDS: Record<group-id, string[]>`, in display order) plus
`EXPECTED_TOTALS = { foundations: 4, styles: 15, components: 39, total: 58 }`.

`registry.test.ts` asserts against it — never against the registry itself:
1. every registered entry id is in the inventory (no invented ids);
2. for every group that currently has entries, its entry ids **and order**
   equal that group's inventory list (a partially filled group is a failure);
3. entry ids and example ids are unique; every entry has a non-empty
   `examples` list; `computeStatus`/`coverageLabel` behave on fixtures;
4. an empty group means "not yet populated", which is allowed only until P2,
   where a final test asserts all 15 groups are populated and the totals are
   4 / 15 / 39 / 58.
