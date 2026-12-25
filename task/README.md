# 题目包说明：Kestrel-7 轨道衰减交互展项

- 订单：ClawHunt #8230（B1-07/08 数据采集试点，一单一件）
- 题型：Visual Coding · 物理与工程仿真
- 难度目标：多模块、真实物理标准与真实开源项目 SDARS 的工程约束、多轮需求演进；旗舰模型需多轮尝试可达标，轻量模型容易在 J2 长期漂移、再入事件、能量收支、步长收敛或插值精度上失分。说明：Kestrel-7 任务参数为教学合成数据，不使用真实卫星 TLE/生产数据；若买方把“带真实数据”限定为真实卫星或大气观测数据，本交付不满足，需在验收前明确口径。
- 一句话：把「低轨卫星为什么掉下来」做成可交互网页，并用解析式、守恒量、收敛性和事件判定把结果核对住。

## 四部分

| 部分 | 路径 | 说明 |
| --- | --- | --- |
| 1. 原始需求 | `original-request.md` | 展项委托背景 + M1–M4 多轮演进；每轮有客户反馈与验收口径 |
| 2. 输入素材 | `inputs/mission.json` | 任务参数（初始轨道、卫星、环境、大气、仿真设置） |
|  | `inputs/constants-and-formulas.md` | 常数、二体/J2/阻力公式、RK4 与验证口径 |
|  | `inputs/design-mock.svg` | 1440×1100 版式线框与色板 |
|  | `inputs/source-project.md` | SDARS 来源项目、作者、论文 DOI、commit、MIT 许可与改编映射 |
|  | `inputs/series-dedup.md`、`inputs/series-public-b1.json` | 公开 B1 系列只读扫描与去重方法 |
| 3. 参考成品 | `../reference/` | 零依赖静态 Web 应用 + 测试 + 验证报告 + 截图 |
| 4. rubric | `rubric.md`、`rubric.json` | 视觉 8、功能 9、定量 13、提交与合规 5，共 35 条；每条判是/否 |

## 评测协议（建议）

1. **被测模型可见**：`original-request.md` + `inputs/`。**不要**把 `reference/` 或 `rubric.md` 提前交给被测模型（rubric 供评分者；若用于培训/校准可另行展示，但正式评测不得泄露，以免针对 rubric 优化）。
2. 被测模型在一个空目录中按原始需求实现；交付物应包含可运行项目、测试、README、验证报告、来源与许可。
3. 评分者按 `rubric.md` 逐项判「是/否」；量化项以被测模型自己的测试/自检与评分者复跑为准，视觉/功能项以实际页面与截图为准。
4. 通过规则：Q1–Q13、S1–S5、F1 全部为「是」，且 35 项中至少 32 项为「是」。
5. 参考成品仅用于对照基线与复核评分尺度；其数值见 `../reference/docs/verification-report.md`。

## 参考成品启动

```bash
cd ../reference
npm start          # http://127.0.0.1:5173/
npm test           # 27 项，零依赖
npm run verify     # 7 项自检 + 附加检查（打印；node scripts/verify.mjs --write 更新 docs/verification-report.md）
```

Node ≥ 20；无需 `npm install`。指定时刻复现：`http://127.0.0.1:5173/?t=4&paused=1`。

## 虚构与合规

- Kestrel-7 是虚构卫星；所有轨道/大气/卫星参数为教学合成数据，不含真实生产数据、有效凭证、个人信息或真实 TLE。
- 来源路径：按客户原文第二类路径（由设计师、前端工程师等从业者按真实项目制作）提交——基于真实公开项目 **SDARS**（Nilesh Naresh 等，GCAT 2025，DOI 10.1109/GCAT66372.2025.11368580，MIT）的 Web 教学化改编；原项目作者为真实从业者/研究者，但未参与本题；本题的实际改编、实现、测试与文档由 AI 编码代理完成；未虚构人类署名、客户或履历。该路径是否被买方接受尚待确认，本稿未声称已获豁免。详见 `inputs/source-project.md` 与 `../LICENSE-SDARS.txt`。
- 系列去重：已做公开 B1 系列只读扫描（`inputs/series-dedup.md`）；公开物理与工程仿真题为抛体运动/热传导，无轨道衰减/再入题；完整清单由平台/客户提供后补做逐题比对并留记录。
- 未使用第三方图片、地图瓦片、图标库、字体文件或运行时库；界面使用系统字体，地面轨迹只画经纬网。来源项目 SDARS（MIT，已附许可与署名）为真实开源项目；其 MATLAB 源码与 Starlink TLE 数据未复制进本题。
- 代码 MIT、内容 CC BY 4.0；SDARS 来源材料 MIT；均允许 AI 模型训练/评测与改写加工。完整来源见 `../SOURCES.md`。
- 本题的题面、数据与 Web 实现为本题原创；未复用其他订单素材。公开 B1 系列扫描见 `inputs/series-dedup.md`；完整清单由平台/客户提供后补做逐题比对并留记录，未声称完成全量私有系列比对。

## 题目指纹（便于去重）

- 来源项目：SDARS（Nilesh Naresh 等，GCAT 2025，DOI 10.1109/GCAT66372.2025.11368580，GitHub `22naresn/SDARS`，commit `748ab42b0e230563ef33b66dc1823e624cfee1e0`，MIT）
- 卫星名：Kestrel-7（虚构）
- 初始：a=6708.137 km（半长轴高度 330 km），e=0.01，i=51.6°，Ω=25°，ω=0°，ν=0°
- 卫星：120 kg，6 m²，Cd=2.2
- 大气：ρ0=3.614e-12 kg/m³ @ 400 km，H=58 km
- 默认仿真：30 天窗口，256 步/圈，120 s 采样，120 km 再入阈值
- 参考结果：T+7.8594 天再入；7/7 自检通过；校验码 efee1134
