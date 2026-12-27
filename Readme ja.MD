# Vibe Investing

**クオンツの視点から AI を活用して投資仮説を立て、データとコードでその仮説がどこで、なぜ崩れるのかを検証します。**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Tencent Cloud WorkBuddy Showcase](https://img.shields.io/badge/Tencent%20Cloud-WorkBuddy%20Builder%20Showcase-00A3FF)](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en)
[![Columns](https://img.shields.io/badge/Columns-437%2B-8A2BE2)](./02.Investment%20Idea%20Column/Readme.MD)
[![ORCID](https://img.shields.io/badge/ORCID-0009--0002--0962--2175-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0009-0002-0962-2175)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-1F6FEB)](https://deepwiki.com/gameworkerkim/vibe-investing)

[한국어](./README.md) · [English](./Readme%20en.MD) · [简体中文](./Readme%20cn.MD) · **日本語** · [VibeQuant](https://vibequant.cc/) · [投資戦略](./01.Trading%20Strategy/) · [論文](./Paper%20논문/) · [技術文書](./TechDoc/README_EN.md) · [コラム](./02.Investment%20Idea%20Column/Readme.MD) · [変更履歴](./CHANGELOG.md)

4 つの AI モデルに同じ市場データと同じ質問を提示しました。4 つのモデルはいずれも、当時の市場を景気後退の警戒区間と診断しました。ところが何をどれだけ買うべきかを尋ねると、答えは分かれました。景気診断スコアの変動係数は 3.7% でしたが、投資比率の変動係数は 52% に達しました。

市場の見方は一致していても、資本を配分する方法には約 14 倍の相対的なばらつきがありました。

私の研究はこの差から始まりました。[ARDS 実験](./01.Trading%20Strategy/ARDS%3A%20Adaptive%20Recession-Defensive%20Strategy/readme.md)では、景気診断スコアの変動係数は 3.7%、投資比率の変動係数は 52% でした。

モデルが同じ結論に至ったときも、それぞれがどの前提を使い、その前提が実際の投資判断をどう変えるのかを確かめ続けています。このリポジトリには、その過程で作った**市場分析ツール、バックテスト、LLM 比較実験、投資コラム**をまとめています。

## どこから始めますか？

| やりたいこと | 最初に開く資料 |
| --- | --- |
| インストールなしで Python で銘柄を分析する | [ブラウザ実習室](https://play.vibequant.cc/) |
| 韓国株と ETF のモメンタム・シグナルを見る | [Toss × AMQS](./Toss/) · API キーなしで模擬データから始められます |
| 相場の下落が調整か景気後退かを見分ける | [ARDS-X 局面分類器](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · FRED と株価データを利用 |
| クオンツ戦略を論文からコードまで追う | [8 戦略の原典・Python 例・プロンプト](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/Awesome%20claude%20quant%20scripts.MD) |
| LLM の推薦結果を自分で分析する | [論文（韓・英）](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/) · [実験ごとの JSON](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) |
| 香港・米国株のリサーチ・エージェントを作る | [WorkBuddy + Futu MCP ガイド](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md) · Tencent Cloud ショーケース選出作 |

## 代表的な研究

### モデルの確信度が高いほど、よく当たるのか？

[ARDS-X](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) は相場の下落を調整、短期の売られ過ぎ、構造的下落、景気後退に区分します。局面判定の確信度と、その後 20 営業日の市場の方向を比較しました。

| 確信度の区間 | 観測数 | 平均予測確率 | 実際の方向の的中率 |
| --- | ---: | ---: | ---: |
| 50–60% | 315 | 57.6% | 44.8% |
| 60–70% | 538 | 62.7% | 59.9% |
| 70–80% | 237 | 77.6% | 68.8% |
| 80–95% | 1,804 | 86.9% | 61.0% |

最も自信を持って判断した区間で、予測と実際の差は **25.9 ポイント**まで開きました。この表は方向予測を評価したものです。売買コストを反映した収益率は別途検討が必要です。

[分類ルールとバックテスト結果](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · [投資モデルのリスク管理](./Vibe%20Investing%20Risk%20Management.MD)

### AI が推薦する前に、どの選択肢が消えているのか？

**[Algorithmic Destination Gatekeeping](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/)** · HoKwang Kim（Dennis Kim）· 2026 年 12 月プレプリント

「AI に旅行先を尋ねると、なぜ日本がよく挙がるのか」という疑問から始めました。どの目的地が候補に入り、どれが第 1 位になり、その候補を外すとどこが代わりに選ばれるのかを追跡しました。6 つのモデルに、出発都市 4 か所と質問言語 5 種類を組み合わせた同一条件を繰り返し提示しています。第 4 次実験の呼び出し記録 3,748 件から重複と無効回答を整理し、3,500 の実験セルを分析しました。

- 4 泊の旅行で日本が第 1 位となった比率は、自由推薦で **55.5%**（197/355）、候補 8 か所を提示した条件で **69.8%**（245/351）でした。
- 2 つの条件を対にして比べると、候補リストがあるときに日本へ乗り換えた回答は、日本から離れた回答より **76 対 27**（オッズ比 2.44）で多く、増えた分はすべてリスト外の目的地を選んでいた回答から移ってきたものでした。
- 日本を候補から外すと、ベトナムが **56.1%**（197/351）で最も多く選ばれました。

測定したのは、当時のモデルが示した推薦結果です。利用者の実際の予約行動や金融市場への影響については、別の研究が必要です。この研究は、AI の潜在的な偏りが特定の文化、産業、経済政策、政治的判断に対して有形無形の偏向を生み得ることを確認するものでした。

[English PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_EN.pdf) · [韓国語 PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_KO.pdf) · [実験計画](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Plan/) · [元データ](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) · [分析コード](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/analysis/)

### 投資プロンプトをコードに移しても、ルールはそのまま動くのか？

[半導体クオンツ V2](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/README.md) は、GPU・CPU・メモリ・ストレージ企業のスコアリングから投資比率の決定までを Python で実装しています。シードを固定した合成データで、未来の情報が計算に混ざらないか、データが不足したときにルールがどう動くかを検査します。この実験から実際の市場での超過収益を判断することはできません。

[バックテストのコード](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/backtest.py) · [ユニットテスト](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/tests.py)

## 投資リサーチ・エージェントを作る

**Tencent Cloud WorkBuddy Builder Showcase 選出事例** · [公式デモ](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en)

<p align="center"><a href="https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en"><img src="./02.Investment%20Idea%20Column/AI-Quant/images/workbuddy-builder-showcase.webp" alt="Tencent Cloud WorkBuddy Builder Showcase — 香港・米国株リサーチ・アシスタント @gameworkerkim" width="760"></a></p>

WorkBuddy に Futu MCP と Hy4 preview を接続し、香港・米国のウォッチリスト銘柄の株価を取得して、取引時間帯ごとに分けて表と CSV にまとめます。テンセントが紹介した最初の 5 つの開発者事例のひとつです。ショーケースでは模擬の株価データを使っています。

[English guide](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md) · [한국어 가이드](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_KR.md) · [中文演示](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh) · 次の文書：[Tencent Hy3 Getting Started](./TechDoc/Tencent_LLM/Tencent%20HY3%20Getting%20Started_JA.md)

## プロジェクトを探す

| プロジェクト | 用途 |
| --- | --- |
| [CASSANDRA AI](./CASSANDRA%20AI/) · [DART Monitor](https://dart-monitor-pi.vercel.app/) | KOSDAQ の開示から転換社債の条件変更と企業間の関係を追跡 |
| [Nasdaq–BTC Coupling](./01.Trading%20Strategy/Investment%20Strategy%20Based%20on%20Bitcoin%20and%20Nasdaq%20Coupling/) | BTC と QQQ の 30 日相関で市場局面を分析 |
| [VibeQuant](./VibeQuant/) | 複数モデルの投資判断を比較するクオンツ・エンジンとウェブサイトのソース · 初期開発段階 |
| [LAON VaultGuard](./LAON_VaultGuard/) | Git リポジトリ内の API キーや認証情報の漏えいを検出 |
| [TokenForge](./TokenForge/) | コーディング・プロンプトの書き換え前後でトークン使用量を推定 |
| [Alice AI Agent](./Alice-AI-Agent/) | 1 台の iMac で LLM プロバイダごとに分離した Slack ボット 4 体を運用 · 予算ハードキャップ · ボット間ハンドオフ · 受信ポートなし |
| [AI Investor](./AIInvestor/) | 異なる投資観点で銘柄を解説する多言語 Telegram ボット |

<details>
<summary>開発中のツールと実験プロジェクト</summary>

- [Toss ダッシュボード](./toss-dashboard/) · Next.js ベースの韓国・海外株価画面
- [Kiwoom SDK](./kiwoom_sdk/) · Kiwoom 証券 REST API 向けの Python・Java・TypeScript SDK
- [Harness Quant v2](./Harness%20quantv2/) · 業績モメンタムと底打ち反発の条件を組み合わせた銘柄選別の実験
- [MyETF](./MyETF%20Project/) · 個人ポートフォリオの設計とシミュレーションの企画
- [SupplyChainTracker](./SupplyChainTracker/) · 米国連邦調達公告と韓国サプライヤーのマッチング
- [OpenRDHx](./02.Investment%20Idea%20Column/AI-IDC/OpenRDHx/) · 既存データセンター向けの高密度 AI ラック冷却設計
- [Leaf](./Leaf_OpenEBook/) · ウォーターマークに対応したモバイル電子書籍ビューア

</details>

## コラムと技術資料

- **投資と産業** · [投資コラム索引](./02.Investment%20Idea%20Column/Readme.MD) — 437 本（投資コラム 307 本 + 外部メディア寄稿 130 本）、17 分類 · [外部メディア寄稿の原文](./03.%20Media-Column/) · [ウェブで読む](https://docs.vibequant.cc/)
- **市場研究** · [SSRN ワーキングペーパー 5 本](./Paper%20논문/) — 代表論文は Bithumb–Binance 間の BTC 建てキムチ・プレミアム（サトシ・キムチ・プレミアム）の測定
- **開発と運用** · [TechDoc](./TechDoc/README_EN.md) · [Toss 認証失敗とデータのロールバック](./TechDoc/Toss/Toss-OpenAPI-IP-Whitelist-Indie-Caution_KR.md) · [Anthropic Rattle の形式検証とその限界](https://tech.vibequant.cc/tech/anthropic-rattle/)
- **セキュリティ研究** · [サイバー脅威インテリジェンス報告書](https://github.com/gameworkerkim/CYBER-THREAT-INTELLIGENCE-REPORT) · [多言語ウェブアーカイブ](https://cti.vibequant.cc/)

<details>
<summary>Awesome シリーズ · 投資ツールとプロンプトの比較</summary>

- [クオンツ戦略と Claude スクリプト](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/)
- [米国株分析ツール](./Awesome%20vibe%20invest.MD)
- [暗号資産投資ツール](./Awesome%20vibe%20invest%20crypto.MD)
- [オープンソースのトレーディング・ボット](./Awesome%20Vibe%20Trading%20Bot.MD)
- [AI クオンツ・プロンプト・リポジトリの評価](./Awesome%20AI%20Quant%20Prompt%20github%20repos%20evaluation%20kr.MD)
- [金融・クオンツ・プロンプト・ライブラリ](./01.Trading%20Strategy/Awesome%20LLM%20Prompts.md)

</details>

## 検証と貢献

同じ条件で異なる結果が出た場合は、[Issue](https://github.com/gameworkerkim/vibe-investing/issues) で知らせてください。**使用したコミット、データ期間、モデルのバージョン、期待した値と実際の値**を添えていただくと比較しやすくなります。API キーと口座情報は削除してください。コードの修正と翻訳は [Pull Request](https://github.com/gameworkerkim/vibe-investing/pulls) で受け付けています。

## Disclaimer

このリポジトリは研究・教育を目的として公開しています。投資の勧誘や収益の保証はありません。

- バックテストの数値は、取引コスト・約定遅延・税金を除いた理想的な条件での結果です。標本期間も併せて確認してください。
- LLM が生成したコードや判断には誤りや偏りが混ざることがあります。複数モデルの意見が一致しても、元データと計算を自分で確かめる過程が必要です。
- 空売り・インバース・レバレッジ商品は、長期保有で損失が元本全額に近づくことがあります。比率を厳しく制限してください。
- 自己資産の運用は自由ですが、他人の資金を運用するには各国の規制（米国 SEC・CFTC、韓国金融監督院、EU MiCA）とライセンスが適用されます。
- 市場構造を分析したコラムは、特定の主体を指すものではない統計的な論評です。投資結果の責任は投資家本人にあります。

## 著者と引用

**HoKwang Kim · Dennis Kim（김호광）**  
Betalabs Inc. 代表 · 元 CyworldZ 代表 · Microsoft Azure MVP（2015–2023）

ライセンスは [MIT](https://opensource.org/licenses/MIT) です。別のライセンスが明記された資料はその条件に従います。コラムとコードは "HoKwang Kim (Dennis Kim) / vibe-investing" として、論文はタイトル・著者と該当する SSRN DOI で引用してください。再現結果を扱う際は、使用したコミットの固定リンクを残してください。

[著者紹介](https://vibequant.cc/about) · [ORCID](https://orcid.org/0009-0002-0962-2175) · [メール](mailto:gameworker@gmail.com) · [AI エージェント向け索引](./llms.txt) · [DeepWiki](https://deepwiki.com/gameworkerkim/vibe-investing)
