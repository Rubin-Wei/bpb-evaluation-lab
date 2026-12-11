# 后训练基线与评测口径

本页汇总后训练看板中的 **53 项正式基准（56 个评测口径）**，采用「成绩矩阵 + 单项趋势与对照 + 评测协议」三视图设计，独立展示两组官方模型卡对 `Qwen3.5-9B` 的评测结果以及本工作区自有自测基线。

| 模型系列 | 分组角色 | 口径覆盖 | 说明 |
| --- | --- | ---: | --- |
| Qwen3.5-9B (自测) | 自有自测基线 | 25 / 56 | 本工作区统一评测框架自测 Qwen3.5-9B（自有基线） |
| Qwen3.5-9B-Base (自测) | 自有自测基线 | 24 / 56 | 本工作区统一评测框架自测 Qwen3.5-9B-Base（自有基线） |
| Qwen3.5-9B (Qwen官方) | 官方模型卡 | 15 / 56 | Qwen3.5-9B 官方模型卡 Language 评测表 |
| Qwen3.5-9B (OpenBMB官方) | 官方模型卡 | 28 / 56 | MiniCPM5-15B-A2.5B 官方对照表（OpenBMB 自测 Think 模式） |

## 结果来源与同步机制

1. **Qwen3.5-9B（Qwen 官方）**：来自 [Qwen3.5-9B 官方模型卡][qwen] Language 评测表（共收录 15 项）。`Qwen3.5-9B-Base` 官方模型卡未附评测表，见 [Qwen3.5-9B-Base 官方模型卡](https://huggingface.co/Qwen/Qwen3.5-9B-Base)。
2. **Qwen3.5-9B（OpenBMB 官方）**：来自 [OpenBMB 对照表][openbmb]（[MiniCPM5-15B-A2.5B 原始模型卡](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B/blob/main/README.md) 中 `Qwen3.5-9B` 列，Think 模式；共收录 28 个评测口径 / 27 项基准）。
3. **自有自测基线（`self_post` / `self_base`）**：来自 `NCP_SFT_Eval` 工作区统一评测框架在相同配置下的自测结果，作为矩阵对照列与趋势图横向虚线展示，不覆写官方基线。
4. **定期同步规则**：评测任务提交后，工作区按每 **30 分钟**周期增量上传已通过校验的评测结果至 `posttrain/checkpoints.json` 与 `posttrain/baselines.json` 并推送更新线上看板；未完成项保留状态（`running` / `pending`），不填零。

## 汇总与比较口径

- **拆项展示**：`AIME24/25/26` 按 `AIME 2024`、`AIME 2025`、`AIME 2026` 三个口径独立展示；`HLE` 按 `AA-HLE-Diamond` 与 `HLE（无工具）` 两个口径独立展示。其余 51 项基准各自对应单一主口径。
- **均分计算**：矩阵顶部 `Overall Avg` 对全部 56 个评测口径中「已完成且有有效主分」的项做等权平均，分制统一换算为 `0–100`；未收录或运行中项不计入分母，也不填零。
- **Bench 清单更新**：本版剔除 4 项已废弃基准（`NL2Repo-Bench`、`Workspace-Bench`、`HMMT Nov 2026`、`AA-briefcase v1.1`），新增 4 项代码基准（`MBPP+`、`HumanEval+`、`BigCodeBench`、`LeetCode`）。

## 新增 FP32 SSM 自测基线与训练评测

本轮 Qwen 结果作为两列独立自有基线及趋势图横向虚线接入：

| 模型 | 基线字段 | 思考模式 |
| --- | --- | --- |
| Qwen3.5-9B (Think, FP32) | `self_post_fp32` | Think |
| Qwen3.5-9B-Base (No-Think, FP32) | `self_base_fp32_nothink` | No-Think |

FP32 指 SSM 循环状态，模型权重仍为 BF16。原有官方成绩与历史 Think 自测成绩保留，新增基线不进入训练 checkpoint 散点。各模型口径分别保存在 `runs[].protocols[基线字段]`，避免把历史、Think 与 No-Think 的样本量和截断率混用。

NCP 中训练底座及 Sage SFT 结果作为训练评测写入 checkpoint 系列：底座使用 step 0，SFT 使用实际后训练步数 1500 / 3208；Claude Code 与其他 harness 使用独立实验名。先完成全部六模型 ultrafast，再增量晋升 fast；实际档位、题量、重复采样数及截断率以每项口径为准。只展示通过完整校验的分数，基础设施失败与进行中项目不填零。

下文四列成绩表为历史基线参考；本轮 FP32 的最新结果见看板新增基线列及逐项悬停口径。

## Claude Code Harness 对照评测

除主线 `mini_swe_agent` 外，工作区还对 Fast 档 4 项容器基准（`SWE-Bench Pro Verified`、`SkillsBench`、`Terminal-Bench 2.0`、`Workspace-Bench-Lite`）补充了 `AgentCompass (claude_code)` 对照评测（Think 模式）：

- **自有对照基线列（`self_post_claude_code`）**：`Qwen3.5-9B (自测, Claude Code)` 独立写入 `baselines.json`，不覆盖原有基线。
- **NCP 训练实验列**：`NCP-Midtrain-Base (Claude Code)`（`midtrain-hf-22000`, `step=0`）与 `Sage-SFT-v2-Reshuffled (Claude Code)`（`hf-1786`, `step=1786`）写入 `checkpoints.json`。
- **计分与断点口径**：完整跑完且含 `model_fatal`（如超出单轮输出长度或多模态 400）的基准按 `model_fatal=0` 计入全量分母（`passed_sum / total`）；纯 `infra_fatal` 或人工暂停断点基准按已评子集均值接入，并在每条 `protocol` 注明实测题数与 `fatal` 拆分。

## 逐项分数与口径

### 知识、数学与科学推理

| 基准 | Qwen官方 | OpenBMB官方 | Qwen3.5-9B (自测) | Qwen3.5-9B-Base (自测) | 备注 / 所用口径 |
| --- | ---: | ---: | ---: | ---: | --- |
| MMLU-Pro | 82.5 | 81.6 | 82.8 | 81.37 | Qwen: Language 表汇总分；OpenBMB: Think 模式；自测: sandbox_free · Think 模式 · 12,032 题 |
| MMLU-Redux | 91.1 | 90.9 | 92.55 | 91.76 | Qwen: Language 表汇总分；OpenBMB: Think 模式；自测: sandbox_free · Think 模式 · 5,330 题 |
| C-Eval | 88.2 | — | 87.82 | 88.78 | Qwen: Language 表汇总分；自测: sandbox_free · Think 模式 · 1,346 题 |
| SuperGPQA | 58.2 | — | 55.86 | 54.83 | Qwen: Language 表汇总分；自测: sandbox_free · Think 模式 · 26,529 题 |
| GPQA Diamond | 81.7 | 80.6 | 80.81 | 77.27 | Qwen: Diamond 子集；OpenBMB: Diamond 子集 · Think 模式；自测: sandbox_free · Think 模式 · 198 题 |
| HLE · AA-HLE-Diamond | — | — | — | — | — |
| HLE · HLE（无工具） | — | — | — | — | — |
| HMMT Feb 25 | 83.2 | — | 50.83 | 76.04 | Qwen: 2025 年 2 月场；自测: sandbox_free · Think 模式 · avg@32 · 30 题 |
| HMMT Nov 25 | 82.9 | — | 51.56 | 77.6 | Qwen: 2025 年 11 月场；自测: sandbox_free · Think 模式 · avg@32 · 30 题 |
| RBench | — | 76.2 | 70.84 | 73.58 | OpenBMB: Think 模式；自测: sandbox_free · Think 模式 · 2,188 题 |
| AIME24/25/26 · AIME 2024 | — | — | 70.83 | 85.21 | 自测: sandbox_free · Think 模式 · avg@32 · 30 题 |
| AIME24/25/26 · AIME 2025 | — | 86.3 | 62.4 | 83.65 | OpenBMB: Think 模式；自测: sandbox_free · Think 模式 · avg@32 · 30 题 |
| AIME24/25/26 · AIME 2026 | — | 87.9 | 61.88 | 88.23 | OpenBMB: Think 模式；自测: sandbox_free · Think 模式 · avg@32 · 30 题 |
| HMMT Feb 2026 | — | 71.6 | 42.8 | 70.08 | OpenBMB: 2026 年 2 月场 · Think 模式；自测: sandbox_free · Think 模式 · avg@32 · 33 题 |
| IMO-AnswerBench | — | 71 | 31.5 | 55 | OpenBMB: 答案得分 · Think 模式；自测: sandbox_free · Think 模式 · 400 题 |
| IMO-ProofBench | — | 22.7 | 26.9 | 31.19 | OpenBMB: 证明得分 · Think 模式；自测: sandbox_free · Think 模式 · score_0_1 · 60 题 |

### 指令遵循、长上下文

| 基准 | Qwen官方 | OpenBMB官方 | Qwen3.5-9B (自测) | Qwen3.5-9B-Base (自测) | 备注 / 所用口径 |
| --- | ---: | ---: | ---: | ---: | --- |
| IFEval | 91.5 | — | 91.13 | 80.96 | Qwen: 模型卡总分；自测: sandbox_free · Think 模式 · prompt_level_strict · 541 题 |
| IFBench | 64.5 | 65.3 | 67.67 | 41 | Qwen: Language 表汇总分；OpenBMB: 0830 版 · Think 模式；自测: sandbox_free · Think 模式 · prompt_level_loose · 300 题 |
| MultiChallenge | 54.5 | 56 | 58.65 | 29.7 | Qwen: Language 表汇总分；OpenBMB: Think 模式；自测: sandbox_free · Think 模式 · 266 题 |
| AA-LCR | 63 | — | 74 | 30 | Qwen: Language 表汇总分；自测: sandbox_free · Think 模式 · 100 题 |
| LongBench v2 | 55.2 | 56.1 | 55.47 | 46.72 | Qwen: v2 总分；OpenBMB: v2 · 128K · Think 模式；自测: sandbox_free · Think 模式 · 503 题 |
| Multi-IF | — | 78.2 | 84.72 | 63.21 | OpenBMB: Think 模式；自测: sandbox_free · Think 模式 · overall · 4,501 题 |
| GraphWalks 128k | — | 93.5 | 90.75 | 48.15 | OpenBMB: 128K · Think 模式；自测: sandbox_free · Think 模式 · F1 · 750 题 |

### 代码与软件工程

| 基准 | Qwen官方 | OpenBMB官方 | Qwen3.5-9B (自测) | Qwen3.5-9B-Base (自测) | 备注 / 所用口径 |
| --- | ---: | ---: | ---: | ---: | --- |
| LiveCodeBench v6 | 65.6 | 65.1 | — | — | Qwen: v6；OpenBMB: v6 · Think 模式 |
| OJBench | 29.2 | — | — | — | Qwen: Language 表汇总分 |
| Terminal-Bench 2.0 | — | — | — | — | OpenBMB 对照表中的 Terminal-Bench 采用 2.1。 |
| SWE-bench Pro | — | — | — | — | SWE-Bench Pro Verified 的结果见独立基准。 |
| SWE-bench Multilingual | — | — | — | — | — |
| PaperBench | — | — | — | — | — |
| MLE-bench Lite | — | — | — | — | 有两个比赛 skip，同 Inspect Evals。 |
| SciCode | — | 28.8 | 28.11 | 24.56 | OpenBMB: 含题目背景（wbg）· Think 模式；自测: AgentCompass (scicode_tool_use) · subproblem_correctness · 80 题 / 338 子题 |
| LCB-Pro 25Q2(Easy) | — | 66.7 | — | — | 官方缺 2109B，同 Inspect Evals。；OpenBMB: 25Q2 · Easy 子集 · Think 模式 |
| LCB-Pro 25Q2(Medium) | — | 10.7 | — | — | 官方缺 2086F，同 Inspect Evals。；OpenBMB: 25Q2 · Medium 子集 · Think 模式 |
| MBPP+ | — | — | — | — | — |
| HumanEval+ | — | — | — | — | — |
| BigCodeBench | — | — | — | — | — |
| LeetCode | — | — | — | — | — |

### Agent、搜索、工具调用与办公

| 基准 | Qwen官方 | OpenBMB官方 | Qwen3.5-9B (自测) | Qwen3.5-9B-Base (自测) | 备注 / 所用口径 |
| --- | ---: | ---: | ---: | ---: | --- |
| AutomationBench | — | 4.3 | — | — | OpenBMB: v1.0.6 · Think 模式 |
| CyberGym | — | — | — | — | — |
| SkillsBench | — | — | — | — | — |
| WideSearch | — | — | — | — | — |
| Workspace-Bench-Lite | — | — | 42.17 | — | 自测: AgentCompass (mini_swe_agent) · Lite · 100 题 |
| JobBench | — | — | — | — | — |
| τ³-bench Banking | — | 7.2 | — | — | 状态：待实现；OpenBMB: v1.0.1 · Banking · Think 模式 |
| BFCL V4 | 66.1 | — | — | — | Qwen: V4 总分 |
| DeepSearchQA | — | — | 12 | 6 | 自测: AgentCompass (naive_search_agent) · compact100 · 100 题 |
| OfficeQA Pro | — | — | — | — | — |
| BrowseComp | — | — | — | — | — |
| τ³-bench Telecom | — | 90.4 | — | — | OpenBMB: v1.0.1 · Telecom · Think 模式 |
| τ³-bench Airline | — | 80.5 | — | — | OpenBMB: v1.0.1 · Airline · Think 模式 |
| τ³-bench Retail | — | 79.6 | — | — | OpenBMB: v1.0.1 · Retail · Think 模式 |
| SWE-Bench Verified | — | 59.8 | — | — | OpenBMB: Verified · mswe-2.4.6 · Think 模式 |
| SWE-Bench Pro Verified | — | 35.2 | 35 | 19.17 | OpenBMB: Pro Verified · mswe-2.4.6 · Think 模式；自测: AgentCompass (mini_swe_agent) · 分层 120 题 |
| Claw-Gym | — | 56.5 | — | — | OpenBMB: Think 模式 |
| QwenClaw | — | 44.2 | — | — | OpenBMB: Think 模式 |
| GDPval-AA v2.1 | — | 11.3 | — | — | OpenBMB: v2.1 · OpenBMB 内部对齐 AA 口径 |

## 自有基线与 Checkpoint 评测口径

1. **无沙盒推理与知识/长文/指令基准（`sandbox_free`）**
   - 统一采用 Think 模式（`enable_thinking=true`、`max_tokens=81920`），若标记 `No-Think` 则为对照消融实验系列。
   - 数学竞赛（`AIME24/25/26`、`HMMT Feb 25`、`HMMT Nov 25`、`HMMT Feb 2026`）按 32 次采样 `avg@32` 计算；`IMO-ProofBench` 统一换算为 `score_0_1 × 100`（0–100 刻度）。
   - 指令遵循中 `IFEval` 取 `prompt_level_strict`，`IFBench` 取 `prompt_level_loose`，`Multi-IF` 取 `overall`；`GraphWalks 128k` 取集合 `F1 × 100`。
2. **代码与 Agent 基准（`AgentCompass` / 原生扩展 / `NCP_Qwen_Eval`）**
   - 主评测链路采用 `mini_swe_agent`、`scicode_tool_use` 与 `naive_search_agent`；`Claude Code` harness 结果在独立实验系列中单独标注。
   - `SciCode` 统一采用子题通过率 `subproblem_correctness × 100`（80 题 / 338 子题），与 OpenBMB 对照表口径对齐；`SWE-Bench Pro Verified` 为分层 120 题（全量 731 题）；`Workspace-Bench-Lite` 为英文 Lite 100 题；`MLE-bench Lite` 跳过 2 个比赛（同 Inspect Evals）；`LCB-Pro 25Q2(Easy/Medium)` 官方分别缺 2109B 与 2086F（同 Inspect Evals）。

## 已废弃基准（不纳入正式矩阵）

- `NL2Repo-Bench`（代码与软件工程）：废弃
- `Workspace-Bench`（Agent、搜索、工具调用与办公）：重复就不测了
- `HMMT Nov 2026`（知识、数学与科学推理）：未公开
- `AA-briefcase v1.1`（Agent、搜索、工具调用与办公）：目前是开源的子集，不测了

[qwen]: https://huggingface.co/Qwen/Qwen3.5-9B#benchmark-results
[openbmb]: https://openbmb.cn/model/minicpm5-15b
