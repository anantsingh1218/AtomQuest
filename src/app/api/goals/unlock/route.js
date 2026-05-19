import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request) {
  const db = getDb();
  const { goalId, adminId } = await request.json();

  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(goalId);
  if (!goal) return NextResponse.json({ error: 'Goal not found' }, { status: 404 });

  db.prepare("UPDATE goals SET status = 'draft', approved_by = NULL, approved_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(goalId);
  db.prepare("INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by, change_reason) VALUES ('goal', ?, 'unlocked', 'status', ?, 'draft', ?, 'Admin unlock')").run(goalId, goal.status, adminId);

  db.prepare("INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, 'goal_unlocked', 'Goal Unlocked', ?, '/employee/goals')")
    .run(goal.employee_id, `Your goal "${goal.title}" has been unlocked for editing by admin`);

  return NextResponse.json({ success: true });
}
