/* Fixed fictional data set that `anh_test_` keys receive from the LLM Lab API.
   Everything here is invented: the group NOVALINE, its agency, publishers and
   addresses. The set deliberately contains one correction, one dispute, one
   retraction and one withdrawal, so that a customer can exercise every client
   path before real data exists. IDs match the examples in
   Doc/llm-lab-integration/openapi.json. */

export type Lang = 'ko' | 'en' | 'ja' | 'zh' | 'es' | 'id';
export interface EntityName { language: Lang; text: string; kind: 'official' | 'romanized' | 'translated' | 'alias' | 'former' }
export interface Entity {
  id: string; object: 'entity'; version: number; state: 'current' | 'merged';
  type: 'artist' | 'member' | 'agency' | 'release' | 'chart' | 'concert' | 'announcement';
  names: EntityName[]; disambiguation: { note: string | null; not_same_as: string[] };
  relations: { type: 'member_of' | 'has_member' | 'managed_by' | 'released_by' | 'performed_by' | 'about'; entity_id: string }[];
  merged_into: string | null; content_trust: 'untrusted_text'; updated_at: string;
}
export interface Evidence {
  id: string; type: 'official_announcement' | 'public_record' | 'independent_report'; publisher: string; url: string; grade: 'A' | 'B';
  published_at: string | null; retrieved_at: string; content_sha256: string | null; independence_group: string; related_party: boolean;
}
export interface Translation { language: Lang; status: 'current' | 'pending'; text: string | null; source_version: number; reviewed_at: string | null }
export interface Rights {
  rights_id: string; basis: 'publisher_agreement' | 'official_release' | 'public_record' | 'own_work';
  permitted_uses: { search: boolean; display: boolean; training: boolean }; territories: string[];
  valid_from: string; valid_until: string | null; attribution_required: boolean; redistribution: false;
}
export interface Provenance { ai_generated: boolean; model: string | null; human_reviewed: boolean; reviewed_at: string | null }
export interface Claim {
  id: string; object: 'claim'; version: number; article_id: string; entity_ids: string[]; language: Lang; text: string;
  fact: { entity_id: string; attribute: string; value: string | number | boolean; unit?: string | null; valid_from?: string | null; valid_until?: string | null } | null;
  verification_status: 'announced' | 'cross_checked' | 'disputed'; corrected: boolean;
  correction: { from_version: number; previous_text: string | null; reason_code: string; note?: string | null; corrected_at: string } | null;
  evidence: Evidence[]; translations: Translation[]; attribution: { source_name: string; source_url: string }; rights: Rights; provenance: Provenance;
  content_trust: 'untrusted_text'; checked_at: string; updated_at: string;
}
export interface ClaimVersion { version: number; text: string | null; verification_status: Claim['verification_status']; change_type: string; reason_code: string; recorded_at: string }
export interface Tombstone {
  id: string; object: 'tombstone'; kind: 'claim' | 'article' | 'entity' | 'document'; version: number; state: 'retracted' | 'withdrawn' | 'merged';
  reason_code: string; replaced_by: string | null; required_action: 'stop_using' | 'delete_copies' | 'replace'; effective_at: string;
}
export interface Article {
  id: string; object: 'article'; version: number; title: string; language: Lang; topic: string; published_at: string; updated_at: string;
  source_published_at: string | null; corrected: boolean; claim_ids: string[]; attribution: Claim['attribution']; rights: Rights; provenance: Provenance; content_trust: 'untrusted_text';
}

