# nsh 上游能力提议（M3 Expressive 实现驱动）

来源：`docs/records/audit/AUDIT_REPORT.md` §3 能力缺口分析（2026-10-28）。nsh v0.3.0（vendored，
submodule `fe02208a`）。按影响排序；前两项在本库已有可用变通，属增强项而非阻塞项。

---

## 提案 1：AnimatedValue 绑定布局尺寸（bind_width / bind_height）

**需求**：M3 Expressive 大量组件语义是"尺寸随交互/状态弹性变化"——ButtonGroup 按压扩展
（`ButtonGroupScope.animateWidth`）、FloatingToolbar 收展形变、NavigationDrawer 宽度过渡、
SearchBar→SearchView 形变、Slider value-label 宽度自适应。

**现状**：`AnimatedValue` 可绑定 opacity、颜色（background/border/text/shadow）、transform
全部通道、canvas 与滚动/手势，**唯独没有 width/height 绑定**（`.nsh/types/nsh/index.d.ts`
无 `bind_width/bind_height` 导出；Rust 侧同理）。

**现有变通**（本库已在用）：`LayoutAnimation.configureNext({ type: "spring", springDamping })`
——代价：① 整个 commit 共用一条曲线，无法逐元素差异化；② 无法带初速度衔接手势；
③ 无法中途重定目标（transition 语义有，spring 连续性没有）。

**提议**：`AnimatedValue` 增加 width/height 绑定通道（`bind_width(&value)` /
`style={{ width: av }}`），与 translate/scale 同级走 UI thread 布局。实现上布局重算每帧
发生，风险点在性能（相对 transform 合成的代价）——可先提供 opt-in 或仅对绝对定位元素生效。

**预期收益**：ButtonGroup 的 `expandOnPress` 邻项压缩对齐官方 spring 语义（原 1.5/0.75
flex 比值近似已随 token 重建退役——规范的 15% 宽度乘数已实现，见附表）、
FloatingToolbar 的逐项宽度 stagger（现固定 40ms delay 近似）、drawer/搜索形变均可对齐
Compose 官方 spring 语义；audit 报告 §3 #5 的全部"已记录近似"可消除。

---

## 提案 2：AnimatedValue 变更订阅（onValue / effect 语义）

**需求**：TopAppBar elevate-on-scroll（FIX-10）需要"滚动越过阈值 → 切换 L2 阴影"。
`scrollValue` 可绑定 interpolate（颜色连续过渡可行），但**阴影不可插值绑定**，只能在
JS 侧做阈值翻转——而 `AnimatedValue` 无变更事件，组件只能以 `DURATION.short2`(100ms)
间隔轮询 `getValue()`。

**提议**：`AnimatedValue` 增加变更回调（如 `onChange(cb, { threshold })` 或让 `effect`
对 animated node 响应）。阈值型订阅（跨线触发一次）即可覆盖 elevate-on-scroll、拖拽
吸附提示等场景，避免常驻轮询。

---

## 提案 3：aria 关系属性（aria-controls / aria-labelledby 等价物）

**需求**：Tabs 规范要求 tab↔panel 关联（catalog §785 "Connect tabs to panels with
aria-controls"）。nsh a11y 面有 label/state/liveRegion/actions，**无关系属性**
（`types.d.ts` L634-713）。现以 tablist 的 accessibilityLabel 记录 `controls: {panelId}`
近似（FIX-10）。

**提议**：新增 `accessibilityRelationship?: { controls?: string; labelledBy?: string;
describedBy?: string }`，映射到各平台的关系原语（iOS `accessibilityLinkedElement`、
Android `labelFor/paneTitle`、Web `aria-controls`）。

---

## 提案 4（小项，来自 VERIFICATION.md §d 既有记录的正式化）

1. **文本色透明度修饰符**：`text-md-on-surface/60` 不生效（bg/border 支持）——状态层
   与 disabled 内容多处被迫用 `opacity-*` 整元素淡出或独立 overlay。
2. **CSS grid 类 no-op**：引擎 flex-only——建议编译期对 `grid*` 类给出构建警告。
3. **自定义 fontSize 元组 `[size, lineHeight]` 在 web 端撑高文本视图**（已在库内规避，
   提议修正 web 渲染器）。
4. **keymap `edits_text` catch-all 与 `.d.ts` 文档矛盾**（Escape 语义靠实证）。

## 提案 5：toggle 的 Web aria 映射（aria-pressed / button+checked）

**需求**：M3 Expressive 的 toggle 语义（Button `selected`、IconButton
`selected`）需要向辅助技术报告开/关状态。nsh 的 a11y 面是
`accessibilityState.checked`（无 pressed 状态、无 `togglebutton` 角色），
框架跨平台约定是 `role=button + checked = toggle`。

**现状**：同一约定各平台映射不一，仅 Web 无效：

- Linux/GTK：`Button` 角色下 checked 映射为 **Pressed** 状态（access.rs
  注释自述“as ARIA's aria-pressed”）✓
- Windows：checked 驱动 **Toggle pattern** ✓；macOS：AXButton 可携带
  Checked value ✓；Android：checked 状态位 ✓
- **Web**：`updateAria`（web/nsh.js）无条件把 checked 写成
  `aria-checked`——产出 `role="button" aria-checked="…"`，而 ARIA button
  角色不支持 checked 态（W3C APG button pattern 规定 toggle 用
  `aria-pressed`）；无 `aria-pressed` 路径。

