# PaperTrail Cameroon — Requirements Traceability

This matrix maps the requirement IDs in [main-srs.md](./main-srs.md) to the current local prototype and available verification evidence. "Implemented" means implemented in the prototype only; it is not production certification. "Partial" identifies a concrete implemented subset and its remaining gap. "Planned" means not implemented.

The code currently concentrates several domain operations in the API Gateway. The target architecture separates M1, M2, and M6 into bounded services; see [overview.md](../architecture/overview.md). Document checklists remain provisional and are not official Cameroon requirements.

## Functional requirements

| Requirement IDs | Current status | Implementation and evidence / remaining work |
|---|---|---|
| FR-IAM-01–05 | Implemented (prototype) | Citizen registration, password hash/policy, password reminder acknowledgement, login, and role-based API access in `backend/services/api-gateway/src/server.js` and `security.js`; see `security.test.js` and API registration/access tests. Staff role provisioning remains an administrator operation. |
| FR-IAM-06 | Planned | Google OIDC and safe account linking are not configured. Password login remains the available path. |
| FR-IAM-07–08 | Planned | Contact ownership verification and staff MFA are not implemented. Do not send external notifications or use contacts for recovery until verified. |
| FR-CP-01–02 | Implemented (provisional) | Four service catalogue entries and per-service required/optional document guidance in `services.js`. The checklist page warns that office approval is required. |
| FR-CP-03–05 | Implemented (prototype) | Citizen request creation/tracking and location/property details for land and location/building permission flows. Verify using API/UI workflow. |
| FR-CP-06 | Partial | Local uploads enforce configured types/size and access checks, with a 12 MB per-file pilot limit. Malware scanning and production object storage are not implemented. |
| FR-CP-07–11 | Implemented (prototype) | Required-file validation, tracking ID, citizen ownership, timeline, additional information response, and return to the agent queue. Covered by the API workflow test. |
| FR-CP-12 | Partial | Office review and request-level decision state exist; there is no separate per-document verification record/state. |
| FR-CP-13–14 | Planned | Runtime English/French localization and reliable offline/recoverable draft sync are not implemented. |
| FR-WF-01 | Implemented (prototype) | Agent queue and atomic claim behavior in the gateway API. |
| FR-WF-02–04 | Implemented (prototype) | Agent-selected eligible offices and parallel/sequential office tasks. Citizen-side office selection was removed. Covered by parallel and sequential API workflow tests. |
| FR-WF-05–06 | Implemented (prototype) | Office task updates include progress, information request, approval/rejection, message, and optional ETA; updates first go to the agent. |
| FR-WF-07–10 | Implemented (prototype) | Sequential stage advancement, parallel-stage completion, rejection handling, citizen response, and explicit agent relay are implemented in the prototype. |
| FR-WF-11 | Implemented and tested (prototype) | Office query and document access are scoped to office assignment; see `access.test.js` and the API workflow test. |
| FR-WF-12 | Planned | Configurable SLA deadlines, 80% warnings, and overdue supervisor view are not implemented. |
| FR-WF-13 | Implemented (prototype) | Office endpoints do not provide route selection or citizen profile editing. Confirm this restriction in role/authorization tests when office UI evolves. |
| FR-NTF-01 | Implemented (prototype) | Citizen-visible updates appear in the in-app request timeline. |
| FR-NTF-02–04 | Planned | No SMS/email provider, verified delivery preference, retry/callback handling, or notification privacy controls are connected. |
| FR-OPS-01–02 | Implemented (prototype) | Office/site directory and staff scoping are available through the API. Configuration remains basic and should receive explicit administration tests before production. |
| FR-OPS-03–04 | Implemented (prototype) | Health/readiness and versioned OpenAPI contract are present. Contract conformance should be added to CI. |
| FR-OPS-05 | Planned | Prometheus metrics, queue/task dashboards, and alerting are not implemented. |
| FR-AUD-01 | Partial | Basic audit events record several security-sensitive actions. The event schema/coverage is not yet demonstrated for every required action and is not tamper-evident. |
| FR-AUD-02 | Implemented and tested (prototype) | Citizen ownership and office-assignment checks are enforced; see `access.test.js`. |
| FR-AUD-03–06 | Planned | Hash-chained audit, auditor search, privacy-safe office analytics, and approved retention/archive workflows are not implemented. |

