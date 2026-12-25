# 验收标准 rubric：Kestrel-7 轨道衰减交互展项

- 任务 ID：`B1-07/08-kestrel7-orbit-decay`
- 题型：物理与工程仿真（Visual Coding）
- 判定单位：每条只判「是」或「否」，不接受部分分。
- 判定材料：被测模型提交的仓库及其 README；评分者可在干净环境执行 `npm test`、`npm run verify`，用浏览器打开 `npm start`，并对照截图/界面实测。
- 通过规则：**Q1–Q13、S1–S5、F1 必须全部为「是」；全部 35 项中至少 32 项为「是」**。任一条关键项为「否」即不通过。

> 说明：Kestrel-7 是虚构卫星，数据为教学合成数据。本题为基于真实公开项目 SDARS（Nilesh Naresh 等，GCAT 2025，MIT）的 Web 教学化改编；实际改编者为 AI 编码代理，SDARS 作者未参与本题；来源路径适用性待买方确认；来源与许可见 `../SOURCES.md`、`inputs/source-project.md`；不指向真实机构、卫星或生产数据。

## 1. 视觉（Visual，8 项）

| ID | 判「是」的条件（否则为否） | 检查方法 | 参考证据 |
| --- | --- | --- | --- |
| V1 | 桌面 1440×900（或更高）下，顶部品牌/状态、左侧参数/播放/导出、惯性轨道视图、地面轨迹、定量曲线、数值自检六个区域齐全，无重叠、截断或横向滚动 | 打开页面截图，对照 `inputs/design-mock.svg` 的区域划分 | `reference/docs/screenshot.png`（1440×1750 整页） |
| V2 | 轨道视图可辨：地球与经纬网、轨道椭圆、卫星位置、速度方向箭头；卫星在地球背面时被遮挡或明显弱化；有当前时刻与高度浮层 | 截图（如 `?t=4&paused=1`）并检查 `orbit-view.js` 的背面判定 | 截图 T+4.00 天；`src/ui/orbit-view.js` |
| V3 | 两张曲线图均有坐标轴、刻度、单位、图例、当前时刻标记；高度图同时给出瞬时高度与单圈滑动平均；角度图给出 Ω 与 ω 两条曲线；高度图标出 120 km 再入阈值 | 截图/DOM 检查 `<svg>` 内文本与路径；检查 `charts.js` | 截图；`docs/dom.html` |
| V4 | 地面轨迹使用等距圆柱投影，有经纬网格与标签，±180° 接缝处断开，含起点、末态、当前位置标记 | 截图；检查 `ground-track.js` 的接缝处理；核对 CSV 中纬度范围 | 截图；`src/ui/ground-track.js` |
| V5 | 390×844 下无横向滚动，六区域纵向排列，参数/播放/导出可操作；1440×900 下无遮挡 | 390×844 截图或浏览器设备模式；检查 CSS 媒体查询 | `reference/docs/screenshot-mobile.png`；`styles.css` |
| V6 | 播放/暂停、速度切换、时间轴拖动、拖动旋转视角、方向键旋转、双击或按 `0` 复位均可用；暂停后时间停止；`?t=4&paused=1` 打开时显示 T+4.00 天、高度 318.6 km | 实际操作；用 URL 参数复现并读 DOM | `docs/dom.html`（`?t=4&paused=1`） |
| V7 | 有 skip link、可见焦点、表单 label、按钮/画布 `aria-label`；`prefers-reduced-motion` 下不自动播放；正文与次要文本对比度 ≥ 4.5:1（WCAG 2.1 相对亮度） | 检查 `index.html`/`styles.css`；按公式计算对比度 | `#e8eef8`/`#8ea3bf` 对 `#0d1522`；`styles.css` 的 reduced-motion 规则 |
| V8 | 数值使用等宽字体、单位统一（km、km/s、min、°、MJ/kg）、读数位数一致；自检表同时显示检查项、实测值、判据、通过/未通过徽标 | 截图；DOM 检查 | 截图；`docs/dom.html` |

## 2. 功能（Functional，9 项）

