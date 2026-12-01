# PaperTrail Intake API

Fastify API for citizen accounts, the service/office directory, request intake, private document uploads, agent-selected parallel or sequential office routing, office validation, and relayed citizen updates. PostgreSQL schema is in `migrations/001_initial.sql` and is applied at startup.

## Local development

From the repository root, copy `.env.example` to `.env`, set a random `JWT_SECRET`, optionally set one-time `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`, then start Compose:

```powershell
Copy-Item .env.example .env
docker compose -f infra/docker/compose.yaml up --build
```

The bootstrap administrator provisions office/agent accounts with `POST /v1/admin/users` and adds office sites with `POST /v1/admin/offices`. Set the bootstrap values before the first API startup; they are not needed after the admin record exists.

## Main API routes

- `POST /v1/auth/register`, `POST /v1/auth/login`, `GET /v1/me`
- `GET /v1/services`, `GET /v1/offices?serviceCode=...`
- `POST /v1/requests`, `POST /v1/requests/:id/documents?type=...`, `POST /v1/requests/:id/submit`
- `GET /v1/requests`, `GET /v1/requests/:id`
- `GET /v1/agent/requests`, `POST /v1/agent/requests/:id/claim`, `POST /v1/agent/requests/:id/forward` (`officeCodes`, optional `routingMode`)
- `GET /v1/office/requests`, `POST /v1/office/requests/:id/update`
- `GET /v1/agent/requests/:id/office-updates`, `POST /v1/agent/requests/:id/relay`
- `POST /v1/admin/offices`, `POST /v1/admin/users`

All authenticated endpoints use `Authorization: Bearer <JWT>`. See `backend/contracts/openapi/openapi.yaml` for the API contract.

## Prototype security boundaries

Passwords are scrypt-hashed and JWTs expire after eight hours. Office request queries and document downloads are scoped to the user's office code; citizens only see their own requests. Uploads are limited to PDF/JPEG/PNG and checked by file signature. Local uploaded files are stored under `UPLOAD_DIR` with restrictive file permissions.

For production, replace local file storage with private object storage, add malware scanning, rate limiting, account recovery and verification, managed secrets, TLS, and office identity provisioning. Do not use real citizen records in this prototype.
