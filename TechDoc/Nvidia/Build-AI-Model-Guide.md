# build.nvidia.com 가이드

build.nvidia.com는 엔비디아의 AI 생태계를 사전에 테스트하고 각 모델을 확인할 수 있는 무료 샌드박스를 제공하고 있다. 새로운 엔비디아 에코 시스템의 오픈웨이트와 환경을 무료로 테스트할 수 있다는 점이 장점이다.VIDIA NIM 추론 마이크로서비스로 제공되는 모델의 카탈로그. 호스팅 API로 바로 시험하거나, 컨테이너를 내려받아 자체 GPU에 배포할 수 있어 정식 도입전에 인공지능 도입 관련 서비스 예측을 할 수 있다.

build.nvidia.com의 개요, 의의, 사용 방법, 중소기업·스타트업 활용 방식, Getting Started, 유사 서비스 비교했다.

- 대상 페이지: https://build.nvidia.com/models
- 조회 기준일: 2026-12-21 (포럼·문서 일부는 2026년 10월 말 저장본 기준)
- 무료 등급의 한도, 모델 목록, 약관은 자주 바뀝니다. 수치는 스냅숏으로 읽고, 의사결정 전에 원문을 다시 확인 필요하다.

---

## 1. 한눈에 보기

| 항목 | 내용 |
| --- | --- |
| 정체 | NVIDIA NIM 추론 마이크로서비스로 제공되는 모델의 카탈로그. 호스팅 API로 바로 시험하거나, 컨테이너를 내려받아 자체 GPU에 배포할 수 있음 |
| 규모 | 총 91개 모델 (Free Endpoint 28, Partner Endpoint 12, Download Available 75, 중복 포함) |
| 호출 방식 | OpenAI 호환 API, 기본 주소 `https://integrate.api.nvidia.com/v1` |
| 비용 | 호스팅 엔드포인트는 무료. 토큰 과금 대신 속도 제한(rate limit)으로 운영 |
| 허용 용도 | 프로토타이핑, 연구, 개발, 테스트, 학습. 실서비스(프로덕션)는 별도 경로 필요 |
| 프로덕션 경로 | 파트너 엔드포인트(종량제) 또는 자체 호스팅 NIM + NVIDIA AI Enterprise 라이선스 |

핵심을 한 문장으로 줄이면 이렇습니다. **build.nvidia.com/models는 "무료로 고르고, 같은 API 그대로 유료 인프라로 옮기는" 모델 진열대이며, 무료 구간은 평가용이지 서비스용이 아닙니다.**

---

## 2. build.nvidia.com/models란 무엇인가?

### 2-1. 플랫폼 안에서의 위치

build.nvidia.com의 상단 메뉴는 Explore, Models, Agentic Tools, Blueprints, Playbooks, GPUs로 구성됩니다. 이 가운데 Models가 이 문서의 대상입니다.

| 메뉴 | 역할 |
| --- | --- |
| Explore | 분야·산업별 탐색 화면. Reasoning, Vision, Retrieval, Speech, Biology, Simulation 등 카테고리와 자동차·금융·헬스케어·로보틱스 등 산업별 진입점 |
| **Models** | NIM으로 제공되는 모델 카탈로그. 필터, 정렬, 모델별 상세 페이지 |
| Agentic Tools | 에이전트 구축용 도구 모음 |
| Blueprints | 모델 여러 개를 엮은 참고 워크플로와 코드 샘플 (RAG, 비디오 검색·요약, 에이전트 등) |
| Playbooks | 단계별 설정 가이드 (예: DGX Spark 설정) |
| GPUs | NVIDIA Brev(brev.nvidia.com)로 연결되는 GPU 인스턴스 대여 |

즉 Models는 재료, Blueprints는 조리법, GPUs(Brev)는 주방에 해당합니다.

### 2-2. 카탈로그의 구성

**세 가지 제공 형태(라벨)**

| 라벨 | 의미 | 누가 운영하나 | 비용 |
| --- | --- | --- | --- |
| Free Endpoint | NVIDIA가 호스팅하는 체험용 API | NVIDIA | 무료, 속도 제한 |
| Partner Endpoint | 추론 사업자가 호스팅하는 상용 API | OpenRouter, DeepInfra, GMI Cloud, Together AI, Baseten 등 | 사업자별 종량제 |
| Downloadable | NIM 컨테이너 또는 가중치를 내려받아 자체 배포 | 사용자 | 개발·테스트는 무료, 프로덕션은 라이선스 필요 |

한 모델이 여러 라벨을 동시에 가질 수 있습니다. 예컨대 `moonshotai/kimi-k3_1-pro`는 Free Endpoint와 Downloadable이 함께 붙어 있습니다.

**필터**

- 엔드포인트 유형: Free / Partner / Download
- Use Case: Drug Discovery, Image Generation, Speech-to-Text, Text-to-Image, OCR 등
- Inference Providers: 파트너 엔드포인트 사업자별
- Publisher: NVIDIA(57개), Black Forest Labs, Arc, IPD, Qwen 등
- NIM Container GPUs: L40S, H100, H200, A100, B200 등 자체 호스팅 시 검증된 GPU
- 정렬: 최신순, 인기순, 다운로드순, 이름순

"NIM Container GPUs" 필터는 눈여겨볼 만합니다. 보유했거나 임대할 GPU 기종을 먼저 고른 뒤, 그 위에서 검증된 모델만 추려 볼 수 있기 때문입니다.

