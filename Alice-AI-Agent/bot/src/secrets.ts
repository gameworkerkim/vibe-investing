// Secret store. Values live encrypted at rest (AES-256-GCM) in
// DATA_DIR/runtime.secrets.enc; the data key is a separate 32-byte file
// (SECRETS_KEY_FILE, default DATA_DIR/runtime.secrets.key, mode 600). A legacy
// plaintext DATA_DIR/runtime.secrets is read once, migrated and shredded.
// Nothing here ever returns a value to a caller other than getSecret(); status
// exposes only presence, format validity and a keyed fingerprint.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import { chmodSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync, writeSync } from "node:fs";
import path from "node:path";

export const SECRET_IDS = [
  "SLACK_SIGNING_SECRET",
  "SLACK_BOT_TOKEN",
  "SLACK_APP_TOKEN",
  "OPENAI_API_KEY",
  "XAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "OPENROUTER_API_KEY",
  "OPENGATEWAY_API_KEY",
] as const;

export type SecretId = (typeof SECRET_IDS)[number];

const PATTERNS: Record<SecretId, RegExp> = {
  SLACK_SIGNING_SECRET: /^[A-Za-z0-9]{16,}$/,
  SLACK_BOT_TOKEN: /^xoxb-[A-Za-z0-9-]+$/,
  SLACK_APP_TOKEN: /^xapp-[A-Za-z0-9-]+$/,
  OPENAI_API_KEY: /^sk-[A-Za-z0-9_-]{8,}$/,
  XAI_API_KEY: /^(xai-|sk-)[A-Za-z0-9_-]{8,}$/,
  ANTHROPIC_API_KEY: /^sk-ant-[A-Za-z0-9_-]{8,}$/,
  OPENROUTER_API_KEY: /^sk-or-[A-Za-z0-9_-]{8,}$/,
  OPENGATEWAY_API_KEY: /^[\x21-\x7e]{16,512}$/,
};

const MAX_SECRET_CHARS = 1024;
const KEY_BYTES = 32;
const FORMAT = "alice-secrets-v1";

export type SecretStore = {
  values: Partial<Record<SecretId, string>>;
  // encrypted store file (…/runtime.secrets.enc)
  filePath: string;
  // data key file; derived from filePath's directory when absent
  keyPath?: string;
};

type EncryptedFile = { format: string; iv: string; tag: string; data: string };

function parseVars(text: string): Partial<Record<SecretId, string>> {
  const values: Partial<Record<SecretId, string>> = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq) as SecretId;
    if (!SECRET_IDS.includes(key)) continue;
    values[key] = trimmed.slice(eq + 1);
  }
  return values;
}

export function secretsPath(dataDir: string): string {
  return path.join(dataDir, "runtime.secrets.enc");
}

export function legacySecretsPath(dataDir: string): string {
  return path.join(dataDir, "runtime.secrets");
}

export function keyPathFor(store: Pick<SecretStore, "filePath" | "keyPath">): string {
  return store.keyPath ?? path.join(path.dirname(store.filePath), "runtime.secrets.key");
}

function writePrivate(filePath: string, data: string | Buffer): void {
  // write to a sibling temp file with mode 600, then rename: never a readable window
  const tmp = `${filePath}.tmp-${process.pid}-${randomBytes(4).toString("hex")}`;
  writeFileSync(tmp, data, { mode: 0o600 });
  chmodSync(tmp, 0o600);
  renameSync(tmp, filePath);
}

function loadOrCreateKey(keyPath: string, create: boolean): Buffer | null {
  if (existsSync(keyPath)) {
    const mode = statSync(keyPath).mode & 0o777;
    if (mode & 0o077) throw new Error("secrets_key_permissions");
    const key = Buffer.from(readFileSync(keyPath, "utf8").trim(), "hex");
    if (key.length !== KEY_BYTES) throw new Error("secrets_key_invalid");
    return key;
  }
  if (!create) return null;
  const key = randomBytes(KEY_BYTES);
  writePrivate(keyPath, `${key.toString("hex")}\n`);
  return key;
}

function encrypt(key: Buffer, plaintext: string): EncryptedFile {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(FORMAT));
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return { format: FORMAT, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
}

