# PaperTrail Architecture

## Context and scope

PaperTrail is a Cameroon-focused citizen-services intake and coordination platform. The initial service catalogue covers National ID cards, Birth certificates, Land title/land-record requests, and location/building permissions for a shop, business premises, house, or other building.

The citizen submits an application and supporting documents. A human agent chooses the responsible office or offices and whether validation is parallel or sequential. Office officers validate assigned tasks and send progress, decisions, messages, and their own ETAs to the agent. The agent relays updates to the citizen. An AI agent, official office APIs, and automatic legal decisions are not part of the initial release.

The authoritative requirements are in [main-srs.md](../requirements/main-srs.md). The UML and component views are in [uml.md](./uml.md).

## Architectural style

The long-term target uses independent bounded services behind an API gateway. Each service owns its domain validation, data store, versioned REST/OpenAPI contract, event contract, audit metadata, and health/readiness endpoint. Services communicate through APIs or events, not by reading another service's database.

The gateway is an ingress, authentication, rate-limit, and routing policy point; it should not become the permanent owner of workflow or citizen-domain logic. The current local prototype is intentionally less separated: the Fastify API currently implements several of those operations while the team establishes the API and user journey. The group should split these boundaries behind agreed contracts rather than duplicate logic.

## System context

```mermaid
flowchart LR
    Citizen["Citizen web app"]
    Agent["Human agent"]
    Officer["Office officer"]
    Admin["Platform / office administrator"]

    Gateway["API Gateway"]

    subgraph Platform["PaperTrail target services"]
        M1["M1 Citizen Portal"]
        M2["M2 Workflow Engine"]
        M3["M3 Consent and Exchange"]
        M4["M4 Document Trust"]
        M5["M5 Appointments and Payments"]
        M6["M6 Audit and Analytics"]
        Notify["Notification Service"]
    end

    Offices["Authorized government / municipal offices"]
    Providers["Email, SMS, optional Google OIDC"]
    Broker[("Event broker")]

    Citizen --> Gateway
    Agent --> Gateway
    Officer --> Gateway
    Admin --> Gateway
    Gateway --> M1
    Gateway --> M2
    Gateway --> M3
    Gateway --> M4
    Gateway --> M5
    Gateway --> M6
    M2 --> M6
    M1 --> Broker
    M2 --> Broker
    M6 --> Broker
    Notify --> Broker
    M3 -. only with office authorization .-> Offices
    Notify -. after provider setup .-> Providers
```

In the first local prototype, `frontend/papertrail-web` serves the citizen and staff UI, and `backend/services/api-gateway` hosts registration, applications, documents, agent routing, office validation, and basic audit operations. PostgreSQL and a private local upload volume support development. The diagram above shows the intended separation, not the current container count.

## Module mapping and group ownership

| SRS module | Repository component | Current / target responsibility |
|---|---|---|
| Platform | `backend/services/api-gateway` | Current API and authorization boundary; target is a thin gateway over domain APIs |
| M1 Citizen Portal and Wallet | `backend/services/citizen-portal`, `frontend/papertrail-web` | Citizen profile, service catalogue, application drafts, documents, tracking, and future wallet |
| M2 Workflow Engine | `backend/services/workflow` | Agent queue, per-request route, office tasks, parallel/sequential stages, and SLA behavior |
| M3 Consent and Exchange | `backend/services/identity-consent`, `backend/services/exchange`, `backend/adapters`, `backend/simulators` | Future consent, legal-basis checks, office adapter registry, and authorized data exchange |
| M4 Verifiable Documents and Trust | `backend/services/document-trust`, `frontend/verifier-web` | Future document issuance, signatures, QR verification, and revocation |
| M5 Appointments, Queues and Payments | `backend/services/appointments-payments` | Later appointments, fees, payment sandbox, and settlement |
| M6 Audit and Analytics | `backend/services/audit-analytics` | Audit history, citizen access view, office-level measures, and bottleneck reports |
| Cross-cutting notifications | `backend/services/notification` | In-app timeline now; SMS/email after provider configuration |

The user owns API Gateway, the frontend, CI/CD, M1 Citizen Portal, and M6 Audit and Analytics. The other module assignments are proposed in [team task distribution](../team/task-distribution.md), pending confirmation by the group.

## Trust and data boundaries

- Citizens can access only their own profile, requests, uploaded documents, and citizen-visible timeline.
- Agents can claim requests and define routes. They cannot route to an office that is inactive or not configured for the service.
- An office officer can see only tasks assigned to their own office in the current route version.
- Office officers can validate, request information, approve, or reject; route selection remains with the human agent.
- An office ETA is displayed with its source and is not represented as a platform guarantee.
- Local mock offices do not imply an authorized production integration.
- Uploaded files remain private. Production use requires secure object storage and malware scanning.
- Office master records remain authoritative at each office; PaperTrail retains application state and necessary evidence metadata.

## Cross-cutting requirements

- Every protected operation has an authenticated subject, request/correlation ID, and a role/office authorization check.
- Security-sensitive actions and route/office decisions are audited; tamper-evident audit and analytics are target M6 capabilities.
- The target system uses versioned OpenAPI contracts and consistent errors.
- Service-owned data stores are isolated. No service directly queries another service's database.
- Event delivery is durable and idempotent when asynchronous integrations are introduced.
- Optional Google sign-in is an identity-provider integration; Gmail/email notifications are a separate delivery integration.
- Deployment is local first, then an approved VPS/cloud environment with TLS, secrets management, backups, logs, metrics, and alerts.
