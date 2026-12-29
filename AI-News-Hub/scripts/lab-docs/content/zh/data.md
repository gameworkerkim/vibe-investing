title: 数据类型
description: API、Webhook 与 MCP 共用的对象和字段，由 OpenAPI 文件自动生成。
nav: 数据类型
---
## 阅读说明 {#reading}

- “必填”一栏为“是”的字段在响应中始终存在。没有值时为 `null`。
- 今后可能新增字段与取值。请忽略不认识的字段。
- ID 是没有含义的字符串。请直接比较，不要解析。

## 句子与依据 {#claims}

{{schemas:Claim,Fact,Evidence,Correction,Translation,Rights,Attribution,Provenance,ClaimVersion}}

## 实体 {#entities}

{{schemas:Entity,EntityName}}

## 文章与合作新闻 {#articles}

{{schemas:Article,ArticleRef,NewsDocument}}

## 变更记录 {#change-log}

{{schemas:Change,Tombstone,ChangeList}}

## 检索请求与响应 {#search}

{{schemas:SearchRequest,SearchResponse,NewsSearchRequest,NewsSearchResponse}}

## 列表 {#lists}

{{schemas:ListBase,EntityList,ClaimList,ClaimVersionList,SnapshotList,WebhookEndpointList,DeliveryList,ApiKeyList}}

## 快照 {#snapshots}

{{schemas:SnapshotManifest}}

## Webhook {#webhooks}

{{schemas:ChangeEvent,ServiceEvent,WebhookEndpointCreate,WebhookEndpointUpdate,WebhookEndpoint,WebhookEndpointWithSecret,WebhookSecretRotate,WebhookSecret,Delivery,RedeliverRequest,QueuedDeliveries}}

## 合同、用量与密钥 {#account}

{{schemas:Account,Usage,UsageCounts,UsageEvent,ApiKey,ApiKeyWithSecret,KeyRotate}}

## 错误 {#errors}

{{schemas:ErrorResponse,Error,GoneResponse}}

## 取值列表与基本类型 {#values}

{{schemas:VerificationStatus,ChangeType,ReasonCode,EntityType,Language,ContentTrust,WebhookEventType,WebhookEndpointStatus,DeliveryStatus,Scope,Tier,ErrorCode,Timestamp,HttpsUrl}}

## 现有样例的格式 {#legacy}

{{schemas:LegacyClaim,LegacyErrorResponse}}
