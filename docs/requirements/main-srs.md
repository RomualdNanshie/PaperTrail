# PaperTrail Cameroon Citizen Services — Software Requirements Specification

| Field | Value |
|---|---|
| Version | 1.0 draft |
| Date | 2026-12-01 |
| Status | Consolidated baseline for group review |
| Jurisdiction | Cameroon |
| Source of truth | This document supersedes conflicting scope statements in earlier drafts for the initial release |

This SRS consolidates the PaperTrail project material, the revised Cameroon service-intake workflow, and the course deliverable requirements. It distinguishes the initial local release from the longer-term federated platform. It is not approval from a government office and does not establish legal document requirements.

## 1. Introduction

### 1.1 Purpose and audience

This document states the product scope, users, business rules, functional requirements, quality targets, data boundaries, and acceptance criteria for PaperTrail. It is intended for the four-person development team, the course supervisor, testers, and participating offices asked to validate the proposed workflow.

### 1.2 Product vision

PaperTrail is a Cameroon-focused citizen-services intake and coordination platform. A citizen creates an account, selects a service, submits the required information and supporting documents, and tracks progress. A human agent reviews each submission and chooses the responsible office or offices. Office staff verify and validate assigned work, returning decisions and their own estimated processing times to the agent. The agent communicates those updates to the citizen.

The platform coordinates applications; it does not replace an office's legal authority or become the authoritative source of civil, identity, land, or permit records.

### 1.3 Initial service catalogue

The first release is limited to these four service categories:

1. National identity card application or follow-up.
2. Birth certificate application or certified-copy request.
3. Land title or land-record request.
4. Permission related to locating or constructing a shop, business premises, house, or other building.

The fourth category is a location/building permission request, not a general company-registration service. The exact legal service name, responsible authorities, and procedure for each municipality require confirmation. "Land paper" is treated as a user-facing description, not a legal document type.

### 1.4 Scope by release

**Initial local release**

- Citizen registration with birth-record-style legal identity details, password setup, and a clear reminder to remember and protect the password.
- Service catalogue, drafts, checklist-based document intake, and citizen status timeline.
- Human-agent request queue, claim, and per-case routing to one or more eligible offices.
- Parallel routing or a sequential route selected by the agent.
- Office-scoped request review, verification decisions, requests for more information, and office-provided ETAs.
- Agent relay of office messages to the citizen.
- Basic security/audit events, local development, tests, and CI quality checks.

**Later releases, subject to team capacity, official approval, and provider access**

- Optional Google sign-in (OIDC); it is distinct from sending a message to a Gmail address.
- Actual SMS and email delivery through configured providers.
- Government-office adapters, data exchange, and official identity checks.
- Digital certificate generation/signing and public verification.
- Appointments, fee schedules, MTN Mobile Money/Orange Money or other payment integration.
- AI-assisted intake, only with human oversight and an approved legal/privacy basis.
- VPS hosting, production monitoring/Prometheus, backups, load testing, and disaster recovery.

### 1.5 Out of scope for the initial release

- Autonomous AI decisions or automated legal eligibility decisions.
- Replacing the official civil registry, national identity authority, land registry, council, or other government system.
- Guaranteeing that an uploaded document is genuine solely because it passed a file-type or visual check.
- Issuing legally recognized certificates or digitally signed identity documents.
- Collecting or splitting service fees.
- An unapproved, live integration with a government database.
- Treating provisional document checklists as official law or policy.

### 1.6 Terms

| Term | Definition |
|---|---|
| Citizen | Person who owns an application and receives its status updates |
| Human agent | Staff member who reviews intake and decides which office(s) should handle the case |
| Office | A participating government or municipal organization responsible for a validation task |
| Office officer | Authenticated staff member who can review and decide tasks assigned to their own office |
| Application/request | A citizen's request for one catalogue service |
| Route | One agent-selected set of office tasks for an application |
| Stage | A group of office tasks within a route; offices in one stage may work in parallel |
| ETA | The date or duration estimated by an office; it is not a service guarantee |
| Provisional checklist | Starter document guidance that has not been approved by the competent office |

### 1.7 Reference material

