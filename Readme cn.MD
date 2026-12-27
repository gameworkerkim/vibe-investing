# Vibe Investing

**从量化的视角出发，用 AI 提出投资假设，再用数据和代码验证这些假设在哪里、为什么失效。**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Tencent Cloud WorkBuddy Showcase](https://img.shields.io/badge/Tencent%20Cloud-WorkBuddy%20Builder%20Showcase-00A3FF)](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh)
[![Columns](https://img.shields.io/badge/Columns-437%2B-8A2BE2)](./02.Investment%20Idea%20Column/Readme.MD)
[![ORCID](https://img.shields.io/badge/ORCID-0009--0002--0962--2175-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0009-0002-0962-2175)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-1F6FEB)](https://deepwiki.com/gameworkerkim/vibe-investing)

[한국어](./README.md) · [English](./Readme%20en.MD) · **简体中文** · [日本語](./Readme%20ja.MD) · [VibeQuant](https://vibequant.cc/) · [投资策略](./01.Trading%20Strategy/) · [论文](./Paper%20논문/) · [技术文档](./TechDoc/README_EN.md) · [专栏](./02.Investment%20Idea%20Column/Readme.MD) · [更新记录](./CHANGELOG.md)

我把同样的市场数据和同样的问题交给四个 AI 模型。四个模型都把当时的市场判定为经济衰退预警区间。但当我问该买什么、买多少时，答案就出现了分歧。宏观诊断得分的变异系数是 3.7%，而投资权重的变异系数高达 52%。

对市场的判断一致，但配置资本的方式却出现了约 14 倍的相对偏差。

我的研究就从这个差异开始。在 [ARDS 实验](./01.Trading%20Strategy/ARDS%3A%20Adaptive%20Recession-Defensive%20Strategy/readme.md)中，宏观诊断得分的变异系数是 3.7%，投资权重的变异系数是 52%。

即使模型给出相同的结论，我也在持续核对每个模型用了哪些假设，以及这些假设如何改变实际的投资决策。这个仓库收集了在这个过程中产生的**市场分析工具、回测、LLM 对比实验和投资专栏**。

## 从哪里开始？

| 你想做什么 | 先打开这个 |
| --- | --- |
| 不安装任何东西，用 Python 分析股票 | [浏览器实验室](https://play.vibequant.cc/) |
| 查看韩国股票和 ETF 的动量信号 | [Toss × AMQS](./Toss/) · 无需 API 密钥，用模拟数据即可开始 |
| 判断市场下跌是回调还是衰退 | [ARDS-X 市场状态分类器](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · 使用 FRED 和行情数据 |
| 从论文到代码完整跟进一个量化策略 | [8 个策略的原始文献、Python 示例和提示词](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/Awesome%20claude%20quant%20scripts.MD) |
| 亲自分析 LLM 的推荐结果 | [论文（韩/英）](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/) · [各轮实验的 JSON](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) |
| 搭建港美股投研智能体 | [WorkBuddy + Futu MCP 指南](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md) · 腾讯云 Showcase 入选案例 |

## 搭建投研智能体

**腾讯云 WorkBuddy Builder Showcase 入选案例** · [官方演示](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh)

<p align="center"><a href="https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh"><img src="./02.Investment%20Idea%20Column/AI-Quant/images/workbuddy-builder-showcase.webp" alt="Tencent Cloud WorkBuddy Builder Showcase — 港美股投研助手 @gameworkerkim" width="760"></a></p>

在 WorkBuddy 中接入 Futu MCP 和 Hy4 preview，查询港股和美股自选股的行情，按交易时段区分后整理成表格和 CSV 文件。这是腾讯介绍的首批五个开发者案例之一。Showcase 中使用的是模拟行情数据。

[中文演示](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh) · [English guide](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md) · [한국어 가이드](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_KR.md) · 下一篇：[腾讯混元 Hy3 入门](./TechDoc/Tencent_LLM/Tencent%20HY3%20Getting%20Started_CN.md)

## 代表性研究

### 模型越有信心，就预测得越准吗？

[ARDS-X](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) 把市场下跌分为回调、短期超卖、结构性下跌和衰退四类。我比较了每次状态判定的置信度与随后 20 个交易日的市场方向。

| 置信度区间 | 观测数 | 平均预测概率 | 实际方向命中率 |
| --- | ---: | ---: | ---: |
| 50–60% | 315 | 57.6% | 44.8% |
| 60–70% | 538 | 62.7% | 59.9% |
| 70–80% | 237 | 77.6% | 68.8% |
| 80–95% | 1,804 | 86.9% | 61.0% |

在模型最有信心的区间，预测与实际的差距扩大到 **25.9 个百分点**。这张表评估的是方向预测。计入交易成本后的收益率需要另行检验。

[分类规则与回测结果](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · [投资模型的风险管理](./Vibe%20Investing%20Risk%20Management.MD)

### 在 AI 给出推荐之前，哪些选项已经消失了？

**[Algorithmic Destination Gatekeeping](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/)** · HoKwang Kim（Dennis Kim）· 2026 年 12 月预印本

研究始于一个疑问："问 AI 旅行目的地时，为什么日本这么常出现？"我追踪了哪些目的地进入候选名单、哪个被排在第一位，以及把该候选去掉后会改选哪里。向六个模型重复提出同样的条件，组合了 4 个出发城市和 5 种提问语言。第四轮实验的 3,748 条调用记录经去重和剔除无效响应后，得到 3,500 个实验单元。

- 在 4 晚行程中，日本排第一的比例在自由推荐下为 **55.5%**（197/355），在给出 8 个候选地的条件下为 **69.8%**（245/351）。
- 将两种条件配对比较，有候选名单时改选日本的响应与改选其他目的地的响应之比为 **76 比 27**（优势比 2.44），且增加的部分全部来自原本选择名单之外目的地的响应。
- 把日本从候选中去掉后，越南被选中最多，占 **56.1%**（197/351）。

测量对象是当时模型给出的推荐结果。用户的实际预订行为以及在金融市场中的影响，需要另行研究。这项研究证实，AI 的潜在偏见可能对特定文化、产业、经济政策和政治判断产生有形或无形的偏向。

[English PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_EN.pdf) · [韩文 PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_KO.pdf) · [实验计划](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Plan/) · [原始数据](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) · [分析代码](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/analysis/)

### 把投资提示词转成代码后，规则还能照常运作吗？

[半导体量化 V2](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/README.md) 用 Python 实现了从 GPU、CPU、内存、存储企业的打分到投资权重决定的全过程。它用固定随机种子的合成数据，检查未来信息是否混入计算，以及数据不足时规则如何运作。这个实验无法判断策略在真实市场中是否有超额收益。

[回测代码](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/backtest.py) · [单元测试](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/tests.py)

## 浏览项目

| 项目 | 用途 |
| --- | --- |
| [CASSANDRA AI](./CASSANDRA%20AI/) · [DART Monitor](https://dart-monitor-pi.vercel.app/) | 追踪 KOSDAQ 公告中可转债条款变更和企业间关系 |
| [Nasdaq–BTC Coupling](./01.Trading%20Strategy/Investment%20Strategy%20Based%20on%20Bitcoin%20and%20Nasdaq%20Coupling/) | 用 BTC 与 QQQ 的 30 日相关性分析市场状态 |
| [VibeQuant](./VibeQuant/) | 比较多个模型投资判断的量化引擎及网站源码 · 早期开发阶段 |
| [LAON VaultGuard](./LAON_VaultGuard/) | 检测 Git 仓库中泄露的 API 密钥和凭证 |
| [TokenForge](./TokenForge/) | 估算改写编码提示词前后的 token 用量 |
| [Alice AI Agent](./Alice-AI-Agent/) | 在一台 iMac 上隔离运行 4 个 Slack 机器人（每个对应一家 LLM 提供商）· 预算硬上限 · 机器人间移交 · 零入站端口 |
| [AI Investor](./AIInvestor/) | 从不同投资视角解读个股的多语言 Telegram 机器人 |

<details>
<summary>开发中的工具与实验项目</summary>

- [Toss 仪表盘](./toss-dashboard/) · 基于 Next.js 的韩国及海外行情页面
- [Kiwoom SDK](./kiwoom_sdk/) · 面向 Kiwoom 证券 REST API 的 Python、Java、TypeScript SDK
- [Harness Quant v2](./Harness%20quantv2/) · 结合业绩动量与底部反弹条件的选股实验
- [MyETF](./MyETF%20Project/) · 个人投资组合设计与模拟方案
- [SupplyChainTracker](./SupplyChainTracker/) · 匹配美国联邦采购公告与韩国供应商
- [OpenRDHx](./02.Investment%20Idea%20Column/AI-IDC/OpenRDHx/) · 面向既有数据中心的高密度 AI 机柜冷却设计
- [Leaf](./Leaf_OpenEBook/) · 支持水印的移动端电子书阅读器

</details>

## 专栏与技术资料

- **投资与产业** · [投资专栏索引](./02.Investment%20Idea%20Column/Readme.MD) — 437 篇（投资专栏 307 篇 + 外部媒体供稿 130 篇），17 个分类 · [外部媒体供稿原文](./03.%20Media-Column/) · [在线阅读](https://docs.vibequant.cc/)
- **市场研究** · [5 篇 SSRN 工作论文](./Paper%20논문/) — 代表论文测量以 BTC 计价的 Bithumb–Binance 泡菜溢价（Satoshi 泡菜溢价）
- **开发与运维** · [TechDoc](./TechDoc/README_EN.md) · [Toss 认证失败与数据回滚](./TechDoc/Toss/Toss-OpenAPI-IP-Whitelist-Indie-Caution_KR.md) · [Anthropic Rattle 的形式化验证及其局限](https://tech.vibequant.cc/tech/anthropic-rattle/)
- **安全研究** · [网络威胁情报报告](https://github.com/gameworkerkim/CYBER-THREAT-INTELLIGENCE-REPORT) · [多语言网页存档](https://cti.vibequant.cc/)

<details>
<summary>Awesome 系列 · 投资工具与提示词比较</summary>

- [量化策略与 Claude 脚本](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/)
- [美股分析工具](./Awesome%20vibe%20invest.MD)
- [加密资产投资工具](./Awesome%20vibe%20invest%20crypto.MD)
- [开源交易机器人](./Awesome%20Vibe%20Trading%20Bot.MD)
- [AI 量化提示词仓库评估](./Awesome%20AI%20Quant%20Prompt%20github%20repos%20evaluation%20kr.MD)
- [金融与量化提示词库](./01.Trading%20Strategy/Awesome%20LLM%20Prompts.md)

</details>

## 验证与贡献

如果你在相同条件下得到了不同的结果，请在 [Issues](https://github.com/gameworkerkim/vibe-investing/issues) 中告诉我。附上**所用的 commit、数据区间、模型版本、预期值与实际值**会更便于比较。请删除 API 密钥和账户信息。代码修改和翻译请通过 [Pull Request](https://github.com/gameworkerkim/vibe-investing/pulls) 提交。

## 免责声明

本仓库以研究和教育为目的公开。不构成投资建议，也不保证任何收益。

- 回测数字是在不计交易成本、成交延迟和税费的理想条件下得到的结果。请同时核对样本区间。
- LLM 生成的代码和判断可能夹杂错误与偏见。即使多个模型意见一致，仍需亲自核对原始数据和计算过程。
- 做空、反向和杠杆产品在长期持有时，亏损可能趋近于全部本金。请严格限制其仓位。
- 管理自己的资产是自由的，但管理他人资金须遵守各国监管规定（美国 SEC 与 CFTC、韩国金融监督院、欧盟 MiCA）并取得相应牌照。
- 关于市场结构的专栏属于统计性评论，不针对任何特定主体。投资结果由投资者本人负责。

## 作者与引用

**HoKwang Kim · Dennis Kim（김호광）**  
Betalabs Inc. 首席执行官 · 前 CyworldZ 首席执行官 · Microsoft Azure MVP（2015–2023）

许可证为 [MIT](https://opensource.org/licenses/MIT)。另有许可证说明的资料遵循其各自条款。专栏和代码请以 "HoKwang Kim (Dennis Kim) / vibe-investing" 引用，论文请以标题、作者及对应的 SSRN DOI 引用。报告复现结果时，请附上所用 commit 的固定链接。

[作者简介](https://vibequant.cc/about) · [ORCID](https://orcid.org/0009-0002-0962-2175) · [邮箱](mailto:gameworker@gmail.com) · [面向 AI 智能体的索引](./llms.txt) · [DeepWiki](https://deepwiki.com/gameworkerkim/vibe-investing)
