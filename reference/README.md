# Kestrel-7 轨道衰减控制台（参考成品）

零运行时依赖的静态 Web 应用：读取 `data/mission.json`，用 RK4 积分二体 + J2 + 指数大气阻力，交互展示轨道、地面轨迹、高度与角度曲线，并用 7 项数值自检核对解析式、守恒量、收敛性与再入事件。

> Kestrel-7 是虚构卫星；参数为教学合成数据。来源路径：按客户原文第二类路径（由从业者按真实项目制作）提交——基于真实公开项目 **SDARS**（Nilesh Naresh 等，GCAT 2025，MIT，GitHub `22naresn/SDARS`）的 Web 教学化改编；原项目作者为真实从业者/研究者，但未参与本题；本项目的 Web 改编由 AI 编码代理完成；未虚构人类署名、客户或履历。该路径适用性尚待买方确认，本稿未声称已获豁免。详细来源与限制见 `../SOURCES.md` 与 `../task/inputs/source-project.md`。

## 快速开始

要求 Node ≥ 20（开发与验证使用 Node 24.14.0）。**不需要 `npm install`**，`package.json` 没有运行时依赖。

```bash
cd reference
npm start          # http://127.0.0.1:5173/
npm test           # 27 项 Node 内置测试
npm run verify     # 7 项自检 + 敏感性/插值/确定性/地面轨迹（打印）
node scripts/verify.mjs --write   # 同时更新 docs/verification-report.md
```

- 指定时刻复现：`http://127.0.0.1:5173/?t=4&paused=1`（T+4.00 天，暂停）。
- 修改端口：`PORT=5180 npm start`。
- 干净环境：复制整个任务包（含 `task/`、`reference/`、`SOURCES.md` 与三份许可证：`LICENSE-CODE.txt`、`LICENSE-CONTENT.txt`、`LICENSE-SDARS.txt`）到空目录后，在 `reference/` 下运行上述命令。`npm test` 会同时核对四件套文件是否存在。

## 界面与交互

- 左侧：8 个任务参数（半长轴高度、e、i、Ω、质量、面积、Cd、时长）、两个预设、播放/暂停、速度（0.1/0.5/2 天/秒）、时间轴、CSV/JSON 导出。
- 预设：`330 km · 衰减演示`（默认 120 kg/6 m²/Cd 2.2，约 7.86 天再入）；`550 km · 长期轨道`（SDARS 参考工况：260 kg、2.5 m²、Cd 2.2、550 km、10 天窗口；SDARS 主程序使用 m=260 kg、A=2.5 m²、Cd=2.2）。
- 轨道视图：正交投影的地球 + 经纬网 + 轨道椭圆 + 卫星 + 速度箭头；拖动旋转、方向键旋转、双击/按 `0` 复位；地球背面的卫星被遮挡/弱化。
- 地面轨迹：等距圆柱投影，经纬网格、±180° 接缝断开、起点/末态/当前位置标记。
- 定量曲线：高度（瞬时 + 单圈滑动平均）、Ω/ω（单圈滑动平均）、120 km 再入阈值、当前时刻虚线。
- 数值自检：7 项，含实测值、判据、通过/未通过、`7/7` 摘要与结果校验码；「重新自检」可重跑。再入项对默认任务使用 119–120 km 严格判据；其他合法输入只检查再入事件发生且末态不高于阈值。
- 输入校验：8 个字段各自范围校验，外加跨字段近地点校验（`a(1-e)-R⊕ ≥ 120 km`）；150 km + e=0.2 这类近地点落入地球/低于再入阈值的组合会被拒绝并聚焦到偏心率字段。
- 高度图始终绘制 120 km 再入阈值线（包括 550 km 长期轨道预设）。
- 测试：`npm test` 使用显式文件列表（4 个测试文件，27 项）以兼容 Node 20/24；在 Node 24.14.0 实测 27/27，Node 20 未在本沙箱单独安装验证。
- 无障碍：skip link、可见焦点、label、aria、`prefers-reduced-motion` 下不自动播放；正文/次要文本对深色背景对比度 ≥ 4.5:1。
- 响应式：≥1180 px 双栏（左侧控制 + 右侧舞台），<1180 px 单栏；<680 px 自检表改为逐项卡片式堆叠。

## 数值方法