| ID | 判「是」的条件（否则为否） | 检查方法 | 参考证据 |
| --- | --- | --- | --- |
| F1 | 干净副本（无 `node_modules`）下，Node ≥ 20，`npm start` 能在 `http://127.0.0.1:5173/` 打开页面，`npm test` 通过，且页面无外部网络请求 | 复制被测模型交付的完整项目到空目录，在其项目根运行 `npm start` / `npm test`；参考包 `reference/` 的核验仅作基准；查看 Network/静态检查 | `package.json` 无 `dependencies`；被测项目自带测试；参考包 `tests/static.test.mjs` |
| F2 | 8 个参数（半长轴高度、e、i、Ω、质量、面积、Cd、时长）可编辑；越界输入（如高度 100 km、质量 0）显示明确错误、聚焦出错字段且不启动仿真；跨字段检查近地点必须高于 120 km（低高度 + 大偏心率如 150 km/e=0.2 必须被拒绝）；合法修改触发重算并刷新全部视图 | 输入边界值；检查 `form-error` 与重算结果；复跑 `tests/validation.test.mjs` | `src/main.js` 的 `FIELD_RULES`；`src/sim/validation.js`；`tests/validation.test.mjs` |
| F3 | 两个预设可用：`330 km · 衰减演示` 得到约 7.86 天再入；`550 km · 长期轨道`（SDARS 参考工况：260 kg、2.5 m²、Cd 2.2）在 10 天内不再入；切换后轨道、曲线、轨迹、自检都更新 | 点击预设；读状态与图表 | 状态胶囊；`simulate` 结果 |
| F4 | 播放/暂停、速度切换、时间轴拖动有效；T+4.00 天的读数与仿真插值一致（高度 318.6 km、速度 7.69 km/s、周期 90.1 min） | `?t=4&paused=1` 读 DOM；手动拖动时间轴 | `docs/dom.html` |
| F5 | 轨道视图支持拖动旋转、方向键旋转、双击/`0` 复位；canvas 可用 Tab 聚焦 | 手动操作；检查 `tabindex="0"` 与键盘监听 | `index.html`；`orbit-view.js` |
| F6 | CSV 导出至少 11 列（时间、高度、半长轴、e、i、Ω、ω、速度、比能、阻力功），行数 = 采样数 + 1；JSON 含 `mission/settings/summary/events/samples`；数值与界面一致 | 下载文件后用 CSV/JSON 解析器核对表头、行数与抽样值 | `src/main.js` 的 `exportCsv`/`exportJson` |
| F7 | 自检面板 7 项全部显示实测值与「通过」徽标，摘要显示 `7/7` 与结果校验码；「重新自检」可重跑并刷新 | 读 `#verify-summary` 与 `#verify-table`；点击按钮 | `docs/dom.html`：`7/7 项通过` |
| F8 | 同一输入两次运行的结果校验码一致；`?t=…&paused=1` 可复现指定时刻；测试中有确定性断言 | `npm test`；比较两次 digest | `tests/simulation.test.mjs`；digest `efee1134` |
| F9 | 修改参数或切换预设后，轨道视图、两张曲线、地面轨迹、自检表全部同步更新，而不是只改文字 | 切换 330/550 预设后对比 DOM/截图 | 截图；DOM |

## 3. 定量（Quantitative，13 项）

| ID | 判「是」的条件（否则为否） | 检查方法/命令 | 参考实测 |
| --- | --- | --- | --- |
| Q1 | 开普勒周期公式正确：a=7000 km 时 T 与 5828.5166377 s 相差 < 1e-6 s；默认任务 T0 与 5467.8156777 s 相差 < 1e-6 s | `npm test`（physics） | 5828.5166377 s；5467.8156777 s |
| Q2 | 512 步/圈积分一个解析周期，位置相对误差 < 1e-6，比能/比角动量相对漂移 < 1e-9 | `npm test`；自检「两体单圈回归」 | 3.428e-9；4.873e-11；2.434e-11 |
| Q3 | 5 天 J2-only，Ω̇ 线性拟合与一阶解析式相对误差 < 2% | `npm test`；自检「J2 升交点赤经漂移率」 | 0.451%（−5.2118 vs −5.1885 °/天） |
| Q4 | 同上，ω̇ 相对误差 < 2%（e<0.01 时用 e=0.01 测试轨道） | `npm test`；自检「J2 近地点幅角漂移率」 | 0.683%（3.9070 vs 3.8805 °/天） |
| Q5 | 关闭 J2 时，`\|ΔE − w\| / \|w\| < 1e-4`（\|w\| 很小时允许绝对偏差 < 1e-4 MJ/kg），且 ΔE < 0 | `npm test`；自检「阻力做功与能量变化」 | 7.633e-6；ΔE −0.9336 MJ/kg，w −0.9335 MJ/kg |
| Q6 | 7 天末态高度，256 步/圈与 512 步/圈之差 < 0.05 km | `npm test`；自检「步长收敛」 | 0.0187 km（191.6512 vs 191.6698 km） |
| Q7 | 默认任务在 30 天内再入；再入时刻在 7.5–8.2 天；末态高度在 119–120 km | `npm test`；自检「再入事件判定」 | 7.8594 天；119.926 km |
| Q8 | 400 km 密度 = ρ0；340 km 密度 = 解析外推值；相对误差 < 1e-12 | `npm test`；自检「指数大气模型」 | 3.614e-12；1.017e-11 kg/m³ |
| Q9 | 120 s 采样 + 三次 Hermite 插值（或更细采样）与 30 s 参考运行的高度差 < 0.05 km | `npm test`（Hermite 插值测试） | 0.0065–0.0068 km（随抽样时刻） |
| Q10 | 仅改 `areaM2` 6→12 或 `dragCoefficient` 2.2→3.0，再入时间缩短；仅改 `massKg` 120→240，再入时间延长 | 运行 `npm run verify` 或对照报告 | 3.9284 / 5.7904 / 15.7228 天（基线 7.8594 天） |
| Q11 | 所有采样满足 `|lat| ≤ i + 0.5°`、`lon ∈ [−180°, 180°]`；地面轨迹在 ±180° 处断开 | 检查 CSV/采样与 `ground-track.js` | max \|lat\| 51.5578°（i=51.6°）；lon −179.97°…179.72° |
| Q12 | 同一输入两次运行的 digest 相同；`?t=4&paused=1` 可复现；测试中有确定性断言 | `npm test`；比较 digest | `efee1134` |
| Q13 | J2 加速度与 `−∇U_J2` 的有限差分在 1e-7 m/s² 内一致 | `npm test`（physics） | 通过（3 个测试点） |

