---
title: "Rattle, Anthropic의 검증형 시스템 프로그래밍 언어"
title_en: "Rattle — Anthropic's Verified Systems Programming Language"
subtitle: "Rust 계열 문법, AnTT 증명, x86 실행 파일까지 잇는 연구 프리뷰"
description: "Anthropic이 2026-12-17 공개한 Rattle은 Rust 계열 문법과 의존 타입, AnTT 증명, x86 Linux 형식 모델을 묶은 검증형 시스템 언어다. 공식 GitHub 화면, 레이 트레이서·Doom 공개 스크린샷, 장단점, Getting Started를 정리한다."
abstract: |
  Rattle은 LLM이 대부분의 코드를 쓰는 환경을 전제로, 사람이 구현 전체가 아니라 계약과 명세를 읽도록 설계된 연구 프리뷰다.
  저장소는 rattle 컴파일러, AnTT 증명 보조기, x86/Linux 형식 모델, Agent Skills로 구성된다. 대상은 x86-64 Linux뿐이며 공식 바이너리는 없다.
  검증된 빌드는 신뢰 기반이 올바르다는 전제에서 UB 없음과 main 계약 충족을 주장하지만, 프론트엔드와 AnTT는 아직 신뢰 대상이고 알려진 구멍이 있다.
  이 문서는 공식 README·가이드·위협 모델과 공개 GitHub 화면을 기준으로 특징, 장단점, 유사 프로젝트, 시작 경로를 정리한다. 프로덕션 도입 권고가 아니다.
summary_for_ai: |
  Korean TechDoc, 2026-12-19, Dennis Kim, group llm-agents, TechDoc/LLM-Language/Rattle.md, slug anthropic-rattle.
  Rattle by Anthropic, Apache-2.0 research preview released 2026-12-17 at github.com/anthropics/rattle. Not maintained, no external contributions, not security audited.
  Stack: Rattle (Rust-like, contracts requires/ensures), AnTT cubical proof assistant, formal x86/Linux model. Target x86-64 Linux + AVX2 only. Bootstrap 4-6 hours on 12 cores / 32 GiB. No official binaries.
  Demos: verified expr compiler, verified zlib (~1.5x libdeflate preliminary), verified ray tracer, Mathlib translation, Linux boot and Doom on the x86 model.
  Trust boundary: frontend source-to-MIR, AnTT kernel, machine model match tested not proved, rattle executable unverified. Unproved builds have no guarantees. Unofficial rattleup provides prebuilt binaries.
date: 2026-12-19
updated: 2026-12-19
author: "김호광 (Dennis Kim)"
lang: ko
tags:
  - Rattle
  - Anthropic
  - AnTT
  - 형식 검증
  - 시스템 프로그래밍
  - LLM 코딩
keywords:
  - Rattle
  - Anthropic Rattle
  - AnTT
  - 검증형 언어
  - 형식 검증
  - Rust 대안
  - x86 모델
group: llm-agents
featured: true
featured_rank: 2
og_image: "https://vibequant.cc/og/rattle-og.jpg"
og_image_alt: "Rattle 기술 문서 표지. Anthropic 검증형 시스템 언어, AnTT 증명, x86-64 Linux"
image: "https://vibequant.cc/og/rattle-og.jpg"
schema_type: TechArticle
draft: false
robots: index,follow
---

# Rattle, Anthropic의 검증형 시스템 프로그래밍 언어

![Rattle 기술 문서 표지. Anthropic 검증형 시스템 언어, AnTT 증명, x86-64 Linux](images/rattle-og.jpg)

*Anthropic이 공개한 연구 프리뷰. 코드와 증명을 함께 내고, 사람은 계약과 명세를 읽는다.*

**김호광 (Dennis Kim)** · 2026년 12월 19일 · 기술 문서