- 状态 `[x, y, z, vx, vy, vz, w]`，`w` 为阻力比功（J/kg）。
- 二体 + J2 加速度；J2 一阶长期漂移率用于核对；指数大气 + 共转大气阻力。
- 经典 RK4；步长 `dt = min(T_osc / stepsPerOrbit, sampleInterval)`，默认 256 步/圈、120 s 采样；轨道衰减时步长自动缩小。
- 再入：高度 ≤ 120 km 时在最后一步内按高度线性插值事件时刻；末态采样记录在阈值以下。
- 采样点之间用三次 Hermite（位置 + 速度）插值；330 km 轨道上线性插值位置会切弦，误差可达约 100 km，Hermite 把 120 s 采样对 30 s 参考的高度差降到 < 0.007 km。
- 结果校验码：对末态 6 个分量取 6 位小数后做 FNV-1a；默认任务为 `efee1134`。

## 7 项自检结果（默认任务）

| 检查 | 判据 | 实测 | 结果 |
| --- | --- | --- | --- |
| 两体单圈回归 | 位置 < 1e-6；能量/角动量 < 1e-9 | 3.428e-9 / 4.873e-11 / 2.434e-11 | 通过 |
| J2 Ω̇ | 相对误差 < 2% | 0.451%（−5.2118 vs −5.1885 °/天） | 通过 |
| J2 ω̇ | 相对误差 < 2% | 0.683%（3.9070 vs 3.8805 °/天） | 通过 |
| 能量收支 | `|ΔE−w|/|w| < 1e-4`，ΔE<0 | 7.633e-6；−0.9336 vs −0.9335 MJ/kg | 通过 |
| 步长收敛（7 天） | 256 vs 512 步/圈高度差 < 0.05 km | 0.0187 km（191.6512 vs 191.6698 km） | 通过 |
| 再入事件 | 7.5–8.2 天；末态 119–120 km | 7.8594 天；119.926 km | 通过 |
| 指数大气 | 400/340 km 相对误差 < 1e-12 | 3.614e-12 / 1.017e-11 kg/m³ | 通过 |

附加检查（`npm run verify` 输出）：面积 6→12 m² 再入提前到 3.9284 天；Cd 2.2→3.0 提前到 5.7904 天；质量 120→240 kg 延后到 15.7228 天；120 s 采样插值对 30 s 参考最大差 0.0065 km；两次运行 digest 一致；地面轨迹 max |lat| 51.5578°、lon −179.97°…179.72°。

完整记录见 `docs/verification-report.md`；桌面/移动截图见 `docs/screenshot.png`、`docs/screenshot-mobile.png`；渲染后的 DOM 快照见 `docs/dom.html`（`?t=4&paused=1`，含 `T+ 4.00 天`、`318.6 km`、`7/7 项通过`、`efee1134`）。

## 与原始需求逐条对应（M1–M4）

| 需求 | 实现 | 证据 |
| --- | --- | --- |
| M1 零依赖静态站、`npm start`/`npm test` | `scripts/serve.mjs`、`package.json`；无 dependencies | `npm test`；`tests/static.test.mjs` |
| M1 读取 `mission.json`、轨道视图、播放/时间轴/读数 | `src/main.js`、`src/ui/orbit-view.js`、`src/sim/sampling.js` | 截图；`?t=4&paused=1` DOM |
| M1 二体单圈回归与守恒量 | `src/physics/integrator.js`、`src/sim/diagnostics.js`（kepler） | 自检第 1 项；`tests/physics.test.mjs`、`tests/simulation.test.mjs` |
| M1 周期公式 | `periodFromA` | Q1；`tests/physics.test.mjs` |
| M1 自检面板 | `src/main.js` 的 `renderDiagnostics` | `docs/dom.html` |
| M2 J2 加速度与长期漂移 | `src/physics/forces.js`、`src/physics/kepler.js`（`j2SecularRates`） | 自检第 2/3 项；Q3/Q4；Q13 有限差分 |
| M2 Ω/ω 曲线 | `src/ui/charts.js`（单圈滑动平均） | 截图；V3 |
| M2 近圆轨道退化处理 | `diagnostics.js` 用 `max(e,0.01)` 测试轨道并在面板说明 | 自检第 3 项文案 |
| M3 指数大气与阻力 | `src/physics/atmosphere.js`、`src/physics/forces.js` | 自检第 4/7 项；Q5/Q8 |
| M3 再入事件 | `src/sim/simulation.js`（阈值 + 线性插值） | 自检第 6 项；Q7 |
| M3 高度图、地面轨迹、能量 | `src/ui/charts.js`、`src/ui/ground-track.js`、`w` 状态量 | 截图；Q5/Q11 |
| M3 导出 CSV/JSON | `src/main.js` 的 `exportCsv`/`exportJson` | F6；字段见代码 |
| M3 步长收敛 | `diagnostics.js`（256/512） | 自检第 5 项；Q6 |
| M3 插值精度 | `src/sim/sampling.js`（三次 Hermite） | Q9；`tests/simulation.test.mjs` |
| M3 敏感性 | `scripts/verify.mjs` | Q10；`verification-report.md` |
| M3 确定性 | `digestState` | Q12；`tests/simulation.test.mjs` |
| M4 版式/响应式/无障碍 | `index.html`、`styles.css` | 桌面/移动截图；V1/V5/V7 |
| M4 两个预设 | `src/main.js` 的 `PRESETS` | F3；手动/状态 |
| M4 输入校验 | `FIELD_RULES` | F2 |
| M4 7 项自检 + 重新自检 | `runDiagnostics`、`refreshDiagnostics` | `docs/dom.html` |
| M4 README/验证报告/截图/来源/许可 | 本文件、`docs/*`、`../SOURCES.md`、三份许可证 | S1–S5 |
| 来源项目 SDARS 与系列去重 | `../task/inputs/source-project.md`、`../task/inputs/series-dedup.md`、`scripts/dedup-fingerprint.mjs` | S2/S4；`docs/series-dedup-record.json`、`../LICENSE-SDARS.txt` |

