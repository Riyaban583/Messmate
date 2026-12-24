import test from "node:test";
import assert from "node:assert/strict";
import { isValidPassword, validateJwtSecret } from "../src/config/auth.js";
import { isCollegeStudentEmail } from "../src/utils/validateEmail.js";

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

test("allows only RTU college student email format for batches 2023-2026", () => {
  assert.equal(isCollegeStudentEmail("shahanaj.23cse454@rtu.ac.in"), true);
  assert.equal(isCollegeStudentEmail("student.24ece123@rtu.ac.in"), true);
  assert.equal(isCollegeStudentEmail("student.25me456@rtu.ac.in"), true);
  assert.equal(isCollegeStudentEmail("student.26cse789@rtu.ac.in"), true);
  assert.equal(isCollegeStudentEmail("student.22cse454@rtu.ac.in"), false);
  assert.equal(isCollegeStudentEmail("student@gmail.com"), false);
  assert.equal(isCollegeStudentEmail("student.24@rtu.ac.in"), false);
});
