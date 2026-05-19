import { getDb, computeProgressScore } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const goalId = searchParams.get('goalId');
  const employeeId = searchParams.get('employeeId');
  const quarter = searchParams.get('quarter');

  let query = 'SELECT qc.*, g.title as goal_title, g.uom_type, g.target_value, g.target_date, g.weightage FROM quarterly_checkins qc JOIN goals g ON qc.goal_id = g.id WHERE 1=1';
  const params = [];

  if (goalId) { query += ' AND qc.goal_id = ?'; params.push(goalId); }
  if (employeeId) { query += ' AND g.employee_id = ?'; params.push(employeeId); }
  if (quarter) { query += ' AND qc.quarter = ?'; params.push(quarter); }

  query += ' ORDER BY qc.quarter';
  const checkins = db.prepare(query).all(...params);
  return NextResponse.json({ checkins });
}

export async function POST(request) {
  const db = getDb();
  const { goalId, quarter, actualValue, completionDate, status, employeeComment } = await request.json();

  const goal = db.prepare('SELECT * FROM goals WHERE id = ?').get(goalId);
  if (!goal) return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
  if (goal.status !== 'approved') return NextResponse.json({ error: 'Goal must be approved first' }, { status: 400 });

  const score = computeProgressScore(goal.uom_type, goal.target_value, actualValue, goal.target_date, completionDate);

  const existing = db.prepare('SELECT * FROM quarterly_checkins WHERE goal_id = ? AND quarter = ?').get(goalId, quarter);

  if (existing) {
    db.prepare('UPDATE quarterly_checkins SET actual_value = ?, completion_date = ?, status = ?, progress_score = ?, employee_comment = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(actualValue, completionDate || null, status, score, employeeComment || null, existing.id);
  } else {
    db.prepare('INSERT INTO quarterly_checkins (goal_id, quarter, actual_value, completion_date, status, progress_score, employee_comment) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(goalId, quarter, actualValue, completionDate || null, status, score, employeeComment || null);
  }

  // Update shared goals if this is a primary
  const sharedGoals = db.prepare('SELECT * FROM goals WHERE shared_from_goal_id = ?').all(goalId);
  for (const sg of sharedGoals) {
    const sgExisting = db.prepare('SELECT * FROM quarterly_checkins WHERE goal_id = ? AND quarter = ?').get(sg.id, quarter);
    if (sgExisting) {
      db.prepare('UPDATE quarterly_checkins SET actual_value = ?, status = ?, progress_score = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(actualValue, status, score, sgExisting.id);
    } else {
      db.prepare('INSERT INTO quarterly_checkins (goal_id, quarter, actual_value, status, progress_score) VALUES (?, ?, ?, ?, ?)').run(sg.id, quarter, actualValue, status, score);
    }
  }

  return NextResponse.json({ success: true, score });
}
