import test from "node:test";
import assert from "node:assert/strict";
import { isValidPassword, validateJwtSecret } from "../src/config/auth.js";

test("requires a JWT secret with at least 32 bytes", () => {
  assert.throws(() => validateJwtSecret(undefined), /JWT_SECRET/);
  assert.throws(() => validateJwtSecret("short"), /JWT_SECRET/);
  assert.throws(() => validateJwtSecret("messmate_default_secure_secret_2026_key"), /JWT_SECRET/);
  assert.equal(validateJwtSecret("a".repeat(32)), "a".repeat(32));
});

test("requires passwords of at least 12 characters within bcrypt's byte limit", () => {
  assert.equal(isValidPassword("short"), false);
  assert.equal(isValidPassword("long-enough-password"), true);
  assert.equal(isValidPassword("é".repeat(36)), true);
  assert.equal(isValidPassword("é".repeat(37)), false);
});
