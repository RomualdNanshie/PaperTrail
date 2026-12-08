import test from "node:test";
import assert from "node:assert/strict";
import { getMissingDocuments, getService, services } from "./services.js";

test("service catalogue contains the four requested citizen services", () => {
  assert.deepEqual(
    services.map((service) => service.code),
    ["national_id", "birth_certificate", "land_title", "location_permit"]
  );
});

test("each service has a non-empty starter checklist and explicit guidance", () => {
  for (const service of services) {
    assert.ok(service.requiredDocuments.length > 0, `${service.code} has required documents`);
    assert.ok(service.guidance.includes("confirm") || service.guidance.includes("varies"), `${service.code} has a checklist qualification`);
  }
});

test("service lookup rejects unknown codes", () => {
  assert.equal(getService("land_title").office, "land-registry");
  assert.equal(getService("unknown"), undefined);
});

test("submission checklist reports only required documents that are missing", () => {
  const service = getService("national_id");
  assert.deepEqual(
    getMissingDocuments(service, ["identity_photo"]).map((document) => document.type),
    ["birth_certificate"]
  );
  assert.deepEqual(getMissingDocuments(service, ["identity_photo", "birth_certificate"]), []);
});
