# Development Setup

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Docker Desktop or Docker Engine
- Optional: kubectl and a local Kubernetes cluster

## Install

```powershell
Copy-Item .env.example .env
npm install
docker compose -f infra/docker/compose.yaml up --build
```

Before using the portal, replace `JWT_SECRET` in `.env` with a random value of at least 32 characters. To create the first administrator, set `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` before starting the API for the first time. The bootstrap password must be at least 12 characters and include uppercase, lowercase, and a number. The administrator then creates agent/office users and additional office sites through the API.

The citizen app is at `http://localhost:3000`. Use the one-time administrator credentials for staff setup; citizens can register from the portal.

## Local endpoints

- Citizen web: `http://localhost:3000`
- API health: `http://localhost:8080/health` (also proxied via the web app)
- API readiness: `http://localhost:8080/ready`
- API contract: `backend/contracts/openapi/openapi.yaml`
- RabbitMQ management: `http://localhost:15672`
- MinIO console: `http://localhost:9001`
- PostgreSQL: `localhost:5432`

The prototype routes requests through a human agent. Office review messages and estimates appear in the citizen's in-app timeline after an agent relays them. If an office asks for more information, the citizen can reply and attach another checklist document; the request returns to the agent before being forwarded back. External SMS/email delivery is not configured.

Run the code checks with:

```powershell
npm test
npm run lint
npm run build
```

## Kubernetes preview

```powershell
kubectl apply -k infra/kubernetes/overlays/dev
kubectl get all -n papertrail
```

Do not apply `secrets.example.yaml` as production configuration. Create secrets through the target environment's secret-management process.
