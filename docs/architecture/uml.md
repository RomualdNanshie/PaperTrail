# PaperTrail Cameroon — UML and Architecture Diagrams

These diagrams are maintained in Markdown with Mermaid so they can be reviewed in the repository. They describe the **target group design** for the requirements in [main-srs.md](../requirements/main-srs.md), not a claim that every target component exists in the current prototype.

The initial release is a human-operated intake and office-validation workflow for four service categories. Google sign-in, external SMS/email delivery, government APIs, signatures, and payments are later integrations. The [detailed design](./sug_designe.md) preserves the broader federated-platform target from the original SRS.

## 1. System use-case diagram

Use-case IDs align with the specifications in the main SRS. Dashed relationships label common included behavior or optional extension behavior.

```mermaid
flowchart LR
    Citizen(["Citizen"])
    Agent(["Human agent"])
    Officer(["Office officer"])
    OfficeAdmin(["Office administrator"])
    PlatformAdmin(["Platform administrator"])
    Auditor(["Auditor"])
    Provider(["SMS / email provider"])
    Google(["Google identity provider, optional"])

    subgraph System["PaperTrail Cameroon"]
        UC01(["UC-01 Register and sign in"])
        UC02(["UC-02 Apply for a service"])
        UC03(["Upload supporting documents"])
        UC04(["Track request and office ETAs"])
        UC05(["Reply to information request"])
        UC06(["Claim request"])
        UC07(["Select offices and route"])
        UC08(["Validate assigned office task"])
        UC09(["Relay office update"])
        UC10(["Configure offices and checklists"])
        UC11(["Provision staff"])
        UC12(["Review audit events"])
        UC13(["Deliver external notification"])
        UC14(["Sign in with Google"])
    end

    Citizen --- UC01
    Citizen --- UC02
    Citizen --- UC04
    Citizen --- UC05
    Agent --- UC06
    Agent --- UC07
    Agent --- UC09
    Officer --- UC08
    OfficeAdmin --- UC10
    PlatformAdmin --- UC10
    PlatformAdmin --- UC11
    Auditor --- UC12
    Provider --- UC13
    Google --- UC14

    UC02 -. "<<include>>" .-> UC03
    UC02 -. "<<include>>" .-> UC01
    UC05 -. "<<extend>> when information is requested .-> UC04
    UC09 -. "<<include>>" .-> UC13
    UC14 -. "<<extend>> optional login .-> UC01
```

## 2. Domain class diagram

The model represents platform-owned workflow and evidence metadata. It does not model an office's master civil, identity, parcel, or permit record. The current prototype maps some of these concepts to combined PostgreSQL tables; service-owned schemas are a target boundary.

```mermaid
classDiagram
    class Citizen {
        +UUID id
        +string legalName
        +date dateOfBirth
        +string placeOfBirth
        +string phone
        +string email
        +register()
        +updateProfile()
    }

    class StaffAccount {
        +UUID id
        +string email
        +StaffRole role
        +string officeCode
        +boolean active
        +authenticate()
    }

    class Agent {
        +claimRequest()
        +createRoute()
        +relayUpdate()
    }

    class OfficeOfficer {
        +reviewTask()
        +recordDecision()
    }

    class Office {
        +string code
        +string name
        +string region
        +string municipality
        +boolean active
    }

    class ServiceDefinition {
        +string code
        +string name
        +integer version
        +Checklist checklist
        +isEligibleOffice()
    }

    class ServiceRequest {
        +UUID id
        +string trackingNumber
        +RequestStatus status
        +string location
        +integer routeVersion
        +datetime createdAt
        +submit()
        +respond()
    }

    class UploadedDocument {
        +UUID id
        +string documentType
        +string storageKey
        +string mimeType
        +integer byteSize
        +datetime uploadedAt
    }

    class RequestRoute {
        +UUID id
        +integer version
        +RoutingMode mode
        +datetime createdAt
        +advanceStage()
        +cancelRemainingTasks()
    }

    class OfficeTask {
        +UUID id
        +integer stage
        +TaskStatus status
        +date eta
        +datetime updatedAt
        +decide()
    }

    class OfficeUpdate {
        +UUID id
        +string status
        +string message
        +date eta
        +datetime relayedAt
        +relay()
    }

    class Notification {
        +UUID id
        +string channel
        +string deliveryStatus
        +integer retryCount
        +send()
    }

    class AuditEvent {
        +UUID id
        +UUID actorId
        +string action
        +string outcome
        +string requestId
        +datetime createdAt
        +append()
        +verifyChain()
    }

    class RoutingMode {
        <<enumeration>>
        parallel
        sequential
    }

    class RequestStatus {
        <<enumeration>>
        draft
        submitted
        claimed
        forwarded
        in_progress
        requires_information
        approved
        rejected
    }

    class TaskStatus {
        <<enumeration>>
        queued
        forwarded
        in_progress
        requires_information
        approved
        rejected
        cancelled
    }

    StaffAccount <|-- Agent
    StaffAccount <|-- OfficeOfficer
    Citizen "1" --> "0..*" ServiceRequest : submits
    ServiceDefinition "1" --> "0..*" ServiceRequest : defines
    ServiceDefinition "1" --> "1..*" Office : eligible offices
    ServiceRequest "1" *-- "0..*" UploadedDocument : evidence
    ServiceRequest "1" *-- "0..*" RequestRoute : route history
    RequestRoute "1" *-- "1..*" OfficeTask : contains
    Office "1" --> "0..*" OfficeTask : receives
    OfficeOfficer "1" --> "0..*" OfficeTask : reviews
    OfficeTask "1" --> "0..*" OfficeUpdate : produces
    Agent "1" --> "0..*" OfficeUpdate : relays
    Citizen "1" --> "0..*" Notification : receives
    ServiceRequest "1" --> "0..*" AuditEvent : audited by
    StaffAccount "1" --> "0..*" AuditEvent : performs
```

