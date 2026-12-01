# Team Task Distribution and Branch Plan

This is a proposed four-person allocation based on the SE4121 project brief and the confirmed ownership supplied by the user. The user owns the API Gateway, frontend, CI/CD, M1 Citizen Portal, and M6 Audit and Analytics. The other members are placeholders until their names and availability are confirmed.

## 1. Delivery boundary

The group should deliver the local-first Cameroon intake workflow before attempting all target services:

1. Citizen registers and submits one of the four initial service requests with supporting evidence.
2. Human agent claims and routes it to one or more eligible offices, in parallel or sequentially.
3. Office officers validate assigned tasks and return decisions/messages/ETAs to the agent.
4. Agent relays updates; the citizen sees the office attribution and estimate.
5. Access boundaries and important actions are tested and audited.

Government APIs, official requirements, SMS/email delivery, optional Google OIDC, AI, digital signatures, mobile-money payments, public-cloud hosting, and Prometheus monitoring are later work unless the supervisor explicitly changes the release scope. A simulated office task is not a government integration.

## 2. Member allocation

| Member | Lead area | Main responsibilities | Dependencies / review duties |
|---|---|---|---|
| Student 1 — user | Platform and M1/M6 | API Gateway and authorization boundary; React citizen/staff frontend; M1 Citizen Portal; M6 Audit and Analytics; CI/CD; local integration and later VPS/Prometheus plan | Publish API contracts early; coordinate with Students 2–4; review one PR from every teammate |
| Student 2 — proposed | M2 Workflow Engine | Request state machine; atomic agent claiming; route versioning; parallel/sequential office stages; office task queues; stage completion/rejection behavior | Use the Gateway's OpenAPI contract; provide workflow events to M6; review access-control and concurrency tests |
| Student 3 — proposed | M3 Consent and Exchange; external integrations | Simulated-office adapter contracts; consent/legal-basis design; office integration boundary; later SMS/email provider adapter and, if selected, M5 payment sandbox integration | Do not connect real offices without written approval; publish provider callback and error contracts |
| Student 4 — proposed | M4 Document Trust and Quality | Document issuance/verification design after approval; test plan; automated API/E2E/security checks; coverage, load, UAT, validation report | Verify no test crosses citizen/office scope; coordinate test fixtures and release gates with Student 1 |

These are role-based proposals, not confirmed assignments for the unnamed teammates. If the team has already assigned the services differently, update this table before creating branches.

### Confirmed ownership of the user

- `backend/services/api-gateway`: current API boundary, authentication/authorization, consistent errors, request IDs, and route integration.
- `frontend/papertrail-web`: citizen journey plus agent and office views needed for the initial workflow.
- `backend/services/citizen-portal`: citizen profile, request, document metadata, and tracking responsibilities. In the current prototype some logic remains in the gateway; service extraction should happen through a reviewed contract.
- `backend/services/audit-analytics`: audit and analytics responsibility. The existing gateway audit table is basic prototype logging, not the finished M6 service.
- CI/CD: build, test, lint, and later deploy only after quality gates pass.

## 3. Service/component deliverables

Branch names below are proposed short-lived feature branches. The branch owner should open a pull request into the team's agreed integration branch, request a second-member review, and keep the branch focused. Do not commit credentials, real citizen data, or provider secrets.

