/* Live data for the LLM Lab API: the editorial tables (articles, claims,
   sources, suggestions, evidence, article_versions) mapped to the objects of
   Doc/llm-lab-integration/openapi.json, following README section 2.4.
   Every read uses a fixed number of D1 queries however many rows come back.
   Entities are derived from the article's artist field until an entity
   registry exists (phase 0): the id is a hash of the name, so it is stable. */
import type { Row, WorkerEnv } from './worker_types.ts';
import type { Claim, ClaimVersion, Entity, Tombstone, Article, Evidence } from './lab_fixture.ts';

const CONTENT_TRUST = 'untrusted_text' as const;
const iso = (v: unknown, fallback: string): string => { const t = typeof v === 'string' ? Date.parse(v) : NaN; return Number.isNaN(t) ? fallback : new Date(t).toISOString(); };
const LIVE_ARTICLE_STATUS = ['published', 'corrected'];

/* Entity ids: ent_ + 20 hex characters of SHA-256("artist:" + name), cached per isolate. */
const entityIdCache = new Map<string, string>();
export async function entityIdFor(name: string): Promise<string> {
  const key = name.normalize('NFC').trim();
  let id = entityIdCache.get(key);
  if (!id) {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('artist:' + key));
    id = 'ent_' + Array.from(new Uint8Array(d).slice(0, 10), b => b.toString(16).padStart(2, '0')).join('');
    entityIdCache.set(key, id);
  }
  return id;
}

interface ArtistRow { artist: string; first_at: string; last_at: string; }
async function artists(env: WorkerEnv): Promise<Map<string, Entity>> {
  const rows = (await env.DB.prepare(`SELECT artist, MIN(created_at) AS first_at, MAX(created_at) AS last_at FROM articles WHERE status IN('published','corrected') AND artist<>'' GROUP BY artist`).all<ArtistRow>()).results ?? [];
  const out = new Map<string, Entity>();
  for (const r of rows) {
    const id = await entityIdFor(r.artist);
    out.set(id, { id, object: 'entity', version: 1, state: 'current', type: 'artist', names: [{ language: 'ko', text: r.artist, kind: 'official' }], disambiguation: { note: null, not_same_as: [] }, relations: [], merged_into: null, content_trust: CONTENT_TRUST, updated_at: iso(r.last_at, r.first_at) });
  }
  return out;
}

/* Rows */
interface ClaimRow { id: number; article_id: number; seq: number; text: string; version: number; status: string; checked_at: string | null; a_title: string; lang: string; topic: string; artist: string; source_url: string; source_published_at: string; generated_at: string; model: string; a_status: string; a_version: number; a_created_at: string; s_id: number; s_name: string; rights_confirmed: number; allow_search: number; allow_display: number; allow_training: number; related_party: number; s_created_at: string; }
interface EvidenceRow { claim_id: number; suggestion_id: number; url: string; host: string; grade: string; created_at: string; }
interface HistoryRow { article_id: number; version: number; claim_id: number | null; old_text: string | null; new_text: string | null; reason: string; suggestion_id: number | null; created_at: string; s_type: string | null; prev_claim_status: string | null; }
const CLAIM_SELECT = `SELECT c.id,c.article_id,c.seq,c.text,c.version,c.status,c.checked_at,a.title AS a_title,a.lang,a.topic,a.artist,a.source_url,a.source_published_at,a.generated_at,a.model,a.status AS a_status,a.version AS a_version,a.created_at AS a_created_at,s.id AS s_id,s.name AS s_name,s.rights_confirmed,s.allow_search,s.allow_display,s.allow_training,s.related_party,s.created_at AS s_created_at FROM claims c JOIN articles a ON a.id=c.article_id JOIN sources s ON s.id=a.source_id`;
const placeholders = (n: number) => Array.from({ length: n }, () => '?').join(',');

