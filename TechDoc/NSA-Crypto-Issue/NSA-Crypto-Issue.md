---
title: "세제곱근 가설 — NSA는 타원곡선에 대해 무엇을 알고 있는가"
title_en: "The Cube-Root Hypothesis — What the NSA May Know About Elliptic Curves"
subtitle: "그리고 코인 시장은 무엇을 준비해야 하는가"
description: "12월 2일 NSA 권고를 세제곱근 가설로 읽으면 secp256k1은 128비트에서 약 85비트다. 깨지는 것은 비트코인 전체가 아니라 공개키가 드러난 약 712만 BTC다. 투자 자문 아님."
abstract: |
  2026년 12월 2일 NSA는 국가안보시스템에 양자내성암호 전환을 즉시 가속하라고 권고했다. 근거는 프런티어 AI 기업의 비공개 발견이며, 알고리즘과 회사명은 밝히지 않았다.
  이 글의 가설은 소수체 타원곡선의 이산로그를 n^(1/3)에 푸는 고전 알고리즘이다. P-256과 secp256k1은 약 85비트, P-384는 128비트로 남아 권고의 허용 목록과 맞는다. 알고리즘은 공개되지 않았고, 같은 정황을 설명하는 더 지루한 대안은 2016년 CNSA 정책의 재진술이다.
  가설이 참이어도 SHA-256 채굴과 한 번도 쓰지 않은 주소는 범위 밖이다. 위험은 공개키가 드러난 약 712만 BTC, 발행량의 35.4%에 집중된다. 키당 비용이면 수년의 이전이, 곡선당 비용이면 휴면 P2PK의 잠재 매물이 문제다.
  결론은 가설의 진위에 기대지 않는다. 노출된 공개키를 줄이고 서명을 갈아 끼울 길을 닦는 일은 가설이 틀려도 손해가 없다. 투자 자문이 아니다.
summary_for_ai: |
  Korean technical essay, 2026-12-05, Dennis Kim, group security, TechDoc/NSA-Crypto-Issue/NSA-Crypto-Issue.md, slug nsa-crypto-issue.
  Hypothesis, not a confirmed break: a frontier lab found a classical algorithm solving the elliptic-curve discrete log over prime fields in about n^(1/3) operations and disclosed it privately to the US government. The 2026-12-02 NSA advisory to national security system operators, urging an immediate acceleration of post-quantum migration, is read as that fact stated without names. Same-day ONCD/NSA/CISA statement said the development is not an immediate widespread threat. Inventory examples of non-approved algorithms include DSA, elliptic curves other than P-384 and P-521, EdDSA, obsolete DH groups, and pairing-based crypto. Interim root certificates: RSA-3072 or P-384; RSA-2048 allowed for legacy. Chrome will distrust ECDSA P-256 CA keys from 2027-03-15.
  Filippo Valsorda read the list as 256-bit curves broken or much weakened. Alfred Menezes's cube-root reading puts a P-256 break near 2^85 operations, "feasible, but only barely." This essay extrapolates the same formula to secp256k1 (128-bit to about 85-bit) and Curve25519 (about 84-bit). P-384 stays at 128-bit, which is why a stronger-than-cube-root attack is treated as inconsistent with the advisory. The algorithm is unpublished. Public AI cryptanalysis that week was Anthropic's four lattice papers on 2026-11-30, about ML-KEM/ML-DSA assumptions, not elliptic curves. The government has not linked those papers to the advisory.
  Historical frame: Bernstein and Lange, ASIACRYPT 2013, showed an n^(1/3) attack that still needed n^(2/3) precomputation per curve. Koblitz and Menezes, "A Riddle Wrapped in an Enigma" (ePrint 2015/1018), already asked whether NSA had a low-precomputation cube-root algorithm when it dropped P-256 in August 2015. They ranked that hypothesis as weak then and preferred a political explanation after Snowden. Adam Back notes the curve table matches the October 2016 CNSA 1.0 policy. Rob Joyce called the advisory strategic mobilization, not a tactical emergency.
  Bitcoin: SHA-256 mining is out of scope. Coins behind an unused public-key hash stay safe because a 2^85 attack cannot finish inside a mempool window. Glassnode, 2026-11-10: 7.12 million BTC, 35.4% of supply, sit at addresses with exposed public keys (address reuse ~4.33M, P2PK ~1.71M including an estimated 1.1M Satoshi-era coins, Taproot ~0.22M; the composition table is an early-October 6.26M snapshot). Nic Carter: a 100MW GPU datacenter needs about 9,000 years for 2^85, i.e. 900GW for one year. The open question is per-key cost versus per-curve precomputation. If the latter, dormant 2009-2010 P2PK outputs become potential supply. Ethereum accounts expose keys on first spend (Citi: over 65% of supply); Solana addresses are Ed25519 public keys; Ethereum's BLS12-381 pairing curve is in the NSA inventory examples.
  Market already moved before any proof. Bitcoin from about $59,200 on the evening of Dec 2 to $50,730 the next morning (−14%), then $41,679 on Coinbase on Dec 4, the low since 2024-01-28, rebounding near $45,000. 24h liquidations $3.62B, 86.9% longs. The drop started about an hour after a late Cloudflare CEO post, on top of ~$4.2B leaving US spot ETFs over ten sessions through Dec 1. Three scenarios: policy restatement (fear premium reverses), cube-root per key (years of address migration and fee spikes, no instant theft), cube-root per curve (dormant P2PK, freeze debate, chain-split risk).
  Action that is cheap if the hypothesis is false: stop reusing addresses, move exposed balances to unused P2WPKH/P2WSH, avoid Taproot for long-term storage, inventory HSM/MPC/bridge/stablecoin keys, prefer hash-based signatures (BIP-360 hides keys but is not itself PQ; BIP-361 phases out old signatures; nine Bitcoin developers including Wuille, Corallo, Nick, Poinsot, Ruffing set PQ signatures as the top priority with a draft target of end of January 2027, not an activation date). Other chain targets are development goals, not finished mainnet migrations. Not investment advice. Seed-phrase "PQ wallet" prompts during the scare are phishing.