**수록 모델의 폭 (2026-12-21 첫 페이지 기준)**

| 영역 | 예시 (게시자/슬러그) | 라벨 |
| --- | --- | --- |
| 범용 추론·에이전트 | `nvidia/nemotron-3.5-super-vl-120b-a12b`, `nvidia/nemotron-3.5-bolt-e4b`, `moonshotai/kimi-k3_1-pro`, `z-ai/glm-5-3-flash`, `minimaxai/minimax-m3.1-flash`, `stepfun-ai/step-5-preview` | Free 위주 |
| 분류·라우팅·점수화 | `nvidia/nemotron-3.5-decision-8b`, `perplexity-ai/pplx-decider-v1-3` | Free |
| RAG 부품 | `nvidia/nemotron-3_5-embed-1b`, `nvidia/nemotron-3_5-rerank-1b`, `nvidia/nemotron-3.5-parse` | Downloadable |
| 음성 | `nvidia/nemotron-transcribe` | Downloadable |
| 개인정보(PII) 추출 | `fastino/gliner2-pii` | Free |
| 이미지·3D 생성 | `black-forest-labs/flux-3-image-klein`, `microsoft/trellis.2` | Downloadable |
| 정형 데이터 예측 | `nvidia/kumo-tabular`, `nvidia/kumo-relational` | Free + Downloadable |
| 바이오 | `ipd/rfd4-proteina` (단백질·항체 설계) | Free |

위 식별자는 카드의 링크 경로에서 읽은 것입니다. API에 넣을 정확한 모델 ID는 각 모델 페이지의 코드 예시나 `/v1/models` 응답에서 확인하십시오.

범용 LLM만 모아 둔 곳이 아니라는 점이 이 카탈로그의 특징입니다. 임베딩·리랭킹·문서 파싱 같은 RAG 부품, 음성, 3D, 신약 개발, 정형 데이터 모델까지 같은 인증과 같은 배포 방식으로 묶여 있습니다.

### 2-3. 모델 상세 페이지

모델을 클릭하면 대체로 다음 구성이 나옵니다.

- **Playground**: 브라우저에서 바로 프롬프트를 넣어 보는 화면
- **Model Card**: 아키텍처, 파라미터 수, 컨텍스트 길이, 벤치마크, 라이선스, 지원 언어
- **Prototype**: 무료 엔드포인트 호출 코드 (Python, LangChain, Node, Shell 탭)
- **Deploy**: Partner Endpoints와 Self-Hosted Deployments
- **Fine-Tune**: 일부 모델에서 제공
- 최근 30일 API 호출 수, 마지막 수정 시점

예를 들어 `nvidia/nemotron-3-ultra-550b-a55b`는 총 550B(활성 55B) 파라미터의 Mamba-Transformer 하이브리드 MoE 모델로, 컨텍스트 길이 1M, 텍스트 입출력, 한국어 포함 다국어를 지원한다고 모델 카드에 적혀 있습니다.

---

## 3. 왜 이런 환경이 중요한가?

### 3-1. NVIDIA 입장에서

NVIDIA는 GPU를 파는 회사입니다. 무료 엔드포인트는 그 자체가 수익원이 아니라, 개발자가 NIM이라는 포장 단위에 익숙해지게 만드는 입구입니다. 무료로 써 본 모델을 그대로 자체 GPU에 올리려면 NIM 컨테이너가 가장 손쉽고, 프로덕션에서는 GPU당 과금되는 NVIDIA AI Enterprise 라이선스가 따라옵니다. 호출당 요금이 아니라 **GPU당 소프트웨어 구독**으로 귀결되는 구조입니다.

### 3-2. 개발자·기업 입장에서

1. **평가 비용의 제거.** 수백 GB짜리 가중치를 받아 GPU를 빌리지 않고도 최신 오픈웨이트 모델을 API 한 줄로 비교할 수 있습니다. 550B급 모델을 직접 띄워 보는 것은 작은 조직에게 불가능에 가깝습니다.
2. **인터페이스의 연속성.** 무료 엔드포인트, 파트너 엔드포인트, 자체 호스팅 NIM이 모두 OpenAI 호환 API를 씁니다. `base_url`과 키만 바꾸면 되므로 평가 단계의 코드가 버려지지 않습니다.
3. **데이터 통제로 가는 출구.** 대부분의 모델에 Downloadable 경로가 있습니다(91개 중 75개). API 전용 상용 모델과 달리, 검증이 끝나면 추론을 사내 서버나 국내 IDC로 가져올 수 있습니다.
4. **오픈웨이트 생태계의 중립 진열대.** NVIDIA 자체 모델(Nemotron)뿐 아니라 Moonshot, Z.ai, MiniMax, Qwen, Black Forest Labs, Microsoft 등 여러 게시자의 모델이 같은 조건으로 올라옵니다. 중국계 오픈웨이트 모델을 미국 법인의 인프라와 약관 아래에서 시험해 볼 수 있다는 점도 실무적으로 의미가 있습니다.
5. **LLM 바깥 영역.** 단백질 설계, 정형 데이터 예측, 3D 생성, 문서 파싱처럼 범용 API 사업자가 잘 다루지 않는 모델을 같은 방식으로 호출할 수 있습니다.

### 3-3. 한계와 긴장

