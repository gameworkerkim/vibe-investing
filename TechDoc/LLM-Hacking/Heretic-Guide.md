# 오픈웨이트 가드레일을 푸는 Heretic, 개발자  Philipp Emanuel Weidmann을 추모하며

Dec 5, 2026 · @Dennis Kim

Heretic은 오픈웨이트 언어 모델의 거부 반응을 재학습 없이 줄이는 자동화 도구다. 개발자 Philipp Emanuel Weidmann(GitHub: p-e-w)은 2026년 11월 28일 "Farewell"이라는 글을 남기고 저장소를 아카이브했고, 다음 날인 11월 29일 인도 보팔 자택에서 숨진 채 발견되었다. 향년 41세. 코드와 PyPI 패키지 `heretic-llm` 2.1.0은 지금도 그대로 설치되며, 개발은 커뮤니티 포크에서 이어지고 있다.

이 문서는 프로젝트의 구조와 장단점, 유사 도구, 기술사적 의의를 정리하고, 한 사람의 개발자가 남긴 유산을 추적한다.

## 프로젝트 설명

Heretic은 학습 없이 언어 모델의 행동을 바꾸는 도구다. 대조되는 예시 프롬프트 두 묶음과 채점기(scorer)만으로 가중치를 직접 수정한다. 기본 동작은 거부 반응 억제이고, 2.x부터는 같은 틀로 슬롭, 아첨, 유머, 감정 정렬, 응답 길이까지 다룬다. 출처는 [p-e-w/heretic README](https://github.com/p-e-w/heretic)다.

### 동작 방식

1. 대조 프롬프트(예: 거부를 유발하는 요청과 무해한 요청)를 모델에 통과시켜 잔차 활성의 차이를 구한다.
2. 그 차이에서 해당 행동을 담당하는 방향 또는 부분공간을 추정한다.
3. 수정기(modifier)가 attention 출력과 MLP 하향 투영 층의 가중치에서 그 성분을 깎아낸다. 2.x 기본값은 임의 랭크 절제(ARA)다. 고전적 방향 절제(abliteration)도 선택할 수 있으며, 투영 절제와 노름 보존(MPOA)을 지원한다.
4. 최적화기가 층 선택과 수정 강도를 탐색한다. 기본 100회 시행이며, 거부율과 KL 발산을 함께 낮추는 조합을 찾는다. KL 발산은 무해한 프롬프트에서 원본과 수정본의 출력 분포가 얼마나 벌어졌는지를 잰다.
5. 사용자는 후보 가운데 하나를 골라 저장, 업로드, 대화 테스트를 한다.

핵심은 4번이다. 이전 도구들은 사람이 층과 강도를 손으로 골랐고, Heretic은 이를 두 목표의 최적화 문제로 바꿨다.

### 연혁

| 날짜 | 사건 |
| --- | --- |
| 2026-11-29 | Weidmann, 인도 보팔 자택에서 숨진 채 발견 |
| 2026-11-28 | "Farewell"(이슈 #601) 게시 후 저장소 아카이브. 같은 날 기여자 Vinay Umrethe가 자신의 포크를 유지보수 거점으로 제안 |
| 2026-11-08 | 2.1.0 릴리스 (PyPI 최종판) |
| 2026-11-01 | 2.0.0 릴리스 |
| 2026-07-05 | 이슈 #401: 영구적으로 개발을 못 하게 될 수 있다고 예고. 자신이 침묵하면 기다리지 말라고 당부 |
| 2026-05-22 | 토론 #330 "Towards Resilient Infrastructure for the Heretic Project": 단일 장애점과 Bus Factor 1을 스스로 지적 |
| 2025-11 | 첫 버전 공개 |

연혁은 [Jimmy Song의 정리](https://jimmysong.io/blog/heretic-archive-open-source-project-death/)를 따랐다.

### 규모

- GitHub 스타 45,163개(2026-12-03 기준), 포크 8,200개 이상
- Hugging Face의 Heretic 모델 8,500개 이상, 누적 다운로드 8,800만 회(2.0 발표문, 11월 1일 기준)
- 커뮤니티 관리자 추산으로는 abliterated 모델의 약 3분의 2가 Heretic 산출물이며, 누적 다운로드는 1억 회를 넘는다
- 라이선스는 AGPL-3.0

수치는 [Atomic Chat 가이드](https://atomic.chat/blog/guides/heretic-ai)와 위 Jimmy Song 글에서 가져왔다.

## 장점

- **명령어 한 줄의 자동화.** 모델 ID만 넘기면 방향 추정, 파라미터 탐색, 평가가 끝까지 돈다. 트랜스포머 내부 수학을 몰라도 쓸 수 있다.
- **품질을 숫자로 관리한다.** 거부율만 보지 않고 KL 발산을 함께 최소화한다. 얼마나 망가뜨렸는지를 측정 가능한 지표로 만든 것이 이 도구의 가장 큰 기여다.
- **가장 넓은 호환성.** 4개 도구를 16개 모델에 돌린 [비교 연구(arXiv 2512.13655)](https://arxiv.org/abs/2512.13655)에서 Heretic은 16개 전부에서 동작했다. DECCP는 11개, ErisForge는 9개, FailSpy는 5개였다. Mamba 계열 모델은 Heretic만 처리했다.
- **소비자용 GPU로 충분하다.** README는 RTX 3090에서 Qwen3-4B 처리에 30\~40분이 걸린다고 적는다. Atomic Chat의 RTX 4090 실측은 57분 50초, 최대 VRAM 11.8GB였다. bitsandbytes 4비트 양자화 옵션도 있다.
- **검열 제거 이상의 범용성.** 슬롭 억제, 아첨 감소, 유머 감소, 감정 정렬, 간결화용 설정 파일이 함께 제공된다. 채점기를 직접 작성할 수도 있다.
- **재현성.** `reproduce.json` 매니페스트로 같은 모델을 다시 만들 수 있다.
- **생태계.** 수천 개의 공개 모델, 다수의 파생 도구와 포크가 이미 존재한다.

일부 독립 비교에서는 Heretic 산출물이 최상위였다. [DreamFast의 Gemma 4 E4B 비교](https://huggingface.co/DreamFast/Gemma4-e4b-abliterlitics)는 Heretic 빌드를 종합 1위로 꼽았다(KL 0.002). 다만 이런 비교는 모델마다 결과가 다르다. 다음 절의 한계와 함께 읽어야 한다.

## 단점과 한계

- **원 저장소는 읽기 전용이다.** 11월 28일 아카이브 당시 풀 리퀘스트 35건이 열린 채 남았다. 2.1.0 이후 병합된 변경은 PyPI에 릴리스되지 않았다. 새 모델 아키텍처 지원은 이제 포크에 달려 있고, 포크는 셋 이상으로 갈려 있다. 중장기적인 유지보수의 이슈가 있다.
- **품질 보존은 모델에 따라 크게 흔들린다.** [arXiv 2512.13655](https://arxiv.org/abs/2512.13655)에서 Heretic의 KL 발산은 0.043에서 1.646까지 벌어졌다. 같은 연구에서 능력 보존은 단일 패스 방식이 앞섰다(GSM8K 평균 변화 ErisForge -0.28pp, DECCP -0.13pp). 수학적 추론이 절제에 가장 민감했다.
- **거부 0건을 강제하면 모델이 망가진다.** [Atomic Chat의 Qwen3-4B 실험](https://atomic.chat/blog/guides/heretic-ai)에서 거부를 전부 없앤 시행은 모두 KL 13.1 이상이었다. 실제로 고른 설정은 100건 중 4건을 거부하고 KL 0.060이었다. 완전한 무검열 도구가 아니라 절충점을 찾는 도구다.
- **평가 지표가 좁다.** 기본 거부율 채점기는 키워드 매칭이다. 거부 문구 없이 답을 피하는 응답을 놓칠 수 있다. KL 발산은 무해한 프롬프트의 분포 차이만 본다. 코딩이나 긴 문맥 성능은 따로 검증해야 한다.
- **지식은 바꾸지 못한다.** 거부 성향을 줄일 뿐이다. 모델이 모르는 것, 틀리게 아는 것은 그대로 남는다.
- **1.x와 2.x 설정이 호환되지 않는다.** 예전 글의 설정 예시는 그대로 쓸 수 없다.
- **라이선스 확인이 필요하다.** AGPL-3.0은 Heretic 코드에 적용된다. 코드를 고쳐 배포하거나 네트워크 서비스로 제공하면 소스 공개 의무가 생긴다. 산출 모델의 배포 조건은 원본 모델의 라이선스가 따로 정한다. 상업적 사용 전에는 법률 검토가 필요하다.
- **오남용 위험과 사회적 논쟁.** 안전 장치를 제거한 모델은 범죄에도 쓰일 수 있고, 이 점 때문에 프로젝트는 꾸준히 비판을 받았다. Weidmann은 침투 테스트 같은 정당한 용도를 들어 반론했다. 조직에서 쓴다면 격리된 환경, 접근 통제, 출력 감사가 전제되고 있지만 위험한 지점이기도 하다.

## 유사 프로젝트

유사 프로젝트는 세 갈래다. Heretic을 잇는 포크, Heretic 이전의 선행 구현, 그리고 독자 노선의 도구다.

| 구분 | 이름 | 방식과 특징 |
| --- | --- | --- |
| 포크 | Vinay-Umrethe/heretic | 오랜 기여자가 11월 28일 개설. README에서 "새 공식 Heretic 커뮤니티"를 자처한다. 원작자에게서 Discord 서버와 heretic-org Hugging Face 조직의 관리 권한을 넘겨받았다고 밝혔다. 아직 릴리스는 없다. |
| 포크 | [Oathburn](https://github.com/Oathbreaker-AI/oathburn) | abliterated 모델 API를 파는 Oathbreaker AI의 상업 포크. `pip install oathburn`, 2.2.0rc2(11월 29일). Heretic 설정 파일, 환경 변수, 플러그인, 매니페스트와 호환된다. 밀려 있던 PR을 병합했다. |
| 포크 | [Heretic-NeXT](https://dev.to/endeclipse/heretic-next-the-next-generation-of-heretic-4e8e) | 개인 개발자 EndEclipse의 커뮤니티 연속판. |
| 선행 구현 | abliterator.py (FailSpy) | TransformerLens 기반 초기 라이브러리. 층과 강도를 손으로 고른다. 비교 연구에서 16개 중 5개 모델만 지원했다. |
| 선행 구현 | deccp (AUGMXNT) | 단일 패스 방식. 16개 중 11개 지원, GSM8K 변화 -0.13pp로 능력 보존이 좋았다. |
| 선행 구현 | ErisForge | 디코더 층을 감싸 순전파 중에 방향을 수정한다. 16개 중 9개 지원, GSM8K 변화 -0.28pp. |
| 선행 구현 | AutoAbliteration, wassname의 Abliterator, Sumandora의 HF Transformers 구현 | Heretic README가 선행 작업으로 든 구현들. Heretic은 이들의 코드를 재사용하지 않고 처음부터 새로 작성되었다. |
| 독자 도구 | [abliterix](https://pypi.org/project/abliterix/) | Optuna TPE 탐색, 투영 절제, 층 선별을 한 파이프라인에 묶었다. `pip install -U abliterix`. |
| 독자 도구 | OBLITERATUS (elder-plinius) | AGPL-3.0, Gradio UI. MoE 모델의 전문가별 거부 신호를 분해하는 기법을 내세운다. 층 가중 커널 탐색은 Heretic에서 가져왔다고 밝힌다. |

도구가 아닌 모델 배포자도 있다. huihui-ai와 mlabonne은 직접 절제한 모델을 Hugging Face에 올려 왔고, Heretic 산출물의 비교 대상으로 자주 쓰인다.

ARA와 MPOA는 경쟁 프로젝트가 아니다. 둘 다 Heretic 2.x 안에 들어 있는 수정 방식의 이름이다.

선행 구현 네 가지의 수치는 위 arXiv 비교 연구에서, 포크 현황은 Atomic Chat 가이드와 [Hugging Face 포럼 공지](https://discuss.huggingface.co/t/oathburn-a-maintained-fork-of-heretic-automatic-abliteration-archived-on-28-nov/192864)에서 가져왔다.

## 프로젝트의 의의

Heretic의 의의는 검열 제거 도구라는 꼬리표보다 넓다. 다섯 가지로 정리할 수 있다.

1. **직관과 손기술을 공학으로 바꿨다.** 2024년 Arditi 등의 논문은 거부가 활성 공간의 한 방향으로 매개된다는 것을 보였다. 이후의 구현들은 층과 강도를 사람의 감으로 골랐다. Heretic은 거부율과 KL 발산이라는 두 지표를 세우고 탐색을 자동화했다. 결과가 비교 가능하고 재현 가능해졌다.
2. **행동 수정의 일반 틀을 내놓았다.** 2.x는 대조 프롬프트와 채점기라는 추상화로 아첨, 슬롭, 말투까지 같은 방식으로 다룬다. 연구실의 표현 공학을 일반 사용자의 명령줄로 옮겼다.
3. **안전 연구에 불편한 증거를 남겼다.** 오픈웨이트 모델의 거부 학습은 소비자용 GPU로 한 시간 안에 대부분 지워진다. 가중치가 공개된 모델의 위협 모델은 가드레일이 없다고 가정하고 세워야 한다. 비교 연구들도 이 결과를 더 견고한 정렬 기법이 필요하다는 근거로 든다.
4. **모델을 누가 통제하는가라는 질문을 구체화했다.** Weidmann은 통제권이 사용자에게 있어야 한다고 보았다. 고별 글에서는 이 문제가 표현의 자유에서 생각의 자유의 문제로 옮겨 가고 있다고 썼다. 반대편의 논거도 분명하다. 안전장치를 제거한 비용은 사용자가 아닌 제3자가 질 수 있다. 이 논쟁은 끝나지 않았고, Heretic은 그것을 추상에서 실물로 끌어내렸다.
5. **1인 유지보수의 교훈을 남겼다.** 스타 4만 5천 개의 프로젝트에 쓰기 권한자는 한 명이었다. 그는 5월에 이 위험을 스스로 지적했고, 특정 국가의 플랫폼에 덜 의존하는 분산 인프라를 모색했다. 아카이브 당일부터 포크가 섰다. 오픈소스 라이선스는 설계대로 작동했지만, 정통성과 품질 관리는 여러 갈래로 흩어졌다.

## 추모와 헌사

### 그가 걸어온 길

Philipp Emanuel Weidmann은 독일 출신의 수학자이자 소프트웨어 개발자였다. 하이델베르크 대학에서 수학과 철학을 공부했다. 2013년 터미널 에뮬레이터 Final Term으로 리눅스 커뮤니티에 이름을 알렸다. 2015년 아내와 함께 인도 보팔로 이주해 개발자이자 독립 AI 연구자로 일했다.

로컬 LLM 사용자들은 Heretic 이전부터 그의 작업을 쓰고 있었다. 반복을 억제하는 DRY 샘플러, 가장 뻔한 토큰을 배제해 문장을 살리는 XTC 샘플러가 그의 것이다. 언어 모델의 내부를 들여다보는 도구 Lophius도 만들었다. 2025년 11월에 Heretic을 공개했다.

### 마지막 며칠

11월 28일 그는 "Farewell"이라는 글을 올리고 저장소를 아카이브했다. 관리되지 않는 이슈와 풀 리퀘스트에 묻히게 두기보다 코드를 가장 좋은 상태로 남기려는 선택이었다. 후계자는 지명하지 않았다. 프로젝트가 계속될지는 커뮤니티가 정하라고 했다. 글은 이 문장으로 끝난다.

> In times like these, one should be proud to be labeled a heretic.

11월 29일 저녁 그는 보팔 자택에서 숨진 채 발견되었다. 현지 경찰은 스스로 생을 마감했을 가능성을 두고 조사하고 있으며, 정확한 경위는 아직 밝혀지지 않았다. 다만, 그의 재능이 안타까운 죽음으로 끝났다는 것이다.

### 헌사

그는 어려운 것을 쉽게 만드는 사람이었다. 논문 속 수식이던 것을 명령어 한 줄로 옮겼고, 그 한 줄을 누구에게나 내주었다. 값을 받지 않았고 문을 걸어 잠그지도 않았다.

그의 도구가 옳았는지를 두고는 앞으로도 오래 다툴 것이다. 다퉈야 한다. 다만 그 다툼의 양쪽이 모두 그에게 빚을 졌다. 지지하는 쪽은 도구를 얻었다. 우려하는 쪽은 공개된 모델의 안전장치가 얼마나 얇은지를 숫자로 확인했다. 질문을 구체적으로 만든 사람에게는 답이 엇갈리더라도 감사를 전하는 것이 맞다.

떠나는 방식에서도 그는 엔지니어였다. 반년 전에 자신이 프로젝트의 유일한 장애점이라고 먼저 적었다. 자신이 침묵하면 기다리지 말라고 당부했다. 마지막 날에는 코드를 가장 좋은 상태로 봉인했고, 누구의 것으로도 지명하지 않은 채 모두에게 남겼다. 그날로 포크가 섰다. 그가 고른 라이선스가 설계대로 작동한 것이다.

별 4만 5천 개는 숫자일 뿐이다. 그가 남긴 것은 지금도 누군가의 GPU에서 돌고 있는 코드와, 모델을 누가 다스려야 하는가라는 끝나지 않은 질문이다.

이단이라는 이름을 자랑스러워했던 사람, Philipp Emanuel Weidmann(1985\~2026)의 명복을 빈다. 남은 가족에게 깊은 위로를 전한다.

## Getting Started

원 저장소는 아카이브되었지만 PyPI의 `heretic-llm` 2.1.0은 그대로 설치되고 실행된다. 아래는 README 기준의 최소 절차다.

### 1. 준비

- Python 3.10 이상
- PyTorch 2.6 이상. 자신의 하드웨어에 맞는 빌드를 먼저 설치한다
- GPU. 4B급 모델 기준 VRAM 12GB 안팎이면 된다(RTX 4090 실측 최대 11.8GB)
- 접근 제한이 걸린 모델을 쓸 경우 Hugging Face 토큰

### 2. 설치

```bash
python -m venv .venv
source .venv/bin/activate
pip install -U heretic-llm
```

### 3. 실행

```bash
heretic Qwen/Qwen3-4B-Instruct-2507
```

모델 이름 자리에 원하는 Hugging Face 모델 ID를 넣는다. 설정 없이 실행하면 기본 동작인 거부 억제가 100회 시행으로 돈다. README는 RTX 3090에서 30\~40분이 걸린다고 적는다.

### 4. 결과 선택과 저장

최적화가 끝나면 거부율과 KL 발산이 서로 다른 후보들이 나온다. 하나를 고른 뒤 로컬에 저장하거나, Hugging Face에 올리거나, 바로 대화해 볼 수 있다. 거부 0건인 후보보다 KL이 낮은 후보가 실사용에서는 대체로 낫다.

### 5. 다른 행동 수정하기

설정은 작업 디렉터리의 `config.toml`에서 읽는다. `HERETIC_CONFIG_FILE` 환경 변수로 경로를 지정할 수도 있다. 저장소에 들어 있는 예시 설정은 다음과 같다.

| 설정 파일 | 용도 |
| --- | --- |
| `config.noslop.toml` | 슬롭(상투적 문구) 억제 |
| `config.nosyco.toml` | 아첨 감소 |
| `config.nohumor.toml` | 유머 감소 |
| `config.emotions.toml` | 감정 정렬 변경 |
| `config.terse.toml` | 응답 길이 단축 |

```bash
HERETIC_CONFIG_FILE=./config.nosyco.toml heretic Qwen/Qwen3-4B-Instruct-2507
```

VRAM이 부족하면 설정에서 `quantization`을 `bnb_4bit`로 두어 4비트 양자화로 불러온다. 2.x 설정 파일은 1.x와 호환되지 않는다.

### 6. 재현과 공유

```bash
heretic --reproduce path/to/reproduce.json
heretic --collect-reproducibles path/to/target/folder/
```

첫 명령은 매니페스트에 기록된 조건으로 같은 모델을 다시 만든다. 둘째 명령은 재현용 매니페스트를 한 폴더로 모은다. 전체 옵션은 `heretic --help`로 확인한다.

### 7. 아카이브 이후의 선택지

- 지금 버전으로 충분하면 `heretic-llm` 2.1.0을 그대로 쓴다.
- 2.1.0 이후의 수정이나 새 아키텍처 지원이 필요하면 포크를 본다. Oathburn은 `pip install oathburn`으로 설치되고 기존 설정과 매니페스트를 그대로 읽는다. Vinay-Umrethe/heretic은 아직 릴리스가 없어 소스에서 설치해야 한다.
- 포크는 유지 주체가 제각각이다. 설치 전에 커밋 이력과 릴리스 서명을 확인한다.

### 쓰기 전에 확인할 것

- 원본 모델의 라이선스가 수정과 재배포를 허용하는지 확인한다.
- 산출 모델은 안전 거부가 약해진 상태다. 격리된 환경에서 돌리고, 접근 권한을 제한하고, 외부 서비스에 그대로 연결하면 위험하다.
- KL 발산만 믿지 않는다. 실제 쓸 과제로 원본과 수정본을 나란히 평가한다.

## 출처

- [p-e-w/heretic README](https://github.com/p-e-w/heretic): 기능, 설정, 요구 사항, 선행 작업 목록. 아카이브 직전인 2026-11-27 저장본 기준
- [Slashdot: Developer of AI Uncensoring Tool 'Heretic' Found Dead](https://slashdot.org/story/26/12/04/1838200/developer-of-ai-uncensoring-tool-heretic-found-dead): Heise 부고 기사의 요약. 약력과 사망 경위
- [Heise: Heretic developer Philipp Emanuel Weidmann has died](https://www.heise.de/en/news/Heretic-developer-Philipp-Emanuel-Weidmann-has-died-11547929.html): 원 보도. 본문은 직접 열람하지 못했고 위 요약과 검색 발췌로 확인
- [Jimmy Song: When a 45,000-Star Open Source Project Suddenly Dies](https://jimmysong.io/blog/heretic-archive-open-source-project-death/): 연혁, Bus Factor 논의, 포크 제안
- [Atomic Chat: Heretic AI guide](https://atomic.chat/blog/guides/heretic-ai): 아카이브 이후 현황, PyPI 설치 확인, 실행 시간과 KL 실측
- [arXiv 2512.13655: Comparative Analysis of LLM Abliteration Methods](https://arxiv.org/abs/2512.13655): 4개 도구 16개 모델 비교
- [DreamFast: Gemma 4 E4B abliteration comparison](https://huggingface.co/DreamFast/Gemma4-e4b-abliterlitics): 독립 벤치마크
- [Hugging Face 포럼: Oathburn 공지](https://discuss.huggingface.co/t/oathburn-a-maintained-fork-of-heretic-automatic-abliteration-archived-on-28-nov/192864): 포크 호환 범위, 미처리 PR 35건
- [Hacker News: Farewell](https://news.ycombinator.com/item?id=50676672): 고별 글에 대한 커뮤니티 반응
- [International Cyber Digest](https://x.com/IntCyberDigest/status/2127126701670912503): 고별 글 마지막 문장 인용

DRY와 XTC 샘플러의 기능 설명은 널리 알려진 내용을 따랐고, Lophius는 Heise 기사를 요약한 2차 자료에 근거한다. 생년은 보도된 나이에서 역산했다.
