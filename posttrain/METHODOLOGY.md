# 后训练基线评测口径

本页汇总截至 2026 年 12 月 10 日可核验的公开成绩，对应后训练看板中的 53 项基准。

| 模型 | 已覆盖基准 | 来源 |
| --- | ---: | --- |
| Qwen3.5-9B | 50 / 53 | 15 项 Qwen 官方，24 项 OpenBMB 对照表，11 项第三方补充 |
| Qwen3.5-9B-Base | 6 / 53 | 第三方公开评测 |

## 结果来源

1. 优先采用 Qwen3.5-9B 官方模型卡 Language 表。在 Qwen 和 OpenBMB 都有结果的基准上，沿用 Qwen 官方分数和已披露的配置。模型卡的推荐生成参数是推理建议，逐项复跑所需的参数以发布方披露为准。 [Qwen3.5-9B 官方模型卡][qwen]
2. Qwen 未报告时采用 OpenBMB 的 MiniCPM5-15B-A2.5B 对照表，取 `Qwen3.5-9B` 列。常规行使用 OpenBMB 的 Think 模式结果。带星号的行使用 Artificial Analysis 的已发布值。 [OpenBMB 对照表][openbmb] · [MiniCPM5 原始模型卡](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B/blob/main/README.md)
3. 两家均缺且有可核验记录时，采用第三方发布的原始检查点分数并标为补充。Base 版模型卡未附评测表，现有 Base 成绩均来自明确列出 `Qwen3.5-9B-Base` 的公开报告。 [Qwen3.5-9B-Base 官方模型卡](https://huggingface.co/Qwen/Qwen3.5-9B-Base)

## 汇总与比较

- 覆盖按基准计数。AIME 按 2024、2025、2026 三个年份展示，HLE 按 AA-HLE-Diamond 与无工具设置展示。每款模型在同一基准有任一口径的已核验成绩即计一项。后训练版来源分布按每项基准的最高优先来源计数。
- 纵轴统一使用 0–100 刻度。横向虚线代表公开基线，checkpoint 成绩按后训练 step 绘点。百分比按原报告显示，原报告的汇总分沿用其口径。Workspace-Bench 将 0–1 的平均评分乘以 100。表中的「—」表示暂无已核验分数。AA-Briefcase 的 0.0 沿用 OpenBMB 对低于 500 Elo 记录的显示规则。 [Cowork-Gym 表 2][cowork] · [OpenBMB 对照表][openbmb]
- 版本、子集、判分指标和评测框架都会影响分数。两款 Qwen 的基线若来自不同记录，应结合各自口径阅读。仅在同一套题、判分与推理配置下解释差值。看板的「查看其他公开评测」保留了部分同时报告两款模型的记录。
- `τ³-bench` 采用 OpenBMB 的 v1.0.1 分领域结果。Terminal-Bench 2.0 与 2.1 各有独立成绩，SWE-bench Pro 与 Pro Verified 也采用各自的测试集。 [OpenBMB 对照表][openbmb] · [Socratic-SWE 表 1][socratic] · [Comet-9B 表 1][comet]

## 逐项分数与口径

### 知识、数学与科学推理

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 所用评测口径 | 来源 |
| --- | ---: | ---: | --- | --- |
| MMLU-Pro | 80.7 | 82.5 | Base · MMLU-Pro 总分。后训练版 · Language 表汇总分 | [K2 表 9][k2] · [Qwen][qwen] |
| MMLU-Redux | 89.32 | 91.1 | Base · 零样本 CoT · pass@1 · 最多 16,384 输出 token。后训练版 · Language 表汇总分 | [PCSS][pcss] · [Qwen][qwen] |
| C-Eval | — | 88.2 | Language 表汇总分 | [Qwen][qwen] |
| SuperGPQA | — | 58.2 | Language 表汇总分 | [Qwen][qwen] |
| GPQA Diamond | 75.9 | 81.7 | Base · Diamond 子集。后训练版 · Diamond 子集 | [K2 表 9][k2] · [Qwen][qwen] |
| HLE · AA-HLE-Diamond | — | 4.8 | Artificial Analysis 发布值。OpenBMB 对照表采用 AA-HLE-Diamond 子集 | [OpenBMB][openbmb] |
| HLE · HLE（无工具） | — | 14.9 | 无工具配置。K2-Horizon 的补充口径 | [K2 表 34][k2Agent] |
| HMMT Feb 25 | — | 83.2 | 2025 年 2 月场 | [Qwen][qwen] |
| HMMT Nov 25 | — | 82.9 | 2025 年 11 月场 | [Qwen][qwen] |
| RBench | — | 76.2 | Think 模式 | [OpenBMB][openbmb] |
| AIME24/25/26 · AIME 2024 | 41.67% | 70.83% | Base · avg@4 · temperature 0.6。后训练版 · EvalScope · 关闭 Thinking · temperature 0.6 | [Constella][constella] · [EvalScope 复评][evalscope] |
| AIME24/25/26 · AIME 2025 | 49.44% | 86.3% | Base · 零样本 CoT · pass@1 · 最多 16,384 输出 token。后训练版 · Think 模式 | [PCSS][pcss] · [OpenBMB][openbmb] |
| AIME24/25/26 · AIME 2026 | 85.1% | 87.9% | Base · K2-Horizon AIME 2026 总分。后训练版 · Think 模式 | [K2 表 9][k2] · [OpenBMB][openbmb] |
| HMMT Feb 2026 | — | 71.6 | 2026 年 2 月场 · Think 模式 | [OpenBMB][openbmb] |
| HMMT Nov 2026 | — | 86.7 | 2026 年 11 月场 · Think 模式 | [OpenBMB][openbmb] |
| IMO-AnswerBench | — | 71.0 | 答案得分 · Think 模式 | [OpenBMB][openbmb] |
| IMO-ProofBench | — | 22.7 | 证明得分 · Think 模式 | [OpenBMB][openbmb] |

### 指令遵循、长上下文

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 所用评测口径 | 来源 |
| --- | ---: | ---: | --- | --- |
| IFEval | 80.4 | 91.5 | Base · IFEval Avg · Prompt 与 Instruction 两项平均。后训练版 · 模型卡总分 | [K2 表 9][k2] · [Qwen][qwen] |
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
| Terminal-Bench 2.0 | — | 29.2 | Terminus 2 · 2.0。OpenBMB 对照表中的 Terminal-Bench 采用 2.1 | [Nanbeige4.2][nanbeige] |
| SWE-bench Pro | 1.23% | 24.35% | mini-SWE-agent · 731 道公开任务 · 解决率。SWE-Bench Pro Verified 的结果见独立基准 | [Comet][comet] |
| SWE-bench Multilingual | — | 35.0% | OpenCode · 解决率 | [LFM3][lfm] |
| NL2Repo-Bench | — | 15.8 | NL2Repo · codex-0.142.1 · Think 模式 | [OpenBMB][openbmb] |
| PaperBench | — | — | 暂无已核验记录 | — |
| MLE-bench Lite | — | 4.5% | 22 场比赛 · Any Medal 率 | [CAMG][camg] |
| SciCode | — | 28.8 | 含题目背景（wbg）· Think 模式 | [OpenBMB][openbmb] |
| LCB-Pro 25Q2(Easy) | — | 66.7 | 25Q2 · Easy 子集 · Think 模式 | [OpenBMB][openbmb] |
| LCB-Pro 25Q2(Medium) | — | 10.7 | 25Q2 · Medium 子集 · Think 模式 | [OpenBMB][openbmb] |

### Agent、搜索、工具调用与办公

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 所用评测口径 | 来源 |
| --- | ---: | ---: | --- | --- |
| AutomationBench | — | 4.3 | v1.0.6 · Think 模式 | [OpenBMB][openbmb] |
| CyberGym | — | — | 暂无已核验记录 | — |
| SkillsBench | — | 7.01% | v1.1 · OpenHands + SGLang · with-skill · 通过率。发布时为初步结果 | [BenchFlow][benchflow] |
| WideSearch | — | 17.5% | WideSearch-en · 默认检索框架 · Item-F1 | [FALCA][falca] |
| Workspace-Bench-Lite | — | — | 暂无已核验记录 | — |
| Workspace-Bench | — | 23.72 | OpenClaw · 平均评分 × 100（原值 0.2372） | [Cowork-Gym][cowork] |
| JobBench | — | 2.6 | avg@1 | [小米 MiMo][mimo] |
| τ³-bench Banking | — | 7.2 | v1.0.1 · Banking · Think 模式 | [OpenBMB][openbmb] |
| BFCL V4 | — | 66.1 | V4 总分 | [Qwen][qwen] |
| DeepSearchQA | — | 65.5% | 默认检索框架 · F1 | [FALCA][falca] |
| OfficeQA Pro | — | 15.8 | 发布方自建框架 · 提供全部原始 PDF | [Nanbeige4.2][nanbeige] |
| BrowseComp | — | 34.2% | 默认检索框架 · 准确率 | [FALCA][falca] |
| τ³-bench Telecom | — | 90.4 | v1.0.1 · Telecom · Think 模式 | [OpenBMB][openbmb] |
| τ³-bench Airline | — | 80.5 | v1.0.1 · Airline · Think 模式 | [OpenBMB][openbmb] |
| τ³-bench Retail | — | 79.6 | v1.0.1 · Retail · Think 模式 | [OpenBMB][openbmb] |
| SWE-Bench Verified | — | 59.8 | Verified · mswe-2.4.6 · Think 模式 | [OpenBMB][openbmb] |
| SWE-Bench Pro Verified | — | 35.2 | Pro Verified · mswe-2.4.6 · Think 模式 | [OpenBMB][openbmb] |
| Claw-Gym | — | 56.5 | Think 模式 | [OpenBMB][openbmb] |
| QwenClaw | — | 44.2 | Think 模式 | [OpenBMB][openbmb] |
| AA-briefcase v1.1 | — | 0.0 | v1.1 · Artificial Analysis 发布值。OpenBMB 表格将低于 500 Elo 的记录显示为 0.0 | [OpenBMB][openbmb] |
| GDPval-AA v2.1 | — | 11.3 | v2.1 · OpenBMB 内部对齐 AA 口径 | [OpenBMB][openbmb] |

## 同一报告内的对照记录

下表用于查阅同一发布表中的两款模型记录。PCSS 的 Base 与后训练版使用不同的 presence penalty，分别为 0 和 1.5。 [PCSS 评测][pcss]

| 基准 | Qwen3.5-9B-Base | Qwen3.5-9B | 口径与来源 |
| --- | ---: | ---: | --- |
| MMLU-Pro | 80.7 | 82.3 | MMLU-Pro 汇总分 · [K2 表 9][k2] |
| MMLU-Redux | 89.32% | 90.15% | 零样本 CoT，pass@1 · [PCSS][pcss] |
| GPQA Diamond | 75.9 | 80.5 | Diamond 子集 · [K2 表 9][k2] |
| IFEval | 80.4 | 89.9 | Prompt 和 Instruction 两项平均 · [K2 表 9][k2] |
| AIME 2025 | 49.44% | 60.56% | 零样本 CoT，pass@1 · [PCSS][pcss] |
| AIME 2026 | 85.1% | 87.9% | AIME 2026 汇总分 · [K2 表 9][k2] |
| SWE-bench Pro | 1.23% | 24.35% | mini-SWE-agent，731 道公开任务的解决率 · [Comet 表 1][comet] |

[qwen]: https://huggingface.co/Qwen/Qwen3.5-9B#benchmark-results
[openbmb]: https://openbmb.cn/model/minicpm5-15b
[k2]: https://arxiv.org/html/2611.21003v1#S3.T9
[k2Agent]: https://arxiv.org/html/2611.21003v1#S7.T34
[pcss]: https://huggingface.co/tamewild/PCSS-Qwen3.5-9B#benchmark-results
[constella]: https://arxiv.org/html/2611.36163v1#S4.T5
[evalscope]: https://huggingface.co/wflying/Qwen3.5-9B-RL-IF-MATH-LOGIC#evaluation-results
[socratic]: https://arxiv.org/html/2606.07412v1#S4.T1
[comet]: https://arxiv.org/html/2609.34359v1#S4.T1
[lfm]: https://arxiv.org/html/2612.00514v1#S7.T12
[camg]: https://arxiv.org/html/2609.34422v1#S6.T3
[benchflow]: https://www.benchflow.ai/news/improving-skillsbench-with-env0
[falca]: https://arxiv.org/html/2610.28361v1#S3.T1
[cowork]: https://arxiv.org/html/2610.17670v1#S5.T2
[mimo]: https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Distill-Qwen-9B#evaluation
[nanbeige]: https://huggingface.co/Nanbeige/Nanbeige4.2-3B/blob/fab06df20f278e1d8afe2a64f0f8b38b7cae03ee/README.md#general-and-agentic-capabilities