- 무료 구간의 한도가 낮고 공개되지 않습니다. 에이전트형 워크로드는 금방 한도에 닿습니다.
- 무료 구간은 약관상 평가용입니다. "무료이니 서비스에 붙이자"는 선택지는 없습니다.
- 자체 호스팅으로 가면 GPU 비용에 더해 GPU당 라이선스 비용이 생깁니다. 편의성의 대가가 NVIDIA 스택에 대한 의존입니다.
- 목록의 변동이 큽니다. 모델이 추가되고 내려가며, 조회 시점에 따라 전체 수가 달라집니다.

---

## 4. 무료 등급의 실제 규칙

### 4-1. 크레딧이 아니라 속도 제한

2025년 9월 NVIDIA 직원의 포럼 답변에 따르면 build.nvidia.com은 크레딧 제도를 폐지했고, 체험 사용에는 속도 제한이 적용됩니다. 한도는 모델마다 다르고 공개되지 않으며, 본인의 최대 한도는 사이트 우측 상단에서 확인할 수 있습니다. 체험 기간 자체에는 시한이 없습니다.

커뮤니티에서 관측되는 기본값은 **분당 약 40회(40 RPM)** 입니다. 다만 이는 공식 보장 수치가 아니며, NVIDIA 측 설명으로는 모델, 사용 사례, 같은 경로의 전체 트래픽에 따라 달라집니다. 부하가 높을 때는 대기 시간도 길어집니다.

참고로 2026년에도 포럼에는 "1,000 크레딧을 5,000으로 올려 달라"는 요청 글이 계속 올라옵니다. 사용자들이 옛 표현을 답습한 것으로 보이며, 직원의 공식 설명은 크레딧 폐지입니다. 대시보드에서 보이는 값을 기준으로 삼으십시오.

### 4-2. 한도 상향은 없다

2026년 4월 포럼 모더레이터 공지의 요지는 다음과 같습니다.

- 같은 등급에서 한도를 우회하거나 상향받는 공식 방법은 없습니다.
- 포럼은 build.nvidia.com의 지원 창구가 아니며, 상향 요청 글은 스팸으로 처리될 수 있습니다.
- 40 RPM은 단순 테스트에는 충분하지만 도구 호출이 많은 코딩 에이전트에서는 거의 즉시 소진된다는 점을 팀이 알고 있고, 내부 논의가 진행 중입니다. 구체적 해결책은 아직 없습니다.

한도에 닿았을 때의 현실적 선택지는 세 가지입니다. 호출을 조절하거나(백오프, 큐, 캐시), 파트너 엔드포인트로 옮기거나, 자체 배포하는 것입니다.

### 4-3. 허용 용도와 데이터 처리

NVIDIA는 프로토타이핑, 연구, 개발, 테스트, 학습을 통틀어 "체험(trial)"으로 봅니다. 애플리케이션을 개발·테스트 단계에서 프로덕션으로 옮기면 더 이상 체험이 아니며 NVIDIA AI Enterprise 라이선스가 필요하다는 것이 직원의 설명입니다.

데이터 측면에서는 주의가 필요합니다. 체험 서비스는 "NVIDIA API Trial Terms of Service"의 적용을 받는데, 포럼에서 사용자들이 인용한 조항에 따르면 프롬프트와 출력이 NVIDIA 제품 개선에 쓰일 수 있고, 보안·남용 모니터링을 위한 로깅도 이루어집니다. 이 부분은 2차 인용이므로 약관 원문을 직접 확인하되, 실무 원칙은 단순합니다. **무료 엔드포인트에는 고객 개인정보, 미공개 소스코드, 계약서 같은 기밀을 넣지 마십시오.** 평가에는 합성 데이터나 공개 데이터를 쓰는 것이 안전합니다.

### 4-4. 내려받은 NIM의 무료 범위

NVIDIA Developer Program 회원은 내려받은 NIM을 연구·개발·테스트 목적으로 최대 16개 GPU까지 무료로 쓸 수 있습니다. 프로덕션에는 쓸 수 없습니다. NIM은 Linux에서만 공식 지원되며 Windows와 WSL은 검증되지 않았습니다.

---

## 5. Getting Started

### 5-1. 준비물

- NVIDIA 계정 (이메일 또는 소셜 로그인). 신용카드는 필요 없습니다.
- Python 3.9 이상과 `openai` 패키지, 또는 `curl`
- 자체 호스팅까지 해 보려면: Linux, NVIDIA GPU와 드라이버, Docker, NVIDIA Container Toolkit

### 5-2. 5분 절차

1. https://build.nvidia.com/models 에 접속해 로그인합니다.
2. 왼쪽 필터에서 **Free Endpoint**를 켭니다. 무료로 호출 가능한 모델만 남습니다.
3. 모델을 하나 골라 **Playground**에서 프롬프트를 넣어 봅니다. 코드 없이 응답 품질과 속도를 볼 수 있습니다.
4. 모델 페이지에서 **Get API Key**를 눌러 키를 발급합니다. 키는 `nvapi-`로 시작합니다. 발급 직후 복사해 비밀 저장소에 넣어 두십시오.
5. 같은 페이지의 Prototype 코드를 복사해 실행합니다.

```bash
export NVIDIA_API_KEY="nvapi-..."
```

### 5-3. 첫 호출: curl