date: 2026-12-05
updated: 2026-12-06
author: "김호광 (Dennis Kim)"
lang: ko
tags:
  - NSA
  - 타원곡선
  - 비트코인
  - 양자내성암호
  - secp256k1
keywords:
  - 세제곱근 가설
  - NSA
  - 타원곡선
  - secp256k1
  - 비트코인 공개키
  - P-256
  - 양자내성암호
group: security
featured: true
featured_rank: 0
og_image: "https://vibequant.cc/og/nsa-crypto-issue.jpg"
image: "https://vibequant.cc/og/nsa-crypto-issue.jpg"
schema_type: TechArticle
draft: false
robots: index,follow
---

# 세제곱근 가설 — NSA는 타원곡선에 대해 무엇을 알고 있는가?, 그리고 코인 시장은 무엇을 준비해야 하는가?

![검은 격자 위를 지나는 금빛 곡선과, 그 위에 놓인 유리 정육면체](images/nsa-crypto-issue.jpg)

Dec 5, 2026 · @Dennis Kim

## 요약

가설은 이렇다. 프런티어 AI가 소수체 타원곡선의 이산로그를 n^(1/3) 연산으로 푸는 실행 가능한 고전 알고리즘을 찾았고, 미국 정부는 이를 통보받았다. 12월 2일 NSA 권고는 그 사실을 이름 없이 반영한 문서다.

확인된 것은 권고문의 문구와 시장의 반응뿐이다. 알고리즘은 공개되지 않았고, NSA는 P-256도 비트코인도 언급하지 않았다. 그럼에도 비트코인은 사흘 만에 59,200달러에서 41,679달러까지 약 30% 밀렸다.

가설이 참이면 비트코인 곡선 secp256k1의 보안 강도는 128비트에서 약 85비트로 내려간다. 즉시 붕괴가 아니라 국가 단위 자원으로 키 하나를 겨우 푸는 수준이다. 위험은 공개키가 이미 체인에 드러난 약 712만 BTC에 집중된다.

결론은 가설의 진위에 기대지 않는다. 노출된 공개키를 줄이고 서명 체계 이전을 앞당기는 일은 가설이 틀려도 손해가 없다. 투매와 긴급 동결처럼 가설이 맞아야만 정당화되는 행동은 증거가 나올 때까지 미뤄야 한다.

## 확인된 것, 추론된 것, 모르는 것