- [Original PaperTrail Software Requirements Specification](../PaperTrail%20%E2%80%94%20Software%20Requirements%20Specification.pdf)
- [Large System Environment Fall 2026 project brief](../Large_System_Environment_Fall_2026_Set_A.pdf)
- [Architecture overview](../architecture/overview.md)
- [Architecture and UML diagrams](../architecture/uml.md)
- [Detailed target design](../architecture/sug_designe.md)
- [Service document checklist guidance](./service-document-checklists.md)
- [Requirements traceability](./traceability.md)

## 2. Stakeholders and user classes

| User or stakeholder | Needs and responsibilities |
|---|---|
| Citizen | Register, submit applications/documents, choose a notification contact, track status, and respond to information requests |
| Human intake agent | Review submissions, claim cases, select eligible office routes, relay office updates, and keep the citizen informed |
| Office officer | View only assigned office tasks and supporting evidence; request information, validate, approve, or reject with a reason |
| Office administrator | Maintain office staff/site details and provide the competent office's approved procedures and service checklists |
| Platform administrator | Provision staff and offices, operate the platform, and manage configuration |
| Auditor | Read and investigate security-sensitive access and decision records |
| Notification provider | External SMS or email service; delivery depends on an approved provider and configured credentials |
| Government/municipal office | Retains authority over its records, requirements, decisions, and official processing time |

The initial web prototype exposes citizen, agent, office, and administrator experiences. Auditor-specific dashboards and public verification are later capabilities. An AI agent is not an initial-release actor.

## 3. Product context and operating assumptions

### 3.1 Context

Citizens use a responsive web application. Agents and office officers use authenticated staff views. The API gateway is the external HTTP entry point. In the current prototype, several domain operations still run inside the gateway process; the target architecture separates those responsibilities into bounded services.

Office records remain authoritative at the relevant organization. A human agent routes a case to offices; this does not imply a live API connection to those offices. The initial prototype uses configured office records and manually entered decisions.

### 3.2 Assumptions

- The first deployment is for local development on a team computer.
- A later VPS deployment will be selected and configured by the group.
- Office accounts, office codes, and service-to-office eligibility are provisioned by an administrator.
- A responsible office will confirm the valid service procedure, required documents, fees, and any in-person steps before public use.
- Citizens provide an email address and phone number during registration. A delivery preference/provider is still to be configured.
- The agent may choose an individual office, a parallel set of offices, or a sequential set of offices for each case.
- Processing times are supplied by the office; PaperTrail must not invent or promise an official completion date.
- The group will use simulated office data until written authorization and integration details are available.

### 3.3 Constraints

- A citizen can read only their own profile, requests, uploaded documents, and citizen-visible updates.
- An office officer can act only for tasks assigned to that officer's office.
- Office officers validate or decide assigned requests; they do not choose the route or edit the citizen's identity profile.
- A human agent is accountable for route selection and citizen relay in the initial release.
- English and French are required interface languages for the intended Cameroon audience; translations and review are needed before release.
- Personal data must not be used with real citizens until privacy, security, retention, and office procedures are approved.

## 4. Business process and rules

1. A citizen registers with the legal name and identity details used in their supporting records, sets a password, and acknowledges the password reminder.
2. The citizen selects one of the four services, enters the relevant request/location details, uploads checklist documents, and submits.
3. The system validates the submission against the current configured checklist and places it in the human-agent queue.
4. The agent claims the request, checks its completeness, then selects one or more offices that are configured for that service.
5. The agent chooses **parallel** review (all selected offices start together) or **sequential** review (the selected offices start in the displayed order, with the next stage activated after the current stage is approved).
6. Each office sees only its assigned task and the evidence authorized for that request. It can mark progress, request information, approve, or reject with a reason, and provide its own ETA.
7. Office updates go to the agent first. The citizen sees the update after the agent relays it; the citizen timeline identifies the office and preserves its message and ETA.
8. A request for information is relayed to the citizen. The citizen may respond and upload additional requested evidence; the request returns to the agent before another route is sent.
9. A rejection stops the active route and is relayed with the responsible office's reason. A successful MVP route completes when all required stages are approved.

### 4.1 Business rules