```bash
curl https://integrate.api.nvidia.com/v1/chat/completions \
  -H "Authorization: Bearer $NVIDIA_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "nvidia/nemotron-3-ultra-550b-a55b",
    "messages": [{"role": "user", "content": "한국어로 자기소개를 두 문장으로 해 줘."}],
    "temperature": 0.5,
    "max_tokens": 512
  }'
```

### 5-4. 첫 호출: Python (OpenAI SDK)

```python
import os
from openai import OpenAI

client = OpenAI(
    base_url="https://integrate.api.nvidia.com/v1",
    api_key=os.environ["NVIDIA_API_KEY"],
)

resp = client.chat.completions.create(
    model="nvidia/nemotron-3-ultra-550b-a55b",
    messages=[{"role": "user", "content": "RAG와 파인튜닝의 차이를 세 줄로 설명해 줘."}],
    temperature=0.5,
    max_tokens=512,
)
print(resp.choices[0].message.content)
```

키를 코드에 직접 쓰지 말고 환경 변수로 읽으십시오. 추론(thinking) 모드를 지원하는 모델은 모델 페이지 예시에 `chat_template_kwargs` 같은 추가 파라미터가 들어 있으니, 페이지의 코드를 그대로 복사하는 편이 정확합니다.

### 5-5. 사용 가능한 모델 ID 조회

```python
for m in client.models.list().data:
    print(m.id)
```

카탈로그의 변동이 잦으므로, 문서나 블로그에 적힌 모델 ID를 믿기보다 이 목록으로 확인하는 습관이 좋습니다.

### 5-6. 스트리밍

```python
stream = client.chat.completions.create(
    model="nvidia/nemotron-3-ultra-550b-a55b",
    messages=[{"role": "user", "content": "속도 제한을 다루는 방법을 알려 줘."}],
    stream=True,
)
for chunk in stream:
    delta = chunk.choices[0].delta.content if chunk.choices else None
    if delta:
        print(delta, end="", flush=True)
```

### 5-7. 속도 제한(429) 대응

무료 등급에서 가장 먼저 만나는 오류는 HTTP 429입니다. 지수 백오프를 기본으로 넣어 두십시오.

```python
import random, time
from openai import RateLimitError

def chat_with_backoff(client, max_retries=6, **kwargs):
    for attempt in range(max_retries):
        try:
            return client.chat.completions.create(**kwargs)
        except RateLimitError:
            time.sleep(min(60, 2 ** attempt) + random.random())
    raise RuntimeError("rate limit: 재시도 횟수 초과")
```

분당 40회라면 이론상 하루 57,600회(40 x 60 x 24)까지 가능하지만, 에이전트는 한 작업에 수십 번의 도구 호출을 몰아서 보내므로 분 단위 한도에 먼저 걸립니다. 동시 실행 수를 제한하고, 같은 프롬프트의 결과는 캐시하십시오.

### 5-8. 자체 호스팅 NIM 맛보기

Downloadable 모델은 Deploy 섹션의 Self-Hosted 안내를 따릅니다. NIM LLM 문서의 quickstart 기준 흐름은 다음과 같습니다.

```bash
# NGC 레지스트리 로그인 (사용자명은 문자 그대로 $oauthtoken, 비밀번호는 API 키)
docker login nvcr.io

export NGC_API_KEY="nvapi-..."
export LOCAL_NIM_CACHE=~/.cache/nim
mkdir -p "$LOCAL_NIM_CACHE"

export NIM_LLM_IMAGE=nvcr.io/nim/meta/llama-3.1-8b-instruct:2.1.7

docker run --gpus=all \
  -e NGC_API_KEY=$NGC_API_KEY \
  -e NIM_SERVED_MODEL_NAME="meta/llama-3.1-8b-instruct" \
  -v "$LOCAL_NIM_CACHE:/opt/nim/.cache" \
  -p 8000:8000 \
  ${NIM_LLM_IMAGE}
```

준비 상태 확인과 호출:

```bash
curl -v http://localhost:8000/v1/health/ready

curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "meta/llama-3.1-8b-instruct",
       "messages": [{"role": "user", "content": "Hello"}],
       "max_tokens": 100}'
```

이미지 태그와 모델명은 모델 페이지에 표시된 값을 쓰십시오. 공개 카탈로그의 일부 NIM은 키 없이도 받을 수 있다고 문서에 적혀 있습니다. 애플리케이션 쪽에서는 `base_url`을 `http://localhost:8000/v1`로 바꾸는 것 외에 달라지는 것이 없습니다.

### 5-9. Blueprint와 Launchable

단일 호출을 넘어 완성된 워크플로를 보고 싶다면 Blueprints 메뉴로 갑니다. 다수의 Blueprint에는 Launchable이 붙어 있는데, 이는 NVIDIA Brev의 기능으로 GPU 하드웨어, 소프트웨어 환경, 코드를 하나의 링크로 묶어 원클릭 배포하는 패키지입니다. 브라우저의 JupyterLab으로 접속해 실행합니다.

주의할 점은 Launchable이 무료 엔드포인트와 달리 **실제 클라우드 GPU 인스턴스를 띄운다**는 것입니다. Brev는 사용한 만큼 과금하며, 인스턴스를 끄지 않으면 요금이 계속 나갑니다.

### 5-10. 에이전트를 돌릴 계획이라면: NemoClaw와 OpenShell