async function loadContext(env: WorkerEnv, claimIds: number[], articleIds: number[]): Promise<{ evidence: Map<number, EvidenceRow[]>; history: Map<number, HistoryRow[]> }> {
  const evidence = new Map<number, EvidenceRow[]>(), history = new Map<number, HistoryRow[]>();
  const [ev, hs] = await Promise.all([
    claimIds.length ? env.DB.prepare(`SELECT s.claim_id,e.suggestion_id,e.url,e.host,e.grade,e.created_at FROM evidence e JOIN suggestions s ON s.id=e.suggestion_id WHERE s.status='approved' AND e.grade IN('A','B') AND s.claim_id IN(${placeholders(claimIds.length)}) ORDER BY e.id`).bind(...claimIds).all<EvidenceRow>() : Promise.resolve({ results: [] as EvidenceRow[] }),
    articleIds.length ? env.DB.prepare(`SELECT v.article_id,v.version,v.claim_id,v.old_text,v.new_text,v.reason,v.suggestion_id,v.created_at,s.type AS s_type,s.prev_claim_status FROM article_versions v LEFT JOIN suggestions s ON s.id=v.suggestion_id WHERE v.article_id IN(${placeholders(articleIds.length)}) ORDER BY v.version`).bind(...articleIds).all<HistoryRow>() : Promise.resolve({ results: [] as HistoryRow[] }),
  ]);
  for (const r of ev.results ?? []) (evidence.get(r.claim_id) ?? evidence.set(r.claim_id, []).get(r.claim_id)!).push(r);
  for (const r of hs.results ?? []) (history.get(r.article_id) ?? history.set(r.article_id, []).get(r.article_id)!).push(r);
  return { evidence, history };
}

/* Section 2.4: verification status from the editorial status and the evidence. Null means "not supplied". */
function verification(row: ClaimRow, ev: EvidenceRow[]): { status: Claim['verification_status']; corrected: boolean } | null {
  if (row.status === 'announced' || row.status === 'cross_checked') return { status: row.status, corrected: false };
  if (row.status !== 'corrected') return null;
  if (ev.some(e => e.grade === 'A')) return { status: 'announced', corrected: true };
  if (new Set(ev.filter(e => e.grade === 'B').map(e => e.host)).size >= 2) return { status: 'cross_checked', corrected: true };
  return null;
}
const supplyStatus = (row: ClaimRow): 'live' | 'retracted' | 'withdrawn' | 'absent' =>
  row.a_status === 'retracted' ? 'retracted' : !LIVE_ARTICLE_STATUS.includes(row.a_status) ? 'absent' : (row.rights_confirmed && row.allow_search) ? 'live' : 'withdrawn';
const reasonOf = (h: HistoryRow): string => h.suggestion_id === null ? 'metadata_updated' : /되돌/.test(h.reason) ? 'reinstated' : h.s_type === 'typo' ? 'typo' : 'factual_error';
const publishedAt = (hist: HistoryRow[], row: ClaimRow) => iso(hist.find(h => h.claim_id === null)?.created_at ?? row.a_created_at, iso(row.a_created_at, row.generated_at));

function rights(row: ClaimRow) {
  return { rights_id: `rgt_s${row.s_id}`, basis: 'publisher_agreement', permitted_uses: { search: !!row.allow_search, display: !!row.allow_display, training: !!row.allow_training }, territories: ['WORLD'], valid_from: iso(row.s_created_at, row.a_created_at), valid_until: null, attribution_required: true, redistribution: false as const };
}
function evidenceOf(row: ClaimRow, ev: EvidenceRow[], reviewedAt: string): Evidence[] {
  const source: Evidence = { id: `evd_a${row.article_id}`, type: 'independent_report', publisher: row.s_name.slice(0, 200), url: row.source_url, grade: 'B', published_at: iso(row.source_published_at, reviewedAt), retrieved_at: iso(row.generated_at, reviewedAt), content_sha256: null, independence_group: hostOf(row.source_url), related_party: !!row.related_party };
  return [source, ...ev.map(e => ({ id: `evd_${e.suggestion_id}x${e.claim_id}${e.grade}${hash(e.url)}`, type: e.grade === 'A' ? 'official_announcement' as const : 'independent_report' as const, publisher: e.host.slice(0, 200), url: e.url, grade: e.grade as 'A' | 'B', published_at: null, retrieved_at: iso(e.created_at, reviewedAt), content_sha256: null, independence_group: e.host, related_party: false }))];
}
const hostOf = (url: string) => { try { return new URL(url).host; } catch { return 'unknown'; } };
const hash = (s: string) => { let h = 5381; for (const ch of s) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0; return h.toString(36); };

