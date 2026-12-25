# B1-07/08｜Kestrel-7 轨道衰减交互展项

本仓库是订单 #8230 的正式交付：一道完整的 Visual Coding **物理与工程仿真**题（原始需求、输入素材、参考成品、rubric 四部分），以及可运行的参考成品、测试、验证报告与截图。

- 一句话选题：用零依赖网页复现低轨卫星在二体 + J2 + 指数大气阻力下的轨道衰减与再入，并把每一步做成可复算的数值自检。
- 来源路径：按客户原文第二类路径（由设计师、前端工程师等从业者按真实项目制作）提交，基于真实公开项目 **SDARS**（Nilesh Naresh 等，GCAT 2025，DOI 10.1109/GCAT66372.2025.11368580，GitHub `22naresn/SDARS`，MIT License）的 Web 教学化改编。原项目作者为真实从业者/研究者，但未参与本题；本题的 Web 改编、实现、测试与文档由本项目的 AI 编码代理完成；未虚构客户、人类署名、履历或许可。**该路径是否被买方接受尚待确认，本稿未声称已获得书面豁免。**
- 虚构声明：Kestrel-7 是教学化命名的虚构卫星；轨道、质量、面积、Cd、大气参数均为教学合成数据；本题不使用 SDARS 的 Starlink TLE 数据，不包含真实生产数据、有效凭证或个人信息。
- 仓库：<https://github.com/laisy25/clawhunt-8230>（分支 `main`）。

## 目录结构

```
.
├─ README.md                    本文件：交付总览、运行方式、验证与限制
├─ SOURCES.md                   来源、原创性、许可与限制
├─ LICENSE-CODE.txt             MIT（本题参考代码）
├─ LICENSE-CONTENT.txt          CC BY 4.0（题面、数据、设计稿、文档、截图）
├─ LICENSE-SDARS.txt            来源项目 SDARS 的 MIT 许可全文
├─ task/                        题目四件套
│  ├─ README.md                 题目包说明与评测协议
│  ├─ original-request.md       原始需求（M1–M4 与需求演进记录）
│  ├─ rubric.md / rubric.json   35 条可判是/否的验收标准
│  └─ inputs/
│     ├─ mission.json           任务参数
│     ├─ constants-and-formulas.md  物理模型、常数、验证口径
│     ├─ design-mock.svg        版式线框
│     ├─ source-project.md      SDARS 来源项目、作者、论文、许可与改编映射
│     ├─ series-dedup.md        公开 B1 系列只读扫描与去重方法
│     └─ series-public-b1.json  公开 B1 系列扫描清单
└─ reference/                   参考成品（可运行）
   ├─ README.md                 启动、测试、实现对应表
   ├─ index.html / styles.css
   ├─ src/                      物理内核、仿真、诊断、界面
   ├─ tests/                    Node 内置测试（零依赖）
   ├─ scripts/                  静态服务器、验证报告、系列去重指纹、浏览器取证
   ├─ data/mission.json
   └─ docs/                     截图、DOM 快照、验证报告、去重记录、SHA256SUMS
```

## 四部分对应

| 部分 | 位置 | 内容 |
| --- | --- | --- |
| 1. 原始需求 | `task/original-request.md` | 展项委托背景 + M1 轨道/两体、M2 J2、M3 阻力/再入/能量、M4 展项化交付；含需求演进记录与验收口径 |
| 2. 输入素材 | `task/inputs/` | `mission.json`（参数）、`constants-and-formulas.md`（常数/公式/验证口径）、`design-mock.svg`（版式线框）、`source-project.md`（SDARS 来源与改编映射）、`series-dedup.md`（公开系列扫描） |
| 3. 参考成品 | `reference/` | 零依赖静态 Web 应用 + 测试 + 验证报告 + 截图；`npm start` / `npm test` / `npm run verify` |
| 4. rubric | `task/rubric.md`、`task/rubric.json` | 视觉 8 条、功能 9 条、定量 13 条、提交与合规 5 条；每条判是/否；含关键项与通过规则 |

## 快速开始

要求 Node ≥ 20（开发与验证使用 Node 24.14.0）；**不需要 `npm install`**，`package.json` 没有运行时依赖。