NemoClaw는 모델, 에이전트 하니스(OpenClaw, Hermes, LangChain Deep Agents 등), NVIDIA OpenShell 런타임을 묶은 오픈 블루프린트입니다. 실제로 샌드박스와 정책 통제를 담당하는 것은 OpenShell이며, 파일·프로세스·네트워크 접근을 에이전트 바깥의 런타임에서 강제하므로 에이전트가 침해되더라도 스스로 제한을 풀 수 없다는 것이 설계 취지입니다. OpenShell은 Apache 2.0 라이선스입니다. 2026년 12월 현재 얼리 프리뷰 단계이고, 주 검증 플랫폼은 Linux와 DGX Spark입니다.

---

## 6. Step by Step, 사용 방법

실무에서 이 카탈로그를 쓰는 표준 흐름은 네 단계입니다.

1. **후보 추리기.** 작업 유형(Use Case), 무료 호출 가능 여부(Free Endpoint), 나중에 가져올 수 있는지(Download Available), 보유 GPU에서 검증되었는지(NIM Container GPUs)로 필터링합니다. 모델 카드에서 라이선스와 컨텍스트 길이를 확인합니다.
2. **같은 조건으로 비교.** 자사 업무를 대표하는 프롬프트 30~100개를 정해 두고 후보 모델 3~5개에 똑같이 돌립니다. 모델 ID만 바꾸면 되므로 평가 스크립트는 하나로 충분합니다. 정확도, 지연 시간, 출력 형식 준수율, 한국어 품질을 기록합니다.
3. **조립.** 생성 모델 하나로 끝나는 경우는 드뭅니다. 문서 파싱, 임베딩, 리랭킹, 생성, PII 필터를 카탈로그 안의 부품으로 맞추거나, 해당 Blueprint를 출발점으로 삼습니다.
4. **이관.** 평가가 끝나면 5장의 방법으로 `base_url`만 바꿔 파트너 엔드포인트 또는 자체 호스팅으로 옮깁니다. 이 단계에서 비용 구조와 라이선스가 결정됩니다(7장).

모델 선택의 실용 기준

- 처음에는 작은 모델로 파이프라인을 완성하고, 품질이 병목이 되는 지점에서만 큰 모델로 바꿉니다.
- 분류·라우팅·추출처럼 좁은 작업에는 범용 대형 모델보다 전용 소형 모델(Decision, GLiNER 계열 등)이 빠르고 쌉니다.
- 프로덕션 후보는 반드시 Downloadable 또는 Partner Endpoint가 있는 모델로 한정하십시오. Free Endpoint만 있는 얼리 액세스 모델은 갈 곳이 없을 수 있습니다.

---

## 7. 중소기업·스타트업의 사용 방식

자금과 인력이 제한된 조직에게 이 플랫폼의 가치는 "결정을 늦출 수 있다"는 데 있습니다. GPU를 사거나 장기 계약을 맺기 전에 모델과 아키텍처를 먼저 확정할 수 있습니다.

### 7-1. 단계별 플레이북

| 단계 | 하는 일 | 쓰는 것 | 비용 | 주의 |
| --- | --- | --- | --- | --- |
| 0. 탐색 | 후보 모델 비교, 한국어 품질 확인 | Playground, Free Endpoint | 0원 | 합성·공개 데이터만 사용 |
| 1. PoC | 사내 데모, 투자자·고객 시연용 프로토타입 | Free Endpoint + 백오프·캐시 | 0원 | 40 RPM 안팎, 외부 고객 대상 운영은 불가 |
| 2. 파일럿 | 소수 실사용자, 실데이터 투입 | Partner Endpoint 또는 임대 GPU의 NIM | 종량제 또는 GPU 시간당 | 데이터 처리 조건을 사업자별로 확인 |
| 3. 프로덕션 | 정식 서비스 | 아래 7-2의 네 경로 중 선택 | 구조에 따라 상이 | 라이선스, SLA, 개인정보 위탁 관계 정리 |

### 7-2. 프로덕션으로 가는 네 가지 경로

**경로 A. 파트너 엔드포인트 (GPU 없이 종량제)** 모델 페이지의 Deploy에서 Partner Endpoints를 고릅니다. OpenRouter, DeepInfra, Together AI, Baseten, GMI Cloud 등이 같은 모델을 토큰당 과금으로 제공합니다. 초기 트래픽이 작고 불규칙한 스타트업에게 가장 가볍습니다. 대신 데이터는 제3의 사업자를 거치고, 가격과 가용성은 그 사업자에게 달려 있습니다.

**경로 B. 자체 호스팅 NIM + NVIDIA AI Enterprise** 데이터 통제가 필요하거나 트래픽이 안정된 경우입니다. NVIDIA 라이선스 가이드의 정가는 다음과 같습니다.

| 형태 | 정가 | EDU·Inception 가격 |
| --- | --- | --- |
| 자체 관리 구독 1년 | GPU당 4,500달러 | GPU당 1,125달러 |
| 자체 관리 구독 3년 | GPU당 13,500달러 | GPU당 3,375달러 |
| 영구 라이선스 (5년 지원) | GPU당 22,500달러 | GPU당 5,625달러 |
| 클라우드 마켓플레이스 종량제 | GPU당 시간당 1달러 + 인스턴스 비용 | 해당 없음 |

시간당 1달러 종량제와 연 4,500달러 구독의 손익분기는 연간 4,500시간, 가동률로 약 51%입니다. GPU를 상시 돌린다면 구독이, 간헐적으로 쓴다면 종량제가 유리합니다. 90일 무료 평가 라이선스가 있어 프로덕션 전환 직전의 검증 기간으로 쓸 수 있습니다.