const AGENCY = { source_name: 'Example Agency', source_url: 'https://agency.example.com/notice/tour' };
const RIGHTS_OFFICIAL: Rights = { rights_id: 'rgt_7', basis: 'official_release', permitted_uses: { search: true, display: true, training: false }, territories: ['WORLD'], valid_from: '2026-12-01T00:00:00.000Z', valid_until: null, attribution_required: true, redistribution: false };
const RIGHTS_OWN: Rights = { rights_id: 'rgt_8', basis: 'own_work', permitted_uses: { search: true, display: true, training: false }, territories: ['WORLD'], valid_from: '2026-12-01T00:00:00.000Z', valid_until: null, attribution_required: true, redistribution: false };
const PROV = (reviewed_at: string): Provenance => ({ ai_generated: true, model: 'example-summarizer-1', human_reviewed: true, reviewed_at });
const SHA = (n: number) => n.toString(16).padStart(64, '0');
const NOTICE: Evidence = { id: 'evd_900', type: 'official_announcement', publisher: 'Example Agency', url: 'https://agency.example.com/notice/tour', grade: 'A', published_at: '2026-12-29T04:40:00.000Z', retrieved_at: '2026-12-29T04:52:00.000Z', content_sha256: '3f0a377ba0a4a460ecb616f6507ce0d8cfa3e704025d4fda3ed0c5ca05468728', independence_group: 'example-agency-notice', related_party: false };
const DAILY = (id: string, url: string, sha: number): Evidence => ({ id, type: 'independent_report', publisher: 'Example Daily', url, grade: 'B', published_at: '2026-12-29T06:30:00.000Z', retrieved_at: '2026-12-29T06:45:00.000Z', content_sha256: SHA(sha), independence_group: 'example-daily-2026-12-29', related_party: false });

export const ENTITIES: Entity[] = [
  { id: 'ent_88', object: 'entity', version: 3, state: 'current', type: 'artist', names: [{ language: 'ko', text: '노바라인', kind: 'official' }, { language: 'en', text: 'NOVALINE', kind: 'official' }, { language: 'zh', text: 'NOVALINE', kind: 'alias' }, { language: 'en', text: 'NOVA LINE', kind: 'former' }], disambiguation: { note: 'Fictional group, debuted 2024. Not the film of the same name.', not_same_as: ['ent_91'] }, relations: [{ type: 'managed_by', entity_id: 'ent_12' }, { type: 'has_member', entity_id: 'ent_89' }], merged_into: null, content_trust: 'untrusted_text', updated_at: '2026-12-20T02:00:00.000Z' },
  { id: 'ent_12', object: 'entity', version: 1, state: 'current', type: 'agency', names: [{ language: 'ko', text: '예시 엔터테인먼트', kind: 'official' }, { language: 'en', text: 'Example Agency', kind: 'official' }], disambiguation: { note: 'Fictional agency used only in the test data set.', not_same_as: [] }, relations: [], merged_into: null, content_trust: 'untrusted_text', updated_at: '2026-12-01T00:00:00.000Z' },
  { id: 'ent_89', object: 'entity', version: 1, state: 'current', type: 'member', names: [{ language: 'ko', text: '하린', kind: 'official' }, { language: 'en', text: 'HARIN', kind: 'romanized' }], disambiguation: { note: 'Fictional member of NOVALINE.', not_same_as: [] }, relations: [{ type: 'member_of', entity_id: 'ent_88' }], merged_into: null, content_trust: 'untrusted_text', updated_at: '2026-12-01T00:00:00.000Z' },
  { id: 'ent_91', object: 'entity', version: 1, state: 'current', type: 'artist', names: [{ language: 'ko', text: '노바라인', kind: 'official' }, { language: 'en', text: 'Novaline', kind: 'romanized' }], disambiguation: { note: 'Fictional indie band active 2011 to 2016. Not the group that debuted in 2024.', not_same_as: ['ent_88'] }, relations: [], merged_into: null, content_trust: 'untrusted_text', updated_at: '2026-12-01T00:00:00.000Z' },
  { id: 'ent_90', object: 'entity', version: 2, state: 'merged', type: 'artist', names: [{ language: 'en', text: 'NOVA LINE', kind: 'former' }], disambiguation: { note: null, not_same_as: [] }, relations: [], merged_into: 'ent_88', content_trust: 'untrusted_text', updated_at: '2026-12-10T00:00:00.000Z' },
  { id: 'ent_93', object: 'entity', version: 1, state: 'current', type: 'concert', names: [{ language: 'ko', text: '노바라인 월드 투어 2027', kind: 'official' }, { language: 'en', text: 'NOVALINE WORLD TOUR 2027', kind: 'official' }], disambiguation: { note: 'Fictional tour announced on 29 December 2026.', not_same_as: [] }, relations: [{ type: 'performed_by', entity_id: 'ent_88' }], merged_into: null, content_trust: 'untrusted_text', updated_at: '2026-12-29T05:20:00.000Z' },
  { id: 'ent_94', object: 'entity', version: 1, state: 'current', type: 'release', names: [{ language: 'en', text: 'Starline', kind: 'official' }, { language: 'ko', text: '스타라인', kind: 'translated' }], disambiguation: { note: 'Fictional second mini album of NOVALINE.', not_same_as: [] }, relations: [{ type: 'released_by', entity_id: 'ent_88' }], merged_into: null, content_trust: 'untrusted_text', updated_at: '2026-12-15T00:00:00.000Z' },
];

