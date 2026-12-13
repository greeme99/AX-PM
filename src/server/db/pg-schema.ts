// AX-PM PostgreSQL(axedp.pm) 전용 Drizzle 스키마 정의.
import { boolean, integer, jsonb, pgSchema as createPgSchema, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

const pm = createPgSchema('pm');

const id = () => text('id').primaryKey();
const sessionId = () => text('session_id').notNull();
const version = () => integer('version').notNull().default(1);
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).notNull();

export const pgDemoSessions = pm.table('demo_sessions', {
  id: id(),
  role: text('role').notNull(),
  active: boolean('active').notNull().default(true),
  version: version(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});

export const pgProjects = pm.table('projects', {
  id: id(),
  sessionId: sessionId(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  product: text('product').notNull(),
  phase: text('phase').notNull(),
  currentRevisionId: text('current_revision_id').notNull(),
  currentRevisionLabel: text('current_revision_label').notNull(),
  productionDate: text('production_date'),
  launchDate: text('launch_date'),
  legalStatusCheckedAt: text('legal_status_checked_at'),
  companyCode: text('company_code').notNull().default('AX'),
  deptCode: text('dept_code'),
  ownerEmpNo: text('owner_emp_no'),
  mdmItemCode: text('mdm_item_code'),
  version: version(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const pgPhaseGates = pm.table(
  'phase_gates',
  {
    id: id(),
    sessionId: sessionId(),
    projectId: text('project_id').notNull(),
    phase: text('phase').notNull(),
    status: text('status').notNull(),
    linkedRevisionIds: jsonb('linked_revision_ids').$type<string[]>().notNull(),
    version: version(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex('phase_gates_project_phase').on(table.projectId, table.phase)],
);

export const pgFeatures = pm.table('features', {
  id: id(), sessionId: sessionId(), projectId: text('project_id').notNull(),
  name: text('name').notNull(), description: text('description'), revisionId: text('revision_id'),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgSearchRuns = pm.table('search_runs', {
  id: id(), sessionId: sessionId(), projectId: text('project_id').notNull(),
  query: text('query').notNull(), status: text('status').notNull(),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgPatents = pm.table('patents', {
  id: id(), sessionId: sessionId(), projectId: text('project_id').notNull(), searchRunId: text('search_run_id'),
  publicationNumber: text('publication_number').notNull(), title: text('title').notNull(),
  legalStatus: text('legal_status'), version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgClaimElements = pm.table('claim_elements', {
  id: id(), sessionId: sessionId(), patentId: text('patent_id'), projectId: text('project_id').notNull(),
  label: text('label').notNull(), status: text('status').notNull(),
  evidenceIds: jsonb('evidence_ids').$type<string[]>().notNull(),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgEvidence = pm.table('evidence', {
  id: id(), sessionId: sessionId(), projectId: text('project_id').notNull(), claimElementId: text('claim_element_id'),
  sourceUrl: text('source_url'), quote: text('quote').notNull(), revision: integer('revision').notNull(),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgRisks = pm.table('risks', {
  id: id(), sessionId: sessionId(), projectId: text('project_id').notNull(),
  level: text('level').notNull(), title: text('title').notNull(), status: text('status').notNull(),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgApprovals = pm.table('approvals', {
  id: id(), sessionId: sessionId(), projectId: text('project_id').notNull(), gateId: text('gate_id').notNull(),
  role: text('role').notNull(), decision: text('decision').notNull(), reason: text('reason'),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgConditions = pm.table('conditions', {
  id: id(), sessionId: sessionId(), projectId: text('project_id').notNull(), approvalId: text('approval_id').notNull(),
  description: text('description').notNull(), dueDate: text('due_date').notNull(), status: text('status').notNull(),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgJobs = pm.table('jobs', {
  id: id(), sessionId: sessionId(), type: text('type').notNull(), status: text('status').notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>(),
  result: jsonb('result').$type<Record<string, unknown>>(),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgNotifications = pm.table('notifications', {
  id: id(), sessionId: sessionId(), title: text('title').notNull(), message: text('message').notNull(),
  read: boolean('read').notNull().default(false),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgAuditEvents = pm.table('audit_events', {
  id: id(), sessionId: sessionId(), action: text('action').notNull(), entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(), beforeJson: jsonb('before_json').$type<unknown>(),
  afterJson: jsonb('after_json').$type<unknown>(), metadataJson: jsonb('metadata_json').$type<unknown>(),
  version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
});

export const pgIdempotencyRecords = pm.table(
  'idempotency_records',
  {
    id: id(), sessionId: sessionId(), route: text('route').notNull(), key: text('key').notNull(),
    status: integer('status').notNull(), responseJson: jsonb('response_json').$type<unknown>().notNull(),
    version: version(), createdAt: createdAt(), updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex('idempotency_session_route_key').on(table.sessionId, table.route, table.key)],
);

export const pgSchema = {
  demoSessions: pgDemoSessions,
  projects: pgProjects,
  phaseGates: pgPhaseGates,
  features: pgFeatures,
  searchRuns: pgSearchRuns,
  patents: pgPatents,
  claimElements: pgClaimElements,
  evidence: pgEvidence,
  risks: pgRisks,
  approvals: pgApprovals,
  conditions: pgConditions,
  jobs: pgJobs,
  notifications: pgNotifications,
  auditEvents: pgAuditEvents,
  idempotencyRecords: pgIdempotencyRecords,
};