```bash
cd reference
npm start          # http://127.0.0.1:5173/
npm test           # 27 项 Node 内置测试，零依赖
npm run verify     # 7 项自检 + 敏感性/插值/确定性/地面轨迹（打印；node scripts/verify.mjs --write 更新 docs/verification-report.md）
```

- 指定时刻复现：`http://127.0.0.1:5173/?t=4&paused=1`（T+4.00 天，暂停）。
- `npm test` 与 `npm run verify`（含 7 项自检）只依赖 Node，不需要 Chrome/Edge；浏览器仅用于可选的截图/DOM 取证。
- 干净环境：复制整个仓库到空目录，在 `reference/` 下运行上述命令。`npm test` 会同时核对四件套文件是否存在。

## 验证结果

- `npm test`：**27 项通过、0 失败**（Node 24.14.0）。覆盖二体/J2/阻力公式、J2 加速度有限差分、元素往返、单圈回归、J2 长期漂移、能量收支、步长收敛、Hermite 插值、确定性、静态检查、rubric 结构，以及新增的跨字段近地点校验、高阻力非默认输入的再入自检回归和近圆轨道 Ω̇/ω̇ 测试轨道区分。
- `npm run verify`：**7/7 自检通过**；默认任务 **T+7.8594 天再入**，末态 119.926 km；两体位置误差 3.428e-9；J2 Ω̇/ω̇ 误差 **0.451% / 0.683%**；256 vs 512 步收敛差 **0.0187 km**；能量相对偏差 **7.633e-6**；插值最大差 **0.0065–0.0068 km**；敏感性 3.9284 / 5.7904 / 15.7228 天（基线 7.8594）。
- 浏览器：`?t=4&paused=1` 下 DOM 显示 `T+ 4.00 天`、`318.6 km`、`7/7 项通过`、校验码 `efee1134`；桌面 1440 与移动 390 宽无横向溢出（`innerWidth = scrollWidth = 1440/390`）；390 宽自检表为卡片式堆叠。
- 证据：`reference/docs/screenshot.png`、`screenshot-mobile.png`、`screenshot-mobile-fold.png`、`dom.html`、`verification-report.md`、`series-dedup-record.json`、`SHA256SUMS.txt`。27/27 与 7/7 是交付方可复跑的自测，不是第三方认证；第三方可在干净环境复跑。截图/DOM 为交付前取证；默认任务的可见输出与当前版本一致（本提交改动只影响非法几何输入、非默认再入自检和近圆轨道的 J2 测试轨道）；本轮受限沙箱未重新点击播放/拖动/预设/导出，交互请在干净环境按 README 复跑。
- 来源项目：`task/inputs/source-project.md` 记录 SDARS 的作者、论文 DOI、仓库、commit 与 MIT 许可；`LICENSE-SDARS.txt` 附原许可全文。本题是 SDARS 的 Web 教学化改编（J2 + 指数大气 + 可复算自检），未复制其 MATLAB 源码或 Starlink TLE 数据。
- 系列去重：公开 B1 系列只读扫描 19 条（含本单），与 18 条其他任务的 topic 相似度均为 0，标题相似度最高 0.0196，duplicates=0；`reference/scripts/dedup-fingerprint.mjs` 可对完整清单复跑。公开扫描不代表私有/已关闭任务的全量比对；完整 B1 清单由平台/客户提供后补做逐题比对并留记录。
- 哈希版本：投标/中标承诺中的旧聚合值 `88e7f3ff…` 对应中标前版本；交付版因补充 SDARS 来源、`.gitattributes` 行尾保护与本次工程修复更新，当前值以 `reference/docs/SHA256SUMS.txt` 和 `reference/docs/series-dedup-record.json` 为准。

## 来源项目与改编边界