## 4. 提交与合规（Submission，5 项）

> 以下 5 项检查的是**被测模型提交的成品**，不是本题包本身。本题包自身的客户验收（四部分齐全、参考成品、来源、题型）见 `../README.md` 与 `../SOURCES.md`。

| ID | 判「是」的条件（否则为否） | 检查方法 | 参考证据 |
| --- | --- | --- | --- |
| S1 | 提交一个可运行项目：Node ≥ 20，`npm start` 可打开页面，`npm test` 可复跑；README 含启动、测试、目录结构、已知限制；无外部运行时依赖或网络请求 | 在干净副本运行；检查 `package.json`/README；静态检查 | `reference/package.json`；`reference/README.md`；`tests/static.test.mjs` |
| S2 | 附来源与许可说明：素材/代码来源可追溯；授权覆盖 AI 模型训练/评测并允许改写；无真实生产数据、有效凭证、个人信息或无权第三方内容 | 阅读 SOURCES/README/许可证；全文检索 | `SOURCES.md`；`LICENSE-CODE.txt`；`LICENSE-CONTENT.txt` |
| S3 | 附验证证据：7 项自检实测值、收敛/能量/再入/敏感性结果、桌面/移动截图或 DOM 快照；README 有 M1–M4 对应表 | 检查 `docs/` 与 README；复跑测试 | `reference/docs/*`；`reference/README.md` |
| S4 | 交付物针对本题 Kestrel-7 场景与 `inputs/mission.json`，未替换为其他题目或复用其他订单素材；题型为物理/工程仿真而非纯展示 | 对照 `mission.json`、README、代码与题面 | `task/inputs/mission.json`；`reference/data/mission.json`；`reference/README.md` |
| S5 | 明确说明已知限制与适用范围（教学模型、非飞行级、无真实数据、不用于真实运营/再入预报） | 阅读 README/SOURCES | `reference/README.md`；`SOURCES.md` |

## 5. 参考基线（用于校准，不是额外加分项）

| 检查 | 判据 | 参考实测 |
| --- | --- | --- |
| 两体单圈回归 | 位置 < 1e-6，能量/角动量 < 1e-9 | 3.428e-9 / 4.873e-11 / 2.434e-11 |
| J2 Ω̇ | < 2% | 0.451% |
| J2 ω̇ | < 2% | 0.683% |
| 能量收支 | < 1e-4 | 7.633e-6 |
| 步长收敛（7 天） | < 0.05 km | 0.0187 km |
| 再入事件 | 7.5–8.2 天；119–120 km | 7.8594 天；119.926 km |
| 大气模型 | < 1e-12 | 通过 |
| 插值（120 s vs 30 s） | < 0.05 km | 0.0065–0.0068 km |
| 敏感性 | 面积↑/Cd↑ 提前；质量↑ 延后 | 3.9284 / 5.7904 / 15.7228 天 |

## 6. 复现命令

```bash
cd reference
npm test                 # Node 内置测试，零依赖
npm run verify           # 打印 7 项数值自检报告
npm start                # http://127.0.0.1:5173/
# 指定时刻复现：http://127.0.0.1:5173/?t=4&paused=1
```

参考成品的完整验证记录见 `reference/docs/verification-report.md`；截图见 `reference/docs/screenshot.png` 与 `reference/docs/screenshot-mobile.png`；DOM 快照见 `reference/docs/dom.html`。
