import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request) {
  const db = getDb();
  const { sourceGoalId, targetEmployeeIds, managerId } = await request.json();

  const sourceGoal = db.prepare('SELECT * FROM goals WHERE id = ?').get(sourceGoalId);
  if (!sourceGoal) return NextResponse.json({ error: 'Source goal not found' }, { status: 404 });

  const push = db.transaction(() => {
    for (const empId of targetEmployeeIds) {
      const existing = db.prepare('SELECT * FROM goals WHERE shared_from_goal_id = ? AND employee_id = ?').get(sourceGoalId, empId);
      if (existing) continue;

      db.prepare(`INSERT INTO goals (employee_id, cycle_id, thrust_area_id, title, description, uom_type, target_value, target_date, weightage, status, is_shared, shared_from_goal_id, shared_from_user_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', 1, ?, ?)`).run(
        empId, sourceGoal.cycle_id, sourceGoal.thrust_area_id, sourceGoal.title, sourceGoal.description,
        sourceGoal.uom_type, sourceGoal.target_value, sourceGoal.target_date, 10, sourceGoalId, managerId
      );

      db.prepare("INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, 'shared_goal', 'Shared Goal Assigned', ?, '/employee/goals')")
        .run(empId, `A shared goal "${sourceGoal.title}" has been assigned to you`);
    }
  });
  push();

  return NextResponse.json({ success: true });
}