- 来源项目：**SDARS — Satellite Deorbit and Atmospheric Reentry Simulation**，作者 Nilesh Naresh、A. Srikrishnan、Amuthanantham K、M Nithesh Narayana、Parella Balakrishna、Pravin Jayanth E；论文 *Modelling Satellite Orbit Decay and Controlled Reentry Using Empirical Atmospheric Drag Models*，GCAT 2025，DOI `10.1109/GCAT66372.2025.11368580`；仓库 `https://github.com/22naresn/SDARS`，核对 commit `748ab42b0e230563ef33b66dc1823e624cfee1e0`；MIT License（Copyright (c) 2026 Nilesh Naresh）。
- SDARS 原项目使用 TLE、NRLMSISE-00、MATLAB，包含 3D 地心可视化、2D 地面轨迹、遥测与 deorbit burn；本题为离线/可复现改用轨道根数、指数大气、零依赖 JavaScript，新增 J2 长期漂移、能量收支、步长收敛、Hermite 插值、7 项自检；**不包含 deorbit burn**，也不复制原 TLE/NRLMSISE 数据。
- 550 km 长期轨道预设采用 SDARS 主程序的卫星参数（`m=260 kg`、`A=2.5 m²`、`Cd=2.2`）作为参考工况；默认 330 km/120 kg/6 m² 是为加速衰减设计的教学工况。
- SDARS 的作者是真实从业者/研究者，但未参与本题制作；本题的 AI 编码代理是实际改编/实现/测试/文档作者，未冒称人类工程师或设计师。该来源路径的适用性（AI 代理基于真实项目制作本题，而非人类从业者制作本题）尚待买方确认；本稿未获得书面豁免。

## 已知限制

- 指数大气与 J2 一阶模型为教学模型；不含 J3/J4、太阳/月球引力、相对论、姿态、风场、太阳活动；不用于真实卫星运营或再入落区预报。相对 SDARS，本题用指数大气替代 NRLMSISE-00、用轨道根数替代 TLE/SGP4，且不含 deorbit burn；这是教学化取舍。
- 地球自转用简化 `ω_E t`；地面轨迹不画海岸线（避免引入地图数据许可问题）。
- 自检容差是本题设定的口径，不代表真实飞行精度。
- 视觉/美学条目由 AI 编码代理编写，未声称人类专业评审；如需人类设计/美学从业者评审，可由客户指定并另行协商范围。
- 系列去重：已做公开 B1 系列只读扫描；完整 B1 清单由平台/客户提供后补做全量比对。公开扫描结论不能替代私有/已关闭任务的比对。
- 第一类来源（真实委托脱敏）未使用；本交付按第二类来源（SDARS 真实项目改编）提交。若客户将“从业者”严格限定为人类参与，需在授标前确认并补充人类工程师/设计师参与；本稿不虚构人员资格。

## 未确认事项

- 来源路径适用性：客户原文第二类要求“由设计师、前端工程师等从业者按真实项目制作”；本题由 AI 编码代理基于真实项目 SDARS 改编，SDARS 作者未参与本题；本稿未获得买方书面豁免，未声称已满足人员条件；是否接受该路径尚待买方确认。
- 真实数据口径：客户难度目标含“带真实数据”；本题使用真实物理常数/公开标准与真实开源项目 SDARS 的工程约束，任务参数为教学合成数据，不使用真实卫星 TLE/生产数据；如买方要求真实卫星/大气观测数据，本交付不满足。
- 完整 B1 清单：公开扫描已做；私有/已关闭清单未取得；全量去重待平台/客户提供清单后补做。
- 交互复测：截图/DOM 为交付前取证；本轮受限沙箱未重新点击播放/拖动/预设/导出；请在干净环境按 README 复跑。
- 测试环境：Node 24.14.0 实测 27/27；Node 20 未在本沙箱安装验证；`npm test` 使用显式文件列表以适配 Node 20/24。

## 许可

- 本题代码：MIT（`LICENSE-CODE.txt`）。
- 题面、数据、设计稿、文档、截图：CC BY 4.0（`LICENSE-CONTENT.txt`）。
- 来源项目 SDARS：MIT（`LICENSE-SDARS.txt`，Copyright (c) 2026 Nilesh Naresh；仓库与 commit 见 `task/inputs/source-project.md`）。
- 以上均允许 AI 模型训练/评测与改写加工；完整来源、原创性与限制见 `SOURCES.md`。