| ID | Rule |
|---|---|
| BR-01 | A public citizen registration can create only a citizen account; staff accounts are provisioned by an administrator. |
| BR-02 | The legal name is captured as entered from the citizen's birth-record/identity documents; the prototype does not independently verify identity. |
| BR-03 | A request cannot be submitted until all configured required documents are present. Checklist rules remain provisional until an office approves them. |
| BR-04 | Only a human agent chooses offices and routing mode. An AI assistant may be considered later but may not make final decisions in the MVP. |
| BR-05 | Each selected office must be active and configured for the selected service. |
| BR-06 | Parallel stage completion requires approval from every office in that stage. Sequential routing activates the next stage only after all offices in the current stage approve. |
| BR-07 | An office rejection stops the active route. The citizen receives the decision only after agent relay. |
| BR-08 | Office statuses and ETAs are attributed to the office that provided them; an ETA is an estimate, not a guarantee. |
| BR-09 | Office officers cannot route a request to another office or change applicant identity data. |
| BR-10 | The system stores application state and submitted evidence, not the authoritative master record of a government office. |

## 5. Functional requirements

Priorities: **M** = required for the initial pilot, **S** = required before a public/production launch, **C** = future capability. Verification refers to an API/UI test, integration test, or approved acceptance test.

### 5.1 Identity and account access

| ID | Priority | Requirement |
|---|---:|---|
| FR-IAM-01 | M | The system shall register a citizen using legal name, email, phone, date/place of birth, nationality, and other fields approved for the pilot; parent names may be collected when the service requires them. |
| FR-IAM-02 | M | Registration shall require the citizen to acknowledge that they must remember and protect their password. |
| FR-IAM-03 | M | The system shall enforce the approved password policy and store only a one-way password hash, never plaintext. |
| FR-IAM-04 | M | The system shall authenticate citizens and staff and enforce role-based access on every protected API operation. |
| FR-IAM-05 | M | Public registration shall not allow a caller to self-assign an agent, office, auditor, or administrator role. |
| FR-IAM-06 | S | The system shall support optional Google sign-in through OIDC when the team configures a Google OAuth client and account-linking policy. Password-based sign-in shall remain available. |
| FR-IAM-07 | S | The system shall verify email/phone contact ownership before using that contact for security-sensitive recovery or external notifications. |
| FR-IAM-08 | S | Staff accounts shall use MFA and administrators shall be able to disable compromised accounts. |

### 5.2 Citizen portal and applications (M1)

| ID | Priority | Requirement |
|---|---:|---|
| FR-CP-01 | M | The portal shall present National ID card, Birth certificate, Land title/land record, and Location/building permission as the initial service catalogue. |
| FR-CP-02 | M | Each service page shall explain its purpose, required and optional documents, location fields, and whether the displayed checklist is provisional. |
| FR-CP-03 | M | The portal shall let a citizen create, save, resume, and submit a draft application. |
| FR-CP-04 | M | The application shall be prefilled from the citizen profile where appropriate, while allowing correction before submission. |
| FR-CP-05 | M | Land and location/building permission applications shall collect the relevant property/site location or parcel reference. |
| FR-CP-06 | M | The portal shall accept only configured file formats and size limits and shall keep uploads private to the application. The pilot limit is 12 MB per file; malware scanning is required before real citizen data is accepted. |
| FR-CP-07 | M | The system shall reject submission when any configured required document is missing and identify the missing items to the citizen. |
| FR-CP-08 | M | On submission, the system shall assign a unique request identifier and show a receipt/confirmation in the portal. |
| FR-CP-09 | M | A citizen shall be able to list and read only their own applications, documents, and citizen-visible updates. |
| FR-CP-10 | M | The citizen timeline shall show the overall status and each relayed office message, office identity, and office-provided ETA. |
| FR-CP-11 | M | The citizen shall be able to respond to a request for information and upload additional allowed documents; the response shall return to the human-agent queue. |
| FR-CP-12 | M | The portal shall distinguish submitted evidence from evidence verified by an office; upload alone shall not mean approval. |
| FR-CP-13 | S | The portal shall support English and French with editable translation resources and a runtime language selector. |
| FR-CP-14 | S | The portal shall support low-bandwidth operation and retain a draft after a recoverable network interruption. |