## 3. Sequence — citizen submission and agent route

This sequence covers the initial release. The "external notification provider" interaction is a later integration; the current prototype always writes an in-app timeline update and does not send SMS/email.

```mermaid
sequenceDiagram
    actor Citizen
    participant Web as Citizen Portal
    participant Gateway as API Gateway
    participant Portal as Citizen service
    participant Files as Private file store
    participant Agent as Human agent
    participant Workflow as Workflow service
    participant Office as Office console
    participant Audit as Audit and Analytics
    participant Notify as Notification service
    participant Provider as SMS/email provider

    Citizen->>Web: Register and select service
    Web->>Gateway: Create draft with profile and service data
    Gateway->>Portal: Validate and create request
    Portal-->>Web: Draft and document checklist
    loop Each required upload
        Citizen->>Web: Upload document
        Web->>Gateway: Upload file and document type
        Gateway->>Files: Store privately
        Files-->>Gateway: Private storage reference
        Gateway->>Audit: Record upload event
    end
    Citizen->>Web: Submit application
    Web->>Gateway: Submit request
    Gateway->>Portal: Validate required checklist items
    alt Required documents are missing
        Portal-->>Gateway: Return missing items
        Gateway-->>Web: Keep draft editable
    else Complete intake
        Portal->>Workflow: Create agent queue item
        Workflow->>Audit: Record submission event
        Workflow-->>Gateway: Tracking number and submitted state
        Gateway-->>Web: Show confirmation and timeline
        Agent->>Workflow: Claim request and choose offices/mode
        Workflow->>Workflow: Create parallel tasks or ordered stages
        Workflow->>Audit: Record route and office scope
        Workflow-->>Office: Expose assigned task(s)
        Note over Office,Workflow: Office API access is simulated/manual in the MVP
        Office->>Workflow: Return status, message, and office ETA
        Workflow->>Audit: Record office decision/update
        Agent->>Workflow: Review and relay update
        Workflow->>Portal: Add citizen-visible timeline event
        Portal-->>Web: Refresh request status
        opt External delivery is configured
            Workflow->>Notify: Enqueue status notification
            Notify->>Provider: Send to verified phone or email
            Provider-->>Notify: Delivery receipt or failure callback
            Notify->>Audit: Record delivery result
        end
    end
```

## 4. Sequence — office validation and citizen notification

Office updates are not directly visible to the citizen until the assigned agent relays them. External provider callbacks update delivery state; they do not change the office's decision.

```mermaid
sequenceDiagram
    actor Officer
    participant OfficeUI as Office console
    participant Gateway as API Gateway
    participant Workflow as Workflow service
    participant Agent as Human agent
    participant Citizen as Citizen Portal
    participant Notify as Notification service
    participant Provider as SMS/email provider
    participant Audit as Audit and Analytics

    Officer->>OfficeUI: Open assigned task and evidence
    OfficeUI->>Gateway: Get task for authenticated office
    Gateway->>Workflow: Verify office scope
    Workflow-->>OfficeUI: Task and authorized evidence metadata
    Officer->>OfficeUI: Validate, request info, approve, or reject
    OfficeUI->>Gateway: Submit decision, reason/message, and ETA
    Gateway->>Workflow: Validate task state and office assignment
    Workflow->>Audit: Append decision event
    Workflow-->>Agent: Place update in agent inbox
    Agent->>Workflow: Relay selected office update
    Workflow->>Citizen: Append citizen-visible timeline event
    Workflow->>Audit: Append relay event
    opt SMS/email is configured and citizen contact is verified
        Workflow->>Notify: Enqueue minimal notification
        Notify->>Provider: Send status link/message
        Provider-->>Notify: Delivery callback
        Notify->>Audit: Record delivery outcome
    end
    Citizen-->>Citizen: View update and office-provided ETA
```