**提议**（二选一或并列）：① web 映射在 `role=button` 时把 checked 写为
`aria-pressed`（对齐 GTK 的 Pressed 处理）；② 新增 `togglebutton`
a11y 角色（映射 web `role="button" aria-pressed`、GTK ToggleButton 语义）。

**本库变通**（等待期间，已实施）：`Button` 的 engaged toggle 改报
`checkbox` 角色 + checked（`src/components/button/index.tsx`；web 产出有效的
`role="checkbox" aria-checked`，且与 androidx ToggleButton.kt 的
`Role.Checkbox` 一致）；真实 DOM 验证工具
tools/probe-buttons-a11y.mjs。注：`IconButton` 的 selected 仍是
button+checked（框架约定，原生四平台有效），待上游修复后可回迁。

---

## 附：本库为等待上述能力而保留的近似清单

| 近似 | 位置 | 等待提案 |
|---|---|---|
| ~~ButtonGroup flex 比值扩展（1.5/0.75）~~ — 已退役：token 重建按规范 15% 宽度乘数实现（`legacyGrow, notApplied`） | button-group.tsx | — |
| FloatingToolbar 固定 40ms stagger | fab-menu.tsx / floating-toolbar.tsx | 提案 1 |
| Drawer 滑距冻结挂载宽 | navigation-drawer.tsx | 提案 1（非必需） |
| AppBar elevate 阈值轮询 100ms | top-app-bar.tsx | 提案 2 |
| Tabs `controls:` 记录于 label | tabs.tsx | 提案 3 |
| Button toggle 报 checkbox 角色（web 的 button+aria-checked 无效） | button.tsx | 提案 5 |

跟踪方式：nsh 上游为 `longbridge/nsh`（submodule）；提案被接受后在 `SPEC_SOURCES.md`
§6 与本文件同步移除对应近似项。

## 2026-10-29 · found while porting the ink ripple

**`onMouseMove`'s payload arrives empty on web.** `nsh-platform-web`'s
`nsh_event` (src/lib.rs, the `let payload = match kind` block) has no
`EventKind::MouseMove` arm, so the `{x, y}` that `nsh.js` sends
(`this.event(el._id, "onMouseMove", { x, y })`) falls into
`_ => EventPayload::None` and the JS handler receives `{}` — the
documented local `x`/`y` (types.d.ts `onMouseMove?: (e: Point)`) are
`undefined`. Reproduced on nsh 0.3.0 (76fa8a7) with a probe app
(`JSON.stringify(p)` → `{}`). Workaround in this repo: `onHoverMove`
(payload `{ position, pagePosition }` is bridged) — see src/foundation/ripple.tsx.
Fix upstream: add a `MouseMove` arm building the point like the Scroll arm.

---

## 2026-10-29 · found in the R12 picker style probe

**Wrapped text drops its word-boundary spaces in `textContent` — and the
mirrored `aria-label` collapses with it.** The web renderer lays a wrapped
`Text` out as per-word boxes; the space between two boxes is dropped from
the DOM text instead of surviving as a separator, so a 2-line caption reads
`… → 2026-11-12 ·November 12, 2026` (the space after `·` is gone). The
wrapper div's `aria-label` mirrors the same collapsed string, so screen
readers read the collapsed text too. Single-line text is unaffected.
Evidence: docs/tokens.md §R12（"R12 verification" 记录 + "Verifier engine
findings (BIND R13 briefs)"，word-box caption collapse + a11y gap）；
复现/读取探针 tools/probe-r12-style.mjs（`captionTextOf` + `squash()`
空白不敏感比较，range-complete 断言逐字记录了实际串）；包裹换行的 caption
见 artifacts/r12-style/{light,dark}/ 的 04/05 截图。影响范围：一切多行
Text——a11y 读出被折叠的 token；依赖 DOM 文本匹配的测试/探针在 UI 实际
渲染的字符串上失配。期望行为：`textContent`/`aria-label` 保留作者原始
字符串。Fix upstream：textContent（与 a11y label）改为从布局前的源文本
组装，或在相邻 word box 之间回插一个分隔空格。

**Cmd/Ctrl+A does not select a focused input's text in the packaged web
build.** A meta-modified `a` keydown/keyUp delivered to a focused native
`<input>` leaves the selection collapsed — read back
`selectionStart = selectionEnd = 1` on a 2-char value (the caret moved, so
the event was delivered and handled, but no select-all ran) — and with the
field at `maxLength` the follow-up keystroke cannot append either, making
the value effectively un-replaceable by keyboard. A real mouse triple-click
DOES select the full value (`0..2`). Evidence: docs/tokens.md §R12
（"Verifier engine findings (BIND R13 briefs)"，Cmd+A dead → triple-click
selects 0..2）；tools/probe-r12-style.mjs 的可用选择路径与超范围分钟链
（`selectAllByTripleClick`）。影响范围：一切受控/`maxLength` 输入框中
"先全选再输入"的编辑流（时间输入、验证码框）。期望行为：标准 select-all
编辑命令能到达聚焦输入框。Fix upstream：排查 web 渲染器的按键桥接是否有
keydown 处理器在事件到达聚焦输入框前吞掉了原生编辑命令，并在桥接层为
聚焦输入框实现 select-all。
