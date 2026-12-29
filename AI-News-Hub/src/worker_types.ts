export interface D1Meta {
  last_row_id?: number;
  changes?: number;
  duration?: number;
  [key: string]: unknown;
}
export interface D1Result<T = Record<string, unknown>> {
  success: boolean;
  results?: T[];
  meta?: D1Meta;
}
export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(col?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}
export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
}
export interface AssetFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}
export interface ExecutionCtx {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException?(): void;
}
export interface WorkerEnv {
  DB: D1Database;
  ASSETS: AssetFetcher;
  ENVIRONMENT?: string;
  APP_BASE_URL?: string;
  DEV_LOGIN?: string;
  EMAIL_LOGIN?: string;
  LOG_RETENTION_DAYS?: string;
  SUPABASE_URL?: string;
  SUPABASE_ANON_KEY?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_JWKS_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SUPABASE_SECRET_KEY?: string;
  LOG_IP_HASH_SALT?: string;
  ADMIN_EMAILS?: string;
  TURNSTILE_SECRET_KEY?: string;
  INQUIRY_NOTIFY_WEBHOOK?: string;
  [key: string]: unknown;
}
export type Row = Record<string, any>;

export interface JwtPayload {
  sub: string;
  email?: string;
  role?: string;
  aud?: string | string[];
  exp?: number;
  nbf?: number;
  iat?: number;
  iss?: string;
  app_metadata?: Record<string, unknown>;
  user_metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AppUser {
  id: number;
  handle: string;
  role: 'contributor' | 'reviewer' | 'admin';
  status: string;
  cohort: string;
  email: string | null;
  supabase_user_id?: string | null;
}

export type LoginEvent = 'login_success' | 'login_failed' | 'logout' | 'refresh_failed' | 'token_revoked';
