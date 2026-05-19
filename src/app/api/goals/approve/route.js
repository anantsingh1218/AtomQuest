import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request) {
  const db = getDb();
  const { goalIds, action, managerId, comment, edits } = await request.json();

  if (!['approve', 'return'].includes(action)) {
    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  }

  const process = db.transaction(() => {
    for (const goalId of goalIds) {
      const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(goalId);
      if (!goal) continue;

      if (action === 'approve') {
        // Apply any inline edits first
        if (edits && edits[goalId]) {
          const e = edits[goalId];
          for (const [field, value] of Object.entries(e)) {
            db.prepare(`INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by, change_reason) VALUES ('goal', ?, 'manager_edit', ?, ?, ?, ?, 'Edited during approval')`).run(goalId, field, String(goal[field]), String(value), managerId);
          }
          const setFields = Object.keys(e).map(k => `${k} = ?`).join(', ');
          db.prepare(`UPDATE goals SET ${setFields}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(...Object.values(e), goalId);
        }

        db.prepare("UPDATE goals SET status = 'approved', approved_by = ?, approved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(managerId, goalId);
        db.prepare("INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by) VALUES ('goal', ?, 'approved', 'status', 'submitted', 'approved', ?)").run(goalId, managerId);
      } else {
        db.prepare("UPDATE goals SET status = 'returned', return_comment = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(comment || '', goalId);
        db.prepare("INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by, change_reason) VALUES ('goal', ?, 'returned', 'status', 'submitted', 'returned', ?, ?)").run(goalId, managerId, comment || '');
      }

      // Notify employee
      const manager = db.prepare('SELECT name FROM users WHERE id = ?').get(managerId);
      db.prepare("INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, '/employee/goals')").run(
        goal.employee_id,
        action === 'approve' ? 'goals_approved' : 'goals_returned',
        action === 'approve' ? 'Goals Approved' : 'Goals Returned for Rework',
        `${manager.name} has ${action === 'approve' ? 'approved' : 'returned'} your goal sheet`
      );
    }
  });
  process();

  return NextResponse.json({ success: true });
}