### 5.3 Agent and office workflow (M2)

| ID | Priority | Requirement |
|---|---:|---|
| FR-WF-01 | M | The system shall provide human agents with a queue of submitted requests and an atomic claim operation so one request is not claimed by two agents at once. |
| FR-WF-02 | M | An assigned agent shall select one or more active offices configured for the application's service. |
| FR-WF-03 | M | An assigned agent shall choose parallel or sequential routing for each route; sequential selection order shall be explicit and visible before forwarding. |
| FR-WF-04 | M | The system shall create an office task for each selected office and expose only active tasks to that office's queue. |
| FR-WF-05 | M | An office officer shall be able to record progress, request information, approve, or reject an assigned task; rejection shall require a reason. |
| FR-WF-06 | M | An office officer shall be able to provide an optional ETA and explanatory message. The update shall be visible to the agent before it becomes citizen-visible. |
| FR-WF-07 | M | The system shall advance a sequential route only after every task in the current stage is approved; a parallel stage shall join only after all its office tasks are approved. |
| FR-WF-08 | M | A rejection shall stop the active route, cancel remaining tasks in that route, and preserve the decision and reason for relay. |
| FR-WF-09 | M | A citizen response shall return the application to its assigned agent for review; the agent shall explicitly route it again. |
| FR-WF-10 | M | An agent shall be able to relay each unrelayed office update to the citizen, preserving its office source, status, message, and ETA. |
| FR-WF-11 | M | Office queries and document access shall be scoped to the officer's office and current assignment. |
| FR-WF-12 | S | The system shall track configurable task deadlines, warn at 80% of the office-approved SLA, and identify overdue tasks to an authorized supervisor. |
| FR-WF-13 | S | The office interface shall not allow an officer to change the citizen's profile or select the next office route. |

### 5.4 Notifications

| ID | Priority | Requirement |
|---|---:|---|
| FR-NTF-01 | M | Every citizen-visible status change shall appear in the in-app timeline. |
| FR-NTF-02 | S | The citizen shall be able to select a verified phone number or email address for status notifications; after provider configuration, the system shall send notifications using the selected channel. |
| FR-NTF-03 | S | External delivery failures shall be recorded and retried according to a configured policy without losing the in-app update. |
| FR-NTF-04 | S | Notification content shall avoid exposing sensitive identity or document details in SMS/email previews. |

### 5.5 Office configuration and platform operations

| ID | Priority | Requirement |
|---|---:|---|
| FR-OPS-01 | M | An administrator shall create and deactivate office/site records and associate each with one or more approved services and location details. |
| FR-OPS-02 | M | An administrator shall provision agent and office accounts and associate each office account with exactly one office scope. |
| FR-OPS-03 | M | The API shall expose health and readiness endpoints and consistent, non-sensitive error responses with a request/correlation identifier. |
| FR-OPS-04 | M | Public and internal API routes shall be documented in a versioned OpenAPI contract. |
| FR-OPS-05 | S | The system shall publish operational metrics for API health, request queues, office-task states, and notification delivery once monitoring is configured. |

### 5.6 Audit and analytics (M6)

| ID | Priority | Requirement |
|---|---:|---|
| FR-AUD-01 | M | The system shall record security-sensitive registration, access, document, routing, office-decision, and relay events with actor, action, result, timestamp, request ID, and applicable office scope. |
| FR-AUD-02 | M | Citizen and office data access shall be constrained by ownership/office assignment, and authorization failures shall not reveal another citizen's request. |
| FR-AUD-03 | S | Audit records shall be append-only and tamper-evident; an auditor shall be able to verify the chain and see validation results. |
| FR-AUD-04 | S | An authorized auditor shall be able to search audit records by request, actor, office, action, outcome, and time range without changing them. |
| FR-AUD-05 | S | An office dashboard shall report backlog, median and 95th-percentile task time, and overdue-task rate using aggregated or pseudonymized data. |
| FR-AUD-06 | S | The platform shall set an approved retention period for audit and application records and support an auditable archival/deletion process. |

## 6. External interface requirements