**경로 C. 오픈웨이트 가중치를 직접 서빙** NIM 컨테이너를 쓰지 않고 Hugging Face 등에서 가중치를 받아 vLLM이나 SGLang으로 직접 서빙하는 방법입니다. 이 경우 NVIDIA AI Enterprise 구독은 필요하지 않고 모델 자체의 라이선스를 따릅니다. 다만 모델마다 라이선스 조건이 다르므로(예: Nemotron 3 Ultra는 OpenMDW-1.1) 상업적 이용 조건을 개별 확인해야 합니다. 최적화, 보안 패치, 장애 대응은 전부 자기 몫이 됩니다. 엔지니어가 있는 팀에게는 가장 저렴하고, 없는 팀에게는 가장 비쌉니다.

**경로 D. 라이선스가 포함된 서버리스** NIM FAQ에 따르면 Hugging Face의 종량제 서버리스 옵션에는 AI Enterprise 라이선스가 포함됩니다. 클라우드 마켓플레이스의 NIM 상품도 비슷한 성격입니다. 라이선스 계약을 따로 맺기 번거로운 작은 팀에게 맞습니다.

### 7-3. 어떤 경로를 고를 것인가?

| 상황 | 권장 경로 |
| --- | --- |
| 트래픽이 작고 예측 불가, 민감 데이터 없음 | A (파트너 엔드포인트) |
| 개인정보·금융·의료 데이터, 망분리 또는 국내 보관 요구 | B 또는 C를 사내·국내 IDC에 |
| ML 엔지니어 보유, 비용 최소화가 우선 | C (직접 서빙) |
| 엔지니어 부족, 지원과 API 안정성이 필요 | B (NIM + AI Enterprise) |
| 계약 절차를 최소화하고 싶음 | D (라이선스 포함 서버리스) |

### 7-4. 스타트업이 챙길 프로그램

- **NVIDIA Developer Program**: 무료 가입. 호스팅 API 체험과 내려받은 NIM의 개발·테스트 사용(최대 16 GPU).
- **NVIDIA Inception**: 스타트업 대상 무료 프로그램. 가입비, 지분 요구, 기수·마감이 없고, 매출이 없어도 되지만 법인 설립은 되어 있어야 합니다. NVIDIA 하드웨어·소프트웨어 우대 가격, 파트너 클라우드 크레딧, VC 네트워크 연결이 혜택입니다. 7-2의 표에서 보듯 AI Enterprise 가격이 정가의 4분의 1로 내려가므로, 자체 호스팅을 고려하는 스타트업은 사실상 필수로 가입할 만합니다. GPU 우대 가격은 NVIDIA 직판이 아니라 공급사 가격에서 차감되는 리베이트 방식입니다.
- **AI Enterprise 90일 평가판**: 프로덕션 조건 그대로의 사전 검증용.

### 7-5. 자주 쓰이는 활용 패턴

1. **모델 선정 벤치.** 상용 API(GPT, Claude, Gemini 등)와 오픈웨이트 후보를 같은 평가 스크립트로 비교해 "자체 호스팅으로 대체 가능한 구간"을 찾습니다. 전부 대체할 필요는 없고, 호출량이 많은 단순 작업부터 옮기면 비용 효과가 큽니다.
2. **사내 문서 RAG.** 파싱, 임베딩, 리랭킹, 생성을 카탈로그 부품으로 구성하고 RAG Blueprint를 뼈대로 삼습니다. 사내 문서는 민감하므로 무료 엔드포인트에서는 샘플 문서로만 검증하고, 실데이터는 자체 호스팅에서 처리합니다.
3. **전용 소형 모델의 조합.** PII 마스킹, 의도 분류, 라우팅, 음성 전사를 소형 모델로 처리하고 대형 모델 호출을 줄입니다.
4. **코딩 에이전트의 보조 백엔드.** OpenAI 호환 엔드포인트를 받는 코딩 에이전트에 연결해 오픈웨이트 모델을 시험합니다. 다만 무료 한도로는 실사용이 어렵다는 것이 포럼의 공통된 경험입니다.
5. **폴백 경로.** 주 사업자 장애 시를 대비해 같은 모델을 다른 엔드포인트에서 호출할 수 있도록 `base_url`과 모델 ID를 설정값으로 분리해 둡니다.

### 7-6. 하지 말아야 할 것

- 무료 엔드포인트를 고객 대상 서비스의 백엔드로 쓰는 것. 약관 위반이고, 한도와 지연이 보장되지 않습니다.
- 여러 계정으로 키를 돌려 한도를 우회하는 것.
- 무료 엔드포인트에 고객 개인정보나 영업비밀을 넣는 것.
- Free Endpoint만 있는 모델에 제품을 묶는 것.
- Launchable이나 Brev 인스턴스를 켜 둔 채 잊는 것.

---

## 8. 유사 서비스와의 비교

"여러 모델을 한곳에서 API로 써 볼 수 있는 곳"이라는 점에서 겹치는 서비스들입니다. 무료 한도는 변동이 심하므로 수치는 조회 시점의 스냅숏입니다.

