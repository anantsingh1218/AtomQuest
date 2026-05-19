import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request) {
  const db = getDb();
  const { employeeId, cycleId = 1 } = await request.json();

  const goals = db.prepare("SELECT * FROM goals WHERE employee_id = ? AND cycle_id = ? AND status IN ('draft','returned')").all(employeeId, cycleId);
  if (goals.length === 0) return NextResponse.json({ error: 'No draft goals to submit' }, { status: 400 });

  const totalWeight = goals.reduce((s, g) => s + g.weightage, 0);
  if (Math.abs(totalWeight - 100) > 0.01) {
    return NextResponse.json({ error: `Total weightage must equal 100%. Current total: ${totalWeight}%` }, { status: 400 });
  }

  const submit = db.transaction(() => {
    for (const g of goals) {
      db.prepare("UPDATE goals SET status = 'submitted', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(g.id);
      db.prepare("INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by) VALUES ('goal', ?, 'submitted', 'status', ?, 'submitted', ?)").run(g.id, g.status, employeeId);
    }
    // Notify manager
    const emp = db.prepare('SELECT * FROM users WHERE id = ?').get(employeeId);
    if (emp && emp.manager_id) {
      db.prepare("INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, 'approval_pending', 'Goals Pending Approval', ?, '/manager/approvals')").run(emp.manager_id, `${emp.name} has submitted their goal sheet for review`);
    }
  });
  submit();

  return NextResponse.json({ success: true, message: 'Goals submitted for approval' });
}