## 5. Activity diagram — intake and multi-office validation

The columns are swimlanes. A parallel stage joins only when every task in that stage is approved; a sequential route opens the next stage after that join.

```mermaid
flowchart TD
    subgraph L1["Citizen"]
        A([Start]) --> B[Register or sign in]
        B --> C[Select service and enter details]
        C --> D[Upload supporting documents]
        R[Reply and upload requested evidence]
    end

    subgraph L2["Citizen Portal and API Gateway"]
        E{Required checklist complete?}
        F[Keep draft and show missing items]
        G[Create tracking number and submit]
    end

    subgraph L3["Human Agent"]
        H[Claim and review intake]
        I[Choose eligible offices and route mode]
        J[Review office updates]
        K[Relay update to citizen]
        M{Every task in current stage approved?}
        X{All route stages approved?}
    end

    subgraph L4["Office task(s)"]
        N[Review assigned request and evidence]
        O{Decision}
        P[Send progress or ETA]
        RQ[Request more information]
        Q[Approve task]
        S[Reject with reason]
        T[Activate next sequential stage]
        Y[Wait for another office update]
    end

    subgraph L5["Audit and Notification"]
        U[Append access and decision events]
        V[Add in-app status update]
        W[Send SMS/email if configured]
        Z([End])
    end

    D --> E
    E -- No --> F --> D
    E -- Yes --> G --> U --> H --> I --> N
    N --> O
    O -- In progress --> P --> U --> J --> K --> V --> W --> Y
    O -- Request information --> RQ --> U --> J --> K --> V --> W --> R --> H --> I --> N
    O -- Approve --> Q --> U --> M
    O -- Reject --> S --> U --> J --> K --> V --> W --> Z
    M -- No --> J --> K --> V --> W --> Y
    M -- Yes --> J --> K --> V --> W --> X
    X -- More stages --> T --> N
    X -- Final stage --> Z
    Y --> N
```

## 6. State machine — application lifecycle

`Approved` represents completion of required office validation in the initial workflow. A later document-trust module may add `Issued` after an authorized office signs a formal document.

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted: citizen submits / checklist complete
    Draft --> Draft: missing item / correct draft
    Submitted --> Claimed: agent claims
    Claimed --> Forwarded: agent defines route
    Claimed --> Claimed: citizen reply received / agent reviews
    Forwarded --> InProgress: office begins validation
    Forwarded --> AwaitingInformation: office requests information
    InProgress --> AwaitingInformation: office requests information
    AwaitingInformation --> Claimed: citizen responds / agent review
    InProgress --> Forwarded: current sequential stage approved / next stage active
    Forwarded --> Approved: all required parallel tasks or final stage approved
    InProgress --> Approved: all required parallel tasks or final stage approved
    Forwarded --> Rejected: office rejects with reason
    InProgress --> Rejected: office rejects with reason
    AwaitingInformation --> Rejected: deadline expires, when configured
    Approved --> [*]
    Rejected --> [*]