| 서비스 | 성격 | 무료 범위 | 모델 범위 | 자체 호스팅 경로 | 무료 구간 데이터 처리 |
| --- | --- | --- | --- | --- | --- |
| **build.nvidia.com** | GPU 벤더의 모델 카탈로그 + 호스팅 체험 + NIM 배포 | 분당 약 40회 수준의 속도 제한, 토큰 과금 없음, 평가용 한정 | 오픈웨이트 중심 91개, LLM 외 음성·3D·바이오·정형 포함 | 있음 (NIM 컨테이너, 프로덕션은 GPU당 라이선스) | 제품 개선에 활용될 수 있음(약관 확인) |
| **OpenRouter** | 다수 사업자를 묶는 라우터·집계 서비스 | `:free` 모델 분당 20회, 하루 50회. 누적 10달러 충전 시 하루 1,000회 | 상용·오픈 모델 광범위 | 없음 (API 중계) | 실제 서빙 사업자에 따라 다름 |
| **Hugging Face** (Hub + Inference Providers) | 모델 허브 + 추론 사업자 중계 | 무료 계정의 월 크레딧은 2026년 10월 삭제된 것으로 보도. PRO는 월 2달러 크레딧 | 가장 넓음 | 있음 (가중치 직접 다운로드) | 서빙 사업자에 따라 다름 |
| **Groq** | 자체 가속기 기반 초고속 추론 | 모델별 한도. 예: 분당 30회, 하루 1,000회. 2026-12-14부로 모델당 하루 100회로 축소된다는 보도 있음 | 소수의 오픈웨이트 모델 | 없음 | 약관 확인 |
| **Cloudflare Workers AI** | 엣지 서버리스 추론 | 하루 10,000 Neurons, 초과분은 1,000 Neurons당 0.011달러 | 중소형 오픈웨이트 위주 | 없음 | 약관 확인 |
| **Google AI Studio / Gemini API** | 단일 벤더의 상용 모델 API | 프로젝트별 한도(AI Studio에서 확인) | Gemini 계열 | 없음 (Gemma는 별도 공개) | 무료 사용분은 제품 개선에 활용, 사람이 검토할 수 있음 |
| **하이퍼스케일러 모델 카탈로그** (Bedrock, Azure AI Foundry, Vertex AI) | 클라우드 종속형 관리 서비스 | 사실상 없음 (계정 크레딧 수준) | 상용 + 오픈 | 해당 클라우드 내 전용 배포 | 유료 기준 엔터프라이즈 약관 |
| **로컬 실행** (Ollama, vLLM 등) | 직접 서빙 | 소프트웨어 무료, 하드웨어는 자기 부담 | 공개 가중치 전부 | 그 자체가 자체 호스팅 | 외부 전송 없음 |

GitHub Models는 한때 가장 손쉬운 무료 진입점이었으나 2026년 7월 30일부로 완전히 종료되었습니다. 플레이그라운드, 카탈로그, 추론 API, BYOK가 모두 사라졌으므로 과거 튜토리얼을 따라가면 동작하지 않습니다.

### 8-1. 관계 정리 - 경쟁자이자 유통망

비교표의 사업자 일부는 경쟁자인 동시에 build.nvidia.com의 파트너입니다. 모델 카탈로그의 Inference Providers 필터에 OpenRouter, DeepInfra, GMI Cloud, Together AI, Baseten이 올라 있습니다. NVIDIA는 호스팅 추론으로 이들과 경쟁하지 않고, 무료 체험 이후의 유료 트래픽을 이들에게 넘깁니다. 어느 쪽으로 가든 NVIDIA GPU 위에서 돌기 때문입니다.

### 8-2. 무엇을 언제 고를 것인가?

- **오픈웨이트 모델을 평가한 뒤 사내로 가져올 계획**이면 build.nvidia.com이 가장 일관된 경로를 제공합니다. 평가와 배포가 같은 포장 단위로 이어집니다.
- **상용 모델까지 한 키로 비교**하려면 OpenRouter가 폭이 넓습니다. 다만 무료 일일 한도가 작습니다.
- **모델 가중치 자체와 데이터셋, 커뮤니티**가 필요하면 Hugging Face가 기준점입니다.
- **응답 속도가 제품의 핵심**이면 Groq 같은 전용 가속기 사업자를 봅니다.
- **이미 Cloudflare 위에 서비스가 있고 소형 모델로 충분**하면 Workers AI가 가장 간단합니다.
- **최상위 상용 모델 품질이 필요**하면 Gemini, GPT, Claude 등 벤더 직접 API가 답이고, 오픈웨이트 카탈로그는 보조 수단입니다.
- **이미 특정 클라우드와 약정**이 있으면 해당 클라우드의 모델 카탈로그가 결제·보안 심사 면에서 유리합니다. NIM도 각 클라우드 마켓플레이스에서 구할 수 있습니다.
- **데이터가 절대 밖으로 나가면 안 되면** 처음부터 로컬 실행으로 가되, 모델 선정 단계에서만 합성 데이터로 build.nvidia.com을 씁니다.

### 8-3. build.nvidia.com의 차별점 요약

| 강점 | 약점 |
| --- | --- |
| 토큰 한도 없이 속도 제한만 있는 무료 체험 | 한도가 낮고 비공개, 상향 불가 |
| 평가에서 자체 배포까지 같은 API와 같은 컨테이너 | 프로덕션은 GPU당 라이선스 비용 |
| LLM 외 영역(RAG 부품, 음성, 3D, 바이오, 정형)까지 포괄 | GPT·Claude·Gemini 같은 폐쇄형 상용 모델은 없음 |
| GPU 기종별 검증 정보 제공 | NVIDIA GPU와 Linux를 전제로 함 |
| 파트너 엔드포인트로 가는 길이 모델 페이지에 표시 | 무료 구간의 데이터가 제품 개선에 쓰일 수 있음 |

