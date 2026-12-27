# Alice 오케스트레이터

`Alice AI Agent` Slack 앱으로 온 말과 명령을 받아 예약, 배치, 알람, 통합 한도를 처리한다. 모델을 직접 부르지 않고 봇 4개의 내부 API로 일을 맡긴다. 그래서 모든 호출이 각 봇의 한도 안에서만 일어난다.

기본은 **모의 모드**다. 적용 순서와 명령은 [doc/05](../doc/05-운영-가이드.md), 완료 판정은 [doc/12](../doc/12-기능-목록.md)에 있다.

| 파일 | 내용 |
|---|---|
| `src/app.ts` | 전체 연결. 1초마다 한 번씩 순서대로 처리 |
| `src/commands.ts` | Slack 명령 |
| `src/nl.ts` | 자연어 해석, 관리자 모델 전환. 모델은 제안만 하고 실행은 코드가 한다 |
| `src/schedules.ts`, `src/time.ts` | 예약과 한국 시각 계산 |
| `src/tasks.ts` | 배치, 착수 선언 확인, 봇마다 한 건씩 실행 |
| `src/limits.ts` | 통합 한도 분배, 10달러 알람 |
| `src/outbox.ts` | Slack으로 나가는 모든 메시지 |
| `src/bots.ts` | 봇 내부 API 클라이언트와 모의 봇 |
| `src/server.ts`, `public/` | 대시보드 (127.0.0.1:8816) |

Slack 수신·암호화 저장·DB 도구는 `../bot/src`의 것을 그대로 쓴다. 두 폴더를 함께 배포해야 하므로 이미지 빌드 기준 폴더가 `Alice-AI-Agent/`다.

테스트(Node 24 이상, 의존성 없음):

```bash
node --experimental-strip-types --test tests/*.test.ts
```

호스트에 Node가 없으면 `Alice-AI-Agent/`에서:

```bash
docker run --rm --network none -v "$PWD":/app:ro -w /app/orchestrator --tmpfs /tmp node:24-bookworm-slim node --experimental-strip-types --test tests/*.test.ts
```