```

## 7. Component diagram — target boundaries and current prototype

The target design keeps domain logic in bounded services. The current local implementation has a Fastify gateway that also hosts several workflow and citizen operations; this is a known prototype boundary and must not be mistaken for the final service split.

```mermaid
flowchart LR
    Citizen["Citizen web app"]
    Staff["Agent and office views"]
    Verifier["Public verifier, future"]
    Edge["Reverse proxy / API Gateway"]

    subgraph Current["Current local prototype"]
        Api["Fastify API: auth, requests, routing, office review, basic audit"]
        Web["React citizen and staff UI"]
        Db[("PostgreSQL")]
        Files[("Private local upload volume")]
        Api --> Db
        Api --> Files
        Web --> Edge
        Edge --> Api
    end

    subgraph Target["Target bounded services"]
        IAM["Identity and Consent"]
        M1["M1 Citizen Portal"]
        M2["M2 Workflow Engine"]
        M3["M3 Consent and Exchange"]
        M4["M4 Document Trust"]
        M5["M5 Appointments and Payments"]
        M6["M6 Audit and Analytics"]
        NTF["Notification Service"]
        Broker[("AMQP event broker")]
        ObjectStore[("Private object storage")]
    end

    Office["Office consoles and authorized adapters"]
    SMS["SMS provider"]
    Email["Email provider"]
    Google["Google OIDC, optional"]
    Payment["Mobile-money provider, later"]

    Citizen --> Edge
    Staff --> Edge
    Verifier -. future .-> Edge
    Edge -. "versioned APIs" .-> IAM
    Edge -. "versioned APIs" .-> M1
    M1 --> M2
    M2 --> M6
    M3 --> Office
    M1 --> ObjectStore
    M4 --> ObjectStore
    M1 --> Broker
    M2 --> Broker
    M6 --> Broker
    NTF --> Broker
    NTF -. configured .-> SMS
    NTF -. configured .-> Email
    IAM -. optional .-> Google
    M5 -. future .-> Payment
```

## 8. Deployment diagram — local first, VPS later

No VPS provider, domain, budget, or production secrets have been selected. The local deployment is for test data only. The later VPS layout requires hardened secrets, TLS, backups, private storage, and monitoring.

```mermaid
flowchart TB
    subgraph Local["Phase 1 — developer computer"]
        Browser["Citizen/staff browser"]
        Compose["Docker Compose"]
        LocalWeb["React web container"]
        LocalApi["API Gateway container"]
        LocalDb[("PostgreSQL container / dev volume")]
        LocalFiles[("Private upload volume")]
        LocalBroker[("RabbitMQ, if enabled")]
        Browser --> LocalWeb
        LocalWeb --> LocalApi
        LocalApi --> LocalDb
        LocalApi --> LocalFiles
        LocalApi --> LocalBroker
    end

    subgraph FutureVPS["Phase 2 — selected VPS or cloud"]
        TLS["TLS reverse proxy / load balancer"]
        WebNode["Web application"]
        ApiNode["API Gateway replicas"]
        ServiceNodes["Approved domain-service containers"]
        ManagedDb[("Managed PostgreSQL and backups")]
        ObjectStore[("Encrypted private object storage")]
        Broker[("Durable event broker")]
        Prom["Prometheus / Grafana / alerts"]
        TLS --> WebNode
        TLS --> ApiNode
        WebNode --> ApiNode
        ApiNode --> ServiceNodes
        ServiceNodes --> ManagedDb
        ServiceNodes --> ObjectStore
        ServiceNodes --> Broker
        ServiceNodes --> Prom
    end

    SMS["SMS provider"]
    Email["Email provider"]
    Google["Google OIDC, optional"]
    Office["Authorized office systems/adapters, later"]
    ApiNode -. configured .-> SMS
    ApiNode -. configured .-> Email
    ApiNode -. optional .-> Google
    ServiceNodes -. written authorization required .-> Office
    LocalApi -. no real citizen data .-> LocalDb
```

## 9. Cross-cutting isolation and event rules

- Every request has a citizen owner; every office task has one office scope.
- An office sees only tasks assigned to its office in the current route version.
- Citizen-visible updates are a separate audience from internal agent/office messages.
- A route is versioned so a citizen response and a later agent re-route do not overwrite the prior route history.
- Service-to-service access in the target design uses versioned APIs or events; no service reads another service's database.
- Event consumers are idempotent and events carry a unique event ID and UTC timestamp.
- Audit and notification events must not contain uploaded file bytes or unnecessary identity details.

## 10. Diagram-to-requirement map

| Diagram | Main requirement groups |
|---|---|
| System use case | FR-IAM, FR-CP, FR-WF, FR-NTF, FR-AUD |
| Domain class diagram | Section 7 data requirements; FR-CP, FR-WF, FR-AUD |
| Submission and routing sequence | FR-CP-01 to FR-CP-12; FR-WF-01 to FR-WF-11 |
| Office validation sequence | FR-WF-05, FR-WF-06, FR-WF-10; FR-NTF-01 to FR-NTF-04 |
| Swimlane activity | BR-03 to BR-09; FR-CP-07; FR-WF-01 to FR-WF-10 |
| Application state machine | FR-WF-04 to FR-WF-10 |
| Component diagram | Sections 1.4 and 6; FR-OPS-03, FR-OPS-04 |
| Deployment diagram | NFR-PORT-01, NFR-REC-01, NFR-OBS-01 |
