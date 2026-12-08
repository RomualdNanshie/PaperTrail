import test from "node:test";
import assert from "node:assert/strict";
import { canAccessDocument } from "./server.js";

const document = {
  citizen_id: "citizen-1",
  assigned_agent: "agent-1",
  target_office: "civil-registry",
  request_status: "forwarded"
};

test("document access is limited to its owner, assigned agent, target office, and admin", () => {
  assert.equal(canAccessDocument({ id: "citizen-1", role: "citizen" }, document), true);
  assert.equal(canAccessDocument({ id: "agent-1", role: "agent" }, document), true);
  assert.equal(canAccessDocument({ id: "agent-2", role: "agent" }, document), false);
  assert.equal(canAccessDocument({ id: "office-1", role: "office", office_code: "civil-registry" }, document), true);
  assert.equal(canAccessDocument({ id: "office-2", role: "office", office_code: "land-registry" }, document), false);
  assert.equal(canAccessDocument({ id: "admin-1", role: "admin" }, document), true);
});

test("documents are available to each office in the current request route", () => {
  const routedDocument = { ...document, office_codes: ["civil-registry", "mayor-office"] };
  assert.equal(canAccessDocument({ id: "office-1", role: "office", office_code: "civil-registry" }, routedDocument), true);
  assert.equal(canAccessDocument({ id: "office-2", role: "office", office_code: "mayor-office" }, routedDocument), true);
  assert.equal(canAccessDocument({ id: "office-3", role: "office", office_code: "land-registry" }, routedDocument), false);
});

test("agents can inspect unclaimed submissions but not another agent's assigned documents", () => {
  const unclaimed = { ...document, assigned_agent: null, request_status: "submitted" };
  assert.equal(canAccessDocument({ id: "agent-2", role: "agent" }, unclaimed), true);
  assert.equal(canAccessDocument({ id: "agent-2", role: "agent" }, { ...unclaimed, request_status: "claimed" }), false);
});