| Component / service | Proposed branch | Owner | Initial deliverable |
|---|---|---|---|
| API Gateway | `feat/api-gateway-auth-routing` | Student 1 | Versioned routes, authentication/authorization, office scoping, request IDs, and contract tests |
| Citizen web frontend | `feat/citizen-web-intake` | Student 1 | Registration, service catalogue, document intake, citizen timeline, and staff views for the pilot |
| M1 Citizen Portal | `feat/citizen-portal-profile-requests` | Student 1 | Citizen-owned profile/request/document domain contract and tracking behavior |
| M2 Workflow Engine | `feat/workflow-engine-office-routing` | Student 2 | Claim, per-request route mode, office task stages, decisions, ETA, and transition tests |
| Identity and Consent | `feat/identity-consent-access-policy` | Student 3 | Later consent/legal-basis boundary and identity-provider contract; do not imply this is live in MVP |
| M3 Exchange | `feat/exchange-office-adapters` | Student 3 | Simulated adapter contract and authorization checks; real integration waits for approval |
| M4 Document Trust | `feat/document-trust-issuance-verification` | Student 4 | Later signed-document, key, revocation, and verifier design/tests |
| M5 Appointments and Payments | `feat/appointments-payments-sandbox` | Student 3, later phase | Fee/appointment contract and sandbox-only payment proof if selected by the supervisor |
| M6 Audit and Analytics | `feat/audit-analytics-access-log` | Student 1 | Structured audit event contract, office/citizen access views, and aggregate metrics |
| Notification service | `feat/notification-sms-email` | Student 3, later phase | Provider-neutral notification interface, delivery receipts/retries, and no sensitive message content |
| CI/CD | `ci/github-actions-quality-gates` | Student 1 | Install, build, tests, lint, and artifact/report retention; deploy job remains gated until VPS approval |
| Test plan and acceptance | `test/api-e2e-load-uat` | Student 4 | API/isolation tests, three E2E scenarios, 200-user load report, coverage, and UAT evidence |
| Architecture and SRS | `docs/main-srs-uml` | Student 1 coordinating | Main SRS, diagrams, traceability, and task/branch plan reviewed by all members |

The `feat/` and `ci/` entries are examples, not branches created by this document. For additional work, use:

```text
feat/<service-or-app>-<short-task>
fix/<service-or-app>-<short-task>
test/<service-or-app>-<short-task>
ci/<pipeline-task>
docs/<document-task>
```

Keep names lowercase and hyphen-separated. Use a new short-lived branch per coherent change rather than keeping long-lived, diverging branches for each service.

## 4. Work sequence and integration gates

### Phase A — local intake and routing

1. Student 1 publishes OpenAPI paths, error shape, auth roles, and UI/API assumptions.
2. Student 2 implements workflow state and multi-office route rules against that contract.
3. Student 1 integrates the citizen and staff journeys with the API.
4. Student 1 adds CI build/test/lint gates; Student 4 adds integration and cross-office tests.
5. All members review the SRS, provisional checklist language, and the demonstration journey.

### Phase B — service boundaries and quality evidence

1. Extract citizen-owned records to M1 and structured audit records to M6 only after their API/data ownership is agreed.
2. Keep office adapters simulated until a named office grants access and validates the procedure.
3. Reach the agreed unit coverage, E2E scenarios, load-test report, and three-person UAT evidence.
4. Add notifications only after provider selection, contact verification, consent/privacy text, and cost are approved.

### Phase C — deployment and external integrations

1. Select the VPS, domain, region, account owner, budget, backup policy, and secret-management approach.
2. Configure TLS, private object storage, malware scanning, database backups, and monitoring.
3. Add Prometheus/Grafana and alerting after service metrics and deployment ownership are defined.
4. Integrate Google OIDC, SMS/email, payments, or government systems only after their owners, sandbox/API access, and legal approvals are available.

## 5. Pull-request and release rules

- Every branch must reference a requirement ID, issue, or explicit test case.
- Every pull request needs at least one reviewer other than its author; each member reviews at least one teammate pull request.
- CI must pass build, tests, and lint before merge. A failed gate is not bypassed for a demo; use a documented release exception only if the supervisor approves it.
- Changes to public APIs update `backend/contracts/openapi/openapi.yaml` and the relevant consumer.
- Database changes are additive/idempotent where possible and have migration/integration tests.
- No production deployment occurs until VPS secrets, TLS, backups, rollback, and responsible operator are confirmed.
- Demonstration accounts use synthetic data. Never use real citizen records in tests, screenshots, or the repository.

## 6. Workload and open coordination items

- Student 1 has the broadest confirmed scope. Reduce risk by splitting Gateway, M1, M6, frontend, and CI/CD into separate reviewed branches and prioritizing the local intake path first.
- The final three member names, exact module ownership, weekly availability, and the instructor-approved three core business modules remain to be confirmed.
- M3/M4/M5 and external providers are target design work unless explicitly pulled into the two-week submission scope.
- Keep the required course contribution evidence: merged PRs, review checklists, test reports, UAT feedback, and each member's three-minute presentation outline.
