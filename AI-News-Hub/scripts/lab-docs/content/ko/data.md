title: 데이터 형식
description: API, 웹훅, MCP가 함께 쓰는 객체와 필드입니다. OpenAPI 파일에서 자동으로 만들었습니다.
nav: 데이터 형식
---
## 읽는 방법 {#reading}

- 표의 “필수”가 “예”인 필드는 응답에 항상 있습니다. 값이 없을 때는 `null`입니다.
- 새 필드와 새 값이 추가될 수 있습니다. 모르는 필드는 무시하십시오.
- ID는 뜻이 없는 문자열입니다. 해석하지 말고 그대로 비교하십시오.

## 문장과 근거 {#claims}

{{schemas:Claim,Fact,Evidence,Correction,Translation,Rights,Attribution,Provenance,ClaimVersion}}

## 엔터티 {#entities}

{{schemas:Entity,EntityName}}

## 기사와 제휴 뉴스 {#articles}

{{schemas:Article,ArticleRef,NewsDocument}}

## 변경 기록 {#change-log}

{{schemas:Change,Tombstone,ChangeList}}

## 검색 요청과 응답 {#search}

{{schemas:SearchRequest,SearchResponse,NewsSearchRequest,NewsSearchResponse}}

## 목록 {#lists}

{{schemas:ListBase,EntityList,ClaimList,ClaimVersionList,SnapshotList,WebhookEndpointList,DeliveryList,ApiKeyList}}

## 스냅샷 {#snapshots}

{{schemas:SnapshotManifest}}

## 웹훅 {#webhooks}

{{schemas:ChangeEvent,ServiceEvent,WebhookEndpointCreate,WebhookEndpointUpdate,WebhookEndpoint,WebhookEndpointWithSecret,WebhookSecretRotate,WebhookSecret,Delivery,RedeliverRequest,QueuedDeliveries}}

## 계약, 사용량, 키 {#account}

{{schemas:Account,Usage,UsageCounts,UsageEvent,ApiKey,ApiKeyWithSecret,KeyRotate}}

## 오류 {#errors}

{{schemas:ErrorResponse,Error,GoneResponse}}

## 값 목록과 기본 형식 {#values}

{{schemas:VerificationStatus,ChangeType,ReasonCode,EntityType,Language,ContentTrust,WebhookEventType,WebhookEndpointStatus,DeliveryStatus,Scope,Tier,ErrorCode,Timestamp,HttpsUrl}}

## 지금 있는 샘플의 형식 {#legacy}

{{schemas:LegacyClaim,LegacyErrorResponse}}
