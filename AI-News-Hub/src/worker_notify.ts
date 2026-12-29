import type { WorkerEnv } from './worker_types.ts';

/** 새 고객사 문의 알림에 담는 최소 정보. 고객 이메일·문의 본문은 외부로 내보내지 않는다. */
export interface InquiryNotice { id: number; company: string; lang: string; product: string }

const PRODUCT_LABEL: Record<string, string> = { k_culture_feed: 'K-컬처 검증 피드', news_grounding: '뉴스 그라운딩 API', multilingual: '다국어 정본', evaluation: '평가 서비스', other: '기타' };
const LANG_LABEL: Record<string, string> = { ko: '한국어', en: 'English', zh: '中文' };
const ADMIN_INQUIRIES_URL = 'https://ainews.vibequant.cc/p/admin#inquiries';
const NOTIFY_TIMEOUT_MS = 5000;

/** Slack mrkdwn 제어 문자 이스케이프(https://api.slack.com/reference/surfaces/formatting#escaping). */
const escapeSlack = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function inquiryNotifyUrl(env: WorkerEnv): string | null {
  const raw = typeof env.INQUIRY_NOTIFY_WEBHOOK === 'string' ? env.INQUIRY_NOTIFY_WEBHOOK.trim() : '';
  if (!raw) return null;
  try { const u = new URL(raw); return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null; } catch { return null; }
}

export function inquiryNotifyBody(n: InquiryNotice): { text: string } {
  const ref = `I-${n.id}`, product = PRODUCT_LABEL[n.product] ?? n.product, lang = LANG_LABEL[n.lang] ?? n.lang;
  return { text: `*새 LLM 고객사 문의 ${ref}*\n회사: ${escapeSlack(n.company)}\n상품: ${escapeSlack(product)}\n언어: ${escapeSlack(lang)}\n<${ADMIN_INQUIRIES_URL}|관리자 화면에서 보기>` };
}

/** 접수 후 관리자 알림. 설정이 없으면 건너뛰고, 실패해도 절대 던지지 않는다(접수 성공과 분리). */
export async function notifyInquiry(env: WorkerEnv, n: InquiryNotice, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const url = inquiryNotifyUrl(env);
  if (!url) return false;
  try {
    const res = await fetchImpl(url, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(inquiryNotifyBody(n)), signal: AbortSignal.timeout(NOTIFY_TIMEOUT_MS),
    });
    if (!res.ok) console.warn('inquiry notify failed', res.status, `I-${n.id}`);
    return res.ok;
  } catch (e) {
    console.warn('inquiry notify error', e instanceof Error ? e.name : 'unknown', `I-${n.id}`);
    return false;
  }
}
