import { Db } from './db.ts';
import { Service } from './service.ts';
// 이름과 내용은 모두 가상이다.
export function seed(s: Service) {
  const admin = s.addUser('admin1', 'admin'), admin2 = s.addUser('admin2', 'admin'), rev = s.addUser('reviewer1', 'reviewer');
  const [mia, jihun, yuki] = [s.addUser('mia', 'contributor'), s.addUser('jihun', 'contributor'), s.addUser('yuki', 'contributor', 'control')];
  const src = s.addSource(admin, { name: '예시통신', home_url: 'https://news.example.com', rights_confirmed: true, allow_search: true, allow_display: true }).id;
  s.addSource(admin, { name: '권리 미확인 매체', home_url: 'https://unknown.example.org' });
  const mk = (n: number, title: string, topic: string, artist: string, notes: string) => {
    const id = s.addArticle(admin, { source_id: src, source_url: `https://news.example.com/${n}`, title, lang: 'ko', topic, artist, source_published_at: '2026-12-26T01:00:00Z', notes }).id;
    s.articleAction(admin, id, 'submit', {}); const c = s.article(admin, id).claims;
    s.articleAction(admin, id, 'publish', { checklist: { duplicate: true, source: true, risk: true }, claim_status: { [c[0].id]: 'announced' } }); return id;
  };
  const a1 = mk(1, '노바라인, 첫 월드투어 일정 공개', 'K-POP', '노바라인', '노바라인이 첫 월드투어 일정을 공개했다. 노바라인은 내년 봄 12개 도시에서 첫 월드투어를 연다. 일부 도시는 현지 사정에 따라 공연장이 바뀔 수 있다.');
  mk(2, '한지 복원 특별전 개막', '한국 문화', '', '한지 복원 특별전이 1월 15일 개막한다. 전시는 복원 과정과 도구를 함께 소개한다.');
  return { admin, admin2, rev, mia, jihun, yuki, a1, src };
}
if (import.meta.main) { const p = process.env.DB_PATH ?? 'dev.sqlite'; const db = new Db(p); if (db.get('SELECT 1 FROM users LIMIT 1')) console.log('이미 데이터가 있어 건너뜁니다.'); else { seed(new Service(db)); console.log(`가상 데이터 생성: ${p}`); } }
