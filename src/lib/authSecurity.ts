// Cryptographic password hashing, verification & session integrity helpers

const PBKDF2_PREFIX = "pbkdf2_v1$";
const PBKDF2_ITERATIONS = 100000;
const LEGACY_SALT = "_fib_salt_2026";
const SESSION_SALT = ":fib_session_v2";

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPasswordPBKDF2(
  password: string,
  providedSaltHex?: string
): Promise<string> {
  let saltHex = providedSaltHex;
  if (!saltHex) {
    const saltBytes = new Uint8Array(16);
    crypto.getRandomValues(saltBytes);
    saltHex = bytesToHex(saltBytes);
  }

  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: enc.encode(saltHex),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256
  );

  // Match Node crypto.pbkdf2Sync(password, saltHexString, 100000, 32, 'sha256') where salt is UTF-8 hex string
  const derivedHex = bytesToHex(new Uint8Array(derivedBits));
  return `${PBKDF2_PREFIX}${saltHex}$${derivedHex}`;
}

export async function hashPasswordLegacySHA256(password: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(password + LEGACY_SALT);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  return bytesToHex(new Uint8Array(hashBuffer));
}

export async function verifyPasswordHash(
  password: string,
  storedHash: string
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (!password || !storedHash || typeof storedHash !== "string") {
    return { valid: false, needsUpgrade: false };
  }

  if (storedHash.startsWith(PBKDF2_PREFIX)) {
    const parts = storedHash.slice(PBKDF2_PREFIX.length).split("$");
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { valid: false, needsUpgrade: false };
    }
    const [saltHex, expectedHex] = parts;
    const candidate = await hashPasswordPBKDF2(password, saltHex);
    const candidateHex = candidate.slice(PBKDF2_PREFIX.length + saltHex.length + 1);
    return { valid: constantTimeEqual(candidateHex, expectedHex), needsUpgrade: false };
  }

  // Legacy SHA-256 hex check (64 chars)
  const legacyCandidate = await hashPasswordLegacySHA256(password);
  const valid = constantTimeEqual(legacyCandidate, storedHash.trim().toLowerCase());
  return { valid, needsUpgrade: valid };
}

export async function computeSessionProof(
  email: string,
  passwordHash: string,
  expiresAt: number
): Promise<string> {
  const raw = `${email.toLowerCase().trim()}:${passwordHash}:${expiresAt}${SESSION_SALT}`;
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return bytesToHex(new Uint8Array(buf));
}

// Client-side login rate limiting (5 failed attempts -> 60s lockout)
const RATE_LIMIT_PREFIX = "fib_login_rl_";
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60 * 1000;

export function checkLoginRateLimit(email: string): { allowed: boolean; waitSeconds: number } {
  if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
    return { allowed: true, waitSeconds: 0 };
  }
  try {
    const key = RATE_LIMIT_PREFIX + email.toLowerCase().trim();
    const raw = sessionStorage.getItem(key);
    if (!raw) return { allowed: true, waitSeconds: 0 };
    const data = JSON.parse(raw);
    if (data.lockedUntil && Date.now() < data.lockedUntil) {
      return {
        allowed: false,
        waitSeconds: Math.ceil((data.lockedUntil - Date.now()) / 1000),
      };
    }
    if (data.lockedUntil && Date.now() >= data.lockedUntil) {
      sessionStorage.removeItem(key);
    }
    return { allowed: true, waitSeconds: 0 };
  } catch {
    return { allowed: true, waitSeconds: 0 };
  }
}

export function recordFailedLogin(email: string): { locked: boolean; waitSeconds: number } {
  if (typeof window === "undefined" || typeof sessionStorage === "undefined") {
    return { locked: false, waitSeconds: 0 };
  }
  try {
    const key = RATE_LIMIT_PREFIX + email.toLowerCase().trim();
    const raw = sessionStorage.getItem(key);
    const prev = raw ? JSON.parse(raw) : { count: 0 };
    const count = (prev.count || 0) + 1;
    if (count >= MAX_ATTEMPTS) {
      const lockedUntil = Date.now() + LOCKOUT_MS;
      sessionStorage.setItem(key, JSON.stringify({ count, lockedUntil }));
      return { locked: true, waitSeconds: Math.ceil(LOCKOUT_MS / 1000) };
    }
    sessionStorage.setItem(key, JSON.stringify({ count }));
    return { locked: false, waitSeconds: 0 };
  } catch {
    return { locked: false, waitSeconds: 0 };
  }
}

export function clearLoginRateLimit(email: string): void {
  if (typeof window === "undefined" || typeof sessionStorage === "undefined") return;
  try {
    sessionStorage.removeItem(RATE_LIMIT_PREFIX + email.toLowerCase().trim());
  } catch {}
}
