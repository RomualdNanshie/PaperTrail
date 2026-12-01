CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('citizen', 'agent', 'office', 'admin')),
  office_code TEXT,
  full_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  place_of_birth TEXT NOT NULL,
  gender TEXT NOT NULL,
  phone TEXT NOT NULL,
  region TEXT NOT NULL,
  nationality TEXT NOT NULL DEFAULT 'Cameroonian',
  mother_name TEXT,
  father_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((role = 'office' AND office_code IS NOT NULL) OR role != 'office')
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS nationality TEXT NOT NULL DEFAULT 'Cameroonian';
ALTER TABLE users ADD COLUMN IF NOT EXISTS mother_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS father_name TEXT;

CREATE TABLE IF NOT EXISTS offices (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  service_code TEXT NOT NULL,
  region TEXT NOT NULL,
  municipality TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO offices (code, name, service_code, region, municipality) VALUES
  ('identity-office', 'National Identity Card Office', 'national_id', 'Centre', 'Yaounde'),
  ('civil-registry', 'Civil Status Registry', 'birth_certificate', 'Centre', 'Yaounde'),
  ('land-registry', 'Land Registry', 'land_title', 'Centre', 'Yaounde'),
  ('council', 'Local Council Permits Office', 'location_permit', 'Centre', 'Yaounde')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS service_requests (
  id UUID PRIMARY KEY,
  citizen_id UUID NOT NULL REFERENCES users(id),
  service_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'submitted', 'claimed', 'forwarded', 'in_progress', 'requires_information', 'approved', 'rejected')),
  public_status TEXT NOT NULL DEFAULT 'draft',
  assigned_agent UUID REFERENCES users(id),
  target_office TEXT REFERENCES offices(code),
  route_version INTEGER NOT NULL DEFAULT 0,
  location TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  internal_eta DATE,
  public_eta DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE service_requests ADD COLUMN IF NOT EXISTS route_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS request_office_tasks (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  route_version INTEGER NOT NULL,
  office_code TEXT NOT NULL REFERENCES offices(code),
  stage INTEGER NOT NULL CHECK (stage > 0),
  status TEXT NOT NULL CHECK (status IN ('queued', 'forwarded', 'in_progress', 'requires_information', 'approved', 'rejected', 'cancelled')),
  eta DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (request_id, route_version, office_code)
);

CREATE INDEX IF NOT EXISTS service_requests_citizen_created_idx
  ON service_requests (citizen_id, created_at DESC);
CREATE INDEX IF NOT EXISTS service_requests_agent_queue_idx
  ON service_requests (status, assigned_agent, created_at);
CREATE INDEX IF NOT EXISTS service_requests_office_queue_idx
  ON service_requests (target_office, status, created_at);
CREATE INDEX IF NOT EXISTS request_office_tasks_queue_idx
  ON request_office_tasks (office_code, request_id, route_version, status, stage);

CREATE TABLE IF NOT EXISTS request_documents (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES users(id),
  document_type TEXT NOT NULL,
  original_name TEXT NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('application/pdf', 'image/jpeg', 'image/png')),
  byte_size BIGINT NOT NULL CHECK (byte_size > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (request_id, document_type)
);

CREATE TABLE IF NOT EXISTS request_updates (
  id UUID PRIMARY KEY,
  request_id UUID NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  actor_id UUID NOT NULL REFERENCES users(id),
  audience TEXT NOT NULL CHECK (audience IN ('citizen', 'agent', 'internal')),
  status TEXT NOT NULL,
  message TEXT NOT NULL,
  eta DATE,
  relayed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS request_updates_request_created_idx
  ON request_updates (request_id, audience, created_at);
ALTER TABLE request_updates ADD COLUMN IF NOT EXISTS relayed_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS audit_events (
  id UUID PRIMARY KEY,
  actor_id UUID REFERENCES users(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID,
  outcome TEXT NOT NULL,
  request_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_events_created_idx ON audit_events (created_at DESC);
