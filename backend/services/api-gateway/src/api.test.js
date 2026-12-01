import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { newDb } from "pg-mem";
import { buildApp } from "./server.js";
import { createToken, hashPassword } from "./security.js";

async function createTestPool() {
  const database = newDb();
  const migration = await readFile(new URL("../migrations/001_initial.sql", import.meta.url), "utf8");
  database.public.none(migration);
  database.public.none(
    `INSERT INTO offices (code, name, service_code, region, municipality) VALUES
      ('identity-littoral', 'Littoral Identity Office', 'national_id', 'Littoral', 'Douala'),
      ('identity-northwest', 'North-West Identity Office', 'national_id', 'North-West', 'Bamenda')`
  );
  const { Pool } = database.adapters.createPg();
  return new Pool();
}

async function insertStaff(pool, role, officeCode = null) {
  const user = {
    id: randomUUID(),
    email: `${role}-${officeCode || "central"}-${randomUUID()}@example.test`,
    passwordHash: await hashPassword("StrongTestPassword123"),
    role,
    officeCode,
    fullName: `Test ${role}`,
    dateOfBirth: "1990-01-01",
    placeOfBirth: "Yaounde",
    gender: "Not specified",
    phone: "600000000",
    region: "Centre"
  };
  await pool.query(
    `INSERT INTO users (id, email, password_hash, role, office_code, full_name, date_of_birth, place_of_birth, gender, phone, region)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [user.id, user.email, user.passwordHash, user.role, user.officeCode, user.fullName, user.dateOfBirth, user.placeOfBirth, user.gender, user.phone, user.region]
  );
  return { ...user, token: createToken({ id: user.id, role, office_code: officeCode }, "integration-test-secret-with-at-least-32-characters") };
}

function multipartPdf(fileName) {
  const boundary = "papertrail-test-boundary";
  const payload = [
    `--${boundary}`,
    `Content-Disposition: form-data; name="file"; filename="${fileName}"`,
    "Content-Type: application/pdf",
    "",
    "%PDF-1.4\nTest fixture",
    `--${boundary}--`,
    ""
  ].join("\r\n");
  return {
    payload,
    headers: { "content-type": `multipart/form-data; boundary=${boundary}` }
  };
}

test("citizen request is routed through an agent and office-scoped review before updates are relayed", async () => {
  const pool = await createTestPool();
  const storageDirectory = await mkdtemp(path.join(os.tmpdir(), "papertrail-api-test-"));
  const app = await buildApp({
    pool,
    storageDirectory,
    jwtSecret: "integration-test-secret-with-at-least-32-characters"
  });
  try {
    const registration = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        fullName: "Citizen Test",
        email: "citizen@example.test",
        password: "CitizenPassword123",
        passwordAcknowledged: true,
        dateOfBirth: "1995-02-10",
        placeOfBirth: "Douala",
        gender: "Female",
        phone: "699000000",
        region: "Littoral",
        motherName: "Parent One"
      }
    });
    assert.equal(registration.statusCode, 201);
    const citizen = registration.json();
    const agent = await insertStaff(pool, "agent");
    const centreOffice = await insertStaff(pool, "office", "identity-office");
    const littoralOffice = await insertStaff(pool, "office", "identity-littoral");
    const northWestOffice = await insertStaff(pool, "office", "identity-northwest");
    const auth = { authorization: `Bearer ${citizen.token}` };

    const missingSiteLocation = await app.inject({
      method: "POST",
      url: "/v1/requests",
      headers: auth,
      payload: { serviceCode: "location_permit" }
    });
    assert.equal(missingSiteLocation.statusCode, 400);
    assert.equal(missingSiteLocation.json().error.code, "LOCATION_REQUIRED");

    const offices = await app.inject({ method: "GET", url: "/v1/offices?serviceCode=national_id" });
    assert.equal(offices.statusCode, 200);
    assert.equal(offices.json().offices.length, 3);

    const draftResponse = await app.inject({
      method: "POST",
      url: "/v1/requests",
      headers: auth,
      payload: { serviceCode: "national_id", details: { description: "First application" } }
    });
    assert.equal(draftResponse.statusCode, 201);
    const requestId = draftResponse.json().request.id;

    const missingDocuments = await app.inject({
      method: "POST",
      url: `/v1/requests/${requestId}/submit`,
      headers: auth
    });
    assert.equal(missingDocuments.statusCode, 400);
    assert.equal(missingDocuments.json().error.code, "DOCUMENTS_MISSING");

    for (const documentType of ["birth_certificate", "identity_photo"]) {
      const upload = multipartPdf(`${documentType}.pdf`);
      const response = await app.inject({
        method: "POST",
        url: `/v1/requests/${requestId}/documents?type=${documentType}`,
        headers: { ...auth, ...upload.headers },
        payload: upload.payload
      });
      assert.equal(response.statusCode, 201, response.body);
    }

    const submitted = await app.inject({
      method: "POST",
      url: `/v1/requests/${requestId}/submit`,
      headers: auth
    });
    assert.equal(submitted.statusCode, 202, submitted.body);
    const claim = await app.inject({
      method: "POST",
      url: `/v1/agent/requests/${requestId}/claim`,
      headers: { authorization: `Bearer ${agent.token}` }
    });
    assert.equal(claim.statusCode, 200);

    const wrongServiceOffice = await app.inject({
      method: "POST",
      url: `/v1/agent/requests/${requestId}/forward`,
      headers: { authorization: `Bearer ${agent.token}` },
      payload: { officeCodes: ["civil-registry"], routingMode: "parallel" }
    });
    assert.equal(wrongServiceOffice.statusCode, 400);
    assert.equal(wrongServiceOffice.json().error.code, "INVALID_OFFICE");

    const forward = await app.inject({
      method: "POST",
      url: `/v1/agent/requests/${requestId}/forward`,
      headers: { authorization: `Bearer ${agent.token}` },
      payload: { officeCodes: ["identity-office", "identity-littoral"], routingMode: "parallel" }
    });
    assert.equal(forward.statusCode, 200);

    const unrelatedOfficeQueue = await app.inject({
      method: "GET",
      url: "/v1/office/requests",
      headers: { authorization: `Bearer ${northWestOffice.token}` }
    });
    assert.equal(unrelatedOfficeQueue.statusCode, 200);
    assert.equal(unrelatedOfficeQueue.json().requests.length, 0);

    const centreOfficeQueue = await app.inject({
      method: "GET",
      url: "/v1/office/requests",
      headers: { authorization: `Bearer ${centreOffice.token}` }
    });
    assert.equal(centreOfficeQueue.statusCode, 200);
    assert.equal(centreOfficeQueue.json().requests.length, 1);
    const correctOfficeQueue = await app.inject({
      method: "GET",
      url: "/v1/office/requests",
      headers: { authorization: `Bearer ${littoralOffice.token}` }
    });
    assert.equal(correctOfficeQueue.statusCode, 200);
    assert.equal(correctOfficeQueue.json().requests.length, 1);

    const centreUpdate = await app.inject({
      method: "POST",
      url: `/v1/office/requests/${requestId}/update`,
      headers: { authorization: `Bearer ${centreOffice.token}` },
      payload: { status: "in_progress", message: "Initial review is under way.", eta: "2026-12-10" }
    });
    assert.equal(centreUpdate.statusCode, 200);
    const officeUpdate = await app.inject({
      method: "POST",
      url: `/v1/office/requests/${requestId}/update`,
      headers: { authorization: `Bearer ${littoralOffice.token}` },
      payload: { status: "requires_information", message: "Please add the requested family record.", eta: "2026-12-15" }
    });
    assert.equal(officeUpdate.statusCode, 200);

    const agentUpdates = await app.inject({
      method: "GET",
      url: `/v1/agent/requests/${requestId}/office-updates`,
      headers: { authorization: `Bearer ${agent.token}` }
    });
    assert.equal(agentUpdates.statusCode, 200);
    assert.equal(agentUpdates.json().updates.length, 2);
    for (const update of agentUpdates.json().updates) {
      const relay = await app.inject({
        method: "POST",
        url: `/v1/agent/requests/${requestId}/relay`,
        headers: { authorization: `Bearer ${agent.token}` },
        payload: { officeUpdateId: update.id }
      });
      assert.equal(relay.statusCode, 200);
    }

    const citizenList = await app.inject({ method: "GET", url: "/v1/requests", headers: auth });
    assert.equal(citizenList.statusCode, 200);
    assert.equal(citizenList.json().requests[0].status, "requires_information");

    const reply = await app.inject({
      method: "POST",
      url: `/v1/requests/${requestId}/respond`,
      headers: auth,
      payload: { message: "I have attached the requested family document." }
    });
    assert.equal(reply.statusCode, 202);

    const agentQueue = await app.inject({
      method: "GET",
      url: "/v1/agent/requests",
      headers: { authorization: `Bearer ${agent.token}` }
    });
    assert.equal(agentQueue.statusCode, 200);
    assert.equal(agentQueue.json().requests[0].latest_citizen_response, "I have attached the requested family document.");

    const sequentialRoute = await app.inject({
      method: "POST",
      url: `/v1/agent/requests/${requestId}/forward`,
      headers: { authorization: `Bearer ${agent.token}` },
      payload: { officeCodes: ["identity-office", "identity-littoral"], routingMode: "sequential" }
    });
    assert.equal(sequentialRoute.statusCode, 200);
    let activeOfficeQueue = await app.inject({
      method: "GET",
      url: "/v1/office/requests",
      headers: { authorization: `Bearer ${centreOffice.token}` }
    });
    assert.equal(activeOfficeQueue.json().requests.length, 1);
    const queuedNextOffice = await app.inject({
      method: "GET",
      url: "/v1/office/requests",
      headers: { authorization: `Bearer ${littoralOffice.token}` }
    });
    assert.equal(queuedNextOffice.json().requests.length, 0);
    const firstApproval = await app.inject({
      method: "POST",
      url: `/v1/office/requests/${requestId}/update`,
      headers: { authorization: `Bearer ${centreOffice.token}` },
      payload: { status: "approved", message: "First office validation is complete.", eta: "2026-12-12" }
    });
    assert.equal(firstApproval.statusCode, 200);
    activeOfficeQueue = await app.inject({
      method: "GET",
      url: "/v1/office/requests",
      headers: { authorization: `Bearer ${littoralOffice.token}` }
    });
    assert.equal(activeOfficeQueue.json().requests.length, 1);
    const finalApproval = await app.inject({
      method: "POST",
      url: `/v1/office/requests/${requestId}/update`,
      headers: { authorization: `Bearer ${littoralOffice.token}` },
      payload: { status: "approved", message: "Second office validation is complete.", eta: "2026-12-14" }
    });
    assert.equal(finalApproval.statusCode, 200);
    assert.equal(finalApproval.json().request.status, "approved");

    const otherCitizen = await app.inject({
      method: "POST",
      url: "/v1/auth/register",
      payload: {
        fullName: "Other Citizen",
        email: "other@example.test",
        password: "OtherPassword123",
        passwordAcknowledged: true,
        dateOfBirth: "1992-02-10",
        placeOfBirth: "Bamenda",
        gender: "Male",
        phone: "677000000",
        region: "North-West"
      }
    });
    const otherToken = otherCitizen.json().token;
    const otherAccess = await app.inject({
      method: "GET",
      url: `/v1/requests/${requestId}`,
      headers: { authorization: `Bearer ${otherToken}` }
    });
    assert.equal(otherAccess.statusCode, 404);
  } finally {
    await app.close();
    await rm(storageDirectory, { recursive: true, force: true });
  }
});
