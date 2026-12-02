import test from "node:test";
import assert from "node:assert/strict";
import { createToken, hashPassword, validatePassword, verifyPassword, verifyToken } from "./security.js";

test("password policy requires length, mixed case, and a digit", () => {
  assert.equal(validatePassword("LongPassword123"), true);
  assert.equal(validatePassword("short1A"), false);
  assert.equal(validatePassword("alllowercase123"), false);
});

test("password hashes verify without storing plaintext", async () => {
  const hash = await hashPassword("LongPassword123");
  assert.match(hash, /^scrypt\$16384\$/);
  assert.equal(hash.includes("LongPassword123"), false);
  assert.equal(await verifyPassword("LongPassword123", hash), true);
  assert.equal(await verifyPassword("WrongPassword123", hash), false);
});

test("JWTs are signed, tamper-evident, and expire", () => {
  const secret = "test-secret-long-enough-to-satisfy-the-application";
  const now = Date.UTC(2026, 0, 1);
  const token = createToken({ id: "citizen-1", role: "citizen" }, secret, now);
  assert.equal(verifyToken(token, secret, now).sub, "citizen-1");
  assert.equal(verifyToken(`${token.slice(0, -1)}x`, secret, now), null);
  assert.equal(verifyToken(token, secret, now + 9 * 60 * 60 * 1000), null);
});
