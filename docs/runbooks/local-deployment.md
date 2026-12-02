# Local Deployment Runbook

## Start

```powershell
docker compose -f infra/docker/compose.yaml up --build
```

## Verify

```powershell
curl.exe http://localhost:8080/health
curl.exe http://localhost:8080/ready
curl.exe http://localhost:8080/v1/services
curl.exe http://localhost:8080/v1/offices
curl.exe -I http://localhost:3000
```

Compose applies the PostgreSQL migration when the API starts. Uploaded documents and database records persist in local Docker volumes. This setup is for development only; sample credentials, local storage, and the local environment are not suitable for real citizen data.

## Stop

```powershell
docker compose -f infra/docker/compose.yaml down
```

## Remove local data

```powershell
docker compose -f infra/docker/compose.yaml down -v
```

Use the volume removal command only in disposable development environments.