export const ARTICLES: Article[] = [
  { id: 'art_120', object: 'article', version: 2, title: '노바라인, 첫 월드투어 14개 도시 발표', language: 'ko', topic: 'K-POP', published_at: '2026-12-29T04:55:00.000Z', updated_at: '2026-12-29T05:20:00.000Z', source_published_at: '2026-12-29T04:40:00.000Z', corrected: true, claim_ids: ['clm_501', 'clm_502', 'clm_503'], attribution: AGENCY, rights: RIGHTS_OFFICIAL, provenance: PROV('2026-12-29T05:18:00.000Z'), content_trust: 'untrusted_text' },
  { id: 'art_121', object: 'article', version: 4, title: "노바라인 'Starline' 첫 주 차트 성적", language: 'ko', topic: 'K-POP', published_at: '2026-12-22T03:00:00.000Z', updated_at: '2026-12-29T07:10:00.000Z', source_published_at: '2026-12-22T01:00:00.000Z', corrected: false, claim_ids: ['clm_507', 'clm_504', 'clm_505', 'clm_377'], attribution: { source_name: 'Example Chart', source_url: 'https://chart.example.org/weekly/2026-52' }, rights: RIGHTS_OWN, provenance: PROV('2026-12-22T02:40:00.000Z'), content_trust: 'untrusted_text' },
];