---

## 9. 자주 묻는 질문

**Q. 신용카드 없이 쓸 수 있나?** 예. 무료 호스팅 엔드포인트는 계정과 API 키만 있으면 됩니다.

**Q. "1,000 크레딧"이라는 글을 봤는데 대시보드에 없다.** 크레딧 제도는 2025년 9월 무렵 폐지되었고 속도 제한으로 대체되었습니다. 우측 상단에 표시되는 한도가 기준입니다.

**Q. 40 RPM을 늘릴 수 있나?** 같은 무료 등급 안에서는 방법이 없습니다. 파트너 엔드포인트나 자체 배포로 옮겨야 합니다.

**Q. 무료 엔드포인트로 만든 결과물을 상업적으로 써도 되나?** 체험 약관은 테스트·평가 목적을 전제로 합니다. 상업적 이용 범위는 약관 원문과 모델별 라이선스에 달려 있으므로, 수익이 걸린 용도라면 법무 검토를 거치거나 처음부터 유료 경로를 쓰는 편이 안전합니다.

**Q. NVIDIA GPU가 없어도 되나?** 평가 단계에는 필요 없습니다. 자체 호스팅 단계에서 필요해지며, 그때는 구매, 클라우드 임대, Brev, 국내 IDC 코로케이션 가운데 고르게 됩니다.

**Q. OpenAI SDK를 그대로 쓸 수 있나?** 예. `base_url`과 API 키만 바꾸면 됩니다. 호스팅 엔드포인트와 자체 호스팅 NIM 모두 같습니다.

**Q. 자체 호스팅하면 무조건 AI Enterprise 라이선스가 필요한가?** NIM 컨테이너를 프로덕션에 쓰면 필요합니다. 개발·테스트는 Developer Program으로 16 GPU까지 무료입니다. NIM 없이 오픈웨이트 가중치를 직접 서빙하면 모델 라이선스만 따릅니다.

---

## 10. 체크리스트

도입 전에 다음을 확인하십시오.

- [ ] 평가용 프롬프트 세트를 합성·공개 데이터로 만들었는가
- [ ] 후보 모델마다 Downloadable 또는 Partner Endpoint가 있는가
- [ ] 모델 라이선스가 상업적 이용을 허용하는가
- [ ] 429 대응(백오프, 동시성 제한, 캐시)을 넣었는가
- [ ] `base_url`과 모델 ID를 설정값으로 분리했는가
- [ ] 프로덕션 경로(A~D)와 예상 비용을 정했는가
- [ ] Inception 가입 요건(법인 설립)을 충족하는가
- [ ] 개인정보 처리 위탁·국외 이전 이슈를 검토했는가
- [ ] API Trial Terms of Service 원문을 읽었는가

---

## 참고 자료

- NVIDIA Build, Models: https://build.nvidia.com/models
- NVIDIA Build, Explore: https://build.nvidia.com/explore/discover
- Nemotron 3 Ultra 모델 페이지: https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b
- 포럼, 크레딧 폐지 및 trial 정의 (2025-09): https://forums.developer.nvidia.com/t/request-more-4-000-credits-option-on-build-nvidia-com/344567
- 포럼, 한도 상향 불가 공지 (2026-04): https://forums.developer.nvidia.com/t/api-rate-limit-increase-is-not-granted-by-requesting-it-here/368420
- NVIDIA NIM FAQ: https://forums.developer.nvidia.com/t/nvidia-nim-faq/300317
- 포럼, API Trial 약관 관련 질의: https://forums.developer.nvidia.com/t/api-trial/385386
- NVIDIA API Trial Terms of Service: https://assets.ngc.nvidia.com/products/api-catalog/legal/NVIDIA%20API%20Trial%20Terms%20of%20Service.pdf
- NIM LLM Quickstart: https://docs.nvidia.com/nim/large-language-models/get-started/quickstart.md
- NVIDIA AI Enterprise 가격: https://docs.nvidia.com/ai-enterprise/planning-resource/licensing-guide/latest/pricing.html
- NVIDIA AI Enterprise 시작하기: https://www.nvidia.com/en-us/data-center/products/ai-enterprise/get-started/
- NVIDIA Inception: https://www.nvidia.com/en-us/startups/
- NVIDIA Brev Launchables: https://docs.nvidia.com/brev/latest/concepts/launchables
- NemoClaw 개요: https://docs.nvidia.com/nemoclaw/latest/user-guide/openclaw/about/overview
- OpenShell 소개 블로그: https://developer.nvidia.com/blog/run-autonomous-self-evolving-agents-more-safely-with-nvidia-openshell
- OpenRouter 한도: https://openrouter.ai/docs/limits
- Hugging Face Inference Providers 가격: https://huggingface.co/docs/inference-providers/pricing
- Cloudflare Workers AI 가격: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Gemini API 추가 약관: https://ai.google.dev/terms
- Gemini API 속도 제한: https://ai.google.dev/gemini-api/docs/rate-limits
- GitHub Models 종료 공지: https://github.blog/changelog/2026-07-01-github-models-is-being-fully-retired-on-july-30-2026
