// AX-PM MDM 품목 및 HRP 인사·조직 이벤트 멱등 수신과 참조 조회를 처리한다(PG axedp.pm / SQLite 공용).
import { NextResponse } from 'next/server';
import { createDatabase, type AppDatabase } from './db/client';

let masterDbPromise: Promise<AppDatabase> | undefined;

async function getMasterDb(): Promise<AppDatabase> {
  masterDbPromise ??= (async () => {
    const database = createDatabase();
    await database.initialize();
    return database;
  })();
  return masterDbPromise;
}

function verifySecret(request: Request): NextResponse | null {
  const expected = process.env.INTERNAL_EVENT_SECRET?.trim() || '';
  if (!expected) return null;
  const provided = request.headers.get('x-internal-event-secret') ?? '';
  if (provided !== expected) {
    return NextResponse.json({ error: 'Invalid X-Internal-Event-Secret' }, { status: 401 });
  }
  return null;
}

function parseVersion(event: Record<string, unknown>, data: Record<string, unknown>): number {
  const raw = data.version ?? data.sourceVersion;
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === 'string' && /^\d+$/.test(raw)) return Number.parseInt(raw, 10);
  const t = typeof event.time === 'string' ? Date.parse(event.time) : Number.NaN;
  return Number.isFinite(t) ? t : Date.now();
}

export async function handleMdmItemUpserted(request: Request): Promise<NextResponse> {
  const authErr = verifySecret(request);
  if (authErr) return authErr;
  const event = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const eventId = String(event.id ?? '').trim();
  const eventType = String(event.type ?? 'com.ax.mdm.item.updated.v1');
  const data = (event.data ?? {}) as Record<string, unknown>;
  const id = String(data.id ?? data.itemId ?? '').trim();
  const itemCode = String(data.itemCode ?? '').trim();
  const itemName = String(data.itemName ?? '').trim();
  if (!eventId || !id || !itemCode || !itemName) {
    return NextResponse.json({ status: 'INVALID', reason: 'item payload 필수 필드 누락' });
  }

  const ver = parseVersion(event, data);
  const itemType = String(data.itemType ?? 'PRODUCT');
  const baseUom = String(data.baseUom ?? 'EA');
  const status = String(data.status ?? 'ACTIVE');
  const companyCode = String(data.companyCode ?? 'AX');
  const db = await getMasterDb();

  if (db.pgPool) {
    const ins = await db.pgPool.query(
      'INSERT INTO pm.pm_processed_events (event_id, event_type) VALUES ($1, $2) ON CONFLICT (event_id) DO NOTHING',
      [eventId, eventType],
    );
    if ((ins.rowCount ?? 0) === 0) return NextResponse.json({ status: 'DUPLICATE' });

    const res = await db.pgPool.query(
      `INSERT INTO pm.pm_item_references
         (mdm_item_id, item_code, item_name, item_type, base_uom, status, company_code, source_version, updated_at)
       VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, now())
       ON CONFLICT (item_code) DO UPDATE SET
         mdm_item_id = EXCLUDED.mdm_item_id,
         item_name = EXCLUDED.item_name,
         item_type = EXCLUDED.item_type,
         base_uom = EXCLUDED.base_uom,
         status = EXCLUDED.status,
         company_code = EXCLUDED.company_code,
         source_version = EXCLUDED.source_version,
         updated_at = now()
       WHERE pm.pm_item_references.source_version <= EXCLUDED.source_version`,
      [id, itemCode, itemName, itemType, baseUom, status, companyCode, ver],
    );
    return NextResponse.json({ status: (res.rowCount ?? 0) > 0 ? 'APPLIED' : 'NOOP_STALE', itemCode });
  }

  const now = Date.now();
  const client = db.client!;
  const seen = await client.execute({
    sql: 'SELECT event_id FROM pm_processed_events WHERE event_id = ?',
    args: [eventId],
  });
  if (seen.rows.length > 0) return NextResponse.json({ status: 'DUPLICATE' });

  const res = await client.execute({
    sql: `INSERT INTO pm_item_references
            (mdm_item_id, item_code, item_name, item_type, base_uom, status, company_code, source_version, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(item_code) DO UPDATE SET
            mdm_item_id = excluded.mdm_item_id,
            item_name = excluded.item_name,
            item_type = excluded.item_type,
            base_uom = excluded.base_uom,
            status = excluded.status,
            company_code = excluded.company_code,
            source_version = excluded.source_version,
            updated_at = excluded.updated_at
          WHERE pm_item_references.source_version <= excluded.source_version`,
    args: [id, itemCode, itemName, itemType, baseUom, status, companyCode, ver, now],
  });
  await client.execute({
    sql: 'INSERT OR IGNORE INTO pm_processed_events (event_id, event_type, processed_at) VALUES (?, ?, ?)',
    args: [eventId, eventType, now],
  });
  return NextResponse.json({ status: res.rowsAffected > 0 ? 'APPLIED' : 'NOOP_STALE', itemCode });
}

