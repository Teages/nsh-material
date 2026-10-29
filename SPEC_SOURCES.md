# SPEC_SOURCES.md — 规范来源索引

M3 Expressive 组件库（`src/md3/`）所依据的每一类 Token 与组件规范的出处、版本锚点、
已确认的规范-实现差异、以及尚未验证的部分。**审计与后续实现都应以本文件为可追溯依据；
凡未列出处或标 `待验证` 的数值不得作为实现依据。**

最后更新：2026-10-28（M3E 规范一致性审计会话）。

---

## 1. 上游规范来源与优先级

| 优先级 | 来源 | 用途 | 版本/锚点 |
|---|---|---|---|
| 1 | Material Design 3 官方规范 <https://m3.material.io/> | 首要依据（视觉、行为、状态、无障碍） | 动态网站，无固定版本号；本地镜像见下 |
| 2 | AndroidX Compose Material3 <https://cs.android.com/androidx/platform/frameworks/support/+/androidx-main:compose/material3/material3/> | Google 官方实现参考（Token、状态、Shape、Motion） | `androidx-main` 分支，2026-10-27 抓取（见 `docs/expressive-matrix.md` §Sources） |
| 3 | Material Web <https://github.com/material-components/material-web> | Web Components 补充参考（**仅 Token 命名**；Expressive 未在 Web 实现，不得视为规范） | 维护模式（m3.material.io/develop/web 官方声明） |
| 4 | Material Color Utilities <https://github.com/material-foundation/material-color-utilities> | 动态颜色 / HCT / Tonal Palette 算法 | 算法经 `color-system.md` §180-253 记录 |

### 本地镜像（spec-of-record for offline audits）

| 文件 | 内容 | 行数 |
|---|---|---|
| `.agents/skills/material-3/references/component-catalog.md` | 组件规范（自 m3.material.io / Compose 整理） | 836 |
| `.agents/skills/material-3/references/typography-and-shape.md` | 字体、Shape、Elevation、Motion | 400 |
| `.agents/skills/material-3/references/color-system.md` | 颜色角色、调色板、动态颜色 | 358 |
| `.agents/skills/material-3/references/theming-and-dynamic-color.md` | 主题与动态颜色 | 484 |
| `.agents/skills/material-3/references/navigation-patterns.md` / `layout-and-responsive.md` | 导航/布局模式 | 546/733 |
| `docs/expressive-matrix.md` | 上一阶段对照 **AndroidX 实时源码**做的组件在场性矩阵（含逐条官方 URL） | — |

- material-3 skill：`hamen/material-3-skill`（GitHub，`skills-lock.json` hash `72d5634…`，2026-10-27 安装）。
- AndroidX 源码抓取记录（逐文件 URL）见 `docs/expressive-matrix.md` §"Sources & method"；
  抓取的 Compose 源文件：`Tooltip.kt`、`FloatingActionButtonMenu.kt`，及 package-summary 的
  组件在场性 grep。**Commit 级锚点未记录**（`?format=TEXT` 抓取未保存 commit hash）→ 已确认差异
  表中 AndroidX 侧引用一律标注为 "androidx-main @ 2026-10-27 fetch"。待验证项如需逐行核对，
  应重新抓取并记录 commit。

### component-catalog.md 章节行号索引（组件规范引用用）

Buttons 15 · Button Sizes (Expressive) 79 · Button Group 91 · FAB 103 · Extended FAB 126 ·
Icon Button 136 · Segmented Buttons 167 · Badge 209 · Progress Indicator 234 · Snackbar 258 ·
Tooltip 285 · Card 294 · Dialog 344 · Bottom Sheet 367 · Side Sheet 370 · Divider 373 ·
Carousel 387 · Checkbox 395 · Chips 419 · Menu 442 · Radio Button 476 · Slider 489 ·
Switch 514 · Text Field 537 · Date Picker 611 · Time Picker 617 · App Bar (Top) 624 ·
Navigation Bar 662 · Navigation Drawer 683 · Navigation Rail 708 · Search 753 · Tabs 760 ·
Toolbar 788 · List 793。
typography-and-shape.md：Type Scale 7（基线表 11，Emphasized 31）· Shape 159（角值 161，
组件映射 193，Shape Morphing 215）· Elevation 224（层级 226，tonal 237，阴影 248，CSS 值
255，组件映射 276）· Motion 287（Spring 289，Easing 301，Duration 317，配对 338）。

---

## 2. Token 分类：Reference / System / Component

