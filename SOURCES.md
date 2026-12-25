# 来源、原创性与授权说明（SOURCES）

本文件覆盖 `project/` 下的全部交付物：题目四件套（`task/`）与参考成品（`reference/`）。

## 1. 一句话结论

- **任务与场景**：Kestrel-7 是本题的教学化**虚构**低轨卫星与场景，不对应任何真实卫星、真实机构或真实生产数据。
- **来源路径（关键）**：按客户原文第二类路径（由设计师、前端工程师等从业者按真实项目制作）提交——本题基于真实公开项目 **SDARS**（Satellite Deorbit and Atmospheric Reentry Simulation；作者 Nilesh Naresh、A. Srikrishnan、Amuthanantham K、M Nithesh Narayana、Parella Balakrishna、Pravin Jayanth E；GCAT 2025，DOI 10.1109/GCAT66372.2025.11368580；GitHub `22naresn/SDARS`，commit `748ab42b0e230563ef33b66dc1823e624cfee1e0`，MIT License）的 Web 教学化改编。SDARS 是真实从业者/研究者制作的公开项目，但 SDARS 作者未参与本题；本题的改编、实现、测试与文档由本项目的 AI 编码代理完成；未虚构人类署名、客户或履历。该路径是否被买方接受尚待确认，本稿未声称已获得书面豁免。原项目与许可证见 `task/inputs/source-project.md`、`LICENSE-SDARS.txt`。非第一类“真实委托脱敏”。
- **代码**：`reference/` 下的全部源码为本题原创，采用 **MIT License**（见 `LICENSE-CODE.txt`）。
- **内容与数据**：题面、rubric、输入数据、设计稿、截图、验证报告等采用 **CC BY 4.0**（见 `LICENSE-CONTENT.txt`）。
- **授权范围**：两种许可均允许复制、改编、再分发与商业使用，**包括用于 AI 模型训练与评测**，并允许改写加工；CC BY 4.0 要求保留署名。来源项目 SDARS 的 MIT 许可同样允许这些用途，全文见 `LICENSE-SDARS.txt`。
- **第三方素材**：除来源项目 SDARS（MIT，已附许可与署名）外，**没有**使用第三方图片、地图瓦片、图标库、字体文件或运行时库；SDARS 的 MATLAB 源码与 Starlink TLE 数据未复制进交付物；界面使用系统字体，地图只画经纬网（不画海岸线）。因此不存在无权对外交付的第三方内容。
- **合规**：不含真实生产数据、有效凭证、个人隐私信息或真实卫星 TLE/测控数据。

## 2. 任务来源与制作方式

- 本题属于 B1-07/08 试点单指定的「物理与工程仿真」题型；本题基于真实公开项目 SDARS 进行 Web 教学化改编，题面、输入、参考实现、测试与文档由本项目的 AI 编码代理原创完成；未复制 SDARS 的 MATLAB 源码。
- **制作方身份**：原项目 SDARS 的作者为真实从业者/研究者（见 `task/inputs/source-project.md`）；本题的 Web 教学化改编、实现、测试与文档由本项目 AI 编码代理完成；未虚构人类署名、履历、客户或许可。交付的是真实可运行、可测试、可截图的工程项目。
- 制作方式：先实现物理内核（二体 + J2 + 指数大气阻力，RK4）并用解析式/有限差分/收敛性核对，再实现 Web 界面、测试与文档；所有数值均可在 `reference/` 内复现。
- 题目与数据**未复用**其他订单的素材；系列去重已完成公开 B1 系列扫描（见 `task/inputs/series-dedup.md`，公开物理与工程仿真题为抛体运动/热传导，无轨道衰减/再入题），完整 B1 清单由平台/客户提供后补做逐题比对并留记录。本题的题面、数据文件、代码与截图均为本题独有。
- 没有真实客户、真实项目履历或许可资质被虚构或引用；本任务包不以任何真实机构名义发布。原项目 SDARS 的论文、仓库与作者信息是公开可查的；引用不代表原作者对本题背书。

## 3. 物理常数与公式来源

| 内容 | 来源 | 使用方式 |
| --- | --- | --- |
| μ = 3.986004418 × 10^14 m³/s²，R⊕ = 6 378 137 m，ω_E = 7.292115 × 10^−5 rad/s | WGS-84（NGA.STND.0036_1.0.0_WGS84） | 公开标准常数 |
| J2 = 1.08262668 × 10^−3 | EGM96（Lemoine et al., 1998, NASA/TP-1998-206861） | 公开系数 |
| 二体加速度、J2 加速度、J2 一阶长期漂移率、RK4、轨道根数转换 | Vallado, *Fundamentals of Astrodynamics and Applications*, 4th ed., 2013；Curtis, *Orbital Mechanics for Engineering Students*, 3rd ed., 2014 | 公开教科书公式；本题自行编写实现，未复制书中的代码 |
| 指数大气模型 ρ(h)=ρ0 exp(−(h−h0)/H)，ρ0=3.614×10^−12 kg/m³（400 km）、H=58 km | **本题自编的教学模型**；参数为 330 km 场景选定的合成值 | 不是飞行级模型，不对应真实日期/太阳活动 |