> 기준일: 2026-12-19 (KST). 공식 저장소 [`anthropics/rattle`](https://github.com/anthropics/rattle)의 README, `rattle/README.md`, `rattle/docs/GUIDE.md`, `rattle/docs/THREAT_MODEL.md`, `antt/README.md`, `x86-model/README.md`를 1차 자료로 삼았다. 저장소 본문은 공개 이틀째이고 커밋이 하나뿐이므로, 수치와 명령은 실제 사용 전에 원문으로 다시 확인하기 바란다.
>
> 화면 자료: 아래 GitHub 스크린샷은 2026-12-19에 공개 페이지를 캡처한 것이다. 레이 트레이서 장면은 공식 저장소 `rattle/examples/ray_tracer/`의 공개 이미지이고, Doom 프레임은 비공식 [`mikamika06/rattleup`](https://github.com/mikamika06/rattleup)이 모델 위에서 다시 돌려 공개한 결과다.

## 목차

1. [공개 화면](#공개-화면)
2. [한눈에 보기](#한눈에-보기)
3. [특징](#1-특징)
4. [장점](#2-장점)
5. [단점과 한계](#3-단점과-한계)
6. [유사 프로젝트](#4-유사-프로젝트)
7. [Getting Started](#5-getting-started)
8. [요약](#요약)
9. [참고 자료](#참고-자료)

---

<a id="공개-화면"></a>

## 공개 화면

공식 저장소는 연구 프리뷰라고 첫 줄에 적고, 보안 감사가 없으니 배포나 신뢰할 수 없는 코드 검증에 쓰지 말라고 경고한다. 2026-12-19 기준 스타는 약 1.69만 개다.

![anthropics/rattle GitHub 저장소 첫 화면. 연구 프리뷰 경고와 rattle, antt, skills, x86-model 폴더](images/rattle-github-repo.jpg)

*그림 1. [anthropics/rattle](https://github.com/anthropics/rattle) 저장소. Initial release 단일 커밋, Apache-2.0.*

언어를 쓰려면 가이드부터 읽는다. 크레이트는 `src/`, `specs/`, `proofs/`, `lemmas/`로 코드·명세·증명을 나눈다.

![Rattle 공식 가이드 GUIDE.md GitHub 화면. 크레이트 레이아웃 표](images/rattle-github-guide.jpg)

*그림 2. [언어 가이드](https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md). 계약과 증명은 AnTT로 쓴다.*

도입 검토 시 가장 먼저 볼 문서는 위협 모델이다. 무엇이 보장되고, 무엇을 믿어야 하며, 알려진 구멍이 무엇인지 스스로 적어 두었다.

![Rattle 위협 모델 THREAT_MODEL.md GitHub 화면. 검증된 빌드의 보장과 신뢰 기반](images/rattle-github-threat-model.jpg)

*그림 3. [위협 모델](https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md). 신뢰 기반이 올바르다는 전제가 붙는다.*

---

<a id="한눈에-보기"></a>

## 한눈에 보기

| 항목 | 내용 |
| --- | --- |
| 공개 | 2026-12-17, GitHub에 "Initial release" 단일 커밋으로 공개 |
| 성격 | Rust 계열 문법 + 의존 타입(dependent type) + 형식 검증을 결합한 시스템 언어 |
| 상태 | 연구 프리뷰(research preview). 유지보수하지 않으며 외부 기여를 받지 않음 |
| 라이선스 | Apache-2.0 (폴더별 NOTICE에 예외 가능) |
| 대상 플랫폼 | x86-64 Linux 단일 (glibc 미사용, AVX2 필요) |
| 배포 | 공식 바이너리 없음. 소스 부트스트랩만 제공 |
| 저장소 | https://github.com/anthropics/rattle |
| GitHub (2026-12-19) | 스타 약 1.69만, 포크 약 1.1천. 본문 커밋은 Initial release 1개 |

Rattle은 "LLM이 대부분의 코드를 작성하는 시대에는 사람이 코드를 전부 읽을 수 없으니, 코드가 증명과 함께 도착하고 기계가 그 증명을 검사해야 한다"는 문제의식에서 출발한다. 사람은 구현과 증명 대신 **계약(contract)과 명세**만 읽으면 되도록 만드는 것이 설계의 핵심이다.

공식 README가 내건 목표는 세 가지다.

1. **정확성**: 범용 프로그램을 x86 Linux 실행 파일의 바이트 수준까지 엔드투엔드로 검증한다.
2. **빠른 컴파일**: 디버그 빌드를 Rust보다 10배 빠르게, 증분 모드에서 편집부터 바이너리까지 100ms 미만으로.
3. **빠른 바이너리**: 완전히 검증된 셀프 호스팅 O3 백엔드로 LLVM O3와 경쟁할 수준의 코드 생성.

2번과 3번은 Anthropic이 제시한 **엔지니어링 목표**이며, 제3자가 재현한 벤치마크가 아니다.

---

<a id="1-특징"></a>

## 1. 특징

### 1.1 저장소 구성: 세 개의 프로젝트가 한 묶음

| 폴더 | 역할 |
| --- | --- |
| `rattle/` | 언어, 컴파일러(Rattle 자체로 작성), 프로그램 논리, 표준 라이브러리, 예제 |
| `antt/` | AnTT. 계약과 증명을 기술하는 의존 타입 이론 겸 증명 보조기 |
| `x86-model/` | x86 프로세서와 Linux 프로세스의 형식 모델 (Lean과 AnTT 양쪽으로 작성) |
| `skills/` | AI 에이전트에게 Rattle/AnTT 작성법을 가르치는 Agent Skills 2종 |
| `AGENTS.md`, `CLAUDE.md` | AI 코딩 에이전트용 운영 지침 |

### 1.2 Rust를 깊게 계승한 문법과 타입 시스템

- 문법, 타입 시스템, MIR(중간 표현), 표준 라이브러리 구조를 Rust에서 가져왔고, 차용 검사는 Polonius 모델을 따른다.
- **Rust 방언(dialect) 모드**를 제공한다. 파일 맨 위에 `#![dialect(Rust)]`를 쓰거나 확장자를 `.rs`로 두면 계약 없이 일반 Rust 코드처럼 작성할 수 있고, 대개 수동 증명 없이 메모리 안전성 증명을 얻는다.
- 방언 모드에서는 오버플로와 범위 밖 인덱스가 증명 대상이 아니라 패닉으로 처리된다. 이 모드가 증명하는 것은 **안전성뿐**이며, 프로그램이 패닉하거나 무한 루프에 빠지거나 틀린 답을 내는 것까지 막지는 않는다.

### 1.3 계약 기반 형식 검증

- 함수에 `requires`(사전 조건)와 `ensures`(사후 조건)를 붙이면 컴파일러가 이를 MIR 위의 **증명 의무(proof obligation)** 로 바꾼다.
- 증명은 MIR에 대해 이루어지고, 검증된 백엔드의 정리가 그 보장을 실행 파일까지 끌고 내려간다(외부 코드가 없는 프로그램에 한함).
- 호출자가 인덱스가 범위 안임을 증명하면 벡터 접근에서 런타임 경계 검사를 뺄 수 있다. 즉 "증명이 곧 최적화 허가"가 된다.
- `unsafe` 블록도 나머지와 똑같이 검증 대상이다. 외부 코드가 없는 검증된 프로그램에는 정의되지 않은 동작(UB)이 없다는 것이 공식 주장이다.
- 위협 모델 문서가 서술하는 보장: 신뢰 기반이 올바르다는 전제에서, 검증된 실행 파일은 모든 입력과 모든 스레드 스케줄에 대해 UB가 없고 `main`의 계약을 만족한다.

문법 감각을 위한 스케치

```rust
#[total]
pub fn add_small(a: u8, b: u8) -> u8
    requires { a + b < 256 }
    ensures  { result ≡ specs.sum a b }
{
    a + b
}
```

### 1.4 프로젝트 레이아웃: 코드, 명세, 증명의 분리

| 경로 | 확장자 | 내용 |
| --- | --- | --- |
| `src/` | `.rt` (방언은 `.rs`) | 구현 코드. 루트는 `src/main.rt` 또는 `src/lib.rt` |
| `specs/` | `.antt` | 계약이 참조하는 명세 |
| `proofs/` | `.antt` | 증명. 루프 불변식과 종료 척도는 `proofs/Invariants.antt` |
| `lemmas/` | `.antt` | 재사용 보조 정리 |
| `BUILD.bazel` | | 빌드 정의 |

명세는 `proofs/`에 의존할 수 없도록 강제된다. 그래서 프로그램을 신뢰할 때 증명은 읽지 않아도 되지만, **계약, 명세, 가져온 `lemmas/`는 사람이 반드시 검토**해야 한다.

### 1.5 AnTT 증명 보조기

- 발음은 "ant". **predicative Cartesian cubical type theory**(술어적 데카르트 큐비컬 타입 이론)를 구현하며, (Cubical) Agda와 cooltt에서 가장 직접적으로 영향을 받았다.
- 정교화기(elaborator)가 만든 모든 항을 다시 검사하는 **작은 커널** 구조. 빠른 커널과 느린 커널 두 개가 있고, 느린 커널은 Aeneas를 통해 검증했다고 밝힌다(증명 자체는 미공개).
- 고차 귀납 타입, 계산 내용을 가진 univalence를 지원한다. 배중률 같은 고전 공리는 프로젝트 단위로 선택(opt-in)한다.
- `rw`, `simp`, `omega` 같은 전술(tactic)이 가변 목표 상태 없이 양방향 타입 검사기처럼 동작한다.
- 선언 단위 병렬 검사와 캐싱. Lean의 Mathlib을 거의 전부 번역한 23만 개 이상의 정리를 16코어에서 약 6분에 검사한다(예비 수치).
- Rust 라이브러리로 패키징되어 호스트에 임베드할 수 있다.
- **에이전트가 작성한 코드가 대부분인 대규모 검증 프로젝트**를 전제로 설계했다. 예컨대 암묵 인자 해석기는 똑똑함보다 예측 가능성을 택해, 때로 사용자가 주석을 더 달아야 한다.

### 1.6 x86 및 Linux 형식 모델

- 디코더, 인코더, 명령어, 메모리 순서, 페이징, 인터럽트, 가상 머신과 Linux 프로세스 의미론을 Lean과 AnTT로 모델링했다. 메모리 모델은 x86-TSO(Sewell 등) 연구 계보를 따른다.
- 모델은 실행 가능하다. `x86-run`으로 실제 바이너리를 모델 위에서 돌릴 수 있고, 리셋부터 4개 프로세서의 셸까지 Linux를 부팅하는 예제와 nginx, Doom, Java, gcc, Python 예제가 들어 있다.

- 단, 모델이 실제 프로세서 및 커널과 일치한다는 것은 **증명이 아니라 테스트**로 확인한 것이다.

공개된 실행 예 가운데 가장 눈에 띄는 것은 Doom이다. 공식 예제는 모델 위에서 Chocolate Doom이 70프레임을 그리게 하고, 그 해시가 네이티브 실행과 같은지 비교한다. 아래 프레임은 비공식 사전 빌드가 같은 업스트림 커밋으로 다시 돌린 공개 결과다.

![x86 형식 모델 위에서 그린 Doom 프레임 1, 24, 47, 70](images/rattle-doom-strip.jpg)

*그림 4. 모델 위 Doom 프레임. 출처: [rattleup x86-run 공개 미디어](https://github.com/mikamika06/rattleup/blob/main/x86-run/README.md). 게임은 Freedoom 기록의 앞 2초이며, 사람이 조작한 장면이 아니다.*

![모델 위에서 그린 Doom 70번째 프레임](images/rattle-doom-frame.jpg)

*그림 5. 같은 실행의 마지막 프레임. 공식 예제 설명은 [doom README](https://github.com/anthropics/rattle/blob/main/x86-model/x86-examples/doom/README.md)에 있다.*

### 1.7 셀프 호스팅 컴파일러와 데모

- 컴파일러는 Rattle로 작성되었고 AnTT로부터 직접 부트스트랩된다.

- 저장소에 포함된 데모: 검증된 표현식 컴파일러(`rattle/examples/exprc`), 검증된 zlib(자체 예비 벤치마크에서 전체 파일 압축 해제가 libdeflate의 약 1.5배 속도), 검증된 레이 트레이서(예비), AnTT 라이브러리로 옮긴 Mathlib.

레이 트레이서는 공식 저장소가 장면 이미지를 직접 올려 둔 데모다. 명세는 실수 위의 렌더링 방정식이고, 빠른 구현은 SIMD·BVH·스레드를 쓴다. 아래는 공식 README의 `fast` 렌더러 결과다.

![공식 저장소의 검증된 레이 트레이서 README. room 장면이 바로 아래에 붙어 있다](images/rattle-github-raytracer.jpg)

*그림 6. [검증된 레이 트레이서 README](https://github.com/anthropics/rattle/blob/main/rattle/examples/ray_tracer/README.md).*

![Rattle fast 렌더러가 그린 room 장면](images/rattle-ray-room.jpg)

*그림 7. `room` 장면. 공식 예제 `room-fast.jpg`.*

| stairs (27 shapes) | town (6,251 shapes) |
| --- | --- |
| ![stairs 장면](images/rattle-ray-stairs.jpg) | ![town 장면](images/rattle-ray-town.jpg) |

| desk (520만 shapes) | hall (1,140만 shapes) |
| --- | --- |
| ![desk 장면](images/rattle-ray-desk.jpg) | ![hall 장면](images/rattle-ray-hall.jpg) |

![Rattle fast와 Embree 렌더 시간 비교 그래프](images/rattle-ray-embree.jpg)

*그림 8. 공식 README의 Embree 대비 예비 측정. 저장소 설명대로 이전 컴파일러로 잰 값이며, 이 벤치마크 자체는 저장소에 들어 있지 않다.*

### 1.8 AI 우선 설계

- 저장소 루트에 에이전트용 지침과 스킬이 들어 있고, 공식 "Getting started"에도 "AI 모델과 함께 쓰려면 `skills/`의 두 스킬을 주라"는 경로가 따로 있다.
- 설계 의도는 모델 지능이 올라갈수록 더 복잡한 구현의 증명을 기계화할 수 있게 하는 것이다.

- 프론트엔드와 백엔드 감사에도 AI 에이전트를 투입했다고 밝힌다.

![anthropics/rattle skills 폴더. antt와 rattle 두 Agent Skill](images/rattle-github-skills.jpg)

*그림 9. [skills/](https://github.com/anthropics/rattle/tree/main/skills). 공식 Getting Started가 AI와 함께 쓰려면 이 두 스킬을 주라고 안내한다.*

---

<a id="2-장점"></a>

## 2. 장점

- **테스트가 아닌 증명**: 표본 입력이 아니라 모든 입력과 스레드 스케줄에 대한 보장을 준다. AI가 생성한 코드의 정확성을 사람이 구현을 읽지 않고 담보하는 수단이다.
- **검토 대상의 축소**: 사람은 구현과 증명 대신 계약과 명세만 읽으면 된다. 리뷰 병목을 "코드 전체"에서 "명세"로 옮긴다.
- **`unsafe`까지 포함한 메모리 안전성**: Rust가 프로그래머를 믿고 넘어가는 지점에서 증명을 요구한다.
- **엔드투엔드 체인**: 소스나 IR에서 멈추지 않고 검증된 백엔드와 기계 모델을 거쳐 실행 파일 바이트까지 보장을 잇는다. CompCert식 보장을 Rust 계열 언어에 내장한 셈이다.
- **증명이 성능으로 이어짐**: 경계 검사 제거처럼, 증명된 사실을 최적화에 직접 쓴다.
- **점진적 도입 경로**: 계약 없는 Rust 방언에서 시작해 필요한 함수부터 계약을 붙여 갈 수 있다.
- **상대적으로 작은 신뢰 기반 지향**: 차용 검사기와 증명 생성기는 신뢰 대상이 아니다. 그 출력을 AnTT가 다시 검사하기 때문이다.
- **에이전트 루프에 맞춘 속도 목표**: 편집, 컴파일, 검사 반복의 대기 시간을 줄이는 방향으로 설계되었다.
- **이례적으로 솔직한 위협 모델**: 무엇이 검증되었고 무엇을 믿어야 하는지, 알려진 구멍이 무엇인지 문서로 공개한다.

---

<a id="3-단점과-한계"></a>

## 3. 단점과 한계

### 3.1 프로젝트 상태

- 공식 문서가 연구 프리뷰, 유지보수 없음, 외부 기여 미수용, 보안 감사 없음을 명시한다. 프로덕션 사용과 신뢰할 수 없는 코드의 검증에 쓰지 말라고 경고한다.
- AnTT와 Rattle 모두에 **알려진 구멍(known holes)** 이 있다고 스스로 밝힌다. 예: 오래된 캐시 파일 때문에 AnTT가 거짓 명제를 받아들인 사례가 있었다.

- 감사에서 프론트엔드, 외부 코드 지원, 계약에서 수십 개의 버그가 나왔고 일부는 미해결이며 목록도 공개되지 않았다.

![위협 모델이 적은 알려진 구멍과 프론트엔드 버그 안내](images/rattle-github-threat-model.jpg)

*그림 10. 위협 모델은 프로덕션 사용을 권하지 않고, 오래된 캐시·잘못된 계약·프론트엔드 오컴파일을 알려진 구멍으로 적는다.*

### 3.2 플랫폼과 빌드 비용

- x86-64 Linux만 지원한다. ARM, macOS, Windows는 대상이 아니다. 런타임 가정은 x86-64-v3와 Linux 6.18 동작이다.
- 부트스트랩에 12코어, 32GiB 메모리 기준 4~6시간이 걸린다. 전체 테스트에는 32GiB 메모리와 100GB 디스크가 필요하다.
- 공식 릴리스 바이너리가 없다.

### 3.3 "검증됨"과 "신뢰함"의 경계

검증되지 않고 **신뢰해야 하는** 구성 요소가 적지 않다.

| 구성 요소 | 상태 |
| --- | --- |
| AnTT (커널, 정교화기, 캐시) | 미검증. 커널은 새로 작성되었고 한 줄씩 읽은 사람이 없다고 명시 |
| 프론트엔드 (소스 → MIR) | 신뢰 기반. 일부 프로그램을 조용히 잘못 컴파일하며, 그래도 검증은 통과할 수 있음 (증명은 생성된 MIR을 기술하기 때문) |
| MIR 의미론, 프로그램 논리, 표준 라이브러리 계약 | 정의 자체를 신뢰 |
| x86/Linux 모델 | 실제와의 일치는 테스트로만 확인 |
| `rattle` 실행 파일 | 백엔드 소스는 검증되었으나 바이너리는 미검증. AnTT와 musl을 정적 링크 |
| 빌드 (Bazel, 캐시) | 신뢰 기반. 악의적 빌드 파일이나 위조 캐시를 방어하지 않음 |

### 3.4 보장의 범위 밖

- 검증된 프로그램도 스택, 힙, 스레드 고갈로 중단될 수 있다. 백엔드 정리는 어느 호출에서든 스택 오버플로를 허용하므로, 오버플로하는 프로그램은 형식상 어떤 계약도 만족한다.
- 실행 시간, 메모리 사용량, 사이드 채널에 대해서는 아무 주장도 하지 않는다.
- IO 계약은 시스템 콜을 기술할 뿐, 디스크에 실제로 무엇이 남는지를 보장하지 않는다.
- 증명 없이 빌드한 프로그램(`--unproved`)은 아무 보장이 없고, safe 코드조차 메모리를 오염시킬 수 있다.
- 외부(FFI) 함수의 계약은 공리로 취급된다. 거짓 공리 하나가 메모리 안전성을 포함한 모든 보장을 무효화한다.
- **명세 문제는 그대로 남는다**: 증명은 구현이 계약에 맞는다는 것만 보장한다. 계약이 의도보다 약하게 쓰였거나 틀렸다면, 수학적으로 옳은 구현이 사업적으로 틀린 결과를 낸다.

### 3.5 언어와 생태계의 미완성

- `static mut`, `union`, `repr(packed)`, `asm!`, `core::arch`, 절차적 매크로, 빌드 스크립트를 지원하지 않는다.
- 표준 라이브러리가 부분적이다. `os::linux`에 `mmap`과 `io_uring`이 없고, 대부분의 라이브러리 함수에 기능 계약이 없다.
- 패키지 관리자와 레지스트리가 없다. Bazel 기반 모노레포 구성을 전제한다.
- 일부 safe 코드는 증명 자동 생성이 불완전하고, 아주 큰 함수나 크레이트는 AnTT의 단계 한도를 넘을 수 있다.
- 실행 파일에 줄 번호와 unwind 디버그 테이블이 없다. 패닉은 unwind 없이 `SIGILL`로 중단된다.

### 3.6 학습 곡선과 성능 수치

- 의존 타입, 큐비컬 타입 이론, 분리 논리 계열의 프로그램 논리, 전술 증명에 익숙해야 한다. "Rust보다 쉬운 언어"가 아니라 "Rust + 증명 보조기"다.
- 10배 빠른 디버그 빌드, 100ms 증분 컴파일, zlib 1.5배 같은 수치는 모두 Anthropic이 제시한 목표이거나 예비 자체 측정이다.

---

<a id="4-유사-프로젝트"></a>

## 4. 유사 프로젝트

### 4.1 공식 문서가 밝힌 계보

`rattle/RELATED_WORK.md`, `antt/README.md`, 루트 README에 직접 언급된 것들이다.

| 프로젝트 | Rattle이 가져온 것 |
| --- | --- |
| **Rust / rustc / Polonius / rust-analyzer** | 문법, 타입 시스템, MIR, 표준 라이브러리, 차용 검사 모델, 컴파일러 내부 구조 |
| **RustBelt, RefinedRust, RustHornBelt, Iris, Nola** | 수명 논리, 소유권과 공유의 의미론, 자원 대수, 불변식, 고스트 상태 |
| **MiniRust, Miri** | 추상 바이트와 포인터 출처(provenance) 모델, UB 탐지 인터프리터 방식 |
| **CompCert, Concurrent CompCert** | 백엔드 증명에 쓰는 시뮬레이션과 메모리 관계 |
| **Verus, Creusot** | 표준 라이브러리 자료구조 검증의 일부 아이디어 |
| **Lean / Mathlib** | AnTT 라이브러리의 구성 방식과 번역 대상. x86 모델의 Lean 버전 |
| **(Cubical) Agda, cooltt, redtt, cctt, smalltt** | AnTT 타입 이론과 구현의 계보 |
| **Zig, Swift, LLVM** | 데이터 지향 컴파일러 설계, 제네릭 특수화, 최적화 패스 |
| **x86-TSO (Sewell 등)** | x86 메모리 모델 |

### 4.2 같은 문제를 푸는 프로젝트와의 비교

아래는 공식 문서의 분류가 아니라 독자의 이해를 돕기 위한 필자의 정리다.

| 프로젝트 | 접근 | Rattle과의 차이 |
| --- | --- | --- |
| **Verus** | Rust 코드에 명세를 붙이고 SMT 솔버로 자동 검증 | 기존 Rust 툴체인 위에서 동작. 소스 수준 검증이며 컴파일러와 기계어는 신뢰 대상 |
| **Creusot / Prusti / Kani** | Rust용 연역 검증기와 모델 체커 | 위와 같음. 자동화는 강하나 엔드투엔드 체인은 없음 |
| **Aeneas** | Rust를 Lean 등 증명 보조기의 순수 함수로 번역 | 언어가 아니라 번역 도구. AnTT의 느린 커널 검증에 쓰였다고 언급됨 |
| **Dafny** | 계약(`requires`/`ensures`) 내장 언어 + SMT 자동 증명 | 계약 문법은 유사. GC 기반 고수준 언어이며 저수준 시스템 코드와 기계어 보장이 목표가 아님 |
| **F* (Low*, HACL*)** | 의존 타입 + SMT + 전술. 검증된 C 코드 추출 | 의존 타입과 소스 내 명세라는 점이 가장 가까움. 추출 이후의 C 컴파일러를 신뢰 |
| **CompCert** | Rocq(구 Coq)로 검증된 C 컴파일러 | 컴파일러 정확성은 증명하나 프로그램 검증 언어는 아님. Rattle은 이 둘을 한 언어에 묶으려 함 |
| **CakeML** | 기계어까지 검증되고 스스로 부트스트랩하는 ML 컴파일러 | 엔드투엔드 검증과 셀프 호스팅이라는 야심이 가장 닮음. 대상은 ML 계열 함수형 언어 |
| **seL4** | 바이너리 수준까지 검증된 마이크로커널 | 단일 시스템의 검증 성과. 범용 언어와 툴체인은 아님 |
| **Lean 4** | 범용 프로그래밍도 가능한 증명 보조기 | 증명 쪽은 성숙. 시스템 프로그래밍과 기계어 보장은 범위 밖 |

Rattle의 차별점은 세 가지로 요약된다. 첫째, 검증기가 아니라 **언어와 컴파일러 자체**를 새로 만들었다. 둘째, 보장을 **x86 실행 파일 바이트**까지 내린다. 셋째, 증명 작성 주체를 사람이 아니라 **AI 에이전트**로 가정한다.

### 4.3 공개 직후 등장한 커뮤니티 프로젝트 (모두 비공식)

| 프로젝트 | 내용 |
| --- | --- |
| **awesome-rattle** | 자료, 논문, 도구, 커뮤니티 프로젝트를 모은 큐레이션 목록 |
| **rattleup** | 한 번의 부트스트랩 결과를 패키징한 사전 빌드 바이너리와 설치 스크립트 |
| **hiss** | Cargo와 비슷한 빌드 도구 |
| **rattle-wasm** | 미검증 WebAssembly 백엔드 |
| **rattle-playground** | 브라우저 플레이그라운드 (개발 중, 공개 인스턴스 없음) |
| **Rattle by example, Learn Rattle** | 예제 중심 튜토리얼 |
| **Dopant** | Rattle 공개를 계기로 소개된 개인 프로젝트. 형식 증명 대신 제로 의존성, Windows/Linux 양쪽 네이티브 출력, 셀프 부트스트랩을 택한 "가벼운 AI 협업 언어" 노선 |

### 4.4 이름이 같은 다른 소프트웨어

- **Rattle (Haskell 빌드 시스템)**: 실행된 명령을 추적해 의존성을 자동으로 알아내는 빌드 시스템. Shake 계열 연구에서 나왔다.
- **Rattle (R)**: R Analytic Tool To Learn Easily. R용 데이터 마이닝 GUI.

둘 다 Anthropic의 Rattle과 무관하다. 검색할 때는 "anthropics/rattle" 또는 "Rattle AnTT"로 좁히는 편이 좋다.

---

<a id="5-getting-started"></a>

## 5. Getting Started

### 5.1 요구 사항

| 용도 | 요구 사항 |
| --- | --- |
| 컴파일러 **사용** | x86-64 Linux + AVX2, 메모리 16GiB, 디스크 약 10GB, 네트워크, gcc, Bazelisk(`bazel`이라는 이름으로 설치) |
| 컴파일러 **부트스트랩** | 위에 더해 메모리 32GiB, rustup, Bash 4.4 이상, GNU coreutils 8.31 이상, 같은 저장소의 `x86-model` |
| 전체 테스트 | 메모리 32GiB, 디스크 100GB (12코어에서 약 90분 + 45분) |
| AnTT만 빌드 | rustup(저장소에 고정된 Rust nightly를 자동 설치), C 컴파일러, 약 15분, 메모리 9GiB |

### 5.2 경로 A: 공식 소스 부트스트랩

```bash
git clone https://github.com/anthropics/rattle
cd rattle/rattle
(cd ../antt && rustup target add x86_64-unknown-linux-musl)
./bootstrap.sh          # 12코어 / 32GiB 기준 4~6시간
```

- 결과물은 `build/rattle`.
- 정상 실행 중에도 한 시간가량 아무 출력이 없을 수 있다. "일부 함수가 컴파일되지 않았다"는 메시지는 무해하다.
- 이미 컴파일러가 있으면 `./bootstrap.sh build/rattle`로 다시 빌드할 수 있다(약 45분).

### 5.3 첫 프로그램

`rattle/` 폴더에서 실행한다.

```bash
# 입력을 출력으로 복사하는 프로그램을 증명하고 실행
echo hello | bazel run //tests/programs/cat

# 크레이트의 #[test] 함수 실행
bazel test //tests/runner/stack:stack_test
```

첫 빌드는 프로그램 논리와 표준 라이브러리를 검사하므로 12코어에서 약 5분이 걸린다.

![공식 가이드의 크레이트 레이아웃과 Bazel 규칙](images/rattle-github-guide.jpg)

*그림 11. 새 프로젝트는 가이드의 `BUILD.bazel` 예시에서 시작한다.*

### 5.4 내 프로젝트 만들기

최소 `BUILD.bazel`:

```python
load("@rattle//bazel:rules.bzl", "rattle_binary")

rattle_binary(
    name = "program",
    deps = ["@rattle//library/std"],
)
```

코드는 `src/main.rt`에 둔다. 자주 쓰는 옵션과 명령은 다음과 같다.

| 명령 / 옵션 | 용도 |
| --- | --- |
| `bazel run //PACKAGE:NAME.dev` | 증분 검사. 바뀐 부분만 다시 검사 |
| `bazel run //PACKAGE:NAME.dev -- --only PREFIX` | 특정 함수로 검사 범위를 좁힘 |
| `rattle build --unproved` | 증명을 건너뛰는 빌드. Bazel 없이 동작하며 `--incremental`, `--watch` 지원. **보장 없음** |
| `o3 = True` | 최적화 실행 파일 |
| `proved = False` | 증명 생략. 검증된 크레이트는 이런 크레이트에 의존할 수 없음 |
| `axioms = [...]` | 배중률 등 공리를 크레이트 단위로 선택 |

일반 빌드는 크레이트 전체를 검증하며, 증명이 하나라도 통과하지 못하면 실패한다. 증명에서 아직 채우지 못한 부분은 `?`로 표시해 두고 진행할 수 있다.

권장 학습 순서:

1. `#![dialect(Rust)]` 방언으로 평범한 Rust 코드를 옮겨 메모리 안전성 증명이 자동으로 붙는지 본다.
2. 작은 함수 하나에 `ensures`를 붙이고 `specs/`에 명세를 쓴다.
3. 자동 전술로 풀리지 않는 목표를 `proofs/`에서 직접 채운다.
4. `rattle/examples/exprc`(검증된 표현식 컴파일러)를 읽는다.

### 5.5 AnTT만 먼저 써 보기

증명 보조기만 빌드하는 것이 가장 싼 진입로다.

```bash
cd rattle/antt
cargo build --release -p antt -p antt-core
```

입문 문서는 `antt/docs/primer.md`. 편집기 문법 파일(`antt/editors`)과 언어 서버(`antt lsp`)가 함께 들어 있다.

### 5.6 x86 모델 돌려 보기

```bash
# Lean(elan) 필요
export ANTT_HOME=/path/to/rattle/antt
cd rattle/x86-model
./env.sh ./build_all.sh                 # Lean 부분만이면 lake build

x86-examples/linux/run.sh shell         # 모델 위에서 Linux 부팅 후 셸 (약 5분)
```

주의: `x86-run`은 보안 샌드박스가 아니다. 호스트에서 실제 시스템 콜을 수행하므로, 신뢰할 수 없는 프로그램은 가상 머신 안에서 돌려야 한다.

### 5.7 AI 에이전트와 함께 쓰기

- 저장소의 `skills/` 폴더에 있는 두 스킬을 에이전트에 제공한다. 공식 문서가 권하는 방식이다.
- 저장소 루트의 `CLAUDE.md`, `AGENTS.md`가 에이전트 작업 규칙을 담고 있다.
- 사람의 역할은 계약과 명세 검토에 집중하고, 구현과 증명은 에이전트에게 맡기는 분업이 설계 의도다.

### 5.8 경로 B: 비공식 사전 빌드 (rattleup)


4~6시간 부트스트랩이 부담스러울 때의 우회로다. Anthropic과 무관한 개인 프로젝트이며, 업스트림 최초 커밋을 수정 없이 한 번 부트스트랩한 결과를 배포한다.

![비공식 rattleup GitHub 저장소. 사전 빌드 바이너리와 설치 스크립트](images/rattle-github-rattleup.jpg)

*그림 12. [mikamika06/rattleup](https://github.com/mikamika06/rattleup). 비공식이며 Anthropic과 무관하다. 2026-12-19 기준 스타 0.*

```bash
curl -fsSL https://raw.githubusercontent.com/mikamika06/rattleup/main/install.sh | sh
export PATH="$HOME/.rattle/bin:$PATH"

rattle-run ~/.rattle/examples/hello.rt              # 증명 검사 없이 실행
rattle-run --proved ~/.rattle/examples/width; echo $?   # 증명 검사 포함 (업스트림 테스트 기준 종료 코드 6)
```

사용 전 반드시 알아야 할 점:

- 바이너리는 검증되지 않았다. 배포자의 빌드 머신과 스크립트를 그대로 믿는 것이다.
- 설치 스크립트의 SHA-256은 손상된 다운로드를 잡아낼 뿐, 바꿔치기된 파일은 잡지 못한다.
- 표준 라이브러리 증명은 재검사 없이 그대로 가져다 쓴다.
- `--proved`는 표준 라이브러리에만 의존하는 단일 크레이트까지만 다룬다.
- README에 적힌 Docker 이미지는 아직 빌드, 배포되지 않았다.
- 인터넷에서 받은 스크립트를 셸에 바로 넘기는 방식이므로, 내용을 먼저 읽고 **격리된 VM이나 일회용 머신**에서 실행하기를 권한다.

### 5.9 학습 자료

| 자료 | 위치 | 비고 |
| --- | --- | --- |
| 언어 가이드 | `rattle/docs/GUIDE.md` | 공식. 계약, 증명, Bazel 규칙, 제약 사항 |
| 위협 모델 | `rattle/docs/THREAT_MODEL.md`, `THREAT_MODEL_DETAILS.md` | 공식. 도입 검토 시 가장 먼저 읽을 문서 |
| AnTT 입문 | `antt/docs/primer.md` | 공식 |
| 관련 연구 | `rattle/RELATED_WORK.md`, `antt/docs/sources.md` | 공식 |
| x86 모델 주장과 범위 | `x86-model/x86/docs/CLAIM.md`, `COVERAGE.md` | 공식 |
| awesome-rattle | https://github.com/mikamika06/awesome-rattle | 비공식 큐레이션 목록 |
| Rattle by example | https://mikamika06.github.io/rattle-by-example/ | 비공식 |
| Learn Rattle | https://euansmith2.github.io/learn-rattle/ | 비공식 |

### 5.10 현실적인 조언

- **목적을 먼저 정한다.** 제품 개발 도구가 아니라 연구와 학습 대상이다. 업스트림이 유지보수되지 않으므로, 발견한 버그가 고쳐지리라 기대할 수 없다.
- **싼 것부터 한다.** AnTT 빌드(약 15분) → rattleup으로 예제 실행(격리 환경) → 필요해지면 정식 부트스트랩 순서가 시간 대비 효율이 좋다.
- **캐시를 의심한다.** 라이브러리를 수정했다면 이전 산출물과 각 단계의 `.cache` 폴더를 지우고 전부 다시 빌드한다. 검증 도중 파일을 저장하지 않는다.
- **계약을 코드처럼 리뷰한다.** 증명이 통과했다는 사실은 계약이 옳다는 뜻이 아니다. 패턴 안의 대문자 이름이 상수가 아니라 새 변수로 묶이는 식의 함정이 문서에 예시로 나와 있다.
- **신뢰할 수 없는 코드를 "검증"하는 용도로 쓰지 않는다.** 악의적 소스, 의존성, 빌드 파일은 위협 모델의 방어 범위 밖이다.

---

<a id="요약"></a>

## 요약

Rattle은 "Rust 계열 시스템 언어 + 큐비컬 타입 이론 기반 증명 보조기 + x86/Linux 기계 모델"을 한 저장소에 묶어, AI가 쓴 코드를 실행 파일 바이트 수준까지 증명으로 담보하려는 시도다. 설계의 일관성과 데모의 규모는 인상적이지만, 프론트엔드와 AnTT가 아직 신뢰 기반에 남아 있고, 알려진 구멍이 있으며, 플랫폼과 생태계가 극히 제한적이다. 형식 검증 연구자나 "에이전트가 코드와 증명을 함께 쓰는 개발 방식"을 탐구하려는 개발자에게는 지금 뜯어볼 가치가 충분하고, 프로덕션 도구로 기대하기에는 공식 문서 스스로가 선을 긋고 있다.

---

<a id="참고-자료"></a>

## 참고 자료

**공식**

- 저장소: https://github.com/anthropics/rattle
- Rattle README: https://github.com/anthropics/rattle/blob/main/rattle/README.md
- 언어 가이드: https://github.com/anthropics/rattle/blob/main/rattle/docs/GUIDE.md
- 위협 모델: https://github.com/anthropics/rattle/blob/main/rattle/docs/THREAT_MODEL.md
- 관련 연구: https://github.com/anthropics/rattle/blob/main/rattle/RELATED_WORK.md
- AnTT README: https://github.com/anthropics/rattle/blob/main/antt/README.md
- x86 모델 README: https://github.com/anthropics/rattle/blob/main/x86-model/README.md
- 레이 트레이서 장면: https://github.com/anthropics/rattle/tree/main/rattle/examples/ray_tracer
- Doom 예제: https://github.com/anthropics/rattle/blob/main/x86-model/x86-examples/doom/README.md

**비공식 / 2차 자료**

- awesome-rattle: https://github.com/mikamika06/awesome-rattle
- rattleup: https://github.com/mikamika06/rattleup
- rattleup x86-run 공개 미디어(Doom 프레임): https://github.com/mikamika06/rattleup/blob/main/x86-run/README.md
- Hacker News 토론: https://news.ycombinator.com/item?id=50953345
- r/rust 토론: https://www.reddit.com/r/rust/comments/1yo3172/anthropics_rattle_language/
- Dopant 소개 글 (V2EX): https://www.v2ex.com/t/1265881