export async function handleMdmItemDeactivated(request: Request): Promise<NextResponse> {
  const authErr = verifySecret(request);
  if (authErr) return authErr;
  const event = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const eventId = String(event.id ?? '').trim();
  const eventType = String(event.type ?? 'com.ax.mdm.item.deactivated.v1');
  const data = (event.data ?? {}) as Record<string, unknown>;
  const itemCode = String(data.itemCode ?? '').trim();
  if (!eventId || !itemCode) {
    return NextResponse.json({ status: 'INVALID', reason: 'item deactivated payload 필수 필드 누락' });
  }

  const ver = parseVersion(event, data);
  const status = String(data.status ?? 'INACTIVE');
  const db = await getMasterDb();

  if (db.pgPool) {
    const ins = await db.pgPool.query(
      'INSERT INTO pm.pm_processed_events (event_id, event_type) VALUES ($1, $2) ON CONFLICT (event_id) DO NOTHING',
      [eventId, eventType],
    );
    if ((ins.rowCount ?? 0) === 0) return NextResponse.json({ status: 'DUPLICATE' });

    const res = await db.pgPool.query(
      'UPDATE pm.pm_item_references SET status = $1, source_version = $2, updated_at = now() WHERE item_code = $3 AND source_version <= $2',
      [status, ver, itemCode],
    );
    return NextResponse.json({ status: (res.rowCount ?? 0) > 0 ? 'APPLIED' : 'NOOP_STALE', itemCode });
  }

  const now = Date.now();
  const client = db.client!;
  const seen = await client.execute({
    sql: 'SELECT event_id FROM pm_processed_events WHERE event_id = ?',
    args: [eventId],
  });
  if (seen.rows.length > 0) return NextResponse.json({ status: 'DUPLICATE' });

  const res = await client.execute({
    sql: 'UPDATE pm_item_references SET status = ?, source_version = ?, updated_at = ? WHERE item_code = ? AND source_version <= ?',
    args: [status, ver, now, itemCode, ver],
  });
  await client.execute({
    sql: 'INSERT OR IGNORE INTO pm_processed_events (event_id, event_type, processed_at) VALUES (?, ?, ?)',
    args: [eventId, eventType, now],
  });
  return NextResponse.json({ status: res.rowsAffected > 0 ? 'APPLIED' : 'NOOP_STALE', itemCode });
}

