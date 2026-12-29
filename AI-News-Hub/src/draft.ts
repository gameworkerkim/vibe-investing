// 외부 호출이 없는 모의 초안 생성기. 실제 모델은 같은 인터페이스로 교체한다.
export interface DraftGenerator { model: string; generate(notes: string): string[] }
export const mockDraft: DraftGenerator = {
  model: 'mock-summarizer-v1',
  generate(notes) {
    return notes.split(/(?<=[.!?。])\s+|\n+/).map(s => s.trim()).filter(Boolean).slice(0, 8);
  },
};
