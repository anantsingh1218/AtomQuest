import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request) {
  const db = getDb();
  const { employeeId, managerId, quarter, cycleId = 1, comment } = await request.json();

  db.prepare('INSERT INTO checkin_comments (employee_id, manager_id, quarter, cycle_id, comment) VALUES (?, ?, ?, ?, ?)')
    .run(employeeId, managerId, quarter, cycleId, comment);

  db.prepare("INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, 'checkin_comment', 'Manager Feedback', ?, '/employee/checkin')")
    .run(employeeId, `Your manager has added a check-in comment for ${quarter}`);

  return NextResponse.json({ success: true });
}

export async function GET(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const employeeId = searchParams.get('employeeId');
  const quarter = searchParams.get('quarter');
  const cycleId = searchParams.get('cycleId') || 1;

  let query = 'SELECT cc.*, u.name as manager_name FROM checkin_comments cc JOIN users u ON cc.manager_id = u.id WHERE cc.cycle_id = ?';
  const params = [cycleId];
  if (employeeId) { query += ' AND cc.employee_id = ?'; params.push(employeeId); }
  if (quarter) { query += ' AND cc.quarter = ?'; params.push(quarter); }
  query += ' ORDER BY cc.created_at DESC';

  return NextResponse.json({ comments: db.prepare(query).all(...params) });
}