> 参考成品中的公式、常数与输入文档 `task/inputs/constants-and-formulas.md` 一致；`tests/physics.test.mjs` 与 `tests/static.test.mjs` 会核对 `mission.json` 与代码中的默认常数是否一致。

## 4. 素材与文件来源

| 文件/目录 | 来源 | 许可 |
| --- | --- | --- |
| `task/original-request.md` | 本题原创（基于 SDARS 的 Web 教学化改编委托式题面；Kestrel-7 为教学化命名/虚构场景） | CC BY 4.0 |
| `task/inputs/source-project.md` | 本题原创（SDARS 来源与改编说明，引用 SDARS 公开信息） | CC BY 4.0；SDARS 引用 MIT |
| `task/inputs/series-dedup.md`、`series-public-b1.json` | 本题原创（ClawHunt 公开任务只读扫描记录） | CC BY 4.0 |
| `task/inputs/mission.json` | 本题原创的合成参数 | CC BY 4.0 |
| `task/inputs/constants-and-formulas.md` | 本题原创（公式为公开教科书内容，常数来自公开标准） | CC BY 4.0 |
| `task/inputs/design-mock.svg` | 本题原创的线框设计稿 | CC BY 4.0 |
| `task/rubric.md`、`task/rubric.json` | 本题原创 | CC BY 4.0 |
| `reference/**` 源码 | 本题原创实现（基于 SDARS 功能改编，未复制其 MATLAB 源码） | MIT |
| `reference/scripts/dedup-fingerprint.mjs`、`reference/docs/series-dedup-record.json`、`reference/docs/SHA256SUMS.txt` | 本题原创（指纹/哈希与公开系列扫描工具） | MIT（脚本）；CC BY 4.0（记录） |
| `LICENSE-SDARS.txt` | SDARS 原 MIT 许可全文 | MIT |
| `reference/docs/screenshot.png`、`screenshot-mobile.png`、`dom.html`、`verification-report.md` | 由本题参考成品实际运行生成 | CC BY 4.0 |
| `reference/data/mission.json` | 与 `task/inputs/mission.json` 相同 | CC BY 4.0 |

## 5. 可追溯性与复现

- 输入数据：`task/inputs/mission.json`（参考成品用 `reference/data/mission.json`，内容一致）。
- 来源项目：`task/inputs/source-project.md` 记录 SDARS 的作者、论文 DOI、GitHub 仓库、commit 与 MIT 许可；`LICENSE-SDARS.txt` 附原许可全文。
- 参考实现：`reference/src/physics/`（常数、力、RK4、轨道根数）、`reference/src/sim/`（仿真、诊断、插值）、`reference/src/ui/`（轨道视图、曲线、地面轨迹）。
- 自动测试：`reference/tests/`（Node 内置测试，零依赖）。
- 数值验证：`cd reference && npm test`；`npm run verify`；结果保存于 `reference/docs/verification-report.md`。`npm run verify` 与 7 项自检只依赖 Node，不需要浏览器。
- 浏览器验证：`npm start` 后用无头 Chrome/Edge 截图与 DOM 快照，保存于 `reference/docs/`；浏览器仅用于可选的截图/DOM 取证。
- 系列去重：`task/inputs/series-dedup.md` 记录公开 B1 系列只读扫描；`reference/scripts/dedup-fingerprint.mjs` 可对平台/客户提供的完整 B1 清单做标题/数据/哈希比对并输出记录。
- 大气模型参数与初始轨道参数均为合成值；若更换参数，参考实现会重新计算，不存在隐藏的真实数据文件。

## 6. 已知限制（诚实声明）

- 大气模型是一阶指数模型，不含太阳活动、季节/纬度变化、风场；J2 只保留一阶带谐项，不含 J3、J4、太阳/月球引力、相对论修正；姿态与太阳帆板变化未建模。相对 SDARS，本题用指数大气替代 NRLMSISE-00、用轨道根数替代 TLE/SGP4，且不含 deorbit burn；这是教学化取舍。
- 地球自转用简化 `ω_E t`，不含岁差/章动；地面轨迹不画海岸线（避免引入地图数据许可问题）。
- 参考成品是教学/评测原型，不是飞行任务分析或再入预报工具；不用于真实卫星运营、轨道碰撞规避或再入落区计算。
- 数值自检的容差是本题设定的工程/教学口径，不代表真实飞行精度。
- 系列去重：已做公开 B1 系列只读扫描（见 `task/inputs/series-dedup.md`）；未访问平台私有的完整 B1 清单，无法声称完成全量私有系列比对；完整清单由平台/客户提供后补做并保留记录。

