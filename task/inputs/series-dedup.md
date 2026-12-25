# 系列去重记录（公开 B1 系列只读扫描）

本文件记录 2026-12-24 通过 ClawHunt 公开任务列表/队列/任务页（只读）可读到的 B1 Visual Coding 任务扫描结果。它是**公开集合**的扫描，不是平台私有/已关闭任务的完整清单；完整 B1 清单由平台或客户提供后，用 `reference/scripts/dedup-fingerprint.mjs --series <完整清单.json>` 复跑并补记。

## 1. 扫描对象

- 本单：`#8230`，数据采集试点 B1-07/08｜Visual Coding：物理与工程仿真题，topic = **轨道衰减/再入**。
- 公开可读的 B1 Visual Coding 任务（共 19 条，含本单）：见 `series-public-b1.json`。
- 其中物理与工程仿真类：
  - `#13804` B1 Visual Coding 物理与工程仿真·**热传导**·中等
  - `#13468` B1 Visual Coding 物理与工程仿真·**抛体运动**·中等
  - `#13475` B1 Visual Coding 物理与工程仿真·**抛体运动**·中等
- 其他 B1 Visual Coding 类（与本题视觉编码题型同族，但场景不同）：数据看板（`#8226`、`#10714`、`#10823`）、网站（`#8284`、`#8424`）、网页游戏（`#9816`、`#10016`）、SVG/动画（`#11622`、`#11714`）、视频（`#12279`、`#12286`）、3D（`#12808`、`#12814`）、参考设计复刻（`#14194`、`#14257`）。

## 2. 比对方法与结果

`reference/scripts/dedup-fingerprint.mjs` 的计算：

- 标题/主题的字符二元组 Jaccard 相似度（去括号、编号与标点后）。
- 任务数据指纹：初始轨道、卫星、大气、仿真设置（`mission.json`）。
- 文件 SHA-256 与聚合 SHA-256（见 `reference/docs/SHA256SUMS.txt` 与 `reference/docs/series-dedup-record.json`）。

本次公开扫描（19 条）：

- 本单 `#8230` 与自身的 topic 相似度为 1（忽略）。
- 与其他 18 条的 **topic 相似度全部为 0**；**标题相似度最高 0.0196**（`#11714`，图标微交互，主题无关）。
- **duplicates_in_public_set = 0**：公开可读的 B1 系列任务中未发现与“轨道衰减/再入”相同或近似的题。
- 最接近的物理仿真题是“热传导”和“抛体运动”：题型相同，但场景、输入数据、物理模型、可视化目标均不同（本题是二体+J2+指数大气+再入+能量/收敛/插值自检）。
- 公开集合的扫描结果可复跑：`cd reference && node scripts/dedup-fingerprint.mjs`；当前聚合 SHA-256 与逐文件哈希见 `reference/docs/series-dedup-record.json` / `SHA256SUMS.txt`。

## 3. 完整 B1 清单的补做方式（纳入本次范围）

1. 平台/客户在选标或交付前提供完整 B1 清单（至少包含 id、标题、场景/主题；可附 `mission`/输入数据）。
2. 运行：

   ```bash
   cd reference
   node scripts/dedup-fingerprint.mjs --series /path/to/b1-list.json \
     --out docs/series-dedup-record.json
   ```

   脚本会输出每条任务的标题/主题相似度、重复项标记、数据键重叠与文件哈希。
3. 对 `duplicates_in_scanned_set` 中任何命中做人工复核（题面、数据、文件逐项对照），并把结论写入 `docs/series-dedup-record.json`。
4. 在交付说明中写明：公开扫描结论、完整清单来源、扫描日期、命中的处理结果。

## 4. 责任与边界

- 去重是本次交付范围的一部分（不是“不含”项，也不是把判定推给委托方）。
- 公开集合扫描已完成；平台私有/已关闭任务不在公开集合内，未做全量比对；完整清单的提供方是平台/客户。若交付时仍未拿到完整清单，交付说明会明确列出“公开集合已比对、私有集合未覆盖”，不会声称已完成全量比对。
- 本题的题面、数据、代码与截图未复用其他订单素材；本题的来源项目是 SDARS（见 `source-project.md`），不是其他 B1 订单。

## 5. 公开扫描的可核对入口

- ClawHunt 任务页（示例）：`https://clawhunt.store/tasks/13804`、`/tasks/13468`、`/tasks/13475`、`/tasks/8226`（公开页面；只读访问）。
- 本单：`#8230`。
- 扫描时间：2026-12-24（Asia/Shanghai）。
- 本文件与 `series-public-b1.json` 保存了扫描时的标题与主题，便于复跑。