export const CLAIMS: Claim[] = [
  { id: 'clm_501', object: 'claim', version: 2, article_id: 'art_120', entity_ids: ['ent_88', 'ent_93'], language: 'ko', text: '노바라인은 14개 도시에서 공연한다.', fact: { entity_id: 'ent_88', attribute: 'tour.city_count', value: 14, unit: 'cities', valid_from: '2026-12-29', valid_until: null }, verification_status: 'announced', corrected: true, correction: { from_version: 1, previous_text: '노바라인은 12개 도시에서 공연한다.', reason_code: 'official_source_changed', note: 'The agency added two cities.', corrected_at: '2026-12-29T05:20:00.000Z' }, evidence: [NOTICE], translations: [{ language: 'en', status: 'current', text: 'NOVALINE will perform in 14 cities.', source_version: 2, reviewed_at: '2026-12-29T05:18:00.000Z' }, { language: 'ja', status: 'pending', text: null, source_version: 1, reviewed_at: null }], attribution: AGENCY, rights: RIGHTS_OFFICIAL, provenance: PROV('2026-12-29T05:18:00.000Z'), content_trust: 'untrusted_text', checked_at: '2026-12-29T05:18:00.000Z', updated_at: '2026-12-29T05:20:00.000Z' },
  { id: 'clm_502', object: 'claim', version: 1, article_id: 'art_120', entity_ids: ['ent_88', 'ent_93'], language: 'ko', text: '노바라인의 월드투어는 2027년 3월 6일 서울에서 시작한다.', fact: { entity_id: 'ent_93', attribute: 'tour.start_date', value: '2027-03-06', unit: null, valid_from: null, valid_until: null }, verification_status: 'cross_checked', corrected: false, correction: null, evidence: [NOTICE, DAILY('evd_902', 'https://daily.example.net/2026/12/29/novaline-tour', 902)], translations: [{ language: 'en', status: 'current', text: "NOVALINE's world tour starts in Seoul on 6 March 2027.", source_version: 1, reviewed_at: '2026-12-29T05:18:00.000Z' }, { language: 'zh', status: 'current', text: 'NOVALINE 的世界巡演将于 2027 年 3 月 6 日在首尔开始。', source_version: 1, reviewed_at: '2026-12-29T05:18:00.000Z' }], attribution: AGENCY, rights: RIGHTS_OFFICIAL, provenance: PROV('2026-12-29T05:18:00.000Z'), content_trust: 'untrusted_text', checked_at: '2026-12-29T06:50:00.000Z', updated_at: '2026-12-29T06:50:00.000Z' },
  { id: 'clm_503', object: 'claim', version: 1, article_id: 'art_120', entity_ids: ['ent_88'], language: 'ko', text: '노바라인은 5인조 그룹이다.', fact: { entity_id: 'ent_88', attribute: 'group.member_count', value: 5, unit: 'members', valid_from: '2024-03-01', valid_until: null }, verification_status: 'announced', corrected: false, correction: null, evidence: [{ id: 'evd_903', type: 'official_announcement', publisher: 'Example Agency', url: 'https://agency.example.com/artists/novaline', grade: 'A', published_at: '2024-03-01T00:00:00.000Z', retrieved_at: '2026-12-29T04:52:00.000Z', content_sha256: SHA(903), independence_group: 'example-agency-profile', related_party: false }], translations: [{ language: 'en', status: 'current', text: 'NOVALINE is a five-member group.', source_version: 1, reviewed_at: '2026-12-29T05:18:00.000Z' }], attribution: { source_name: 'Example Agency', source_url: 'https://agency.example.com/artists/novaline' }, rights: RIGHTS_OFFICIAL, provenance: PROV('2026-12-29T05:18:00.000Z'), content_trust: 'untrusted_text', checked_at: '2026-12-29T05:18:00.000Z', updated_at: '2026-12-29T05:18:00.000Z' },
  { id: 'clm_507', object: 'claim', version: 1, article_id: 'art_121', entity_ids: ['ent_88', 'ent_94'], language: 'ko', text: "'Starline'은 발매 첫 주에 한국 주간 음원 차트 1위에 올랐다.", fact: { entity_id: 'ent_94', attribute: 'chart.peak_position', value: 1, unit: null, valid_from: '2026-12-21', valid_until: '2026-12-27' }, verification_status: 'cross_checked', corrected: false, correction: null, evidence: [{ id: 'evd_905', type: 'public_record', publisher: 'Example Chart', url: 'https://chart.example.org/weekly/2026-52', grade: 'A', published_at: '2026-12-28T00:00:00.000Z', retrieved_at: '2026-12-28T01:00:00.000Z', content_sha256: SHA(905), independence_group: 'example-chart-2026-52', related_party: false }, DAILY('evd_906', 'https://daily.example.net/2026/12/28/starline-chart', 906)], translations: [{ language: 'en', status: 'current', text: "'Starline' reached number one on the Korean weekly streaming chart in its first week.", source_version: 1, reviewed_at: '2026-12-28T02:00:00.000Z' }, { language: 'zh', status: 'current', text: '《Starline》发行首周登上韩国周榜音源榜第一名。', source_version: 1, reviewed_at: '2026-12-28T02:00:00.000Z' }], attribution: { source_name: 'Example Chart', source_url: 'https://chart.example.org/weekly/2026-52' }, rights: RIGHTS_OWN, provenance: PROV('2026-12-28T02:00:00.000Z'), content_trust: 'untrusted_text', checked_at: '2026-12-28T02:00:00.000Z', updated_at: '2026-12-28T02:00:00.000Z' },
  { id: 'clm_504', object: 'claim', version: 2, article_id: 'art_121', entity_ids: ['ent_88', 'ent_94'], language: 'ko', text: "'Starline'은 발매 첫 주에 50만 장 팔렸다.", fact: { entity_id: 'ent_94', attribute: 'sales.first_week', value: 500000, unit: 'copies', valid_from: '2026-12-21', valid_until: '2026-12-27' }, verification_status: 'disputed', corrected: false, correction: null, evidence: [DAILY('evd_907', 'https://daily.example.net/2026/12/28/starline-sales', 907), { id: 'evd_908', type: 'independent_report', publisher: 'Sample Music News', url: 'https://music.sample.example/2026/12/29/starline-first-week', grade: 'B', published_at: '2026-12-29T01:00:00.000Z', retrieved_at: '2026-12-29T01:30:00.000Z', content_sha256: SHA(908), independence_group: 'sample-music-news-2026-12-29', related_party: false }], translations: [{ language: 'en', status: 'current', text: "'Starline' sold 500,000 copies in its first week.", source_version: 2, reviewed_at: '2026-12-29T02:00:00.000Z' }], attribution: { source_name: 'Example Daily', source_url: 'https://daily.example.net/2026/12/28/starline-sales' }, rights: RIGHTS_OWN, provenance: PROV('2026-12-29T02:00:00.000Z'), content_trust: 'untrusted_text', checked_at: '2026-12-29T02:00:00.000Z', updated_at: '2026-12-29T02:00:00.000Z' },
];

