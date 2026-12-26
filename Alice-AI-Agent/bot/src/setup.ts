const SETUP_QUESTIONS = new Set(["설정", "setup", "키", "keys", "키설정"]);

const SECRET_PATTERN = /(xoxb-|xoxp-|xapp-|sk-ant-|sk-or-|sk-|xai-)[A-Za-z0-9_-]{8,}/;

export function isSetupQuestion(question: string): boolean {
  return SETUP_QUESTIONS.has(question.trim().toLowerCase());
}

export function looksLikeSecret(question: string): boolean {
  return SECRET_PATTERN.test(question.trim());
}
