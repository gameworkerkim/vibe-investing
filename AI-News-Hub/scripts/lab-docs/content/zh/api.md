title: API 规范
description: 用于检索已核实句子、跟进变更、获取快照与用量的 REST API。
nav: API
---
## 基本规则 {#basics}

基础地址为 `https://ainews.vibequant.cc/api/v1`。查询、账户与密钥地址现在可用签约客户的 `anh_live_` 密钥和 `anh_test_` 测试密钥调用；样例 `GET /claims` 无需密钥。可在 [API 模拟测试](page:sandbox)页面从浏览器发送请求。

- 仅使用 HTTPS 与 JSON。时间为 UTC，采用 RFC 3339 格式。
- 密钥通过 `Authorization` 请求头发送。仅供服务器之间调用，不能从浏览器调用（不支持 CORS）。
- 每个响应都带有 `X-Request-Id`。咨询问题或核对用量记录时请使用它。
- 请求正文最大 64 KB。

以下为正式发布后检索请求的样子。

{{code:README.md:http}}

响应包含相关度得分与完整的 [`Claim`](doc:data#type-Claim)。完整示例见 [`POST /search`](doc:api#op-searchFeed)。

## 端点一览 {#endpoints}

{{endpoints}}

各开发阶段的含义见[概览](doc:overview#status)。

## 分页读取列表 {#pagination}

列表响应包含 `has_more` 与 `next_cursor`。获取下一页时，请将 `next_cursor` 的值原样填入 `cursor`，并保持筛选条件不变。该值 24 小时内有效。变更记录的位置需要长期保存，因此不使用 `cursor`，而使用序号（`sequence`）。

## 跟进变更 {#sync}

所有变更均以 `GET /changes` 为准。Webhook 与 MCP 展示的是同一份记录。

1. 加载最新快照并保存 `resume_after`。
2. 调用 `GET /changes?after=<position>`。
3. 应用收到的变更并保存 `next_after`，两步在同一事务中完成。
4. `has_more` 为 true 时立即再次调用，否则等待约 60 秒。

- `sequence` 始终递增且不重复。客户只能看到合同范围内的变更，因此**序号出现空缺属于正常**。
- 对每个对象只保留收到过的最高 `version`，忽略更低的版本。
- 记录可读取 90 天（提案值）。请求更早的位置时返回 `POSITION_EXPIRED`，此时请重新加载快照。
- 合同中的产品或国家发生变化时，请重新加载快照。

## 每日快照 {#snapshot}

每个韩国日期生成一份完整快照，在服务时间结束（韩国时间 21:00）之后制作，包含现行的实体、文章与句子，不包含合作新闻。

- 由三个 gzip 文件（每行一个 JSON 对象）和一份清单组成。清单列有大小、条数、SHA-256 哈希与 `resume_after`。
- 依据相互冲突的句子也包含在内，状态为 `disputed`。
- 保留最近 7 份。有条目停止供应时，会删除较早的快照，并以更高的 `revision` 重建最新快照。
- 不提供可分享的下载链接。文件同样在校验密钥后传输。

## 防止同一请求被重复处理 {#idempotency}

凡是会新建内容的调用都需要 `Idempotency-Key`。服务器会将结果保留 24 小时。

| 情况 | 结果 |
|---|---|
| key 相同，请求相同 | 返回已保存的结果与 `Idempotency-Replayed: true`。密钥从不保存，因此为 `null` |
| key 相同，请求不同 | `422` 与 `IDEMPOTENCY_KEY_REUSED` |
| 首个请求仍在处理 | `409` 与 `IDEMPOTENCY_IN_PROGRESS` |

如果遗失了含密钥的响应，请用新的 `Idempotency-Key` 再次轮换。

## 错误 {#errors}

{{code:README.md:json}}

{{errors}}

错误响应不计费。`message` 为英文且可能变动，请以 `code` 判断。

## 版本与变更 {#versioning}

- 主版本号位于路径 `/api/v1` 中。同一版本内可能新增字段、取值、端点与事件类型，请忽略不认识的内容。
- 如需移除现有内容或改变其含义，将新建 `/api/v2`。旧版本至少保留 12 个月，并通过 `Deprecation` 与 `Sunset` 响应头提示。

{{operations}}
