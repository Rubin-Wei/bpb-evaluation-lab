# BPB Evaluation Lab

Password-encrypted evaluation report.

Open the GitHub Pages website and obtain the access password from the report owner. The protected reports and their embedded data are encrypted using AES-256-GCM and PBKDF2-SHA256.

## 后训练评测

解锁首页后选择「后训练评测」（`#posttrain`），看板提供与「预训练评测」一致的三视图结构：

1. **成绩矩阵**：按 Benchmark × 模型展示 53 项正式基准（56 个评测口径，AIME24/25/26 与 HLE 拆项展示）、顶部 `Overall Avg`、能力领域胶囊筛选、列显隐选择与 CSV 导出。默认按 **NCP Checkpoint → 自有自测基线（Qwen3.5-9B / Base）→ 两组官方模型卡（Qwen 官方 / OpenBMB 官方）** 排列。
2. **单项趋势与对照**：支持按训练 `step` 查看 NCP checkpoint 散点趋势，并与 4 条横向虚线基线（2 组官方模型卡 + 2 组自有自测基线）逐项对照。
3. **评测协议**：汇总双官方模型卡来源、自有评测口径、每 30 分钟定期同步规则以及增删基准变更说明。

逐项分数、来源与评测配置见 [后训练基线与评测口径](posttrain/METHODOLOGY.md)。

### 在线同步与导入 checkpoint 成绩

线上结果存储在 `posttrain/checkpoints.json`（对象 `{updated_at, records}` 或数组）与 `posttrain/baselines.json` 中；页面也保留「导入本地 JSON」入口用于临时本地预览。每条记录格式示例：

```json
{
  "updated_at": "2026-12-10T22:05:00+08:00",
  "records": [
    {"experiment": "实验 A", "checkpoint": "step-2000", "step": 2000, "benchmark": "MMLU-Pro", "score": 83.6, "status": "completed"},
    {"experiment": "实验 A", "checkpoint": "step-2000", "step": 2000, "benchmark": "AIME24/25/26", "variant": "AIME 2026", "score": 87.5, "samples": 30, "status": "completed"},
    {"experiment": "实验 A", "checkpoint": "step-2000", "step": 2000, "benchmark": "GPQA Diamond", "score": null, "status": "running"}
  ]
}
```

每条记录填写实验名（`experiment`）、`checkpoint`、训练 `step`（非负整数）、`benchmark` 和 `score`（0–100 数字，未完成时可设为 `null` 并附 `status: "running" | "pending" | "incomplete" | "failed"`）。`samples` 与 `protocol` 可选。`AIME24/25/26` 和 `HLE` 必须填写对应的 `variant` 名称，其余 51 项基准省略 `variant`。
