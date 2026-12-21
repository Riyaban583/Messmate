import test from "node:test";
import assert from "node:assert/strict";
import { validateAdminComplaintUpdate } from "../src/utils/complaintValidation.js";

test("accepts valid status-only, response-only, and combined admin updates", () => {
  assert.equal(validateAdminComplaintUpdate({ status: "Under Review" }), null);
  assert.equal(validateAdminComplaintUpdate({ adminResponse: "We are looking into this." }), null);
  assert.equal(
    validateAdminComplaintUpdate({ status: "Resolved", adminResponse: "Fixed." }),
    null
  );
});

test("rejects empty or invalid admin complaint updates", () => {
  assert.match(validateAdminComplaintUpdate({}), /Provide a status/);
  assert.match(validateAdminComplaintUpdate({ status: "Unknown" }), /Status must be/);
  assert.match(validateAdminComplaintUpdate({ adminResponse: 12 }), /must be text/);
  assert.match(validateAdminComplaintUpdate({ adminResponse: "x".repeat(1001) }), /1000 characters/);
});