| Interface | Initial-release behavior | Later integration |
|---|---|---|
| Citizen web | HTTPS/JSON APIs; responsive registration, application, upload, and tracking flows | Installable mobile client and offline draft sync |
| Agent/office views | Authenticated web access through the gateway | Dedicated office portal or counter workflow |
| Email | Email address collected; no delivery until provider is configured | SMTP/API provider; verified contact and delivery status |
| SMS | Phone number collected; no delivery until provider is configured | Cameroon-compatible SMS provider; OTP/status delivery |
| Google identity | Not required for password sign-in | Optional Google OIDC; validate token server-side and link accounts safely |
| Government offices | Admin-configured office tasks; manual human review | Authorized office adapters and signed contracts; do not assume public APIs exist |
| Database | PostgreSQL, local development, migration on API startup | Separate database per bounded service or an approved equivalent isolation boundary |
| File storage | Private local upload volume in the prototype | Encrypted private object storage, malware scanning, lifecycle and recovery policies |
| Event broker | Present in local architecture where configured; not proof of completed integrations | Durable events with idempotent consumers, retries, and dead-letter handling |
| Payments | Not in the initial release | Sandbox MTN MoMo/Orange Money or approved aggregator after fee rules are approved |

## 7. Data requirements and principal records

| Record | Minimum fields | Owner and access |
|---|---|---|
| Citizen account | UUID, legal name, email, phone, date/place of birth, nationality, password hash, role | Identity boundary; citizen can read own data; staff access only when needed for an assigned case |
| Office | Code, name, service eligibility, region, municipality, active state | Platform administrator; office scope is used for authorization |
| Service definition | Code, display name, approved checklist version, guidance | Platform/office administration; checklist version and approval source must be auditable |
| Service request | UUID/tracking number, citizen, service, location/details, state, assigned agent, route version, timestamps | Citizen Portal; only citizen, assigned agent, authorized office tasks, and auditor views may access appropriate fields |
| Uploaded document | UUID, request, document type, original filename, MIME type, size, private storage key, timestamp | Private object storage; no public URL |
| Office route/task | Request, route version, office, stage, status, ETA, timestamps | Workflow; office sees only its current assigned task |
| Office update | Actor, office task, status, message, ETA, relay state, timestamps | Workflow; citizen view only after agent relay |
| Notification | Recipient, channel, template, delivery state, retry count, timestamp | Notification service; avoid copying document contents |
| Audit event | Actor, action, outcome, request ID, office scope, timestamp, integrity data | Audit and Analytics; append-only target |

The platform shall store only information needed to coordinate the application. Office-owned master records remain with their authoritative office. Personal-data retention, access, and deletion rules require review against applicable Cameroon law before pilot launch.

## 8. Non-functional requirements