function decrypt(key: Buffer, file: EncryptedFile): string {
  if (file.format !== FORMAT) throw new Error("secrets_format_unknown");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(file.iv, "base64"));
  decipher.setAAD(Buffer.from(FORMAT));
  decipher.setAuthTag(Buffer.from(file.tag, "base64"));
  try {
    return Buffer.concat([decipher.update(Buffer.from(file.data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    throw new Error("secrets_decrypt_failed");
  }
}

function shred(filePath: string): void {
  try {
    const size = statSync(filePath).size;
    const fd = openSync(filePath, "r+");
    try {
      if (size > 0) writeSync(fd, Buffer.alloc(size, 0), 0, size, 0);
    } finally {
      closeSync(fd);
    }
  } catch {
    // best effort: still unlink below
  }
  unlinkSync(filePath);
}

function persist(store: SecretStore): void {
  const key = loadOrCreateKey(keyPathFor(store), true)!;
  const lines = SECRET_IDS.filter((id) => store.values[id]).map((id) => `${id}=${store.values[id]}`);
  writePrivate(store.filePath, `${JSON.stringify(encrypt(key, `${lines.join("\n")}\n`))}\n`);
}

export function loadSecrets(dataDir: string, env: NodeJS.ProcessEnv = process.env): SecretStore {
  mkdirSync(dataDir, { recursive: true });
  const store: SecretStore = {
    values: {},
    filePath: secretsPath(dataDir),
    keyPath: env.SECRETS_KEY_FILE?.trim() || path.join(dataDir, "runtime.secrets.key"),
  };

  if (existsSync(store.filePath)) {
    const key = loadOrCreateKey(keyPathFor(store), false);
    if (!key) throw new Error("secrets_key_missing");
    const parsed = JSON.parse(readFileSync(store.filePath, "utf8")) as EncryptedFile;
    Object.assign(store.values, parseVars(decrypt(key, parsed)));
  }

  // Legacy plaintext sources: migrate into the encrypted file, then shred.
  // RUNTIME_SECRETS_FILE (operator-provided) is read but never deleted.
  let migrated = false;
  const legacy = legacySecretsPath(dataDir);
  if (existsSync(legacy)) {
    for (const [id, value] of Object.entries(parseVars(readFileSync(legacy, "utf8")))) {
      if (value) store.values[id as SecretId] = value;
    }
    migrated = true;
  }
  const external = env.RUNTIME_SECRETS_FILE?.trim();
  if (external && existsSync(external)) {
    for (const [id, value] of Object.entries(parseVars(readFileSync(external, "utf8")))) {
      if (value) store.values[id as SecretId] = value;
    }
    migrated = true;
  }
  if (migrated) {
    persist(store);
    if (existsSync(legacy)) shred(legacy);
  }

  for (const id of SECRET_IDS) {
    if (!store.values[id]) delete store.values[id];
    const fromEnv = env[id]?.trim();
    if (fromEnv) store.values[id] = fromEnv;
  }
  return store;
}

// Keyed fingerprint: lets the operator recognise which key is stored without
// revealing it, and cannot be checked offline without the data key.
export function fingerprint(store: SecretStore, value: string): string {
  const key = loadOrCreateKey(keyPathFor(store), true)!;
  return createHmac("sha256", key).update(value).digest("hex").slice(0, 8);
}

export type SecretStatus = { id: SecretId; present: boolean; formatOk: boolean; fingerprint: string | null; length: number };

export function secretStatus(store: SecretStore): SecretStatus[] {
  return SECRET_IDS.map((id) => {
    const value = store.values[id] ?? "";
    return {
      id,
      present: value.length > 0,
      formatOk: value.length > 0 ? PATTERNS[id].test(value) : false,
      fingerprint: value.length > 0 ? fingerprint(store, value) : null,
      length: value.length,
    };
  });
}

export function saveSecret(store: SecretStore, id: string, value: string): { ok: true } | { ok: false; reason: string } {
  if (!SECRET_IDS.includes(id as SecretId)) return { ok: false, reason: "unknown_key" };
  const secretId = id as SecretId;
  if (typeof value !== "string") return { ok: false, reason: "empty" };
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, reason: "empty" };
  if (trimmed.length > MAX_SECRET_CHARS) return { ok: false, reason: "too_long" };
  if (/\s/.test(trimmed)) return { ok: false, reason: "whitespace" };
  if (!PATTERNS[secretId].test(trimmed)) return { ok: false, reason: "format" };
  const previous = store.values[secretId];
  store.values[secretId] = trimmed;
  try {
    persist(store);
  } catch (error) {
    if (previous === undefined) delete store.values[secretId];
    else store.values[secretId] = previous;
    throw error;
  }
  return { ok: true };
}

export function deleteSecret(store: SecretStore, id: string): { ok: true } | { ok: false; reason: string } {
  if (!SECRET_IDS.includes(id as SecretId)) return { ok: false, reason: "unknown_key" };
  delete store.values[id as SecretId];
  persist(store);
  return { ok: true };
}

export function getSecret(store: SecretStore, id: SecretId): string {
  return store.values[id] ?? "";
}
