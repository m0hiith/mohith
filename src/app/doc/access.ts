import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const sessionCookie = "document_session";
export const sessionSeconds = 30 * 60;
export const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
};

function equal(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function signingKey() {
  const key = process.env.DOC_SESSION_SECRET;
  return key && /^[a-f0-9]{64}$/i.test(key) ? key : undefined;
}

function sign(payload: string, key: string) {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function hasDocumentAccess(token?: string) {
  const key = signingKey();
  if (!token || !key) return false;
  const [expiry, nonce, signature, extra] = token.split(".");
  return extra === undefined && Boolean(nonce && signature)
    && Number(expiry) > Date.now()
    && equal(signature, sign(`${expiry}.${nonce}`, key));
}

let localAttempts = 0;
let localWindowEnds = 0;
const windowSeconds = 15 * 60;
const maxAttempts = 5;

async function takeAttempt() {
  const endpoint = process.env.DOC_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.DOC_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  if (endpoint && token) {
    const script = "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end; return n";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(["EVAL", script, "portfolio:doc:pin-attempts", "1", String(windowSeconds)]),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    const { result } = await response.json();
    if (!response.ok || !Number.isInteger(result) || result < 1) throw new Error("Rate limiter unavailable");
    return result <= maxAttempts;
  }

  if (process.env.NODE_ENV !== "development") throw new Error("Rate limiter unavailable");
  if (Date.now() >= localWindowEnds) {
    localAttempts = 0;
    localWindowEnds = Date.now() + windowSeconds * 1000;
  }
  return ++localAttempts <= maxAttempts;
}

export async function unlockDocuments(pin: string) {
  const expected = process.env.DOC_PIN;
  const key = signingKey();
  const storageConfigured = process.env.DOC_FILES_DIR ||
    (process.env.BLOB_STORE_ID && process.env.BLOB_READ_WRITE_TOKEN);
  if (!key || !expected || !/^\d{4}$/.test(expected) || !storageConfigured) {
    return { error: "unavailable" };
  }

  try {
    if (!(await takeAttempt())) return { error: "limited" };
  } catch {
    return { error: "unavailable" };
  }

  if (!equal(pin, expected)) return { error: "invalid" };
  const payload = `${Date.now() + sessionSeconds * 1000}.${randomBytes(16).toString("hex")}`;
  return { token: `${payload}.${sign(payload, key)}` };
}