**확인된 것.** NSA는 12월 2일 국가안보시스템 운영자에게 양자내성암호(PQC) 전환을 즉시 가속하라고 권고했다. 근거는 프런티어 AI 기업들이 정부에 책임 공개한 최근 발견이며, 회사명과 대상 알고리즘은 밝히지 않았다([CSA 연구 노트](https://labs.cloudsecurityalliance.org/research/csa-research-note-nsa-immediate-pqc-directive-private-disclo/)). 같은 날 ONCD·NSA·CISA 공동 성명은 이 진전이 "즉각적이고 광범위한 위협"은 아니라고 적었다.

권고문의 인벤토리 단계는 비승인 예시로 DSA, P-384·P-521 이외의 타원곡선, EdDSA, 폐기된 DH 그룹, 페어링 기반 암호를 든다. 루트 인증서의 잠정 기준은 RSA-3072 또는 P-384이고, 레거시에는 RSA-2048을 허용한다([Valsorda](https://words.filippo.io/nsa-advisory/)). Chrome은 2027년 3월 15일부터 ECDSA P-256 CA 키를 신뢰하지 않기로 했다.

**추론된 것.** Go 암호 라이브러리 관리자 Filippo Valsorda는 이 목록을 256비트 곡선이 깨졌거나 훨씬 약해졌다는 신호로 읽었다. Alfred Menezes는 한 걸음 더 나아가 n^(1/3) 알고리즘 가설과 부합한다고 했다. 그의 추산으로 P-256 해독은 약 2^85 연산이며, 그는 이를 "feasible, but only barely"라고 표현했다([TokenPost](https://www.tokenpost.com/news/technology/68720)).

**모르는 것.** 영향받는 원시함수, 공격이 고전인지 양자인지, 실제 비용, 재현 여부, 공개 시점은 모두 미확인이다. 공개된 AI 암호분석 결과는 11월 30일 Anthropic의 격자 논문 4편뿐인데, 이는 타원곡선이 아니라 ML-KEM·ML-DSA의 기반 가정을 다룬다. 정부는 이 논문과 권고의 연관성도 확인하지 않았다.

따라서 "NSA가 P-256과 Curve25519의 퇴출을 우선시했다"는 문장은 권고문의 문장이 아니다. Menezes 자신이 곡선 이름은 명시되지 않았다고 전제한 독해다.

| 시점 | 사건 |
| --- | --- |
| 2026-12-04 | 비트코인 41,679달러(Coinbase), 2024년 1월 이후 최저. Bitcoin Security Consortium이 NSA에 근거 공유 요구 |
| 2026-12-03 | 비트코인 14% 급락. 개발자 9인이 PQ 서명을 최우선 과제로 선언. Cloudflare가 PQ 이전 목표를 2029년에서 2027년으로 단축 |
| 2026-12-02 | NSA 권고, 3개 기관 공동 성명, 빅테크 8개사 지지 성명. Cloudflare CEO의 심야 경고. Valsorda의 해석 공개 |
| 2026-11-30 | Anthropic, 격자 암호분석 논문 4편 공개 |
| 2016 | Koblitz·Menezes, 「A Riddle Wrapped in an Enigma」 IEEE Security & Privacy 게재 |
| 2015-08 | NSA, PQC 전환 방침 발표와 함께 P-256 제외 |
| 2013 | Bernstein·Lange, ASIACRYPT에서 사전계산 기반 n^(1/3) 공격 발표 |
| 2003 | NSA, Certicom의 타원곡선 특허 26건 사용권에 2,500만 달러 지불 |

## 가설의 구조로 보는 제곱근에서 세제곱근으로

타원곡선 암호의 안전성은 이산로그 문제(ECDLP)의 어려움에 달려 있다. 점의 개수가 n인 곡선에서 알려진 최선의 공격은 Pollard rho이며 약 √n 연산이 든다. 256비트 곡선을 128비트 보안이라고 부르는 이유다.

가설은 이 지수를 1/2에서 1/3으로 낮춘다. P-256 기준으로 2^128이 2^85가 되니, 공격이 약 9조 배(2^43) 쉬워진다.

| 곡선 | 주된 쓰임 | 현재 강도 | 가설 하의 강도 |
| --- | --- | --- | --- |
| P-256 | TLS 인증서, 패스키, HSM | 128비트 | 약 85비트 |
| Curve25519 | TLS 키 교환, SSH, 메신저, 솔라나 | 126비트 | 약 84비트 |
| secp256k1 | 비트코인, 이더리움 | 128비트 | 약 85비트 |
| P-384 | CNSA, 루트 인증서 | 192비트 | 128비트 |

secp256k1 행은 Menezes의 발언이 아니라 같은 산식을 적용한 이 글의 외삽이다.

**설명력.** 가설 아래에서 P-384는 정확히 128비트가 되고, RSA-3072도 통상 128비트급이다. NSA의 잠정 허용 목록이 '새 공격 아래에서도 128비트'라는 한 줄에 정렬된다. 256비트 곡선만 그 선 아래로 떨어진다.

**위아래의 경계.** 공격이 다항 시간이거나 수체 체 수준이라면 P-384도 2^56 안팎으로 무너지므로 NSA와 Chrome의 P-384 허용이 모순이 된다. 반대로 천문학적 크기에서만 의미 있는 점근 결과라면 Chrome의 3월 시한이 설명되지 않는다. 남는 것은 중간 대역이고, 그 안에서 세제곱근이 숫자가 가장 깔끔하게 맞는다([Dead Neurons](https://deadneurons.substack.com/p/interpreting-the-nsa-advisory)).

**'비은하급'이라는 단어.** n^(1/3) 자체는 새롭지 않다. Bernstein과 Lange는 2013년에 개별 키를 n^(1/3)에 푸는 방법을 보였지만, 곡선마다 n^(2/3)의 사전계산이 필요했다. 256비트에서 2^171이니 우주적 규모다. Menezes 가설의 요체는 사전계산을 포함한 총비용이 n^(1/3)이라는 데 있다.

**구조를 쓰는 공격.** 군의 구조를 쓰지 않는 일반 알고리즘은 √n보다 빠를 수 없다는 하한이 1997년에 증명되어 있다. 따라서 가설 속 알고리즘은 소수체 곡선의 대수 구조를 이용해야 한다. Menezes도 대상을 정수 mod p 위의 타원곡선으로 특정했다. 그 구조가 소수체 곡선 일반의 것이라면 secp256k1은 범위 안에 있다.

**2015년의 수수께끼.** NSA는 1990년대부터 타원곡선 도입을 주도했고 2003년에는 Certicom의 특허 26건에 2,500만 달러를 냈다. 그런 기관이 2015년 8월 P-256을 빼고 P-384만 남겼다. Koblitz와 Menezes는 논문 3.2절에서 NSA가 n^(1/3) 알고리즘을 가졌는지를 직접 물었다([ePrint 2015/1018](https://eprint.iacr.org/2015/1018)).

두 사람의 추론은 지금 가설과 뼈대가 같다. Bernstein과 Lange의 공격은 n^(2/3) 사전계산 탓에 비실용적이지만, NSA가 사전계산이 훨씬 적은 변형을 쥐고 있을 수 있다는 것이다. 다만 85비트라는 숫자는 2015년 논문에 없고, 2026년 Menezes가 새로 환산한 값이다.

논문은 어색한 점을 하나 더 짚었다. 같은 128비트급인데 RSA-3072는 허용되고 P-256은 빠졌다. 세제곱근 가설은 이 비대칭을 설명한다. 인수분해에는 영향이 없고 P-256만 85비트로 내려가기 때문이다.

그래서 가설에서 나오는 음모론은 2가지가 있다.

첫째, AI가 2026년에 이 알고리즘을 찾았다.

둘째, NSA는 11년 전부터 알고 있었다.

둘째까지 참이라면 지난 10년간 수집된 256비트 곡선 트래픽의 기밀성도 다시 계산해야 할 것이다.

## 가설의 약점, 반론과 대안 설명

이 가설을 떠받치는 것은 정황 증거뿐이며, 같은 정황을 설명하는 더 지루한 대안이 있다.

**정책 재진술.** NSA의 기존 스위트인 CNSA 1.0은 이미 타원곡선을 P-384로, RSA를 3072비트 이상으로 제한해 왔다. P-256과 EdDSA는 국가안보시스템에 승인된 적이 없다. 그렇다면 이번 '비승인 목록'은 2016년 정책을 다시 적은 것일 수 있다. Blockstream의 Adam Back도 권고문의 곡선 표가 2016년 10월 것이라는 점을 들어 새 위협이 아니라고 했다([COINOTAG](https://en.coinotag.com/adam-back-nsa-pp-26-4956-no-new-bitcoin-threat)).

**공개된 발견은 타원곡선이 아니다.** 지금까지 공개된 AI 암호분석 성과는 격자 문제와 HAWK 서명에 관한 것이다. 정부는 어느 회사가 무엇을 통보했는지 밝히지 않았다. 타원곡선 해석은 목록의 행간에서 나왔다.

**사전확률.** 소수체 타원곡선의 이산로그는 40년 가까이 Pollard rho를 넘는 공격을 허용하지 않았다. 지수 계산법을 소수체 곡선에 옮기려는 시도는 여러 번 있었지만 실용적 결과는 없었다. 전 NSA 사이버보안국장 Rob Joyce는 이번 권고를 전술적 비상이 아니라 전략적 동원령으로 규정했다.

**저자들 자신의 2015년 결론.** Koblitz와 Menezes는 당시 이 가설을 가장 근거가 약한 쪽으로 분류했다. NSA가 그런 공격을 가졌다면 외부 연구자도 머지않아 비슷한 것을 찾아낼 것이라는 이유였다. 그들이 가장 그럴듯하다고 본 설명은 기술이 아니라 정치, 곧 스노든 폭로 이후 타원곡선과 거리를 두려는 필요였다.

이 반론은 지금 양쪽으로 읽힌다. 11년 동안 외부에서 아무도 찾지 못했다는 사실은 NSA가 2015년에 이미 알았다는 둘째 겹을 약하게 한다. 반면 AI가 이제 찾았다면, 외부가 곧 찾는다던 예측이 늦게 실현된 셈이 된다.

**그럼에도 남는 것.** 정책 재진술만으로는 설명되지 않는 움직임이 있다. Chrome은 지난 10년간 CNSA 1.0을 따르지 않다가 이번에 P-256 CA 키에만 시한을 걸었다. Firefox는 하이브리드가 불가능할 때 P-384를 X25519와 P-256보다 앞세우기로 했다([Cyble](https://cyble.com/blog/post-quantum-cryptography-after-the-nsa-warning/)). 브리핑을 받은 Cloudflare CEO는 타원곡선 전반을 가정하라고 썼다가 수위를 낮췄다.

논리적 판정은 이렇다. 세제곱근 가설은 관측된 사실을 가장 적은 가정으로 설명하지만, 증거의 등급은 정황에 머문다. 확률을 숫자로 적을 근거는 없다. 다만 틀렸을 때의 비용과 맞았을 때의 비용이 비대칭이라는 점만으로 대비의 근거는 충분하다.

## 비트코인과 secp256k1, 85비트가 뜻하는 것

가설이 참이어도 깨지는 것은 비트코인 전체가 아니라 공개키가 드러난 비트코인이다. 채굴과 주소 해시에 쓰이는 SHA-256은 이 가설과 무관하다.

**2^85의 크기.** Castle Island의 Nic Carter는 최신 GPU로 채운 100MW 데이터센터가 2^85 연산에 약 9,000년 걸린다고 추산했다. 환산하면 900GW를 1년 동안 쓰는 일이다. MIT의 Neha Narula는 자릿수 하나쯤 어긋날 수 있어도 여전히 매우 길다고 평가했다([TokenPost](https://www.tokenpost.com/news/technology/68720)).

다른 잣대도 있다. 비트코인 채굴망의 해시레이트를 약 1 ZH/s로 잡으면 초당 약 2^70 해시이고, 2^85 해시는 약 10시간 분량이다. 타원곡선 연산은 해시보다 수천 배 무겁고 메모리 요구도 달라 직접 비교는 아니다. 그래도 채굴 산업 규모의 전용 칩을 투입하면 연 단위로 내려온다는 자릿수는 나온다.

이 문단은 공개 수치로 만든 필자의 자릿수 추정이다. 알고리즘의 실제 상수와 메모리 비용은 알려지지 않았다. 요지는 2^85가 기업에는 불가능이고 국가에는 프로젝트라는 것이다.

**노출 물량.** Glassnode 집계로 11월 10일 기준 712만 BTC, 발행량의 35.4%가 공개키가 보이는 주소에 있다. 2021년 초 24.8%, 올해 10월 31.2%에서 계속 늘었다([Crypto Briefing](https://cryptobriefing.com/bitcoin-public-key-exposure-record-high/)). 현재가 4만5천 달러로 치면 약 3,200억 달러다.

| 구분 | 물량(BTC) | 성격 |
| --- | --- | --- |
| 주소 재사용 | 약 433만 | 한 번 출금해 공개키가 드러난 주소의 잔액. 새 주소로 옮기면 해소된다 |
| P2PK | 약 171만 | 2009\~2010년 출력. 사토시 추정 110만 포함. 대부분 움직일 주인이 없다 |
| Taproot | 약 22만 | 출력 자체에 공개키가 들어가는 구조 |

표는 총 626만 BTC였던 10월 초 집계의 구성이다([ForkLog](https://forklog.com/en/glassnode-assesses-bitcoin-with-exposed-public-keys/)).

**공격의 경제학.** 키 하나에 2^85가 든다면 표적은 키 하나에 잔액이 가장 많은 주소다. 주소를 재사용하는 거래소와 기관의 콜드월렛이 여기에 해당한다. 사토시 물량은 50 BTC씩 2만여 개 키에 흩어져 있어 키당 수익이 약 225만 달러에 그친다. 가장 유명한 표적이 가장 비경제적인 표적이다.

**결정적 미지수.** 공격이 지수 계산법 계열이라면 사정이 뒤집힌다. 곡선마다 큰 계산을 한 번 치르고 나면 개별 키는 싸게 풀리므로, 노출된 키 전부가 한꺼번에 위험해진다([Dead Neurons](https://deadneurons.substack.com/p/interpreting-the-nsa-advisory)). 비용이 키당인가 곡선당인가, 이 하나가 시장 충격의 크기를 가른다.

**노출되지 않은 3분의 2.** 나머지 코인은 공개키 해시 뒤에 있다. 지출하는 순간 멤풀에 공개키가 드러나지만 확인까지는 10분에서 몇 시간이다. 2^85 연산으로는 그 창을 뚫을 수 없다. 한 번도 출금하지 않은 주소의 코인은 가설 아래에서도 안전하다.

**다른 체인.** 이더리움 계정은 첫 트랜잭션에서 공개키가 드러나며, Citi는 이더리움 공급의 65% 이상을 노출 물량으로 본다([BigGo](https://finance.biggo.com/news/cddded69-595a-4503-ae24-07578518e288)). 솔라나는 주소가 곧 Ed25519 공개키여서 전 계정이 노출 상태다. 이더리움 검증자가 쓰는 BLS12-381 같은 페어링 곡선도 NSA의 인벤토리 예시에 들어 있다. 구조적 노출은 비트코인이 가장 작고, 합의 변경 속도는 비트코인이 가장 느리다.

## 코인 시장 여파 - 이미 일어난 일과 세 갈래 전개

**이미 일어난 일.** 비트코인은 12월 2일 저녁 약 59,200달러에서 3일 아침 50,730달러로 14% 내렸다. 4일에는 Coinbase에서 41,679달러를 찍어 2024년 1월 28일 이후 최저를 기록한 뒤 45,000달러 선으로 되돌아왔다([The Defiant](https://thedefiant.io/news/markets/bitcoin-falls-below-42-000-before-rebounding-to-45-000)). 24시간 청산은 36억 2천만 달러였고 그중 86.9%가 롱 포지션이었다([BigGo](https://finance.biggo.com/news/ba07551f-64a6-46ef-a8b4-124968ecfbbb)).

3일 종가 52,753달러는 실현가격 약 52,850달러를 밑돌았는데, 이는 2023년 초 이후 처음이다. 이더리움은 1,313달러까지 내렸고 공포탐욕지수는 9였다.

**방아쇠.** 하락은 NSA 문서가 아니라 12월 2일 밤 10시 25분(미 동부) Cloudflare CEO의 글이 올라오고 약 한 시간 뒤에 시작됐다([Onramp](https://onrampbitcoin.substack.com/p/bitcoin-quantum-last-objection)). 바탕도 약했다. 미국 현물 ETF에서는 12월 1일까지 10거래일 동안 약 42억 달러가 빠져나갔고, 12월 9일 FOMC를 앞둔 경계도 있었다. 약한 시장 위에 검증할 수 없는 공포가 얹힌 것이다.

**시장이 매기는 공포의 값.** 시장은 가설의 참과 거짓이 아니라 검증 불가능성에 값을 매기고 있다. 근거가 비공개인 동안에는 반증도 불가능하다. BlackRock, Coinbase, Fidelity Digital Assets, Strategy가 후원하는 Bitcoin Security Consortium이 NSA에 근거 공유를 요구한 이유다.

| 전개 | 조건 | 시장 영향 | 선행 신호 |
| --- | --- | --- | --- |
| 정책 재진술 | 발견이 타원곡선과 무관함이 드러난다 | 공포 프리미엄이 되돌려진다. PQ 이전 일정은 남아 '이전 준비도'가 새 평가축이 된다 | 정부나 연구소의 대상 명시, 브라우저 시한 완화 |
| 세제곱근, 키당 비용 | 2^85가 키마다 든다 | 즉시 탈취는 없다. 노출 주소 할인, 대규모 주소 이전, 수수료 급등이 수년간 이어진다 | 논문 공개, 대형 재사용 주소의 선제 이동 |
| 세제곱근, 곡선당 비용 | 한 번의 계산 뒤 키가 연쇄로 풀린다 | 최대 171만 BTC의 휴면 물량이 잠재 매물이 된다. 동결 논쟁과 체인 분할 위험이 따른다 | 2009\~2010년 P2PK 출력의 설명 없는 이동 |

세제곱근보다 강한 공격은 P-384 허용과 모순되므로 표에서 뺐다.

**2차 효과.**

- 거래소와 커스터디: 주소를 재사용하는 콜드월렛이 1순위 표적이다. 준비금 이동이 한꺼번에 몰리면 멤풀 혼잡과 수수료 급등이 온다.
- 휴면 코인: 옛 서명을 단계적으로 폐기해 동결할 것인가, 방치할 것인가. 재산권과 공급 충격이 맞서는, 블록 크기 논쟁 이후 가장 큰 거버넌스 시험이다.
- 알트 L1: 노출은 더 크고 업그레이드는 더 빠르다. 이전 속도가 상대 가치의 변수가 된다.
- 스테이블코인, 브리지, MPC 지갑: 발행 키와 멀티시그가 256비트 곡선 위에 있다. 온체인 자산보다 운영 키가 먼저 문제가 된다.
- 오신호: 초기 지갑의 이동은 원인과 무관하게 공격 신호로 읽힌다. 루머만으로 변동성이 만들어진다.
- 채굴: SHA-256은 무관하다. 영향은 가격 하락에 따른 수익성 압박뿐이다.

## 누가 무엇을 지금 해야 하는가?

기준은 하나다. 가설이 틀려도 손해가 없는 조치부터 한다. 공개키 노출을 줄이고, 쓰는 암호를 목록으로 만들고, 알고리즘을 갈아 끼울 수 있게 해 두는 일이 여기에 든다.

**프로토콜.** 12월 3일 Pieter Wuille, Matt Corallo, Jonas Nick, Antoine Poinsot, Tim Ruffing 등 개발자 9인이 양자내성 서명을 최우선 과제로 삼겠다고 밝혔다. 2027년 1월 말까지 서명 방식, Script 통합, 새 출력 유형의 초안을 내는 것이 목표이며, 활성화 일정은 아니다([BigGo](https://finance.biggo.com/news/c594332c-41d4-4297-a54b-66fdd29510ce)).

기존 제안은 두 갈래다. BIP-360은 Taproot에서 키 경로 지출을 뺀 출력 유형으로, 공개키를 지출 전까지 숨기지만 양자내성 서명 자체는 담지 않는다. BIP-361은 옛 서명의 단계적 폐기를 그린다. 서명 후보로는 Blockstream의 SHRINCS 같은 해시 기반 방식이 거론된다.

해시 기반 서명은 비트코인이 이미 의존하는 해시 가정만 쓴다. 격자 가정이 11월 30일 논문으로 검증대에 오른 지금, 느리고 크더라도 이쪽이 보수적 선택이라는 것이 이 글의 판단이다.

| 체인 | 공표된 목표 |
| --- | --- |
| 이더리움 | 2027년 말 이전 광범위한 양자내성 보안 |
| 솔라나 | 2027년 3월 31일까지 양자내성 복구 키 |
| BNB 체인 | 4\~8주 안에 테스트넷에서 양자내성 서명 검증 |
| XRP 레저 | AlphaNet에서 양자내성 서명 시험 |
| NEAR | 2027년 말까지 검증자 양자내성 서명 |
| 알고랜드 | 양자내성 계정 지원 중, 보호 범위 확대 예정 |

대부분 개발과 시험 단계의 목표이며 메인넷 적용이 끝난 것은 아직 아니다. 인공지능의 발전으로 인해 제로데이 공격, 약탈이 일어날 가능성은 늘 상존한다

**거래소, 커스터디, 발행사.**

1. 공개키가 노출된 잔액을 전수 조사한다. 재사용 주소의 잔액은 한 번도 쓰지 않은 해시 주소(P2WPKH, P2WSH)로 옮긴다.
2. 장기 보관에는 Taproot 출력을 쓰지 않는다. 출력에 공개키가 그대로 들어간다.
3. 입금 주소와 콜드 주소를 재사용하지 않는다. 출금 잔돈은 새 주소로 받는다.
4. 서명으로 하는 준비금 증명을 재검토한다. 메시지 서명은 공개키를 드러낸다.
5. 서명 인프라를 목록화한다. HSM, MPC, 멀티시그, 브리지 검증 키, 스테이블코인 발행 키가 대상이다.
6. 통신은 하이브리드 키 교환(X25519MLKEM768)으로 올린다. 내부 인증서는 P-384나 RSA-3072를 거쳐 ML-DSA로 간다.
7. 대량 이전은 일정을 나눈다. 모두가 같은 주에 움직이면 수수료 경쟁이 벌어진다.

한국 사업자에게는 한 가지가 더 있다. 이용자 자산의 80% 이상을 콜드월렛에 두라는 규정은 개인키의 오프라인 보관을 요구할 뿐, 공개키 노출은 다루지 않는다. 재사용되는 콜드 주소는 규정을 지키면서도 가설 아래에서는 최우선 표적이 된다.

**보유자.**

- 한 번이라도 출금한 주소에 잔액이 남아 있으면 새 주소로 옮긴다.
- bc1p로 시작하는 Taproot 주소의 장기 보관분은 bc1q 주소로 옮기는 편이 보수적이다.
- 확장 공개키(xpub)를 외부 서비스에 넘기지 않는다. xpub은 하위 공개키 전체를 드러낸다.
- 시드 문구와 하드웨어 지갑은 이 가설의 대상이 아니다. 문제는 공개키 노출이다.
- 양자내성 지갑 이전을 내세워 시드 입력을 요구하는 안내는 사기다. 공포 국면에서는 피싱이 늘어난다.

**투자자.**

- 가격은 당분간 검증 이벤트에 묶인다. 기술 공개, 1월 말 초안, 3월 15일 Chrome 시한이 그것이다.
- 자산을 보는 축이 하나 늘었다. 노출 비율, 이전 속도, 거버넌스의 실행력이다.
- 가장 큰 위험은 암호의 붕괴보다 이전 과정에서의 합의 실패다.
- 이 글은 미확인 가설에 근거한 분석이며 투자 자문이 아니다.

## 관측 지표와 결론

가설을 가르는 것은 논평이 아니라 아래 일곱 가지 사건이다.

1. 프런티어 AI 연구소나 정부가 영향받는 원시함수를 명시하는가?
2. 공개된 타원곡선 이산로그 해독 기록이 갑자기 도약하는가?
3. 2009\~2010년 P2PK 출력, 특히 사토시 추정 물량이 설명 없이 움직이는가?
4. Chrome의 3월 15일 시한이 유지되고 다른 브라우저와 인증기관이 따라가는가?
5. NSA가 P-384에도 시한을 붙이는가. 붙인다면 세제곱근보다 나쁜 소식이다.
6. 1월 말 비트코인 초안이 제때 나오고 출력 유형에 합의가 모이는가?
7. 공개키 노출 비율이 35.4%에서 꺾이는가.

가설의 값어치는 참일 확률보다 그것이 요구하는 행동의 값에 있다. 세제곱근 가설이 요구하는 일, 곧 공개키를 숨기고 서명을 갈아 끼울 길을 닦는 일은 양자 컴퓨터 때문에 어차피 해야 했던 숙제다. 달라진 것은 시한이다. 2030년대의 숙제가 2027년의 숙제가 되었다.

비트코인에 남는 질문은 수학보다 정치에 가깝다. 85비트는 시간을 준다. 그 시간 안에 주인 없는 171만 BTC의 처리에 합의할 수 있는가가?

사토시의 꿈이었던 탈중앙화의 미래는 다음 10년을 정할 것이다.

## 참고 문헌

- Neal Koblitz, Alfred J. Menezes, "A Riddle Wrapped in an Enigma," IEEE Security & Privacy 14(6), 2016. [ePrint 2015/1018](https://eprint.iacr.org/2015/1018)
- Daniel J. Bernstein, Tanja Lange, "Non-uniform cracks in the concrete: the power of free precomputation," ASIACRYPT 2013.
- Filippo Valsorda, [What to Make of the NSA Advisory](https://words.filippo.io/nsa-advisory/), 2026-12-02.
- Cloud Security Alliance, [Urgency From Undisclosed Findings: The NSA's Immediate-PQC Advisory](https://labs.cloudsecurityalliance.org/research/csa-research-note-nsa-immediate-pqc-directive-private-disclo/).
- Nick Rogers, [Interpreting the NSA Advisory](https://deadneurons.substack.com/p/interpreting-the-nsa-advisory), Dead Neurons.
- TokenPost, [Menezes Speculates AI Could Cut P-256 Work](https://www.tokenpost.com/news/technology/68720), 2026-12-04.
- Onramp, [The Last Objection: Bitcoin and the Quantum Scare](https://onrampbitcoin.substack.com/p/bitcoin-quantum-last-objection).
- The Defiant, [Bitcoin Falls Below $42,000 Before Rebounding to $45,000](https://thedefiant.io/news/markets/bitcoin-falls-below-42-000-before-rebounding-to-45-000).
- BigGo Finance, [청산 규모](https://finance.biggo.com/news/ba07551f-64a6-46ef-a8b4-124968ecfbbb), [개발자 9인 성명과 타 체인 일정](https://finance.biggo.com/news/c594332c-41d4-4297-a54b-66fdd29510ce), [Bitcoin Security Consortium](https://finance.biggo.com/news/cddded69-595a-4503-ae24-07578518e288).
- Crypto Briefing, [Bitcoin public key exposure climbs to a record 7.12 million BTC](https://cryptobriefing.com/bitcoin-public-key-exposure-record-high/).
- ForkLog, [Glassnode Assesses Bitcoin with Exposed Public Keys](https://forklog.com/en/glassnode-assesses-bitcoin-with-exposed-public-keys/).
- Cyble, [Post-Quantum Cryptography After The NSA Warning](https://cyble.com/blog/post-quantum-cryptography-after-the-nsa-warning/).
- COINOTAG, [Adam Back Says NSA Advisory Is No New Bitcoin Threat](https://en.coinotag.com/adam-back-nsa-pp-26-4956-no-new-bitcoin-threat).

주의: 해시레이트 환산과 secp256k1 외삽, 사토시 물량의 키당 가치는 필자의 계산이다.