当前实现只有 **System Tokens**（语义角色）一层是完整的；Reference 层（基础调色板、字号
原始值）与 System 层合并在 `theme.json`/`nsh.json` 中，**没有 Component Tokens 层**。

| 层 | 规范概念 | 当前实现 | 载体 |
|---|---|---|---|
| Reference | 调色板（tonal palette tone 值）、字体族 | ❌ 无独立层（hex 直接写入 system 角色） | — |
| System — Color | `md.sys.color.*` | ✅ 32 角色 × light/dark | `theme.json` `cssVars` → `bg-md-*`/`text-md-*` 类 |
| System — Shape | `md.sys.shape.corner.*` | ✅ 10 档全（含 Expressive 增档） | `nsh.json` `tailwind.radius` → `rounded-md-*` |
| System — Typescale | `md.sys.typescale.*` | ⚠️ 15 角色 size+line-height 全对；**weight/tracking 未编码**；**Emphasized 15 档缺失** | `nsh.json` `tailwind.fontSize` → `text-md-*` |
| System — Motion | `md.sys.motion.*` | ⚠️ Easing 6 条 + Duration 16 档精确；**Spring 为已文档化的近似值** | `src/md3/motion.ts` 常量（非 CSS var） |
| System — State layers | hover 8% / focus 12% / pressed 12% / dragged 16%；disabled 容器 12% 内容 38% | ❌ 无 Token（部分组件硬编码） | — |
| System — Elevation | level 0-5（CSS 双阴影值 + 组件静止/悬停映射） | ❌ 无 Token（组件用 Tailwind `shadow-sm/md/lg`） | — |
| System — Spacing | 4dp 基网格 | ❌ 无 Token（直接用 Tailwind 间距类；好在 nsh 间距单位=dp，数值体系兼容） | — |
| Component | `md.comp.*`（每组件尺寸/颜色/形状/状态） | ❌ 无（组件内 Tailwind 工具类硬编码） | — |

### 与 Tailwind / NSH 的关系（结论）

- Tailwind 仅为**实现通道**：`md-*` 前缀 token 经 `theme.json`/`nsh.json` 注入 Tailwind
  主题，类名→token 的映射是透明的；**未发现使用 Tailwind 默认调色板、默认 radius、默认
  duration 命名 md 语义的混用**（`grep` 全库 0 处默认色板/硬编码 hex，`icon.tsx` 几何除外）。
- 间距/尺寸类（`h-14`、`px-8`、`gap-2`）为 Tailwind 默认尺度，**数值上与 4dp 网格一致**
  （nsh 单位即 dp），但未以 `md.comp.*` 组件 Token 收口 —— 属结构缺失，非数值错误。

---

## 3. 各类 Token 的规范映射与已确认差异

### 3.1 颜色（theme.json，32 角色）

- **来源**：M3 baseline scheme（seed `#6750A4`）。light/dark 全部 32 值与官方 baseline
  一致（primary `#6750A4`/`#D0BCFF`、surface `#FEF7FF`/`#141218`、outline `#79747E`/
  `#938F99` 等）；与 `color-system.md` §196-253 的 `SchemeContent` 生成算法输出一致。
- **已确认缺失的角色**：
  - `md-surface-tint`（Compose `ColorScheme.surfaceTint`，默认=primary）——做 tonal
    elevation 需要它；
  - 6 个 **Fixed** 角色（`primary-fixed[-dim]`、`on-primary-fixed[-variant]`、
    `secondary-fixed[-dim]`…，color-system.md §88-91 "add-on"）——FAB menu 等场景使用。
- **scrim 用法差异（已核实并修正）**：库内 5 处遮罩原为 `bg-md-scrim/50`
  （dialog/bottom-sheet/navigation-drawer/date-picker/time-picker；menu 内部无 scrim），
  现已修正为 `bg-md-scrim/32`（`md-scrim` token 即 `#000000`，故渲染为黑 32%）。
  出处（androidx-main 逐字抓取核对）：`tokens/ScrimTokens.kt` L25
  `const val ContainerOpacity = 0.32f`（L22 `ContainerColor = ColorSchemeKeyTokens.Scrim`）；
  `Scrim.kt` L87 `ScrimDefaults.color = ScrimTokens.ContainerColor.value.copy(alpha =
  ScrimTokens.ContainerOpacity)`；`ModalBottomSheet.kt` L106
  `scrimColor: Color = BottomSheetDefaults.ScrimColor`（L152 经 `Scrim(...)` 应用）。
- **对比度**：未做 3 档用户对比度（standard/medium/high，color-system.md §266）；静态
  baseline 对比度本身合规（`待验证`：未跑数值比对脚本）。

