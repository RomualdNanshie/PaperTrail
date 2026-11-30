import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);

function base64Url(value) {
  return Buffer.from(value).toString("base64url");
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const derivedKey = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$${salt.toString("base64url")}$${Buffer.from(derivedKey).toString("base64url")}`;
}

export async function verifyPassword(password, encoded) {
  const [algorithm, cost, saltValue, keyValue] = encoded.split("$");
  if (algorithm !== "scrypt" || cost !== "16384" || !saltValue || !keyValue) return false;
  const expected = Buffer.from(keyValue, "base64url");
  const actual = Buffer.from(await scrypt(password, Buffer.from(saltValue, "base64url"), expected.length, {
    N: 16384,
    r: 8,
    p: 1
  }));
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function createToken(user, secret, now = Date.now()) {
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64Url(JSON.stringify({
    sub: user.id,
    role: user.role,
    officeCode: user.office_code || null,
    iat: Math.floor(now / 1000),
    exp: Math.floor(now / 1000) + 60 * 60 * 8
  }));
  const signingInput = `${header}.${payload}`;
  const signature = createHmac("sha256", secret).update(signingInput).digest("base64url");
  return `${signingInput}.${signature}`;
}

export function verifyToken(token, secret, now = Date.now()) {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signature] = parts;
  const expected = createHmac("sha256", secret).update(`${headerPart}.${payloadPart}`).digest();
  let actual;
  try {
    actual = Buffer.from(signature, "base64url");
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8"));
    if (header.alg !== "HS256" || typeof payload.exp !== "number" || payload.exp <= Math.floor(now / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function validatePassword(password) {
  return typeof password === "string"
    && password.length >= 12
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password);
}