### Primary implementation and test evidence

- API, routing, office updates, and relay: [`server.js`](../../backend/services/api-gateway/src/server.js), [`api.test.js`](../../backend/services/api-gateway/src/api.test.js)
- Authorization boundaries: [`access.test.js`](../../backend/services/api-gateway/src/access.test.js)
- Password and token behavior: [`security.js`](../../backend/services/api-gateway/src/security.js), [`security.test.js`](../../backend/services/api-gateway/src/security.test.js)
- Service catalogue and provisional checklists: [`services.js`](../../backend/services/api-gateway/src/services.js)
- OpenAPI contract: [`openapi.yaml`](../../backend/contracts/openapi/openapi.yaml)
- Citizen and staff UI: [`main.jsx`](../../frontend/papertrail-web/src/main.jsx)

## Non-functional requirements

| Requirement IDs | Current status | Verification / remaining work |
|---|---|---|
| NFR-PERF-01–02, NFR-CAP-01, NFR-DATA-01 | Not measured | No documented 200-user load profile, latency evidence, or capacity test. |
| NFR-AVL-01, NFR-REC-01 | Planned | No production VPS, availability measurement, backup policy, RPO/RTO evidence, or restore test. |
| NFR-SEC-01–02, NFR-SEC-04 | Partial / planned | Local prototype controls do not establish production TLS, encrypted production storage, secrets management, or MFA. |
| NFR-SEC-03 | Implemented and tested (prototype) | Citizen/office isolation is covered by API access tests; extend to every document and route transition. |
| NFR-SEC-05 | Partial | Upload type/size checks and private local storage exist; malware scanning is missing. |
| NFR-PRIV-01 | Planned | No analytics service currently provides aggregated/pseudonymized views. |
| NFR-USE-01, NFR-ACC-01, NFR-LANG-01, NFR-LOW-01 | Not verified | No recorded usability study, WCAG audit, bilingual review, or low-bandwidth test. |
| NFR-TEST-01 | Partial | CI runs build, tests, and lint; the 70% business-logic coverage threshold is not measured/enforced. |
| NFR-TEST-02 | Partial | API integration and access-control scenarios exist; browser-level E2E evidence for all three required journeys is not yet available. |
| NFR-TEST-03 | Not implemented | No documented load-test report. |
| NFR-PORT-01 | Configured, not verified here | Local Compose assets exist; a clean-machine Docker startup was not verified because Docker was unavailable during prior validation. VPS portability is future work. |
| NFR-OBS-01 | Planned | Production metrics, centralized logs, and alerts are not configured. |

## Acceptance scenario mapping

| SRS acceptance ID | Evidence / status |
|---|---|
| AT-01 | `security.test.js` and API registration flow; prototype behavior implemented |
| AT-02 | API workflow test verifies incomplete checklist submission is rejected |
| AT-03 | API workflow and access tests verify agent-selected parallel routing and office isolation |
| AT-04 | API workflow test covers sequential route advancement |
| AT-05 | API workflow verifies office update is agent-only until explicit relay |
| AT-06 | API workflow verifies information response returns to agent review |
| AT-07 | `access.test.js` checks citizen/office scope; add further adversarial cases as roles evolve |
| AT-08 | Not run; load test and approved test environment remain outstanding |

Before a public pilot, close the planned security, official-checklist, notification, privacy, and recovery gaps identified in the [SRS open decisions](./main-srs.md#11-risks-and-open-decisions).