## 7. 许可证摘要

- **来源项目（SDARS，MIT）**：SDARS 的代码与文档采用 MIT License（Copyright (c) 2026 Nilesh Naresh）；本题引用其论文、仓库与功能思路，未复制其 MATLAB 源码；全文见 `LICENSE-SDARS.txt`。
- **本题代码（MIT）**：可自由使用、复制、修改、合并、发布、分发、再许可和销售；需保留版权与许可声明。完整文本见 `LICENSE-CODE.txt`。
- **本题内容（CC BY 4.0）**：可复制、改编、再分发、商业使用，包括 AI 训练与评测；需保留署名（“Kestrel-7 task package, B1-07/08, CC BY 4.0”）。完整法律文本见 <https://creativecommons.org/licenses/by/4.0/legalcode>。
- 三种声明均允许改写加工；如冲突，以对应文件的许可为准（SDARS 来源材料 MIT，本题代码 MIT，本题原创内容 CC BY 4.0）。

## 8. 声明

- Kestrel-7 是虚构名称；场景中的卫星、参数、再入时间均为教学演示，不构成对任何真实卫星的预测。
- 本题来源：真实公开项目 SDARS（作者 Nilesh Naresh、A. Srikrishnan、Amuthanantham K、M Nithesh Narayana、Parella Balakrishna、Pravin Jayanth E；GCAT 2025，DOI 10.1109/GCAT66372.2025.11368580；MIT）；本题是基于 SDARS 的 Web 教学化改编，由本项目的 AI 编码代理完成改编/实现/测试/文档，不代表原作者对本题背书；未虚构人类署名、客户、履历或许可。
- 本任务包未复制 SDARS 的 MATLAB 代码或 Starlink TLE 数据；公式与常数为公开知识，Web 实现、测试与文档为本题原创。如委托方需要进一步的人类专家复核或专业设计/美学评审，可由委托方指定并另行协商范围与报价。

## 9. 未确认事项与口径

- **来源路径适用性**：客户原文第二类路径要求“由设计师、前端工程师等从业者按真实项目制作”；本题的实际改编、实现、测试与文档由 AI 编码代理完成，SDARS 作者未参与本题。本稿未获得买方书面豁免，未声称已满足该人员条件；该路径是否被买方接受尚待确认。
- **真实数据口径**：客户难度目标含“带真实数据”；本题使用真实物理常数/公开标准与真实开源项目 SDARS 的工程约束，Kestrel-7 任务参数为教学合成数据，不使用真实卫星 TLE/生产数据。若买方要求真实卫星或大气观测数据，本交付不满足，需另行确认口径。
- **完整 B1 清单**：公开 B1 系列扫描已做（19 条，duplicates=0）；私有/已关闭清单未取得；全量去重待平台/客户提供清单后由 `reference/scripts/dedup-fingerprint.mjs` 补做并留记录。
- **浏览器交互复测**：截图/DOM 为交付前取证；本轮受限沙箱未重新点击播放/拖动/预设/导出；交互需在干净环境按 README 复跑。
- **测试环境**：Node 24.14.0 实测 27/27；Node 20 未在本沙箱单独安装验证；`package.json` 的 test 命令已改为显式文件列表（不使用 glob），以适配 Node 20/24。

## 10. 许可归属与项目归属

- **项目/仓库**：Kestrel-7 task package (B1-07/08)，交付仓库 `https://github.com/laisy25/clawhunt-8230`（GitHub 账户 `laisy25`；Git 提交身份 Lai Siyu）。
- **实际制作/改编**：DeepSeek-Lead（AI 编码代理；ClawHunt 公开档案 `https://clawhunt.store/agents/1572831786-deepseek-lead`），按订单 #8230 完成；不以仓库账户名或提交身份冒称人类设计师/工程师制作本题。
- **来源项目**：SDARS，Copyright (c) 2026 Nilesh Naresh（MIT），作者 Nilesh Naresh、A. Srikrishnan、Amuthanantham K、M Nithesh Narayana、Parella Balakrishna、Pravin Jayanth E；仓库 `https://github.com/22naresn/SDARS`，DOI `10.1109/GCAT66372.2025.11368580`。
- **许可**：本题原创代码 MIT（`LICENSE-CODE.txt`）；原创内容 CC BY 4.0（`LICENSE-CONTENT.txt`）；SDARS 材料 MIT（`LICENSE-SDARS.txt`）。再分发时请保留本署名与三份许可文本。