## 文件结构

```
reference/
├─ index.html / styles.css
├─ data/mission.json
├─ src/
│  ├─ main.js
│  ├─ physics/{constants,vector,kepler,forces,integrator,atmosphere}.js
│  ├─ sim/{simulation,diagnostics,sampling,validation}.js
│  └─ ui/{orbit-view,charts,ground-track}.js
├─ tests/{physics,simulation,static,validation}.test.mjs
├─ scripts/{serve,verify,dedup-fingerprint,chrome-shot,chrome-dom,cdp-mobile}.mjs
├─ docs/{screenshot.png,screenshot-mobile.png,screenshot-mobile-fold.png,dom.html,verification-report.md,series-dedup-record.json,SHA256SUMS.txt}
├─ SOURCES.md
├─ package.json
└─ README.md
```

## 浏览器取证（可选）

`npm test` 与 `npm run verify`（含 7 项自检）只依赖 Node，不需要 Chrome/Edge；下面的 Chrome/Edge 步骤只用于可选的截图/DOM 取证，不是运行、自检或验收的前置条件。

需要本机有 Chrome 或 Edge；脚本默认使用 Windows 路径，其他系统把浏览器路径作为第一个参数传入。

```bash
# 1) 启动本地服务
npm start
# 2) 另开终端：
node scripts/chrome-shot.mjs "C:\Program Files\Google\Chrome\Application\chrome.exe" "http://127.0.0.1:5173/?t=4&paused=1" docs/screenshot.png 1440 1750
node scripts/chrome-dom.mjs   "C:\Program Files\Google\Chrome\Application\chrome.exe" "http://127.0.0.1:5173/?t=4&paused=1" docs/dom.html
node scripts/cdp-mobile.mjs   "C:\Program Files\Google\Chrome\Application\chrome.exe" "http://127.0.0.1:5173/?t=4&paused=1" docs/screenshot-mobile.png docs/screenshot-mobile-fold.png
```

- `cdp-mobile.mjs` 用 CDP 把视口设为 390×844（也可传宽度/高度，例如 `1440 900`）并截整页；会打印 `innerWidth/scrollWidth` 与越界元素，用于确认无横向溢出。
- 无头 Chrome 在部分受限沙箱里无法创建 mojo 通道；本项目的截图是在放开沙箱的 Windows 环境生成的。仅运行 `npm test`/`npm run verify` 不需要浏览器。

## 已知限制

- 指数大气与 J2 一阶模型为教学模型；不含 J3/J4、太阳/月球引力、相对论、姿态、风场、太阳活动；不用于真实卫星运营或再入落区预报。相对来源项目 SDARS，本题用指数大气替代 NRLMSISE-00、用轨道根数替代 TLE/SGP4，且不含 deorbit burn；这是离线/可复现的教学化取舍。
- 地球自转用简化 `ω_E t`；地面轨迹不画海岸线（避免引入地图数据许可问题）。
- 自检容差是本题设定的口径，不代表飞行精度。
- 系列去重：公开 B1 系列扫描见 `../task/inputs/series-dedup.md`；未访问平台私有的完整 B1 清单，完整清单由平台/客户提供后用 `scripts/dedup-fingerprint.mjs` 补做并留存记录。

## 许可

- 本题代码：MIT（`../LICENSE-CODE.txt`）。
- 题面/数据/设计稿/文档/截图：CC BY 4.0（`../LICENSE-CONTENT.txt`）。
- 来源项目 SDARS：MIT（`../LICENSE-SDARS.txt`，Copyright (c) 2026 Nilesh Naresh；仓库与 commit 见 `../task/inputs/source-project.md`）。
- 以上均允许 AI 模型训练/评测与改写加工；详见 `../SOURCES.md`。