### 3.2 形状（nsh.json radius）

- **来源**：typography-and-shape.md §161-192。10 档 = 4/8/12/16/20/28/32/48/9999 全对，
  含 Expressive 增档 `large-increased(20)`、`extra-large-increased(32)`、`extra-extra-large(48)`。
- **组件映射（§193）已确认差异**（详细行号见审计报告对应组件行）：
  - Buttons lg/xl 静止 `rounded-md-lg(16)` vs 映射 "Buttons→full"（Expressive 尺寸档是否
    破例 **待验证**）；
  - FAB small=12 / large=32 vs 映射 "FAB→large(16)"（Expressive 按尺寸变角 **待验证**）；
  - TextField 12 vs "Text fields→small(8, top corners)" —— 原确认偏差，已修为
    `rounded-md-sm`（outlined 全角）/ `rounded-t-md-sm`（filled 顶角）；
  - Chips 8(`rounded-md-sm`) vs 映射 "Chips→small(8)" ✓（注意官方 2021 版 chip 为 8dp；
    Expressive 更新未在本地参考中给出新值）；
  - Menu `rounded-md-xs(4)` vs 映射 "Menus→small(8)" —— 原确认偏差，已修为
    `rounded-md-sm`（MenuItem 行内高亮仍为 xs：行受面板 `py-2` 内缩，不触碰面板角，
    行自身圆角映射表无规定，维持 4 不变）；
  - NavigationDrawer 端角 28 vs 映射 "large(16, end corners)" —— 原疑 "与 Compose 28
    冲突待验证"，已修为 `rounded-r-md-lg`。**已逐字核实 androidx-main**（2025 抓取）：
    `NavigationDrawer.kt` L1062-1064 `DrawerDefaults.shape` →
    `NavigationDrawerTokens.ContainerShape`（`tokens/NavigationDrawerTokens.kt` L64-65
    `ShapeKeyTokens.CornerLargeEnd`）→ `tokens/ShapeTokens.kt` L48-54
    `RoundedCornerShape(topEnd/bottomEnd = 16dp, start = 0)` —— Compose 即 16dp 端角，
    本地映射表 16 与 Compose 一致，原 28 为实现偏差；
  - Dialog 28 ✓、BottomSheet 28 top ✓、Snackbar 4 ✓、Badge full ✓、Switch track full ✓、
    Tabs indicator full-top（实现为 3px 条，无 top-rounded 表达）⚠️、SearchBar full ✓。

### 3.3 字体（nsh.json fontSize）

- **来源**：typography-and-shape.md §11-30 基线表。15 档 size/line-height **逐档核对全对**
  （57/64 … 11/16）。
- **已确认差异**：
  - **Tracking 全缺**：规范逐档给出 tracking（display-large −0.25px、title-medium 0.15px、
    body-large 0.5px、label-large 0.1px、label-medium/small 0.5px…）；token 只编码
    size+line-height。组件层 5 处 `tracking-wide`（=0.025em，14px 时 0.35px ≠ 0.1px）、
    1 处正确 `tracking-[0.1px]`（chip.tsx:85）→ 值域不一致且多数不符。
  - **Weight 全缺**：label 系应为 500、title-medium/small 500，其余 400；组件层 8 处
    `font-medium` 为正确实践但无 Token 收口；list 选中态对 body-lg 加 `font-medium`
    （list.tsx:91）无规范依据。
  - **Emphasized 15 档（Expressive）完全缺失**（§31-42）：按钮/选中态应可用 emphasized
    派生。

### 3.4 Motion（src/md3/motion.ts）

- **Easing**：6 条 cubic-bézier 与 typography-and-shape.md §301-316 **逐条一致**（emphasized
  `[0.2,0,0,1]`、emphasized-decelerate `[0.05,0.7,0.1,1]`、emphasized-accelerate
  `[0.3,0,0.8,0.15]`、standard/standard-decelerate/standard-accelerate 同表）。✅
- **Duration**：`DURATION.short1(50)…extraLong4(1000)` 16 档与 §317-337 **逐档一致**。✅
- **Spring**：`SPRING_{FAST,DEFAULT,SLOW}_{SPATIAL,EFFECTS}` 为 **已文档化近似**——本地
  参考只有 "两套 scheme（standard/expressive）×（spatial/effects）" 的定性描述（§289-296），
  无数值；实现自述按 Compose expressive MotionScheme（dampingFraction×stiffness 1400/800/
  380/500）推算。**待验证**：需抓取 `MotionScheme.kt`（androidx）逐值核对。
