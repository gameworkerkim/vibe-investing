# Vibe Investing

**From a quant's perspective, use AI to form investment hypotheses, then verify with data and code where and why those hypotheses fail.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Tencent Cloud WorkBuddy Showcase](https://img.shields.io/badge/Tencent%20Cloud-WorkBuddy%20Builder%20Showcase-00A3FF)](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en)
[![Columns](https://img.shields.io/badge/Columns-437%2B-8A2BE2)](./02.Investment%20Idea%20Column/Readme.MD)
[![ORCID](https://img.shields.io/badge/ORCID-0009--0002--0962--2175-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0009-0002-0962-2175)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-1F6FEB)](https://deepwiki.com/gameworkerkim/vibe-investing)

[한국어](./README.md) · **English** · [简体中文](./Readme%20cn.MD) · [日本語](./Readme%20ja.MD) · [VibeQuant](https://vibequant.cc/) · [Trading Strategies](./01.Trading%20Strategy/) · [Papers](./Paper%20논문/) · [TechDoc](./TechDoc/README_EN.md) · [Columns](./02.Investment%20Idea%20Column/Readme.MD) · [Changelog](./CHANGELOG.md)

I gave four AI models the same market data and the same questions. All four diagnosed the market at the time as being in a recession-warning zone. But when I asked what to buy and how much, their answers diverged. The coefficient of variation of the macro diagnosis score was 3.7%, while the coefficient of variation of the portfolio weights reached 52%.

Even though their views of the market agreed, the way they allocated capital showed roughly a 14-fold relative spread.

That gap is where my research began. In the [ARDS experiment](./01.Trading%20Strategy/ARDS%3A%20Adaptive%20Recession-Defensive%20Strategy/readme.md), the coefficient of variation of the macro diagnosis score was 3.7%, and that of the portfolio weights was 52%.

Even when the models reach the same conclusion, I keep checking which assumptions each one used and how those assumptions change the actual investment decision. This repository collects the **market-analysis tools, backtests, LLM comparison experiments, and investment columns** produced along the way.

## Where should I start?

| What you want to do | Open this first |
| --- | --- |
| Analyze stocks in Python without installing anything | [Browser playground](https://play.vibequant.cc/) |
| Explore momentum signals for Korean stocks and ETFs | [Toss × AMQS](./Toss/) · starts with mock data, no API key needed |
| Tell whether a market drop is a correction or a recession | [ARDS-X regime classifier](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · uses FRED and price data |
| Follow a quant strategy from the paper to the code | [8 strategies with sources, Python examples, and prompts](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/Awesome%20claude%20quant%20scripts.MD) |
| Analyze LLM recommendation results yourself | [Paper (KO/EN)](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/) · [JSON per experiment](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) |
| Build a research agent for Hong Kong and US stocks | [WorkBuddy + Futu MCP guide](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md) · selected for the Tencent Cloud showcase |

## Flagship research

### Does higher model confidence mean better accuracy?

[ARDS-X](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) classifies market declines into correction, short-term oversold, structural decline, and recession. I compared the confidence of each regime call against the market direction over the following 20 trading days.

| Confidence band | Observations | Mean predicted probability | Actual direction hit rate |
| --- | ---: | ---: | ---: |
| 50–60% | 315 | 57.6% | 44.8% |
| 60–70% | 538 | 62.7% | 59.9% |
| 70–80% | 237 | 77.6% | 68.8% |
| 80–95% | 1,804 | 86.9% | 61.0% |

In the band where the model was most confident, the gap between prediction and outcome widened to **25.9 percentage points**. This table evaluates direction forecasts. Returns net of trading costs must be examined separately.

[Classification rules and backtest results](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · [Risk management for investment models](./Vibe%20Investing%20Risk%20Management.MD)

### Which options disappear before the AI recommends anything?

**[Algorithmic Destination Gatekeeping](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/)** · HoKwang Kim · preprint, December 2026

It started with a question: "Why does Japan come up so often when you ask an AI for a travel destination?" I tracked which destinations make the candidate list, which one is ranked first, and where the choice goes when that candidate is removed. Six models were given the same conditions repeatedly, combining 4 departure cities and 5 query languages. From 3,748 call records in the fourth experiment, duplicates and invalid responses were cleaned to yield 3,500 experimental cells.

- For a 4-night trip, Japan was ranked first in **55.5%** of free-form recommendations (197/355) and in **69.8%** when a list of 8 candidates was provided (245/351).
- In paired comparison of the two conditions, responses that switched to Japan when the list was present outnumbered those that switched away by **76 to 27** (odds ratio 2.44), and the entire gain came from responses that had previously chosen a destination outside the list.
- When Japan was removed from the candidates, Vietnam was chosen most often, at **56.1%** (197/351).

What was measured is the recommendation output of the models at the time. Users' actual booking behavior and effects in financial markets require separate study. The study confirmed that latent bias in AI can produce tangible and intangible bias toward particular cultures, industries, economic policies, and political judgments.

[English PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_EN.pdf) · [Korean PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_KO.pdf) · [Experiment plan](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Plan/) · [Raw data](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) · [Analysis code](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/analysis/)

### Do the rules still hold when an investment prompt is turned into code?

[Semiconductor Quant V2](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/README.md) implements everything from scoring GPU, CPU, memory, and storage companies to setting portfolio weights in Python. Using seeded synthetic data, it checks whether future information leaks into the calculation and how the rules behave when data is scarce. This experiment cannot tell you whether the strategy earns excess returns in real markets.

[Backtest code](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/backtest.py) · [Unit tests](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/tests.py)

## Building an investment research agent

**Selected for the Tencent Cloud WorkBuddy Builder Showcase** · [Official demo](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en)

<p align="center"><a href="https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en"><img src="./02.Investment%20Idea%20Column/AI-Quant/images/workbuddy-builder-showcase.webp" alt="Tencent Cloud WorkBuddy Builder Showcase — HK/US stock research assistant @gameworkerkim" width="760"></a></p>

The agent connects Futu MCP and Hy4 preview to WorkBuddy, pulls quotes for a Hong Kong and US watchlist, separates them by trading session, and lays them out as a table and a CSV file. It is one of the first five developer cases Tencent featured. The showcase uses simulated quote data.

[English guide](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md) · [한국어 가이드](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_KR.md) · [中文演示](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh) · Next: [Tencent Hy3 Getting Started](./TechDoc/Tencent_LLM/Tencent%20HY3%20Getting%20Started_EN.md)

## Browse the projects

| Project | Purpose |
| --- | --- |
| [CASSANDRA AI](./CASSANDRA%20AI/) · [DART Monitor](https://dart-monitor-pi.vercel.app/) | Track convertible-bond term changes and inter-company relationships in KOSDAQ disclosures |
| [Nasdaq–BTC Coupling](./01.Trading%20Strategy/Investment%20Strategy%20Based%20on%20Bitcoin%20and%20Nasdaq%20Coupling/) | Analyze market regimes from the 30-day BTC–QQQ correlation |
| [VibeQuant](./VibeQuant/) | Quant engine for comparing investment judgments across models, plus the website source · early development |
| [LAON VaultGuard](./LAON_VaultGuard/) | Detect exposed API keys and credentials in Git repositories |
| [TokenForge](./TokenForge/) | Estimate token usage before and after rewriting a coding prompt |
| [Alice AI Agent](./Alice-AI-Agent/) | Four isolated Slack bots, one per LLM provider, on a single iMac · hard budget caps · bot-to-bot handoff · zero inbound ports |
| [AI Investor](./AIInvestor/) | Multilingual Telegram bot that explains stocks from different investment perspectives |
| [NURIWIKI](./NURIWIKI/) · [demo](https://nuriwiki.ai/demo/) | Korean fact wiki: LLM drafts each attribute, people verify it with grade-A/B sources and earn rewards · business plan v3.2, retro design samples, fictional-data demo |

<details>
<summary>Tools in development and experimental projects</summary>

- [Toss Dashboard](./toss-dashboard/) · Next.js screen for Korean and overseas quotes
- [Kiwoom SDK](./kiwoom_sdk/) · Python, Java, and TypeScript SDKs for the Kiwoom Securities REST API
- [Harness Quant v2](./Harness%20quantv2/) · Stock screening experiment combining earnings momentum with bottom-rebound conditions
- [MyETF](./MyETF%20Project/) · Personal portfolio design and simulation plan
- [SupplyChainTracker](./SupplyChainTracker/) · Match US federal procurement notices with Korean suppliers
- [OpenRDHx](./02.Investment%20Idea%20Column/AI-IDC/OpenRDHx/) · High-density AI rack cooling design for existing data centers
- [Leaf](./Leaf_OpenEBook/) · Mobile e-book viewer with watermark support

</details>

## Columns and technical resources

- **Investing and industry** · [Investment column index](./02.Investment%20Idea%20Column/Readme.MD) — 437 pieces (307 investment columns + 130 contributions to outside media), 17 categories · [Outside media contributions](./03.%20Media-Column/) · [Read on the web](https://docs.vibequant.cc/)
- **Market research** · [5 SSRN working papers](./Paper%20논문/) — the flagship paper measures the BTC-denominated Bithumb–Binance kimchi premium (Satoshi kimchi premium)
- **Development and operations** · [TechDoc](./TechDoc/README_EN.md) · [Toss authentication failure and data rollback](./TechDoc/Toss/Toss-OpenAPI-IP-Whitelist-Indie-Caution_KR.md) · [Anthropic Rattle's formal verification and its limits](https://tech.vibequant.cc/tech/anthropic-rattle/)
- **Security research** · [Cyber threat intelligence reports](https://github.com/gameworkerkim/CYBER-THREAT-INTELLIGENCE-REPORT) · [Multilingual web archive](https://cti.vibequant.cc/)

<details>
<summary>Awesome series · comparing investment tools and prompts</summary>

- [Quant strategies and Claude scripts](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/)
- [US stock analysis tools](./Awesome%20vibe%20invest.MD)
- [Crypto investment tools](./Awesome%20vibe%20invest%20crypto.MD)
- [Open-source trading bots](./Awesome%20Vibe%20Trading%20Bot.MD)
- [Evaluation of AI quant prompt repositories](./Awesome%20AI%20Quant%20Prompt%20github%20repos%20evaluation%20kr.MD)
- [Finance and quant prompt library](./01.Trading%20Strategy/Awesome%20LLM%20Prompts.md)

</details>

## Verification and contribution

If you get a different result under the same conditions, please open an [issue](https://github.com/gameworkerkim/vibe-investing/issues). Including **the commit you used, the data period, the model version, and the expected versus actual values** makes comparison much easier. Please remove API keys and account details. Code fixes and translations are welcome as [pull requests](https://github.com/gameworkerkim/vibe-investing/pulls).

## Disclaimer

This repository is published for research and educational purposes. It is not investment advice and makes no promise of returns.

- Backtest figures are results under idealized conditions that exclude trading costs, execution delays, and taxes. Check the sample period as well.
- Code and judgments produced by LLMs can contain errors and bias. Even when several models agree, you still need to verify the raw data and the calculations yourself.
- Short, inverse, and leveraged products can see losses converge toward the full principal when held long term. Limit their weight strictly.
- You are free to manage your own assets, but managing other people's money is subject to each jurisdiction's regulations (US SEC and CFTC, Korea's FSS, EU MiCA) and licensing.
- Columns on market structure are statistical commentary that does not point at any specific party. Responsibility for investment outcomes rests with the investor.

## Author and citation

**HoKwang Kim · Dennis Kim (김호광)**  
CEO of Betalabs Inc. · former CEO of CyworldZ · Microsoft Azure MVP (2015–2023)

The license is [MIT](https://opensource.org/licenses/MIT). Materials with a separate license follow their own terms. Please cite columns and code as "HoKwang Kim (Dennis Kim) / vibe-investing", and papers by title, author, and the relevant SSRN DOI. When you report reproduction results, include a permalink to the commit you used.

[About the author](https://vibequant.cc/about) · [ORCID](https://orcid.org/0009-0002-0962-2175) · [Email](mailto:gameworker@gmail.com) · [Index for AI agents](./llms.txt) · [DeepWiki](https://deepwiki.com/gameworkerkim/vibe-investing)