export async function handleHrpSynced(request: Request, kind: 'EMPLOYEE' | 'DEPARTMENT'): Promise<NextResponse> {
  const authErr = verifySecret(request);
  if (authErr) return authErr;
  const event = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const eventId = String(event.id ?? '').trim();
  const eventType = String(
    event.type ?? (kind === 'EMPLOYEE' ? 'com.ax.hrp.employee.synced.v1' : 'com.ax.hrp.department.synced.v1'),
  );
  const data = (event.data ?? {}) as Record<string, unknown>;
  const code = String(kind === 'EMPLOYEE' ? (data.empNo ?? '') : (data.deptCode ?? '')).trim();
  const name = String(kind === 'EMPLOYEE' ? (data.name ?? '') : (data.deptName ?? '')).trim();
  if (!eventId || !code || !name) {
    return NextResponse.json({ status: 'INVALID', reason: `hrp ${kind} payload 필수 필드 누락` });
  }

  const ver = parseVersion(event, data);
  const refKey = `${kind}:${code}`;
  const deptCode = data.deptCode ? String(data.deptCode) : null;
  const companyCode = String(data.companyCode ?? 'AX');
  const status = String(data.status ?? 'ACTIVE');
  const db = await getMasterDb();

  if (db.pgPool) {
    const ins = await db.pgPool.query(
      'INSERT INTO pm.pm_processed_events (event_id, event_type) VALUES ($1, $2) ON CONFLICT (event_id) DO NOTHING',
      [eventId, eventType],
    );
    if ((ins.rowCount ?? 0) === 0) return NextResponse.json({ status: 'DUPLICATE' });

    const res = await db.pgPool.query(
      `INSERT INTO pm.pm_hr_references
         (ref_key, kind, code, name, dept_code, company_code, status, source_version, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now())
       ON CONFLICT (ref_key) DO UPDATE SET
         name = EXCLUDED.name,
         dept_code = EXCLUDED.dept_code,
         company_code = EXCLUDED.company_code,
         status = EXCLUDED.status,
         source_version = EXCLUDED.source_version,
         updated_at = now()
       WHERE pm.pm_hr_references.source_version <= EXCLUDED.source_version`,
      [refKey, kind, code, name, deptCode, companyCode, status, ver],
    );
    return NextResponse.json({ status: (res.rowCount ?? 0) > 0 ? 'APPLIED' : 'NOOP_STALE', code });
  }

  const now = Date.now();
  const client = db.client!;
  const seen = await client.execute({
    sql: 'SELECT event_id FROM pm_processed_events WHERE event_id = ?',
    args: [eventId],
  });
  if (seen.rows.length > 0) return NextResponse.json({ status: 'DUPLICATE' });

  const res = await client.execute({
    sql: `INSERT INTO pm_hr_references
            (ref_key, kind, code, name, dept_code, company_code, status, source_version, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(ref_key) DO UPDATE SET
            name = excluded.name,
            dept_code = excluded.dept_code,
            company_code = excluded.company_code,
            status = excluded.status,
            source_version = excluded.source_version,
            updated_at = excluded.updated_at
          WHERE pm_hr_references.source_version <= excluded.source_version`,
    args: [refKey, kind, code, name, deptCode, companyCode, status, ver, now],
  });
  await client.execute({
    sql: 'INSERT OR IGNORE INTO pm_processed_events (event_id, event_type, processed_at) VALUES (?, ?, ?)',
    args: [eventId, eventType, now],
  });
  return NextResponse.json({ status: res.rowsAffected > 0 ? 'APPLIED' : 'NOOP_STALE', code });
}

export async function handleListMasterRefs(): Promise<NextResponse> {
  const db = await getMasterDb();
  if (db.pgPool) {
    const [items, hr] = await Promise.all([
      db.pgPool.query('SELECT mdm_item_id, item_code, item_name, item_type, base_uom, status, company_code, source_version FROM pm.pm_item_references ORDER BY item_code ASC'),
      db.pgPool.query('SELECT ref_key, kind, code, name, dept_code, company_code, status, source_version FROM pm.pm_hr_references ORDER BY kind ASC, code ASC'),
    ]);
    return NextResponse.json({ items: items.rows, hr: hr.rows });
  }
  const client = db.client!;
  const [items, hr] = await Promise.all([
    client.execute('SELECT mdm_item_id, item_code, item_name, item_type, base_uom, status, company_code, source_version FROM pm_item_references ORDER BY item_code ASC'),
    client.execute('SELECT ref_key, kind, code, name, dept_code, company_code, status, source_version FROM pm_hr_references ORDER BY kind ASC, code ASC'),
  ]);
  return NextResponse.json({ items: items.rows, hr: hr.rows });
}
