import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const db = getDb();
  const cycles = db.prepare('SELECT * FROM goal_cycles ORDER BY created_at DESC').all();
  return NextResponse.json({ cycles });
}

export async function PUT(request) {
  const db = getDb();
  const { id, current_phase } = await request.json();
  db.prepare('UPDATE goal_cycles SET current_phase = ? WHERE id = ?').run(current_phase, id);
  db.prepare("INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by) VALUES ('cycle', ?, 'phase_change', 'current_phase', NULL, ?, 1)").run(id, current_phase);
  return NextResponse.json({ success: true });
}