- **使用纪律**：全库动画取值走 motion.ts；仅 `progress.tsx:624,697` 两条循环
  （1800/1400ms linear）绕过 DURATION 表（自定 indeterminate 节奏，文件内已注释）。
- **系统性缺失**：Dialog/Snackbar/Menu/Tooltip/其余 overlay **无进出场动画**（瞬时挂载/
  卸载）；Tabs/NavigationBar 选中指示器**无位移过渡**；规范要求的 emphasized enter
  （decelerate+medium4）/exit（accelerate+short4）配对（§338）在 overlay 上未使用。

### 3.5 状态层（State layers）—— 最大系统性差异

- 规范：state layer = `on-*` 内容色按 hover 8% / focus 12% / pressed 12% / dragged 16%
  叠加在容器上；disabled = 容器 `on-surface` 12% + 内容 38%。
- 实现：**全库 0 处 `hover:`、0 处 `focus:`**；pressed 用三种自创近似——
  `active:bg-md-primary/90`（容器自淡 10%）、`active:opacity-70/80`（整视图）、
  `bg-md-on-surface/8`（chip.tsx:76、list.tsx:83 —— 最接近规范但用了 hover 档 8% 且仅 2 处）；
  disabled 大体正确（12/38 公式出现在 button.tsx、checkbox、fab 等，IconButton/
  segmented-button 例外地整视图 `opacity-38`）。

### 3.6 Elevation

- 规范：5 级，CSS 双阴影（key+ambient）值在 typography-and-shape.md §255-266；组件静止
  映射表 §276（menus/nav bar=L2、FAB/dialog/search=L3…），hover/focus +1 级。
- 实现：`shadow-sm`(×4)/`shadow-md`(×10)/`shadow-lg`(×5) Tailwind 近似，无一对应 M3 值；
  无 tonal tint（无 `md-surface-tint`）；无 hover/focus 升级路径。

---

## 4. 组件规范符合度

详见 **`docs/records/audit/AUDIT_REPORT.md`**（逐组件矩阵 + 行号证据）。本文件不重复组件级结论。

---

## 5. 尚未验证清单（实现前必须补证）

| 项 | 需要的依据 | 建议动作 |
|---|---|---|
| Expressive 按钮五档高度：**本地目录 §79-90 为 md-web CSS 定制示例（32/40/48/56/64，S 默认），按"Material Web 不作规范"纪律不作为依据**；实现值 32/40/56/96/136 与官方 Expressive 宣传值一致 | Compose `ButtonDefaults`（expressive）或 m3.material.io buttons 页；默认档（S40 vs M56）一并核对 | 抓取 androidx `Button.kt`（expressive API）并记 commit |
| lg/xl 按钮圆角与 label 字号（title-lg/headline-md）、各档 padding | 同上 | 同上 |
| MotionScheme spring 数值（stiffness/damping 六组） | androidx `MotionScheme.kt` | 抓取并替换/确认 motion.ts 注释 |
| LoadingIndicator 多边形集与节奏 | `LoadingIndicatorDefaults` | 同上 |
| SegmentedButton/IconButton 选中态颜色枚举、FAB 变体 token | m3.material.io 组件页（JS 渲染，需浏览器抓取）或 Compose defaults | 浏览器抓取或 Compose 源码 |
| Tabs primary/secondary 几何与指示器规格 | Compose `TabRow` 源码（本地目录 §760-787 无数值） | 抓取 |
| Switch on-thumb 图标规格、thumb 28 pressed 值 | m3.material.io switch / Compose `Switch.kt` | 抓取 |
| Slider stop indicator / halo / labeled / range 细节 | Compose `Slider.kt` expressive | 抓取 |
| Search view（展开态）容器角色与 docked 变体 | m3.material.io search | 抓取 |
| Fixed 角色 6 个 + surface-tint 是否纳入 | Compose `ColorScheme` 全字段 | 抓取后扩 theme.json |

## 6. 版本兼容性说明

- 上游规范在 M3 Expressive（2025-05）后处于 "Compose-first" 状态：同一组件在 Compose /
  Flutter / Web 的 expressive 覆盖度不同（material web 维护模式，Expressive 未上 Web）。
  本库的 Expressive 组件（LoadingIndicator、ButtonGroup、SplitButton、FloatingToolbar、
  FabMenu、Wavy 进度）一律以 **Compose API 为规范源**，Web 实现仅作 Token 命名参考。
- 跟踪上游变化的最小成本路径：订阅 androidx-main `compose/material3` 目录 diff +
  m3.material.io blog（I/O 更新）；本地镜像以 skill 更新（`skills-lock.json`）为节奏。