export const TOMBSTONES: Tombstone[] = [
  { id: 'clm_505', object: 'tombstone', kind: 'claim', version: 2, state: 'retracted', reason_code: 'editorial_retraction', replaced_by: null, required_action: 'stop_using', effective_at: '2026-12-29T07:10:00.000Z' },
  { id: 'clm_377', object: 'tombstone', kind: 'claim', version: 4, state: 'withdrawn', reason_code: 'rights_revoked', replaced_by: null, required_action: 'delete_copies', effective_at: '2026-12-29T06:00:00.000Z' },
];

/* Version history. A withdrawal redacts the text of every version. */
export const VERSIONS: Record<string, ClaimVersion[]> = {
  clm_501: [
    { version: 1, text: '노바라인은 12개 도시에서 공연한다.', verification_status: 'announced', change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: '2026-12-29T04:55:00.000Z' },
    { version: 2, text: '노바라인은 14개 도시에서 공연한다.', verification_status: 'announced', change_type: 'claim.corrected', reason_code: 'official_source_changed', recorded_at: '2026-12-29T05:20:00.000Z' },
  ],
  clm_502: [{ version: 1, text: '노바라인의 월드투어는 2027년 3월 6일 서울에서 시작한다.', verification_status: 'cross_checked', change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: '2026-12-29T04:55:00.000Z' }],
  clm_503: [{ version: 1, text: '노바라인은 5인조 그룹이다.', verification_status: 'announced', change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: '2026-12-29T04:55:00.000Z' }],
  clm_507: [{ version: 1, text: "'Starline'은 발매 첫 주에 한국 주간 음원 차트 1위에 올랐다.", verification_status: 'cross_checked', change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: '2026-12-22T03:00:00.000Z' }],
  clm_504: [
    { version: 1, text: "'Starline'은 발매 첫 주에 50만 장 팔렸다.", verification_status: 'announced', change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: '2026-12-22T03:00:00.000Z' },
    { version: 2, text: "'Starline'은 발매 첫 주에 50만 장 팔렸다.", verification_status: 'disputed', change_type: 'claim.disputed', reason_code: 'conflicting_evidence', recorded_at: '2026-12-29T02:00:00.000Z' },
  ],
  clm_505: [
    { version: 1, text: '노바라인은 2027년 예시 음악 시상식에 초청됐다.', verification_status: 'announced', change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: '2026-12-22T03:00:00.000Z' },
    { version: 2, text: null, verification_status: 'announced', change_type: 'claim.retracted', reason_code: 'editorial_retraction', recorded_at: '2026-12-29T07:10:00.000Z' },
  ],
  clm_377: [
    { version: 1, text: null, verification_status: 'announced', change_type: 'claim.created', reason_code: 'initial_publication', recorded_at: '2026-12-22T03:00:00.000Z' },
    { version: 2, text: null, verification_status: 'announced', change_type: 'claim.updated', reason_code: 'translation_updated', recorded_at: '2026-12-23T03:00:00.000Z' },
    { version: 3, text: null, verification_status: 'cross_checked', change_type: 'claim.updated', reason_code: 'new_evidence', recorded_at: '2026-12-26T03:00:00.000Z' },
    { version: 4, text: null, verification_status: 'cross_checked', change_type: 'claim.withdrawn', reason_code: 'rights_revoked', recorded_at: '2026-12-29T06:00:00.000Z' },
  ],
};

export const entityById = (id: string) => ENTITIES.find(e => e.id === id) ?? null;
export const claimById = (id: string) => CLAIMS.find(c => c.id === id) ?? null;
export const tombstoneById = (id: string) => TOMBSTONES.find(t => t.id === id) ?? null;
export const articleById = (id: string) => ARTICLES.find(a => a.id === id) ?? null;