| ID | Category | Measurable requirement |
|---|---|---|
| NFR-PERF-01 | Performance | For 200 concurrent mixed users in the agreed load profile, 95% of API responses shall complete in under 2 seconds, excluding external-office/provider time. |
| NFR-PERF-02 | Performance | Key citizen screens shall become usable within 3 seconds at a 1.5 Mbps connection for 95% of measured runs. |
| NFR-CAP-01 | Capacity | The initial acceptance test shall use at least 200 concurrent sessions; the architecture should support growth toward 1,000 citizen sessions and 200 officer sessions through horizontal scaling. |
| NFR-DATA-01 | Capacity | The pilot design shall retain at least 10,000 application records and 100,000 audit events without degrading the NFR-PERF-01 target; confirm these planning figures with the supervisor. |
| NFR-AVL-01 | Availability | The prototype's VPS deployment target shall be 99.5% monthly availability, excluding scheduled maintenance; local development is not an availability commitment. |
| NFR-REC-01 | Recovery | The production plan shall target RPO <= 15 minutes and RTO <= 4 hours and demonstrate a restore test before public launch. |
| NFR-SEC-01 | Security | All deployed public traffic shall use TLS 1.2 or later; secrets shall not be committed to source control. |
| NFR-SEC-02 | Security | Production personal data shall be encrypted at rest using an approved AES-256-capable storage/database configuration. |
| NFR-SEC-03 | Security | Role and office isolation tests shall prove that a citizen cannot read another citizen's request and an office cannot read an unassigned office's request or documents. |
| NFR-SEC-04 | Security | Staff and administrator accounts shall use MFA before production use; the local prototype's password/JWT flow alone does not satisfy this target. |
| NFR-SEC-05 | Security | Uploaded files shall be size-limited, signature-checked, stored privately, and malware-scanned before release to production users. |
| NFR-PRIV-01 | Privacy | Analytics shall use aggregated or pseudonymized data and shall not expose document contents or unnecessary identity details. |
| NFR-USE-01 | Usability | At least 80% of three or more first-time pilot participants shall finish a birth-certificate intake in 10 minutes or less without assistance, after official checklist approval. |
| NFR-ACC-01 | Accessibility | Citizen and verifier interfaces shall target WCAG 2.1 AA and be reviewed with automated and manual accessibility checks. |
| NFR-LANG-01 | Localization | All user-visible citizen journeys shall support English and French before the public pilot. |
| NFR-LOW-01 | Connectivity | Core application pages shall remain text-first, responsive, and usable on low-bandwidth mobile connections. |
| NFR-TEST-01 | Verification | CI shall run build, unit/integration tests, and lint on every pull request; business-logic unit coverage shall reach at least 70% before final submission. |
| NFR-TEST-02 | Verification | End-to-end tests shall cover registration/intake, office review/relay, and cross-office/citizen access isolation. |
| NFR-TEST-03 | Verification | A documented load test shall exercise the 200-concurrent-user profile and report percentiles, errors, and environment. |
| NFR-PORT-01 | Portability | The local stack shall start from documented container configuration; production services shall be deployable to a VPS or another approved cloud environment. |
| NFR-OBS-01 | Operations | The VPS phase shall expose health, metrics, logs, and alerts; Prometheus/Grafana configuration is a planned deliverable, not yet a production guarantee. |

## 9. Use-case specifications

### UC-01 — Register a citizen

| Field | Specification |
|---|---|
| Primary actor | Citizen |
| Preconditions | Registration page is available; citizen has a reachable email address and phone number |
| Main flow | 1. Citizen opens registration. 2. Citizen enters legal name and required profile/contact details. 3. Citizen creates a password and acknowledges the reminder. 4. System validates the input, hashes the password, creates a citizen-only account, and starts a session. 5. Portal shows the service catalogue. |
| Alternate flows | A1. Invalid fields or weak password: explain the field rule and do not create an account. A2. Existing email: do not create a duplicate and offer sign-in. A3. Google sign-in is unavailable/unconfigured: password registration remains available. |
| Postconditions | Citizen account exists; no staff role is granted; registration action is audited. |
| Requirements | FR-IAM-01 to FR-IAM-06, FR-AUD-01 |

### UC-02 — Submit a service application

| Field | Specification |
|---|---|
| Primary actor | Citizen |
| Preconditions | Citizen is signed in; selected service is active |
| Main flow | 1. Citizen selects one of the four initial services. 2. Portal shows the current checklist and any provisional warning. 3. Citizen enters service details and, for land/permit requests, the property/site location. 4. Citizen uploads required evidence. 5. System validates allowed types, size, and checklist completion. 6. Citizen submits. 7. System creates a tracking number and places the application in the agent queue. |
| Alternate flows | A1. Required document missing: submission is rejected with a list of missing items; draft remains editable. A2. File type/size invalid: reject the upload and retain the draft. A3. Checklist is marked unverified: show that the office must confirm it; do not claim legal sufficiency. |
| Postconditions | Request is submitted, agent-visible, and citizen-visible in the status timeline; actions are audited. |
| Requirements | FR-CP-01 to FR-CP-12, FR-WF-01, FR-AUD-01 |

### UC-03 — Route, validate, and relay an application

