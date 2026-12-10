# BPB Evaluation Lab

Password-encrypted evaluation report.

Open the GitHub Pages website and obtain the access password from the report owner. The protected reports and their embedded data are encrypted using AES-256-GCM and PBKDF2-SHA256.

## 后训练评测

解锁首页后选择「后训练评测」。每项基准用一张卡片展示，横向虚线表示 Qwen3.5-9B-Base 和 Qwen3.5-9B 的公开基线，散点表示 checkpoint 在对应训练 step 的成绩。可按基准名称、能力领域和分数覆盖筛选。

逐项分数、来源优先级和评测配置见 [后训练基线评测口径](posttrain/METHODOLOGY.md)。

### 导入 checkpoint 成绩

在「训练实验」中选择「导入 checkpoint」，打开包含成绩记录数组的 JSON 文件。浏览器在当前页面读取文件，刷新后需要重新导入。站点默认显示公开基线。

下面是两条记录的格式示例。

```json
[
  {"experiment": "实验 A", "checkpoint": "step-2000", "step": 2000, "benchmark": "MMLU-Pro", "score": 83.6},
  {"experiment": "实验 A", "checkpoint": "step-2000", "step": 2000, "benchmark": "AIME24/25/26", "variant": "AIME 2026", "score": 87.5, "samples": 30}
]
```

每条记录填写实验名、checkpoint、训练 step、基准名称和分数。step 使用非负整数，score 使用 0–100 的数字。samples（题数）和 protocol（评测口径）可选，填写后会显示在点的详情中。

AIME 和 HLE 需要填写卡片下拉菜单中的 variant 名称。其余基准省略 variant。同一实验内，同名 checkpoint 使用相同的 step，每个基准口径填写一条成绩。
