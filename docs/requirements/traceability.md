# PaperTrail Prototype Traceability

This matrix describes the citizen-services intake prototype currently in code. The broader federated-system SRS remains a target architecture, not a claim that every module is production-ready.

| Requirement | Design / implementation | Verification | Status |
|---|---|---|---|
| Citizen account with legal identity details and password | `users`, `/v1/auth/register`, `/v1/auth/login`, citizen web auth forms | `security.test.js`; manual registration/login | Implemented |
| Password reminder and strong password policy | Registration acknowledgement, scrypt password hash, 12-character mixed-case-and-number rule | `security.test.js`; API validation | Implemented |
| Service catalogue | `services.js`, `GET /v1/services` | `services.test.js` | Implemented |
| Active service office/site directory | `offices`, `GET /v1/offices`, admin office creation | API flow; manual office setup | Implemented |
| Citizen creates and tracks a request | `service_requests`, `/v1/requests` | Manual API/UI workflow | Implemented |
| Required supporting document checklist | Service catalogue `requiredDocuments` and `optionalDocuments` | `services.test.js`; missing-file submission returns 400 | Implemented, provisional requirements |
| Secure document upload/download | Multipart API, file signature checks, role/ownership guards, private local volume | Manual upload/download and access-control checks | Implemented for local prototype |
| Agent claims and forwards requests | `/v1/agent/requests/*` | Manual workflow | Implemented |
| Office status, message and ETA | `/v1/office/requests/:id/update` | Manual workflow | Implemented |
| Agent relays office message to citizen | Agent relay endpoint and citizen update timeline | Manual workflow | Implemented |
| Citizen responds to an information request | `/v1/requests/:id/respond` and additional document upload | Manual workflow | Implemented |
| Office-level data boundaries | Office account `office_code`; queries and document downloads are scoped | Manual cross-office authorization checks | Implemented in API |
| Audit of security-sensitive actions | `audit_events` | Database inspection after workflow | Implemented, basic event log (not hash-chained) |
| API contract | `packages/openapi/openapi.yaml` | Review with OpenAPI tooling | Documented |
| Local container deployment | Compose starts API, citizen app, PostgreSQL, RabbitMQ and MinIO | `docker compose up --build` | Configured |
| Automated checks | Node tests, ESLint, CI build/test/lint | `npm test`, `npm run lint`, CI | Configured |
| SMS/email notifications | No delivery provider configured; users see in-app updates | — | Not implemented |
| Official identity, civil-status, land and council integrations | Simulated office routing only | — | Not implemented |
| Officially verified, jurisdiction-specific document lists | Initial checklist is guidance and needs office sign-off | — | Not verified |
| AI middleman | No AI component; human agent intake is implemented | — | Not implemented |
| Payment, generated PDF certificates, digital signatures | Remain future modules | — | Not implemented |
| Production cloud hosting, monitoring, backups and recovery | Local Compose only | — | Not implemented |
| Load, end-to-end, user-acceptance and coverage targets | No load/E2E/UAT suite or measured coverage target yet | — | Not implemented |
