import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import multipart from "@fastify/multipart";
import pg from "pg";
import {
  createReadStream,
  promises as fs
} from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createToken, hashPassword, validatePassword, verifyPassword, verifyToken } from "./security.js";
import { getMissingDocuments, getService, services } from "./services.js";

const { Pool } = pg;
const MAX_FILE_SIZE = 12 * 1024 * 1024;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

function httpError(statusCode, code, message) {
  return Object.assign(new Error(message), { statusCode, code });
}

function requireValue(value, label, maxLength = 200) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    throw httpError(400, "INVALID_INPUT", `${label} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
    && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
}

function getFileExtension(mimeType) {
  return {
    "application/pdf": ".pdf",
    "image/jpeg": ".jpg",
    "image/png": ".png"
  }[mimeType];
}

function detectMimeType(buffer) {
  if (buffer.subarray(0, 5).toString("ascii") === "%PDF-") return "application/pdf";
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  return null;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    officeCode: user.office_code || null,
    fullName: user.full_name,
    dateOfBirth: user.date_of_birth,
    placeOfBirth: user.place_of_birth,
    gender: user.gender,
    phone: user.phone,
    region: user.region,
    nationality: user.nationality || "Cameroonian",
    motherName: user.mother_name || "",
    fatherName: user.father_name || ""
  };
}

function publicDocument(document) {
  return {
    id: document.id,
    type: document.document_type,
    name: document.original_name,
    mimeType: document.mime_type,
    size: Number(document.byte_size),
    createdAt: document.created_at
  };
}

export function canAccessDocument(principal, document) {
  if (principal.id === document.citizen_id) return true;
  if (principal.role === "admin") return true;
  if (principal.role === "agent") {
    return principal.id === document.assigned_agent
      || (document.assigned_agent === null && document.request_status === "submitted");
  }
  return principal.role === "office"
    && (principal.office_code === document.target_office || (document.office_codes || []).includes(principal.office_code));
}

export async function buildApp({ pool, jwtSecret, storageDirectory } = {}) {
  const secret = jwtSecret || process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }
  if (!pool) throw new Error("A PostgreSQL pool is required.");
  const uploads = storageDirectory || process.env.UPLOAD_DIR || path.resolve(__dirname, "../uploads");
  await fs.mkdir(uploads, { recursive: true });

  const app = Fastify({ logger: true, bodyLimit: MAX_FILE_SIZE + 1024 * 1024 });
  app.decorateRequest("principal", null);
  await app.register(cors, { origin: process.env.CORS_ORIGIN || "http://localhost:3000" });
  await app.register(helmet);
  await app.register(multipart, {
    limits: { fileSize: MAX_FILE_SIZE, files: 1, fields: 4 }
  });

  app.setErrorHandler((error, request, reply) => {
    request.log.error({ err: error }, "Request failed");
    const statusCode = Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 600
      ? error.statusCode
      : 500;
    reply.status(statusCode).send({
      error: {
        code: error.code || "INTERNAL_ERROR",
        message: statusCode === 500 ? "An unexpected error occurred." : error.message,
        requestId: request.id
      }
    });
  });

  app.addHook("preHandler", async (request, reply) => {
    const pathName = request.url.split("?")[0];
    if (
      !pathName.startsWith("/v1/")
      || pathName === "/v1/services"
      || pathName === "/v1/offices"
      || pathName.startsWith("/v1/auth/")
    ) return;
    const authorization = request.headers.authorization;
    const match = typeof authorization === "string" && authorization.match(/^Bearer (.+)$/);
    const claims = match && verifyToken(match[1], secret);
    if (!claims) {
      return reply.code(401).send({ error: { code: "UNAUTHENTICATED", message: "Please sign in again." } });
    }
    const result = await pool.query(
      "SELECT id, email, role, office_code, full_name, date_of_birth, place_of_birth, gender, phone, region, nationality, mother_name, father_name FROM users WHERE id = $1",
      [claims.sub]
    );
    if (!result.rows[0]) {
      return reply.code(401).send({ error: { code: "UNAUTHENTICATED", message: "Account is unavailable." } });
    }
    request.principal = result.rows[0];
  });

  function authorize(request, roles) {
    if (!request.principal) throw httpError(401, "UNAUTHENTICATED", "Please sign in.");
    if (!roles.includes(request.principal.role)) throw httpError(403, "FORBIDDEN", "You do not have permission to perform this action.");
  }

  async function audit(request, action, resourceType, resourceId, outcome = "success", actorId = request.principal?.id || null) {
    await pool.query(
      `INSERT INTO audit_events (id, actor_id, action, resource_type, resource_id, outcome, request_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [randomUUID(), actorId, action, resourceType, resourceId || null, outcome, request.id]
    );
  }

  async function getRequest(requestId) {
    const result = await pool.query("SELECT * FROM service_requests WHERE id = $1", [requestId]);
    if (!result.rows[0]) throw httpError(404, "NOT_FOUND", "Request was not found.");
    return result.rows[0];
  }

  async function documentsFor(requestId) {
    const result = await pool.query(
      `SELECT id, document_type, original_name, mime_type, byte_size, created_at
       FROM request_documents WHERE request_id = $1 ORDER BY created_at`,
      [requestId]
    );
    return result.rows.map(publicDocument);
  }

  async function documentsByRequest(rows) {
    if (!rows.length) return new Map();
    const placeholders = rows.map((_row, index) => `$${index + 1}`).join(", ");
    const result = await pool.query(
      `SELECT request_id, id, document_type, original_name, mime_type, byte_size, created_at
       FROM request_documents WHERE request_id IN (${placeholders}) ORDER BY created_at`,
      rows.map((row) => row.id)
    );
    const grouped = new Map(rows.map((row) => [row.id, []]));
    for (const document of result.rows) grouped.get(document.request_id)?.push(publicDocument(document));
    return grouped;
  }

  async function updatesByRequest(rows, audience) {
    if (!rows.length) return new Map();
    const placeholders = rows.map((_row, index) => `$${index + 2}`).join(", ");
    const result = await pool.query(
      `SELECT request_id, id, status, message, eta, created_at FROM request_updates
       WHERE audience = $1 AND request_id IN (${placeholders}) ORDER BY created_at`,
      [audience, ...rows.map((row) => row.id)]
    );
    const grouped = new Map(rows.map((row) => [row.id, []]));
    for (const update of result.rows) grouped.get(update.request_id)?.push(update);
    return grouped;
  }

  async function officeTasksByRequest(rows) {
    if (!rows.length) return new Map();
    const placeholders = rows.map((_row, index) => `$${index + 1}`).join(", ");
    const result = await pool.query(
      `SELECT request_id, route_version, office_code, stage, status, eta
       FROM request_office_tasks WHERE request_id IN (${placeholders}) ORDER BY stage, created_at`,
      rows.map((row) => row.id)
    );
    const versions = new Map(rows.map((row) => [row.id, row.route_version || 0]));
    const grouped = new Map(rows.map((row) => [row.id, []]));
    for (const task of result.rows) {
      if (task.route_version === versions.get(task.request_id)) {
        grouped.get(task.request_id)?.push(task);
      }
    }
    return grouped;
  }

  async function assertAgentOwns(request, requestId) {
    const row = await getRequest(requestId);
    if (row.assigned_agent !== request.principal.id) throw httpError(403, "FORBIDDEN", "Claim this request before acting on it.");
    return row;
  }

  app.get("/health", async () => ({ status: "ok", service: "api-gateway" }));
  app.get("/ready", async (_request, reply) => {
    try {
      await pool.query("SELECT 1");
      return { status: "ready", dependencies: ["postgres"] };
    } catch (error) {
      reply.code(503);
      return { status: "not_ready", dependencies: ["postgres"], detail: error.message };
    }
  });
  app.get("/v1/services", async () => services);
  app.get("/v1/offices", async (request) => {
    const serviceCode = request.query.serviceCode;
    if (serviceCode && !getService(serviceCode)) throw httpError(400, "INVALID_SERVICE", "Choose a service from the service catalogue.");
    const result = await pool.query(
      `SELECT code, name, service_code AS "serviceCode", region, municipality
       FROM offices WHERE active = true AND ($1::text IS NULL OR service_code = $1)
       ORDER BY region, municipality, name`,
      [serviceCode || null]
    );
    return { offices: result.rows };
  });

  app.post("/v1/auth/register", async (request, reply) => {
    const body = request.body || {};
    const fullName = requireValue(body.fullName, "Full name", 160);
    const email = requireValue(body.email, "Email", 254).toLowerCase();
    const dateOfBirth = body.dateOfBirth;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, "INVALID_EMAIL", "Enter a valid email address.");
    if (!validDate(dateOfBirth) || dateOfBirth >= new Date().toISOString().slice(0, 10)) {
      throw httpError(400, "INVALID_DATE", "Enter a valid date of birth in the past.");
    }
    if (!validatePassword(body.password)) {
      throw httpError(400, "WEAK_PASSWORD", "Use at least 12 characters with uppercase, lowercase, and a number.");
    }
    if (body.passwordAcknowledged !== true) {
      throw httpError(400, "PASSWORD_REMINDER_REQUIRED", "Confirm that you will keep your password safe and remember it.");
    }
    const user = {
      id: randomUUID(),
      email,
      passwordHash: await hashPassword(body.password),
      fullName,
      dateOfBirth,
      placeOfBirth: requireValue(body.placeOfBirth, "Place of birth", 120),
      gender: requireValue(body.gender, "Gender", 40),
      phone: requireValue(body.phone, "Phone number", 40),
      region: requireValue(body.region, "Region", 80),
      nationality: requireValue(body.nationality || "Cameroonian", "Nationality", 80),
      motherName: typeof body.motherName === "string" ? body.motherName.trim().slice(0, 160) : "",
      fatherName: typeof body.fatherName === "string" ? body.fatherName.trim().slice(0, 160) : ""
    };
    try {
      const result = await pool.query(
        `INSERT INTO users (id, email, password_hash, role, full_name, date_of_birth, place_of_birth, gender, phone, region, nationality, mother_name, father_name)
         VALUES ($1, $2, $3, 'citizen', $4, $5, $6, $7, $8, $9, $10, $11, $12)
         RETURNING id, email, role, office_code, full_name, date_of_birth, place_of_birth, gender, phone, region, nationality, mother_name, father_name`,
        [user.id, user.email, user.passwordHash, user.fullName, user.dateOfBirth, user.placeOfBirth, user.gender, user.phone, user.region, user.nationality, user.motherName, user.fatherName]
      );
      await audit(request, "account.register", "user", user.id);
      reply.code(201).send({ token: createToken(result.rows[0], secret), user: publicUser(result.rows[0]) });
    } catch (error) {
      if (error.code === "23505") throw httpError(409, "EMAIL_IN_USE", "An account already uses this email address.");
      throw error;
    }
  });

  app.post("/v1/auth/login", async (request, reply) => {
    const email = requireValue(request.body?.email, "Email", 254).toLowerCase();
    const password = request.body?.password;
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
    const user = result.rows[0];
    if (!user || typeof password !== "string" || !(await verifyPassword(password, user.password_hash))) {
      await audit(request, "account.login", "user", null, "denied", user?.id || null);
      throw httpError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
    }
    await audit(request, "account.login", "user", user.id);
    reply.send({ token: createToken(user, secret), user: publicUser(user) });
  });

  app.get("/v1/me", async (request) => {
    authorize(request, ["citizen", "agent", "office", "admin"]);
    return { user: publicUser(request.principal) };
  });

  app.post("/v1/admin/users", async (request, reply) => {
    authorize(request, ["admin"]);
    const body = request.body || {};
    if (!["agent", "office"].includes(body.role)) throw httpError(400, "INVALID_ROLE", "Only agent or office accounts can be provisioned here.");
    const email = requireValue(body.email, "Email", 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, "INVALID_EMAIL", "Enter a valid email address.");
    if (!validatePassword(body.password)) throw httpError(400, "WEAK_PASSWORD", "Use at least 12 characters with uppercase, lowercase, and a number.");
    const officeCode = body.role === "office" ? requireValue(body.officeCode, "Office code", 80) : null;
    if (officeCode) {
      const office = await pool.query("SELECT code FROM offices WHERE code = $1 AND active = true", [officeCode]);
      if (!office.rows[0]) throw httpError(400, "INVALID_OFFICE", "Choose an active office before creating its account.");
    }
    const result = await pool.query(
      `INSERT INTO users (id, email, password_hash, role, office_code, full_name, date_of_birth, place_of_birth, gender, phone, region)
       VALUES ($1, $2, $3, $4, $5, $6, '1970-01-01', 'Not applicable', 'Not specified', 'Not specified', 'Not specified')
       RETURNING id, email, role, office_code, full_name, date_of_birth, place_of_birth, gender, phone, region, nationality, mother_name, father_name`,
      [randomUUID(), email, await hashPassword(body.password), body.role, officeCode, requireValue(body.fullName, "Full name", 160)]
    );
    await audit(request, "staff.provision", "user", result.rows[0].id);
    reply.code(201).send({ user: publicUser(result.rows[0]) });
  });

  app.post("/v1/admin/offices", async (request, reply) => {
    authorize(request, ["admin"]);
    const body = request.body || {};
    if (!getService(body.serviceCode)) throw httpError(400, "INVALID_SERVICE", "Choose a service from the service catalogue.");
    const code = requireValue(body.code, "Office code", 80).toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]*$/.test(code)) throw httpError(400, "INVALID_OFFICE_CODE", "Office code must use lowercase letters, numbers, and hyphens.");
    const result = await pool.query(
      `INSERT INTO offices (code, name, service_code, region, municipality)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING code, name, service_code AS "serviceCode", region, municipality, active`,
      [
        code,
        requireValue(body.name, "Office name", 160),
        body.serviceCode,
        requireValue(body.region, "Region", 80),
        requireValue(body.municipality, "Municipality", 100)
      ]
    );
    await audit(request, "office.create", "office", null);
    reply.code(201).send({ office: result.rows[0] });
  });

  app.post("/v1/requests", async (request, reply) => {
    authorize(request, ["citizen"]);
    const body = request.body || {};
    const service = getService(body.serviceCode);
    if (!service) throw httpError(400, "INVALID_SERVICE", "Choose a service from the service catalogue.");
    const details = body.details && typeof body.details === "object" && !Array.isArray(body.details) ? body.details : {};
    const location = typeof body.location === "string" && body.location.trim()
      ? requireValue(body.location, "Location", 240)
      : "Not specified";
    if (["land_title", "location_permit"].includes(service.code) && location === "Not specified") {
      throw httpError(400, "LOCATION_REQUIRED", "Provide the property or site location for this service.");
    }
    const result = await pool.query(
      `INSERT INTO service_requests (id, citizen_id, service_code, location, details)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [randomUUID(), request.principal.id, service.code, location, JSON.stringify(details)]
    );
    await audit(request, "request.create", "service_request", result.rows[0].id);
    reply.code(201).send({ request: { ...result.rows[0], documents: [] } });
  });

  app.get("/v1/requests", async (request) => {
    authorize(request, ["citizen"]);
    const result = await pool.query(
      "SELECT * FROM service_requests WHERE citizen_id = $1 ORDER BY created_at DESC",
      [request.principal.id]
    );
    const [documents, updates] = await Promise.all([
      documentsByRequest(result.rows),
      updatesByRequest(result.rows, "citizen")
    ]);
    const requests = result.rows.map((row) => ({
      ...row,
      service_name: getService(row.service_code)?.name || row.service_code,
      documents: documents.get(row.id) || [],
      updates: updates.get(row.id) || [],
      status: row.public_status,
      eta: row.public_eta
    }));
    return { requests };
  });

  app.get("/v1/requests/:id", async (request) => {
    authorize(request, ["citizen"]);
    const row = await getRequest(request.params.id);
    if (row.citizen_id !== request.principal.id) throw httpError(404, "NOT_FOUND", "Request was not found.");
    const updates = await pool.query(
      `SELECT status, message, eta, created_at FROM request_updates
       WHERE request_id = $1 AND audience = 'citizen' ORDER BY created_at`,
      [row.id]
    );
    return {
      request: {
        id: row.id,
        serviceCode: row.service_code,
        status: row.public_status,
        location: row.location,
        details: row.details,
        eta: row.public_eta,
        createdAt: row.created_at,
        documents: await documentsFor(row.id),
        updates: updates.rows
      }
    };
  });

  app.post("/v1/requests/:id/documents", async (request, reply) => {
    authorize(request, ["citizen"]);
    const row = await getRequest(request.params.id);
    if (row.citizen_id !== request.principal.id || !["draft", "requires_information"].includes(row.status)) {
      throw httpError(409, "REQUEST_NOT_EDITABLE", "Documents can only be uploaded to your own draft or a request awaiting information.");
    }
    const documentType = requireValue(request.query.type, "Document type", 80);
    const service = getService(row.service_code);
    const allowed = [...service.requiredDocuments, ...service.optionalDocuments].some((item) => item.type === documentType);
    if (!allowed) throw httpError(400, "INVALID_DOCUMENT_TYPE", "This document type is not part of this service checklist.");
    const file = await request.file();
    if (!file) throw httpError(400, "FILE_REQUIRED", "Choose a document to upload.");
    const buffer = await file.toBuffer();
    const mimeType = detectMimeType(buffer);
    if (!mimeType) throw httpError(415, "UNSUPPORTED_FILE", "Upload a valid PDF, JPEG, or PNG file.");
    const storageKey = `${randomUUID()}${getFileExtension(mimeType)}`;
    const filePath = path.join(uploads, storageKey);
    await fs.writeFile(filePath, buffer, { flag: "wx", mode: 0o600 });
    const originalName = path.basename(file.filename || "upload")
      .split(String.fromCharCode(0)).join("")
      .split(String.fromCharCode(10)).join("")
      .split(String.fromCharCode(13)).join("")
      .slice(0, 180) || "upload";
    let replacedStorageKey;
    let uploadedDocument;
    try {
      const previous = await pool.query(
        "SELECT storage_key FROM request_documents WHERE request_id = $1 AND document_type = $2",
        [row.id, documentType]
      );
      replacedStorageKey = previous.rows[0]?.storage_key;
      const result = await pool.query(
        `INSERT INTO request_documents (id, request_id, owner_id, document_type, original_name, storage_key, mime_type, byte_size)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (request_id, document_type) DO UPDATE SET
           original_name = EXCLUDED.original_name,
           storage_key = EXCLUDED.storage_key,
           mime_type = EXCLUDED.mime_type,
           byte_size = EXCLUDED.byte_size,
           created_at = now()
         RETURNING id, document_type, original_name, mime_type, byte_size, created_at`,
        [randomUUID(), row.id, request.principal.id, documentType, originalName, storageKey, mimeType, buffer.length]
      );
      if (replacedStorageKey) {
        await fs.unlink(path.join(uploads, replacedStorageKey)).catch((unlinkError) => request.log.error({ err: unlinkError }, "Could not remove replaced upload"));
      }
      uploadedDocument = publicDocument(result.rows[0]);
    } catch (error) {
      await fs.unlink(filePath).catch((unlinkError) => request.log.error({ err: unlinkError }, "Could not remove failed upload"));
      throw error;
    }
    await audit(request, "document.upload", "service_request", row.id);
    reply.code(201).send({ document: uploadedDocument });
  });

  app.delete("/v1/requests/:id/documents/:documentId", async (request) => {
    authorize(request, ["citizen"]);
    const row = await getRequest(request.params.id);
    if (row.citizen_id !== request.principal.id || row.status !== "draft") {
      throw httpError(409, "REQUEST_NOT_EDITABLE", "Documents can only be removed from your own draft request.");
    }
    const result = await pool.query(
      `DELETE FROM request_documents WHERE id = $1 AND request_id = $2 AND owner_id = $3 RETURNING storage_key`,
      [request.params.documentId, row.id, request.principal.id]
    );
    if (!result.rows[0]) throw httpError(404, "NOT_FOUND", "Document was not found.");
    await fs.unlink(path.join(uploads, result.rows[0].storage_key)).catch((error) => {
      request.log.error({ err: error }, "Could not remove stored document");
    });
    await audit(request, "document.delete", "service_request", row.id);
    return { deleted: true };
  });

  app.post("/v1/requests/:id/submit", async (request, reply) => {
    authorize(request, ["citizen"]);
    const client = await pool.connect();
    let updated;
    try {
      await client.query("BEGIN");
      const result = await client.query(
        "SELECT * FROM service_requests WHERE id = $1 AND citizen_id = $2 FOR UPDATE",
        [request.params.id, request.principal.id]
      );
      const row = result.rows[0];
      if (!row) throw httpError(404, "NOT_FOUND", "Request was not found.");
      if (row.status !== "draft") throw httpError(409, "REQUEST_ALREADY_SUBMITTED", "This request has already been submitted.");
      const service = getService(row.service_code);
      const documentResult = await client.query(
        "SELECT document_type FROM request_documents WHERE request_id = $1",
        [row.id]
      );
      const uploaded = new Set(documentResult.rows.map((item) => item.document_type));
      const missing = getMissingDocuments(service, uploaded).map((item) => item.label);
      if (missing.length) {
        throw httpError(400, "DOCUMENTS_MISSING", `Upload the required documents before submitting: ${missing.join(", ")}.`);
      }
      const updateResult = await client.query(
        `UPDATE service_requests SET status = 'submitted', public_status = 'submitted', updated_at = now()
         WHERE id = $1 RETURNING *`,
        [row.id]
      );
      updated = updateResult.rows[0];
      await client.query(
        `INSERT INTO request_updates (id, request_id, actor_id, audience, status, message)
         VALUES ($1, $2, $3, 'citizen', 'submitted', $4)`,
        [randomUUID(), row.id, request.principal.id, "Your application was received and is waiting for an agent to review it."]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    await audit(request, "request.submit", "service_request", updated.id);
    reply.code(202).send({ request: { id: updated.id, status: updated.public_status } });
  });

  app.post("/v1/requests/:id/respond", async (request, reply) => {
    authorize(request, ["citizen"]);
    const row = await getRequest(request.params.id);
    if (row.citizen_id !== request.principal.id) throw httpError(404, "NOT_FOUND", "Request was not found.");
    if (row.status !== "requires_information") {
      throw httpError(409, "INVALID_REQUEST_STATE", "This request is not waiting for a citizen response.");
    }
    const message = requireValue(request.body?.message, "Response", 1000);
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const current = await client.query(
        "SELECT status FROM service_requests WHERE id = $1 AND citizen_id = $2 FOR UPDATE",
        [row.id, request.principal.id]
      );
      if (current.rows[0]?.status !== "requires_information") {
        throw httpError(409, "INVALID_REQUEST_STATE", "This request is no longer waiting for a citizen response.");
      }
      await client.query(
        `UPDATE service_requests SET status = 'claimed', public_status = 'submitted', public_eta = NULL, updated_at = now()
         WHERE id = $1`,
        [row.id]
      );
      await client.query(
        `INSERT INTO request_updates (id, request_id, actor_id, audience, status, message)
         VALUES ($1, $2, $3, 'agent', 'citizen_response', $4)`,
        [randomUUID(), row.id, request.principal.id, message]
      );
      await client.query(
        `INSERT INTO request_updates (id, request_id, actor_id, audience, status, message)
         VALUES ($1, $2, $3, 'citizen', 'submitted', $4)`,
        [randomUUID(), row.id, request.principal.id, "Your response was sent to the assigned agent for review."]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    await audit(request, "request.citizen_response", "service_request", row.id);
    reply.code(202).send({ request: { id: row.id, status: "submitted" } });
  });

  app.get("/v1/agent/requests", async (request) => {
    authorize(request, ["agent", "admin"]);
    const result = await pool.query(
      `SELECT r.*, u.full_name AS citizen_name, u.phone AS citizen_phone, u.email AS citizen_email,
          u.date_of_birth AS citizen_date_of_birth, u.place_of_birth AS citizen_place_of_birth,
          u.gender AS citizen_gender, u.nationality AS citizen_nationality,
          u.mother_name AS citizen_mother_name, u.father_name AS citizen_father_name,
          u.region AS citizen_region
       FROM service_requests r JOIN users u ON u.id = r.citizen_id
       WHERE r.status IN ('submitted', 'claimed', 'forwarded', 'in_progress', 'requires_information', 'approved', 'rejected')
         AND (r.assigned_agent IS NULL OR r.assigned_agent = $1)
       ORDER BY r.created_at`,
      [request.principal.id]
    );
    const [documents, updates, officeTasks] = await Promise.all([
      documentsByRequest(result.rows),
      updatesByRequest(result.rows, "agent"),
      officeTasksByRequest(result.rows)
    ]);
    const requests = result.rows.map((row) => ({
      ...row,
      latest_citizen_response: [...(updates.get(row.id) || [])]
        .reverse()
        .find((update) => update.status === "citizen_response")?.message || null,
      documents: documents.get(row.id) || [],
      office_tasks: officeTasks.get(row.id) || []
    }));
    return { requests };
  });

  app.post("/v1/agent/requests/:id/claim", async (request, reply) => {
    authorize(request, ["agent", "admin"]);
    const result = await pool.query(
      `UPDATE service_requests SET assigned_agent = $1, status = 'claimed', updated_at = now()
       WHERE id = $2 AND status = 'submitted' AND assigned_agent IS NULL RETURNING *`,
      [request.principal.id, request.params.id]
    );
    if (!result.rows[0]) throw httpError(409, "REQUEST_UNAVAILABLE", "This request is already claimed or is not ready for review.");
    await audit(request, "request.claim", "service_request", request.params.id);
    reply.send({ request: result.rows[0] });
  });

  app.post("/v1/agent/requests/:id/forward", async (request, reply) => {
    authorize(request, ["agent", "admin"]);
    const row = await assertAgentOwns(request, request.params.id);
    if (row.status !== "claimed") throw httpError(409, "INVALID_REQUEST_STATE", "Only a claimed request can be forwarded.");
    const officeCodes = request.body?.officeCodes;
    if (!Array.isArray(officeCodes) || officeCodes.length < 1 || officeCodes.length > 10) {
      throw httpError(400, "INVALID_ROUTE", "Select between one and ten responsible offices.");
    }
    if (officeCodes.some((code) => typeof code !== "string" || !code.trim() || code.length > 80)
      || new Set(officeCodes).size !== officeCodes.length) {
      throw httpError(400, "INVALID_ROUTE", "Each selected office must be unique.");
    }
    const routingMode = request.body?.routingMode || "parallel";
    if (!["parallel", "sequential"].includes(routingMode)) {
      throw httpError(400, "INVALID_ROUTE_MODE", "Choose parallel or sequential office review.");
    }
    const placeholders = officeCodes.map((_code, index) => `$${index + 2}`).join(", ");
    const officeResult = await pool.query(
      `SELECT code FROM offices WHERE service_code = $1 AND active = true AND code IN (${placeholders})`,
      [row.service_code, ...officeCodes]
    );
    if (officeResult.rows.length !== officeCodes.length) {
      throw httpError(400, "INVALID_OFFICE", "Choose active offices responsible for this service.");
    }
    const client = await pool.connect();
    let updatedRequest;
    try {
      await client.query("BEGIN");
      const currentRequest = await client.query(
        "SELECT * FROM service_requests WHERE id = $1 FOR UPDATE",
        [row.id]
      );
      if (!currentRequest.rows[0] || currentRequest.rows[0].assigned_agent !== request.principal.id) {
        throw httpError(403, "FORBIDDEN", "This request is not assigned to you.");
      }
      if (currentRequest.rows[0].status !== "claimed") {
        throw httpError(409, "INVALID_REQUEST_STATE", "Only a claimed request can be forwarded.");
      }
      const routeVersion = Number(currentRequest.rows[0].route_version || 0) + 1;
      for (let index = 0; index < officeCodes.length; index += 1) {
        await client.query(
          `INSERT INTO request_office_tasks (id, request_id, route_version, office_code, stage, status)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            randomUUID(),
            row.id,
            routeVersion,
            officeCodes[index],
            routingMode === "sequential" ? index + 1 : 1,
            index === 0 ? "forwarded" : routingMode === "parallel" ? "forwarded" : "queued"
          ]
        );
      }
      const result = await client.query(
        `UPDATE service_requests SET status = 'forwarded', target_office = $1, route_version = $2, updated_at = now()
         WHERE id = $3 RETURNING *`,
        [officeCodes[0], routeVersion, row.id]
      );
      updatedRequest = result.rows[0];
      await client.query(
        `INSERT INTO request_updates (id, request_id, actor_id, audience, status, message)
         VALUES ($1, $2, $3, 'internal', 'forwarded', $4)`,
        [randomUUID(), row.id, request.principal.id, `Forwarded ${routingMode} to: ${officeCodes.join(", ")}.`]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    await audit(request, "request.forward", "service_request", row.id);
    reply.send({ request: updatedRequest });
  });

  app.get("/v1/office/requests", async (request) => {
    authorize(request, ["office", "admin"]);
    const result = await pool.query(
      `SELECT r.*, t.office_code, t.stage AS office_stage, t.status AS office_task_status,
          t.eta AS office_task_eta, u.full_name AS citizen_name, u.date_of_birth AS citizen_date_of_birth,
          u.place_of_birth AS citizen_place_of_birth, u.gender AS citizen_gender,
          u.nationality AS citizen_nationality, u.mother_name AS citizen_mother_name,
          u.father_name AS citizen_father_name, u.region AS citizen_region,
          u.phone AS citizen_phone, u.email AS citizen_email
       FROM request_office_tasks t
       JOIN service_requests r ON r.id = t.request_id AND r.route_version = t.route_version
       JOIN users u ON u.id = r.citizen_id
       WHERE ($1::text = '' OR t.office_code = $1)
         AND t.status IN ('forwarded', 'in_progress', 'requires_information')
       ORDER BY r.created_at, t.stage`,
      [request.principal.role === "admin" ? (request.query.officeCode || "") : request.principal.office_code]
    );
    const documents = await documentsByRequest(result.rows);
    return { requests: result.rows.map((row) => ({ ...row, documents: documents.get(row.id) || [] })) };
  });

  app.post("/v1/office/requests/:id/update", async (request, reply) => {
    authorize(request, ["office", "admin"]);
    const row = await getRequest(request.params.id);
    const officeCode = request.principal.role === "office" ? request.principal.office_code : request.body?.officeCode;
    if (!officeCode) throw httpError(400, "OFFICE_REQUIRED", "Choose the office for this update.");
    const taskResult = await pool.query(
      `SELECT t.*, o.name AS office_name FROM request_office_tasks t
       JOIN offices o ON o.code = t.office_code
       WHERE t.request_id = $1 AND t.route_version = $2 AND t.office_code = $3
         AND t.status IN ('forwarded', 'in_progress', 'requires_information')`,
      [row.id, row.route_version, officeCode]
    );
    const task = taskResult.rows[0];
    if (!task) {
      throw httpError(404, "NOT_FOUND", "Request was not found.");
    }
    const status = request.body?.status;
    if (!["in_progress", "requires_information", "approved", "rejected"].includes(status)) {
      throw httpError(400, "INVALID_STATUS", "Choose a supported office decision.");
    }
    const message = requireValue(request.body?.message, "Office message", 1000);
    const eta = request.body?.eta || null;
    if (eta && !validDate(eta)) throw httpError(400, "INVALID_DATE", "ETA must use YYYY-MM-DD.");
    const client = await pool.connect();
    let updatedRequest;
    let officeUpdate;
    try {
      await client.query("BEGIN");
      const currentRequest = await client.query(
        "SELECT route_version FROM service_requests WHERE id = $1 FOR UPDATE",
        [row.id]
      );
      if (currentRequest.rows[0]?.route_version !== row.route_version) {
        throw httpError(409, "INVALID_REQUEST_STATE", "This office task belongs to an older route.");
      }
      const lockedTask = await client.query(
        `SELECT * FROM request_office_tasks WHERE id = $1 AND status IN ('forwarded', 'in_progress', 'requires_information') FOR UPDATE`,
        [task.id]
      );
      if (!lockedTask.rows[0]) throw httpError(409, "INVALID_REQUEST_STATE", "This office task is no longer open for an update.");
      await client.query(
        `UPDATE request_office_tasks SET status = $1, eta = $2, updated_at = now() WHERE id = $3`,
        [status, eta, task.id]
      );
      const update = await client.query(
        `INSERT INTO request_updates (id, request_id, actor_id, audience, status, message, eta)
         VALUES ($1, $2, $3, 'agent', $4, $5, $6) RETURNING *`,
        [randomUUID(), row.id, request.principal.id, status, `${task.office_name}: ${message}`, eta]
      );
      officeUpdate = update.rows[0];

      let aggregateStatus;
      if (status === "rejected") {
        await client.query(
          `UPDATE request_office_tasks SET status = 'cancelled', updated_at = now()
           WHERE request_id = $1 AND route_version = $2
             AND status IN ('queued', 'forwarded', 'in_progress', 'requires_information')`,
          [row.id, row.route_version]
        );
        aggregateStatus = "rejected";
      } else {
        const stageTasks = await client.query(
          "SELECT status FROM request_office_tasks WHERE request_id = $1 AND route_version = $2 AND stage = $3",
          [row.id, row.route_version, task.stage]
        );
        if (stageTasks.rows.some((item) => item.status === "requires_information")) {
          aggregateStatus = "requires_information";
        } else if (stageTasks.rows.every((item) => item.status === "approved")) {
          const nextStage = await client.query(
            "SELECT MIN(stage) AS stage FROM request_office_tasks WHERE request_id = $1 AND route_version = $2 AND stage > $3 AND status = 'queued'",
            [row.id, row.route_version, task.stage]
          );
          if (nextStage.rows[0]?.stage) {
            await client.query(
              `UPDATE request_office_tasks SET status = 'forwarded', updated_at = now()
               WHERE request_id = $1 AND route_version = $2 AND stage = $3 AND status = 'queued'`,
              [row.id, row.route_version, nextStage.rows[0].stage]
            );
            aggregateStatus = "forwarded";
          } else {
            aggregateStatus = "approved";
          }
        } else {
          aggregateStatus = "in_progress";
        }
      }
      const result = await client.query(
        `UPDATE service_requests SET status = $1, updated_at = now() WHERE id = $2 RETURNING *`,
        [aggregateStatus, row.id]
      );
      updatedRequest = result.rows[0];
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    await audit(request, "office.request_update", "service_request", row.id);
    reply.send({ request: updatedRequest, officeUpdate });
  });

  app.get("/v1/agent/requests/:id/office-updates", async (request) => {
    authorize(request, ["agent", "admin"]);
    const row = await assertAgentOwns(request, request.params.id);
    const result = await pool.query(
      `SELECT id, status, message, eta, created_at FROM request_updates
       WHERE request_id = $1 AND audience = 'agent' AND relayed_at IS NULL ORDER BY created_at`,
      [row.id]
    );
    return { updates: result.rows };
  });

  app.post("/v1/agent/requests/:id/relay", async (request, reply) => {
    authorize(request, ["agent", "admin"]);
    const row = await assertAgentOwns(request, request.params.id);
    const officeUpdateId = requireValue(request.body?.officeUpdateId, "Office update ID", 80);
    const client = await pool.connect();
    let publicUpdate;
    try {
      await client.query("BEGIN");
      const officeUpdate = await client.query(
        `UPDATE request_updates SET relayed_at = now()
         WHERE id = $1 AND request_id = $2 AND audience = 'agent' AND relayed_at IS NULL
         RETURNING *`,
        [officeUpdateId, row.id]
      );
      if (!officeUpdate.rows[0]) throw httpError(404, "NOT_FOUND", "Office update was not found or was already relayed.");
      const update = officeUpdate.rows[0];
      const currentRequest = await client.query(
        "SELECT status FROM service_requests WHERE id = $1 FOR UPDATE",
        [row.id]
      );
      if (!currentRequest.rows[0]) throw httpError(404, "NOT_FOUND", "Request was not found.");
      await client.query(
        `UPDATE service_requests SET public_status = $1, public_eta = $2, updated_at = now() WHERE id = $3`,
        [currentRequest.rows[0].status, update.eta, row.id]
      );
      publicUpdate = await client.query(
        `INSERT INTO request_updates (id, request_id, actor_id, audience, status, message, eta)
         VALUES ($1, $2, $3, 'citizen', $4, $5, $6) RETURNING id, status, message, eta, created_at`,
        [randomUUID(), row.id, request.principal.id, update.status, update.message, update.eta]
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
    await audit(request, "request.relay_update", "service_request", row.id);
    reply.send({ update: publicUpdate.rows[0] });
  });

  app.get("/v1/requests/:id/documents/:documentId", async (request, reply) => {
    const principal = request.principal;
    if (!principal) throw httpError(401, "UNAUTHENTICATED", "Please sign in.");
    const result = await pool.query(
      `SELECT d.*, r.citizen_id, r.assigned_agent, r.target_office, r.route_version, r.status AS request_status
       FROM request_documents d JOIN service_requests r ON r.id = d.request_id
       WHERE d.id = $1 AND r.id = $2`,
      [request.params.documentId, request.params.id]
    );
    const document = result.rows[0];
    if (!document) throw httpError(404, "NOT_FOUND", "Document was not found.");
    if (principal.role === "office") {
      const task = await pool.query(
        `SELECT 1 FROM request_office_tasks WHERE request_id = $1 AND route_version = $2 AND office_code = $3 LIMIT 1`,
        [request.params.id, document.route_version, principal.office_code]
      );
      document.office_codes = task.rows.length ? [principal.office_code] : [];
    }
    if (!canAccessDocument(principal, document)) throw httpError(404, "NOT_FOUND", "Document was not found.");
    await audit(request, "document.read", "service_request", request.params.id);
    reply.header("Content-Type", document.mime_type);
    reply.header("Content-Disposition", `attachment; filename="${document.original_name.replace(/["\\]/g, "_")}"`);
    reply.header("X-Content-Type-Options", "nosniff");
    return reply.send(createReadStream(path.join(uploads, document.storage_key)));
  });

  app.addHook("onClose", async () => {
    if (pool.end) await pool.end();
  });
  return app;
}

async function migrate(pool) {
  const migration = await fs.readFile(path.join(__dirname, "../migrations/001_initial.sql"), "utf8");
  await pool.query(migration);
  const legacyRequests = await pool.query(
    `SELECT r.id, r.route_version, r.target_office, r.status
     FROM service_requests r JOIN offices o ON o.code = r.target_office
     WHERE r.route_version = 0 AND r.status IN ('forwarded', 'in_progress', 'requires_information')
       AND NOT EXISTS (
         SELECT 1 FROM request_office_tasks t
         WHERE t.request_id = r.id AND t.route_version = r.route_version AND t.office_code = r.target_office
       )`
  );
  for (const row of legacyRequests.rows) {
    await pool.query(
      `INSERT INTO request_office_tasks (id, request_id, route_version, office_code, stage, status)
       VALUES ($1, $2, $3, $4, 1, $5)
       ON CONFLICT (request_id, route_version, office_code) DO NOTHING`,
      [randomUUID(), row.id, row.route_version, row.target_office, row.status]
    );
  }
}

async function bootstrapAdmin(pool) {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (!email && !password) return;
  if (!email || !password || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !validatePassword(password)) {
    throw new Error("Set both BOOTSTRAP_ADMIN_EMAIL and a strong BOOTSTRAP_ADMIN_PASSWORD to bootstrap the first admin.");
  }
  await pool.query(
    `INSERT INTO users (id, email, password_hash, role, full_name, date_of_birth, place_of_birth, gender, phone, region)
     VALUES ($1, $2, $3, 'admin', 'Platform Administrator', '1970-01-01', 'Not applicable', 'Not specified', 'Not specified', 'Not specified')
     ON CONFLICT (email) DO NOTHING`,
    [randomUUID(), email.toLowerCase(), await hashPassword(password)]
  );
}

async function start() {
  const pool = new Pool(process.env.DATABASE_URL ? {
    connectionString: process.env.DATABASE_URL
  } : {
    host: process.env.PGHOST || "localhost",
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER || "papertrail",
    password: process.env.PGPASSWORD || "papertrail-dev",
    database: process.env.PGDATABASE || "papertrail"
  });
  await migrate(pool);
  await bootstrapAdmin(pool);
  const app = await buildApp({ pool });
  const port = Number(process.env.PORT || 8080);
  await app.listen({ port, host: "0.0.0.0" });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  start().catch((error) => {
    console.error("API startup failed:", error);
    process.exitCode = 1;
  });
}