export interface Mapped { claim: Claim; versions: ClaimVersion[]; entityIds: string[]; }
export type Lookup = { kind: 'claim'; value: Mapped } | { kind: 'gone'; tombstone: Tombstone } | null;

async function mapClaim(row: ClaimRow, ev: EvidenceRow[], hist: HistoryRow[]): Promise<Lookup> {
  const supply = supplyStatus(row);
  if (supply === 'absent') return null;
  const pub = publishedAt(hist, row), mine = hist.filter(h => h.claim_id === row.id), last = mine.at(-1);
  const updatedAt = iso(last?.created_at ?? row.checked_at ?? pub, pub);
  if (supply !== 'live') {
    return { kind: 'gone', tombstone: { id: `clm_${row.id}`, object: 'tombstone', kind: 'claim', version: row.version, state: supply, reason_code: supply === 'retracted' ? 'editorial_retraction' : 'rights_revoked', replaced_by: null, required_action: supply === 'retracted' ? 'stop_using' : 'delete_copies', effective_at: updatedAt } };
  }
  const v = verification(row, ev);
  if (!v) return null;
  const entityIds = row.artist ? [await entityIdFor(row.artist)] : [];
  const lang = (['ko', 'en', 'ja', 'zh', 'es', 'id'].includes(row.lang) ? row.lang : 'ko') as Claim['language'];
  const claim: Claim = {
    id: `clm_${row.id}`, object: 'claim', version: Math.max(1, row.version), article_id: `art_${row.article_id}`, entity_ids: entityIds, language: lang, text: row.text, fact: null,
    verification_status: v.status, corrected: v.corrected,
    correction: v.corrected && last ? { from_version: Math.max(1, row.version - 1), previous_text: last.old_text, reason_code: reasonOf(last), note: null, corrected_at: iso(last.created_at, updatedAt) } : null,
    evidence: evidenceOf(row, ev, pub), translations: [], attribution: { source_name: row.s_name.slice(0, 200), source_url: row.source_url }, rights: rights(row),
    provenance: { ai_generated: true, model: row.model ? row.model.slice(0, 100) : null, human_reviewed: true, reviewed_at: pub },
    content_trust: CONTENT_TRUST, checked_at: iso(row.checked_at ?? pub, pub), updated_at: updatedAt,
  };
  /* Version history: the first version is the text before the first change, then one entry per change. */
  const firstStatus = (mine[0]?.prev_claim_status === 'cross_checked' ? 'cross_checked' : v.status) as Claim['verification_status'];
  const versions: ClaimVersion[] = [{ version: 1, text: mine[0]?.old_text ?? row.text, verification_status: firstStatus, change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: pub }];
  mine.forEach((h, i) => versions.push({ version: i + 2, text: h.new_text, verification_status: i === mine.length - 1 ? v.status : firstStatus, change_type: h.suggestion_id === null ? 'claim.updated' : /되돌/.test(h.reason) ? 'claim.updated' : 'claim.corrected', reason_code: reasonOf(h), recorded_at: iso(h.created_at, pub) }));
  return { kind: 'claim', value: { claim, versions, entityIds } };
}

async function mapAll(env: WorkerEnv, rows: ClaimRow[]): Promise<Map<number, Lookup>> {
  const ctx = await loadContext(env, rows.map(r => r.id), [...new Set(rows.map(r => r.article_id))]);
  const out = new Map<number, Lookup>();
  for (const r of rows) out.set(r.id, await mapClaim(r, ctx.evidence.get(r.id) ?? [], ctx.history.get(r.article_id) ?? []));
  return out;
}
const numericId = (id: string, prefix: string): number | null => { const m = new RegExp(`^${prefix}_([1-9][0-9]{0,15})$`).exec(id); return m ? Number(m[1]) : null; };