| Field | Specification |
|---|---|
| Primary actors | Human agent; office officer |
| Preconditions | Application is submitted and required checklist documents are present |
| Main flow | 1. Agent claims the request. 2. Agent selects one or more eligible offices and parallel or sequential mode. 3. System creates office tasks and exposes them only to the assigned offices. 4. Each officer reviews the request and evidence. 5. Officer sends progress/decision, message, and optional ETA to the agent. 6. Agent reviews and relays the office update. 7. Citizen sees the attributed message and ETA in the timeline and may respond if more information is requested. |
| Alternate flows | A1. Another agent already claimed the request: reject the claim. A2. Office requests information: agent relays it; citizen response returns to agent before a new route. A3. Office rejects: require a reason, stop remaining route tasks, and relay the decision. A4. In parallel mode, the next state waits for all required offices in the stage. A5. In sequential mode, next stage remains queued until the current stage is approved by all offices. |
| Postconditions | Office decisions and ETAs are attributable and audited; only relayed updates become citizen-visible. |
| Requirements | FR-WF-01 to FR-WF-11, FR-CP-10, FR-CP-11, FR-NTF-01, FR-AUD-01 |

## 10. Verification and acceptance

The traceability matrix is maintained in [traceability.md](./traceability.md). The following acceptance scenarios are mandatory for the local workflow:

| ID | Given | When | Then |
|---|---|---|---|
| AT-01 | A new citizen has valid profile data | They register with a compliant password and acknowledge the reminder | A citizen account is created, password is not stored in plaintext, and no staff role is granted |
| AT-02 | A draft is missing a required document | The citizen submits it | The API rejects submission and returns the missing document list |
| AT-03 | A submitted request is claimed by an agent | Agent chooses eligible offices in parallel | Every selected office receives one task; an unrelated office sees no task or documents |
| AT-04 | A sequential route has two stages | Every office in stage one approves | Only then does stage two become active |
| AT-05 | An office sends a decision and ETA | The agent has not relayed it | Citizen does not see it; after relay, timeline shows office, decision/message, and ETA |
| AT-06 | An office requests additional information | Citizen replies and uploads a supported document | Request returns to the assigned agent and cannot be treated as office-approved |
| AT-07 | A citizen or office is authenticated | They request another citizen's or unassigned office's resource | The API denies access without exposing the protected resource |
| AT-08 | The release is deployed to the agreed test environment | A 200-user load profile runs | Report includes p50/p95/p99 latency, error rate, environment, and pass/fail against NFR-PERF-01 |

The final course report shall also include a test plan, review checklist, static-analysis results, coverage report, three end-to-end scenarios, load-test results, and a user-acceptance report with at least three pilot participants. These activities require suitable test infrastructure and participant/office approval.

## 11. Risks and open decisions

| ID | Risk or open decision | Required resolution |
|---|---|---|
| OI-01 | Current document lists are starter guidance, not verified Cameroon procedures | Obtain written checklists and sign-off from the competent office for each service and pilot municipality |
| OI-02 | Office routing may differ by municipality, request type, and service | Have each office administrator approve the route, stage order, required evidence, and decision authority |
| OI-03 | No SMS/email provider or sender identity selected | Select provider(s), delivery policy, cost ceiling, and contact verification process |
| OI-04 | Optional Google sign-in account-linking policy is undefined | Decide whether to enable OIDC, how existing accounts are linked, and what claims are trusted |
| OI-05 | Applicable privacy, data retention, and electronic-signature obligations need legal review | Obtain qualified Cameroon legal/privacy review before using real personal data or issuing digital records |
| OI-06 | No named VPS, domain, budget, or hosting region selected | Select the provider and owner before deployment and cost-estimate work |
| OI-07 | Initial identity verification does not establish that the applicant is the person named | Agree on an office-approved identity-proofing process; do not imply that profile entry verifies identity |
| OI-08 | Assignment of the other three team members is not named | Use role labels in the task distribution until teammates confirm their names and availability |
| OI-09 | The original SRS describes a stand-alone business-registration flow; the revised first release describes location/building permissions | Keep stand-alone business registration out of MVP unless the group and supervisor approve it separately |
| OI-10 | The current API gateway contains domain logic that target architecture assigns to separate services | Keep the local prototype working, then split service boundaries through agreed API contracts and ownership |

## 12. Release and change control

This document is the consolidated baseline for review. Changes to required documents, office routes, identity fields, public-facing claims, or retention/security controls require approval from the relevant office/team owner and an update to the requirement IDs, traceability matrix, API contract, and tests.

The original source PDFs remain reference material. If a requirement in this SRS conflicts with the revised user-approved Cameroon workflow, this SRS is the current functional baseline; legal and office-specific procedures remain subject to official confirmation.
