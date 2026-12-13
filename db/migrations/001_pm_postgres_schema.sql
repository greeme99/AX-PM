-- AX-PM PostgreSQL 표준 스키마(axedp.pm) 및 MDM/HRP 기준정보 참조 테이블 DDL.
CREATE SCHEMA IF NOT EXISTS pm;
SET search_path TO pm, public;

CREATE TABLE IF NOT EXISTS pm.demo_sessions (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL,
  expires_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.projects (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  product TEXT NOT NULL,
  phase TEXT NOT NULL,
  current_revision_id TEXT NOT NULL,
  current_revision_label TEXT NOT NULL,
  production_date TEXT,
  launch_date TEXT,
  legal_status_checked_at TEXT,
  company_code TEXT NOT NULL DEFAULT 'AX',
  dept_code TEXT,
  owner_emp_no TEXT,
  mdm_item_code TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.phase_gates (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  phase TEXT NOT NULL,
  status TEXT NOT NULL,
  linked_revision_ids JSONB NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL,
  UNIQUE(project_id, phase)
);

CREATE TABLE IF NOT EXISTS pm.features (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  revision_id TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.search_runs (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  query TEXT NOT NULL,
  status TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.patents (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  search_run_id TEXT,
  publication_number TEXT NOT NULL,
  title TEXT NOT NULL,
  legal_status TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.claim_elements (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  patent_id TEXT,
  project_id TEXT NOT NULL,
  label TEXT NOT NULL,
  status TEXT NOT NULL,
  evidence_ids JSONB NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.evidence (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  claim_element_id TEXT,
  source_url TEXT,
  quote TEXT NOT NULL,
  revision INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.risks (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  level TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.approvals (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  gate_id TEXT NOT NULL,
  role TEXT NOT NULL,
  decision TEXT NOT NULL,
  reason TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.conditions (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  approval_id TEXT NOT NULL,
  description TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.jobs (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  payload JSONB,
  result JSONB,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.notifications (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.audit_events (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  before_json JSONB,
  after_json JSONB,
  metadata_json JSONB,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS pm.idempotency_records (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  route TEXT NOT NULL,
  key TEXT NOT NULL,
  status INTEGER NOT NULL,
  response_json JSONB NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ(3) NOT NULL,
  updated_at TIMESTAMPTZ(3) NOT NULL,
  UNIQUE(session_id, route, key)
);

CREATE TABLE IF NOT EXISTS pm.pm_processed_events (
  event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  processed_at TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pm.pm_item_references (
  mdm_item_id UUID PRIMARY KEY,
  item_code VARCHAR(50) NOT NULL UNIQUE,
  item_name VARCHAR(200) NOT NULL,
  item_type VARCHAR(30) NOT NULL DEFAULT 'PRODUCT',
  base_uom VARCHAR(16) NOT NULL DEFAULT 'EA',
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  company_code VARCHAR(32) NOT NULL DEFAULT 'AX',
  source_version BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pm.pm_hr_references (
  ref_key TEXT PRIMARY KEY,
  kind VARCHAR(20) NOT NULL,
  code VARCHAR(50) NOT NULL,
  name VARCHAR(200) NOT NULL,
  dept_code VARCHAR(50),
  company_code VARCHAR(32) NOT NULL DEFAULT 'AX',
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  source_version BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ(3) NOT NULL DEFAULT now()
);