/* Public reads. Each uses a constant number of queries. */
export async function liveClaim(env: WorkerEnv, id: string): Promise<Lookup> {
  const n = numericId(id, 'clm');
  if (n === null) return null;
  const row = await env.DB.prepare(`${CLAIM_SELECT} WHERE c.id=?`).bind(n).first<ClaimRow>();
  if (!row) return null;
  return (await mapAll(env, [row])).get(n) ?? null;
}
export async function liveEntities(env: WorkerEnv): Promise<Entity[]> { return [...(await artists(env)).values()]; }
export async function liveEntity(env: WorkerEnv, id: string): Promise<Entity | null> {
  if (!/^ent_[0-9a-f]{20}$/.test(id)) return null;
  return (await artists(env)).get(id) ?? null;
}
export async function liveEntityClaims(env: WorkerEnv, entity: Entity): Promise<Mapped[]> {
  const rows = (await env.DB.prepare(`${CLAIM_SELECT} WHERE a.artist=? AND a.status IN('published','corrected') AND c.status<>'unverified' ORDER BY c.id LIMIT 500`).bind(entity.names[0].text).all<ClaimRow>()).results ?? [];
  const mapped = await mapAll(env, rows);
  return rows.map(r => mapped.get(r.id)).filter((l): l is { kind: 'claim'; value: Mapped } => l?.kind === 'claim').map(l => l.value);
}
export async function liveSearch(env: WorkerEnv, words: string[]): Promise<Mapped[]> {
  if (!words.length) return [];
  const like = words.slice(0, 8).map(() => "(c.text LIKE ? ESCAPE '\\' OR a.title LIKE ? ESCAPE '\\' OR a.artist LIKE ? ESCAPE '\\')").join(' OR ');
  const params = words.slice(0, 8).flatMap(w => { const p = `%${w.replace(/[\\%_]/g, ch => '\\' + ch)}%`; return [p, p, p]; });
  const rows = (await env.DB.prepare(`${CLAIM_SELECT} WHERE a.status IN('published','corrected') AND c.status<>'unverified' AND s.rights_confirmed=1 AND s.allow_search=1 AND (${like}) ORDER BY c.id LIMIT 300`).bind(...params).all<ClaimRow>()).results ?? [];
  const mapped = await mapAll(env, rows);
  return rows.map(r => mapped.get(r.id)).filter((l): l is { kind: 'claim'; value: Mapped } => l?.kind === 'claim').map(l => l.value);
}
export type ArticleLookup = { kind: 'article'; value: Omit<Article, 'claim_ids'> & { claims: Claim[] } } | { kind: 'gone'; tombstone: Tombstone } | null;
export async function liveArticle(env: WorkerEnv, id: string): Promise<ArticleLookup> {
  const n = numericId(id, 'art');
  if (n === null) return null;
  const rows = (await env.DB.prepare(`${CLAIM_SELECT} WHERE c.article_id=? ORDER BY c.seq`).bind(n).all<ClaimRow>()).results ?? [];
  const first = rows[0];
  if (!first) return null;
  const supply = supplyStatus(first);
  if (supply === 'absent') return null;
  const mapped = await mapAll(env, rows), hist = (await loadContext(env, [], [n])).history.get(n) ?? [];
  const pub = publishedAt(hist, first), updatedAt = iso(hist.at(-1)?.created_at ?? pub, pub);
  if (supply !== 'live') return { kind: 'gone', tombstone: { id: `art_${n}`, object: 'tombstone', kind: 'article', version: Math.max(1, first.a_version), state: supply, reason_code: supply === 'retracted' ? 'editorial_retraction' : 'rights_revoked', replaced_by: null, required_action: supply === 'retracted' ? 'stop_using' : 'delete_copies', effective_at: updatedAt } };
  const claims = rows.map(r => mapped.get(r.id)).filter((l): l is { kind: 'claim'; value: Mapped } => l?.kind === 'claim').map(l => l.value.claim);
  return { kind: 'article', value: {
    id: `art_${n}`, object: 'article', version: Math.max(1, first.a_version), title: first.a_title, language: (['ko', 'en', 'ja', 'zh', 'es', 'id'].includes(first.lang) ? first.lang : 'ko') as Article['language'], topic: first.topic.slice(0, 60),
    published_at: pub, updated_at: updatedAt, source_published_at: iso(first.source_published_at, pub), corrected: first.a_status === 'corrected', claims,
    attribution: { source_name: first.s_name.slice(0, 200), source_url: first.source_url }, rights: rights(first), provenance: { ai_generated: true, model: first.model ? first.model.slice(0, 100) : null, human_reviewed: true, reviewed_at: pub }, content_trust: CONTENT_TRUST,
  } };
}
export const _internal = { verification, supplyStatus };
