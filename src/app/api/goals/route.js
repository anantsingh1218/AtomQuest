import { getDb, computeProgressScore } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get('employeeId');
  const cycleId = searchParams.get('cycleId') || 1;
  const managerId = searchParams.get('managerId');
  const status = searchParams.get('status');

  let query = `SELECT g.*, ta.name as thrust_area_name, u.name as employee_name, u.avatar_color,
    approver.name as approver_name
    FROM goals g
    JOIN thrust_areas ta ON g.thrust_area_id = ta.id
    JOIN users u ON g.employee_id = u.id
    LEFT JOIN users approver ON g.approved_by = approver.id
    WHERE g.cycle_id = ?`;
  const params = [cycleId];

  if (employeeId) { query += ' AND g.employee_id = ?'; params.push(employeeId); }
  if (managerId) {
    query += ' AND g.employee_id IN (SELECT id FROM users WHERE manager_id = ?)';
    params.push(managerId);
  }
  if (status) { query += ' AND g.status = ?'; params.push(status); }

  query += ' ORDER BY g.created_at DESC';
  const goals = db.prepare(query).all(...params);

  // Attach checkins
  for (const goal of goals) {
    goal.checkins = db.prepare('SELECT * FROM quarterly_checkins WHERE goal_id = ? ORDER BY quarter').all(goal.id);
  }

  return NextResponse.json({ goals });
}

export async function POST(request) {
  const db = getDb();
  const body = await request.json();
  const { employee_id, cycle_id = 1, thrust_area_id, title, description, uom_type, target_value, target_date, weightage } = body;

  // Validation
  const existingGoals = db.prepare('SELECT COUNT(*) as count FROM goals WHERE employee_id = ? AND cycle_id = ? AND status != ?').get(employee_id, cycle_id, 'returned');
  if (existingGoals.count >= 8) {
    return NextResponse.json({ error: 'Maximum 8 goals allowed per employee' }, { status: 400 });
  }
  if (weightage < 10) {
    return NextResponse.json({ error: 'Minimum weightage per goal is 10%' }, { status: 400 });
  }
  if (weightage > 100) {
    return NextResponse.json({ error: 'Weightage cannot exceed 100%' }, { status: 400 });
  }

  const currentTotal = db.prepare('SELECT COALESCE(SUM(weightage),0) as total FROM goals WHERE employee_id = ? AND cycle_id = ? AND status NOT IN (?,?)').get(employee_id, cycle_id, 'returned', 'draft_deleted');
  if (currentTotal.total + weightage > 100) {
    return NextResponse.json({ error: `Total weightage would exceed 100%. Current: ${currentTotal.total}%, Adding: ${weightage}%` }, { status: 400 });
  }

  const result = db.prepare(`INSERT INTO goals (employee_id, cycle_id, thrust_area_id, title, description, uom_type, target_value, target_date, weightage, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`).run(employee_id, cycle_id, thrust_area_id, title, description, uom_type, target_value || null, target_date || null, weightage);

  db.prepare(`INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by) VALUES ('goal', ?, 'created', 'status', NULL, 'draft', ?)`).run(result.lastInsertRowid, employee_id);

  return NextResponse.json({ id: result.lastInsertRowid, success: true });
}

export async function PUT(request) {
  const db = getDb();
  const body = await request.json();
  const { id, ...updates } = body;

  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
  if (!goal) return NextResponse.json({ error: 'Goal not found' }, { status: 404 });

  if (goal.status === 'approved' || goal.status === 'locked') {
    // Only admin can edit locked goals
    if (updates._adminEdit) {
      const fields = [];
      const params = [];
      for (const [key, value] of Object.entries(updates)) {
        if (key === '_adminEdit' || key === '_changedBy') continue;
        fields.push(`${key} = ?`);
        params.push(value);
        db.prepare(`INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by, change_reason) VALUES ('goal', ?, 'admin_edit', ?, ?, ?, ?, ?)`).run(id, key, String(goal[key]), String(value), updates._changedBy, 'Admin override');
      }
      if (fields.length > 0) {
        fields.push('updated_at = CURRENT_TIMESTAMP');
        db.prepare(`UPDATE goals SET ${fields.join(', ')} WHERE id = ?`).run(...params, id);
      }
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ error: 'Cannot edit approved/locked goals' }, { status: 400 });
  }

  const fields = [];
  const params = [];
  for (const [key, value] of Object.entries(updates)) {
    if (key.startsWith('_')) continue;
    fields.push(`${key} = ?`);
    params.push(value);
  }
  fields.push('updated_at = CURRENT_TIMESTAMP');
  db.prepare(`UPDATE goals SET ${fields.join(', ')} WHERE id = ?`).run(...params, id);

  return NextResponse.json({ success: true });
}

export async function DELETE(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(id);
  if (!goal) return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
  if (goal.status !== 'draft') return NextResponse.json({ error: 'Can only delete draft goals' }, { status: 400 });
  db.prepare('DELETE FROM goals WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
