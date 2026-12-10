# 后训练基线评测口径

本页汇总 Qwen 和 MiniCPM（OpenBMB）自行发布的官方评测成绩，对应后训练看板中的 53 项基准。

| 模型 | 官方基线覆盖 | 来源 |
| --- | ---: | --- |
| Qwen3.5-9B | 37 / 53 | 15 项 Qwen 官方，22 项 OpenBMB 自测 |
| Qwen3.5-9B-Base | 0 / 53 | 暂无官方基线 |

## 结果来源

1. 优先采用 Qwen3.5-9B 官方模型卡 Language 表的分数和已披露的配置。模型卡的推荐生成参数是推理建议，逐项复跑的参数以发布方披露为准。 [Qwen3.5-9B 官方模型卡][qwen]
2. Qwen 未报告时，采用 MiniCPM5-15B-A2.5B 官方对照表中 OpenBMB 自测的 `Qwen3.5-9B` 列。自测采用 Think 模式。表中星号标记的是 Artificial Analysis 发布值。 [OpenBMB 对照表][openbmb] · [MiniCPM5 原始模型卡](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B/blob/main/README.md)
3. Qwen3.5-9B-Base 的官方模型卡未附评测表，看板为该模型保留空缺。 [Qwen3.5-9B-Base 官方模型卡](https://huggingface.co/Qwen/Qwen3.5-9B-Base)

## 汇总与比较

- 覆盖按基准计数。AIME 按 2024、2025、2026 三个年份展示，HLE 按 AA-HLE-Diamond 与无工具设置展示。每款模型在同一基准有任一口径的官方成绩即计一项。表中的「—」表示暂无官方分数。
- 纵轴统一使用 0–100 刻度。横向虚线代表官方基线，checkpoint 成绩按后训练 step 绘点。百分比按原报告显示，原报告的汇总分沿用其口径。
- 版本、子集、判分指标和评测框架都会影响分数。看板的「查看其他官方评测」可查阅两家报告中的不同配置。解释分差时以同一套题、判分与推理配置为准。
- `τ³-bench` 采用 OpenBMB 的 v1.0.1 分领域结果。Terminal-Bench 2.0 与 2.1、SWE-bench Pro 与 Pro Verified 分属独立评测口径。 [OpenBMB 对照表][openbmb]

## 逐项分数与口径

### 知识、数学与科学推理

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 所用评测口径 | 来源 |
| --- | ---: | ---: | --- | --- |
| MMLU-Pro | — | 82.5 | Language 表汇总分 | [Qwen][qwen] |
| MMLU-Redux | — | 91.1 | Language 表汇总分 | [Qwen][qwen] |
| C-Eval | — | 88.2 | Language 表汇总分 | [Qwen][qwen] |
| SuperGPQA | — | 58.2 | Language 表汇总分 | [Qwen][qwen] |
| GPQA Diamond | — | 81.7 | Diamond 子集 | [Qwen][qwen] |
| HLE · AA-HLE-Diamond | — | — | 暂无官方分数 | — |
| HLE · HLE（无工具） | — | — | 暂无官方分数 | — |
| HMMT Feb 25 | — | 83.2 | 2025 年 2 月场 | [Qwen][qwen] |
| HMMT Nov 25 | — | 82.9 | 2025 年 11 月场 | [Qwen][qwen] |
| RBench | — | 76.2 | Think 模式 | [OpenBMB][openbmb] |
| AIME24/25/26 · AIME 2024 | — | — | 暂无官方分数 | — |
| AIME24/25/26 · AIME 2025 | — | 86.3% | Think 模式 | [OpenBMB][openbmb] |
| AIME24/25/26 · AIME 2026 | — | 87.9% | Think 模式 | [OpenBMB][openbmb] |
| HMMT Feb 2026 | — | 71.6 | 2026 年 2 月场 · Think 模式 | [OpenBMB][openbmb] |
| HMMT Nov 2026 | — | 86.7 | 2026 年 11 月场 · Think 模式 | [OpenBMB][openbmb] |
| IMO-AnswerBench | — | 71.0 | 答案得分 · Think 模式 | [OpenBMB][openbmb] |
| IMO-ProofBench | — | 22.7 | 证明得分 · Think 模式 | [OpenBMB][openbmb] |

### 指令遵循、长上下文

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 所用评测口径 | 来源 |
| --- | ---: | ---: | --- | --- |
| IFEval | — | 91.5 | 模型卡总分 | [Qwen][qwen] |
| IFBench | — | 64.5 | Language 表汇总分 | [Qwen][qwen] |
| MultiChallenge | — | 54.5 | Language 表汇总分 | [Qwen][qwen] |
| AA-LCR | — | 63.0 | Language 表汇总分 | [Qwen][qwen] |
| LongBench v2 | — | 55.2 | v2 总分 | [Qwen][qwen] |
| Multi-IF | — | 78.2 | Think 模式 | [OpenBMB][openbmb] |
| GraphWalks 128k | — | 93.5 | 128K · Think 模式 | [OpenBMB][openbmb] |

### 代码与软件工程

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 所用评测口径 | 来源 |
| --- | ---: | ---: | --- | --- |
| LiveCodeBench v6 | — | 65.6 | v6 | [Qwen][qwen] |
| OJBench | — | 29.2 | Language 表汇总分 | [Qwen][qwen] |
| Terminal-Bench 2.0 | — | — | 暂无官方分数。OpenBMB 对照表中的 Terminal-Bench 采用 2.1 | — |
| SWE-bench Pro | — | — | 暂无官方分数。SWE-Bench Pro Verified 的结果见独立基准 | — |
| SWE-bench Multilingual | — | — | 暂无官方分数 | — |
| NL2Repo-Bench | — | 15.8 | NL2Repo · codex-0.142.1 · Think 模式 | [OpenBMB][openbmb] |
| PaperBench | — | — | 暂无官方分数 | — |
| MLE-bench Lite | — | — | 暂无官方分数 | — |
| SciCode | — | 28.8 | 含题目背景（wbg）· Think 模式 | [OpenBMB][openbmb] |
| LCB-Pro 25Q2(Easy) | — | 66.7 | 25Q2 · Easy 子集 · Think 模式 | [OpenBMB][openbmb] |
| LCB-Pro 25Q2(Medium) | — | 10.7 | 25Q2 · Medium 子集 · Think 模式 | [OpenBMB][openbmb] |

### Agent、搜索、工具调用与办公

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 所用评测口径 | 来源 |
| --- | ---: | ---: | --- | --- |
| AutomationBench | — | 4.3 | v1.0.6 · Think 模式 | [OpenBMB][openbmb] |
| CyberGym | — | — | 暂无官方分数 | — |
| SkillsBench | — | — | 暂无官方分数 | — |
| WideSearch | — | — | 暂无官方分数 | — |
| Workspace-Bench-Lite | — | — | 暂无官方分数 | — |
| Workspace-Bench | — | — | 暂无官方分数 | — |
| JobBench | — | — | 暂无官方分数 | — |
| τ³-bench Banking | — | 7.2 | v1.0.1 · Banking · Think 模式 | [OpenBMB][openbmb] |
| BFCL V4 | — | 66.1 | V4 总分 | [Qwen][qwen] |
| DeepSearchQA | — | — | 暂无官方分数 | — |
| OfficeQA Pro | — | — | 暂无官方分数 | — |
| BrowseComp | — | — | 暂无官方分数 | — |
| τ³-bench Telecom | — | 90.4 | v1.0.1 · Telecom · Think 模式 | [OpenBMB][openbmb] |
| τ³-bench Airline | — | 80.5 | v1.0.1 · Airline · Think 模式 | [OpenBMB][openbmb] |
| τ³-bench Retail | — | 79.6 | v1.0.1 · Retail · Think 模式 | [OpenBMB][openbmb] |
| SWE-Bench Verified | — | 59.8 | Verified · mswe-2.4.6 · Think 模式 | [OpenBMB][openbmb] |
| SWE-Bench Pro Verified | — | 35.2 | Pro Verified · mswe-2.4.6 · Think 模式 | [OpenBMB][openbmb] |
| Claw-Gym | — | 56.5 | Think 模式 | [OpenBMB][openbmb] |
| QwenClaw | — | 44.2 | Think 模式 | [OpenBMB][openbmb] |
| AA-briefcase v1.1 | — | — | 暂无官方分数 | — |
| GDPval-AA v2.1 | — | 11.3 | v2.1 · OpenBMB 内部对齐 AA 口径 | [OpenBMB][openbmb] |

## 自有基线评测口径

除 Qwen 官方模型卡与 OpenBMB 对照表外，看板中的「自有基线」（`Qwen3.5-9B（自有基线）` 与 `Qwen3.5-9B-Base（自有基线）`）以及各训练实验 Checkpoint 散点均在同一自测框架与统一参数口径下产出，以保证横向虚线与训练散点严格可比：

1. **无沙盒推理与知识/长文/指令基准（`sandbox_free`）**
   - 统一采用 Think 模式（`enable_thinking=true`、`max_tokens=81920`），若标记 `No-Think` 则为对照消融口径。
   - 数学竞赛（`AIME24/25/26`、`HMMT Feb 25`、`HMMT Nov 25`、`HMMT Feb 2026`）按 32 次采样 `avg@32` 计算；`IMO-ProofBench` 统一换算为 `score_0_1 × 100`（0–100 刻度）。
   - 指令遵循中 `IFEval` 取 `prompt_level_strict`，`IFBench` 取 `prompt_level_loose`，`Multi-IF` 取 `overall` 四项均值；`GraphWalks 128k` 取集合 `F1 × 100`。
2. **代码与 Agent 基准（`AgentCompass`）**
   - 主评测链路采用 `mini_swe_agent`、`scicode_tool_use` 与 `naive_search_agent`；若使用 Claude Code harness（`Claude Code`），均在独立实验系列中单独标注，不混入主线系列。
   - `SciCode` 统一采用子题通过率 `subproblem_correctness × 100`（80 题 / 338 子题），与 OpenBMB 对照表口径对齐；`SWE-Bench Pro Verified` 为分层 120 题；`Workspace-Bench-Lite` 为英文 Lite 100 题 `rubric_pass_rate_macro × 100`；`AA-briefcase v1.1` 为开源 Lite 4 题。

[qwen]: https://huggingface.co/Qwen/Qwen3.5-9B#benchmark-results
[openbmb]: https://openbmb.cn/model/minicpm5-15b
