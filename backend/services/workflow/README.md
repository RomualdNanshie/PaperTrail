# M2 Workflow Engine

The local prototype implements request submission, required-document checks, agent
claiming, per-request selection of one or more offices, and parallel or sequential
office-scoped validation with status/ETA updates and agent relay to the citizen in
`backend/services/api-gateway`.

This is not yet a separately deployed workflow engine. Automated escalation,
government-office integrations, and independently managed workflow persistence remain
future work.
