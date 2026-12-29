title: Data types
description: Objects and fields shared by the API, webhooks and MCP. Generated from the OpenAPI file.
nav: Data types
---
## How to read this page {#reading}

- A field marked “Yes” under “Required” is always present in a response. Without a value it is `null`.
- New fields and new values can be added. Ignore fields that you do not know.
- IDs are strings without a meaning. Compare them exactly and do not parse them.

## Claims and evidence {#claims}

{{schemas:Claim,Fact,Evidence,Correction,Translation,Rights,Attribution,Provenance,ClaimVersion}}

## Entities {#entities}

{{schemas:Entity,EntityName}}

## Articles and partner news {#articles}

{{schemas:Article,ArticleRef,NewsDocument}}

## Change log {#change-log}

{{schemas:Change,Tombstone,ChangeList}}

## Search requests and responses {#search}

{{schemas:SearchRequest,SearchResponse,NewsSearchRequest,NewsSearchResponse}}

## Lists {#lists}

{{schemas:ListBase,EntityList,ClaimList,ClaimVersionList,SnapshotList,WebhookEndpointList,DeliveryList,ApiKeyList}}

## Snapshots {#snapshots}

{{schemas:SnapshotManifest}}

## Webhooks {#webhooks}

{{schemas:ChangeEvent,ServiceEvent,WebhookEndpointCreate,WebhookEndpointUpdate,WebhookEndpoint,WebhookEndpointWithSecret,WebhookSecretRotate,WebhookSecret,Delivery,RedeliverRequest,QueuedDeliveries}}

## Account, usage and keys {#account}

{{schemas:Account,Usage,UsageCounts,UsageEvent,ApiKey,ApiKeyWithSecret,KeyRotate}}

## Errors {#errors}

{{schemas:ErrorResponse,Error,GoneResponse}}

## Value lists and basic types {#values}

{{schemas:VerificationStatus,ChangeType,ReasonCode,EntityType,Language,ContentTrust,WebhookEventType,WebhookEndpointStatus,DeliveryStatus,Scope,Tier,ErrorCode,Timestamp,HttpsUrl}}

## The sample that exists today {#legacy}

{{schemas:LegacyClaim,LegacyErrorResponse}}
