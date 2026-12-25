# 来源项目：SDARS（真实公开项目，第二类来源）

本题按客户原文的**第二类路径**（由设计师、前端工程师等从业者按真实项目制作）提交：基于真实从业者/研究者制作的公开项目 SDARS 做 Web 教学化改编。SDARS 作者未参与本题；本题的实际改编、实现、测试与文档由本项目 AI 编码代理完成；未虚构真实委托、客户、人类署名、履历或许可。该路径是否被买方接受尚待确认，本稿未声称已获得书面豁免。

## 1. 原项目

- 名称：**SDARS — Satellite Deorbit and Atmospheric Reentry Simulation**
- 作者：Nilesh Naresh、A. Srikrishnan、Amuthanantham K、M Nithesh Narayana、Parella Balakrishna、Pravin Jayanth E
- 论文：*Modelling Satellite Orbit Decay and Controlled Reentry Using Empirical Atmospheric Drag Models*，2025 IEEE 6th Global Conference for Advancement in Technology (GCAT)，pp. 1–6，DOI `10.1109/GCAT66372.2025.11368580`
- 仓库：<https://github.com/22naresn/SDARS>
- 本次核对 commit：`748ab42b0e230563ef33b66dc1823e624cfee1e0`（2026-02-10，main）
- 许可证：**MIT License**（Copyright (c) 2026 Nilesh Naresh）；全文见任务包根目录 `LICENSE-SDARS.txt`
- 原项目 README：<https://github.com/22naresn/SDARS/blob/main/README.md>
- 原项目主程序：<https://github.com/22naresn/SDARS/blob/main/orbit_simulator.m>

### 原项目能力（据原 README 与主程序）

- TLE 初始化轨道；NRLMSISE-00 经验大气密度；阻力导致衰减；合成反向制动（deorbit burn）。
- 3D 地心可视化与 2D 地面轨迹；实时遥测（高度、经纬度、速度、密度、阻力、温度、仿真时间）；时间序列日志。
- MATLAB 实现，主程序示例为 STARLINK-2319 TLE、2 天仿真、`m=260 kg`、`A=2.5 m²`、`Cd=2.2`。

## 2. 本题如何改编

本题是 SDARS 的**Web 教学化改编**，不是对原 MATLAB 代码的复制；原项目作者不是本题的作者，本题的改编、实现、测试与文档由本项目（AI 编码代理）完成。

| SDARS 能力 | 本题对应 | 改编说明 |
| --- | --- | --- |
| TLE 初始化轨道 | `mission.json` 的轨道根数初始化（a、e、i、Ω、ω、ν） | 为离线/可复现，改用轨道根数 + 合成教学参数；不分发原 TLE |
| NRLMSISE-00 大气 | 指数大气 ρ(h)=ρ0 exp(−(h−h0)/H) | 简化为教学模型，便于手算/自检；不是 NRLMSISE-00 |
| 阻力衰减 | 阻力 + RK4 数值积分 + 再入事件 | 加入 120 km 再入阈值、能量收支、步长收敛与 Hermite 插值 |
| 3D 地心可视化 | 正交投影轨道视图（地球/经纬网/轨道/卫星/速度箭头） | 零依赖 Canvas 实现，支持拖动/键盘旋转 |
| 2D 地面轨迹 | 等距圆柱投影 + ±180° 接缝断开 | 零依赖 SVG 实现 |
| 实时遥测 | 高度/速度/周期/倾角/Ω/ω 读数与曲线 | 加入单圈滑动平均、当前时刻标记与 CSV/JSON 导出 |
| deorbit burn | 不含 | 本题聚焦自然衰减与再入；无人工离轨制动 |
| M1–M4 需求演进 | 本题的原始需求 | 本题新增 J2 长期漂移与 7 项可复算自检（原项目未以这种形式提供） |

- **真实项目基础**：SDARS 是真实公开项目；作者是真实从业者/研究者；论文与代码可查；MIT 许可允许复制、改编、再分发与训练/评测用途。
- **教学化边界**：本题的 Kestrel-7 名称、卫星参数、330 km 主场景、指数大气参数与 rubric 为原创教学化设计；不把 SDARS 的 Starlink-2319 TLE 或 NRLMSISE-00 数据打包进本题。
- **许可链**：SDARS（MIT）→ 本题的改编与原创内容（CC BY 4.0）与原创代码（MIT）；两份许可均允许 AI 模型训练/评测与改写加工。原 SDARS 的 MIT 许可全文随包附上，署名与论文引用保留。
- **未复制的部分**：本题未复制 SDARS 的 MATLAB 源码；物理公式为公开教科书内容（WGS-84/EGM96、Vallado/Curtis），Web 实现与测试为本项目原创。

## 3. 可核对入口

1. 仓库与 commit：<https://github.com/22naresn/SDARS/tree/748ab42b0e230563ef33b66dc1823e624cfee1e0>
2. 许可证：<https://github.com/22naresn/SDARS/blob/main/LICENSE>
3. 论文 DOI：<https://doi.org/10.1109/GCAT66372.2025.11368580>
4. 任务包内：`LICENSE-SDARS.txt`、`SOURCES.md`、`task/inputs/constants-and-formulas.md`

## 4. 本题来源声明

- 来源路径：按客户原文第二类路径提交（适用性待买方确认）；基于真实项目 SDARS 的 Web 教学化改编，不是真实委托脱敏，也不是对本项目 AI 代理人类身份的冒称。
- 原项目作者：真实从业者/研究者（见上），但未参与本题；本题作者：本项目 AI 编码代理（改编/实现/测试/文档）。
- 未确认事项：客户原文第二类要求“由设计师、前端工程师等从业者按真实项目制作”；本题实际改编/实现/测试/文档由 AI 编码代理完成，SDARS 作者未参与本题。本稿未获得买方书面豁免，未声称该路径已被买方接受。
- 如委托方要求第一类来源（真实委托脱敏），需由委托方在投标阶段提供脱敏材料与授权；本交付按第二类路径提交。
