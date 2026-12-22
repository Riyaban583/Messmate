import test from "node:test";
import assert from "node:assert/strict";
import {
  ADMIN_POSITIONS,
  COMPLAINT_CATEGORIES,
  STAFF_ROLES,
  validateRejectionPayload,
  validateResolutionSubmission,
  validateStaffProgressUpdate,
} from "../src/utils/complaintValidation.js";
import { restrictTo } from "../src/middleware/roleMiddleware.js";
import { isMissingSchemaError } from "../src/utils/supabaseHelpers.js";

test("STAFF_ROLES, ADMIN_POSITIONS, and COMPLAINT_CATEGORIES include expected mess domains", () => {
  assert.ok(STAFF_ROLES.includes("Mess Worker"));
  assert.ok(STAFF_ROLES.includes("Mess Supervisor"));
  assert.ok(STAFF_ROLES.includes("Mess In-Charge"));
  assert.ok(ADMIN_POSITIONS.includes("Mess Warden"));
  assert.ok(ADMIN_POSITIONS.includes("Hostel Warden"));
  for (const cat of [
    "Food Quality",
    "Food Hygiene",
    "Water Issues",
    "Cleaning",
    "Mess Infrastructure",
    "Food Quantity",
    "Other",
  ]) {
    assert.ok(COMPLAINT_CATEGORIES.includes(cat));
  }
});

test("validateStaffProgressUpdate prevents staff from marking complaints Resolved directly", () => {
  assert.equal(validateStaffProgressUpdate({ note: "Checking water purifier valve", status: "In Progress" }), null);
  assert.ok(validateStaffProgressUpdate({ note: "Fixed", status: "Resolved" }));
  assert.ok(validateStaffProgressUpdate({ note: "Done", status: "RESOLVED_PENDING_APPROVAL" }));
  assert.ok(validateStaffProgressUpdate({ note: "   ", status: "In Progress" }));
});

test("validateResolutionSubmission enforces description and uploaded photo/video proof", () => {
  assert.equal(
    validateResolutionSubmission({
      resolutionDescription: "Sanitized the dining counter and replaced water filter.",
      fileCount: 1,
    }),
    null
  );
  assert.ok(
    validateResolutionSubmission({
      resolutionDescription: "Cleaned counter.",
      fileCount: 0,
    })
  );
  assert.ok(
    validateResolutionSubmission({
      resolutionDescription: "",
      fileCount: 2,
    })
  );
});

test("validateRejectionPayload requires an admin rejection reason", () => {
  assert.equal(validateRejectionPayload({ rejectionReason: "Area still wet in photo." }), null);
  assert.ok(validateRejectionPayload({ rejectionReason: "" }));
  assert.ok(validateRejectionPayload({ rejectionReason: "   " }));
});

test("restrictTo blocks unauthorized roles across student, staff, and admin", () => {
  const invokeMiddleware = (allowedRoles, userRole) => {
    const req = { user: { id: "u1", role: userRole } };
    let statusCode = 200;
    let body = null;
    let nextCalled = false;
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        body = payload;
        return this;
      },
    };
    restrictTo(...allowedRoles)(req, res, () => {
      nextCalled = true;
    });
    return { statusCode, body, nextCalled };
  };

  assert.equal(invokeMiddleware(["admin"], "staff").statusCode, 403);
  assert.equal(invokeMiddleware(["admin"], "staff").nextCalled, false);
  assert.equal(invokeMiddleware(["staff"], "student").statusCode, 403);
  assert.equal(invokeMiddleware(["staff"], "admin").statusCode, 403);
  assert.equal(invokeMiddleware(["staff"], "staff").nextCalled, true);
  assert.equal(invokeMiddleware(["admin"], "admin").nextCalled, true);
  assert.equal(invokeMiddleware(["student"], "student").nextCalled, true);
});

test("isMissingSchemaError detects Supabase missing column or table errors", () => {
  assert.equal(isMissingSchemaError({ code: "PGRST204", message: "Could not find column" }), true);
  assert.equal(isMissingSchemaError({ code: "42P01", message: "relation does not exist" }), true);
  assert.equal(isMissingSchemaError({ code: "23505", message: "duplicate key" }), false);
});
