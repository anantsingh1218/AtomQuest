import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');

  let query = `
    SELECT e.*, 
           tu.name as target_user_name, tu.email as target_user_email,
           eu.name as escalated_to_name
    FROM escalations e
    JOIN users tu ON e.target_user_id = tu.id
    LEFT JOIN users eu ON e.escalated_to_id = eu.id
    WHERE 1=1
  `;
  const params = [];

  if (status) { query += ' AND e.status = ?'; params.push(status); }
  query += ' ORDER BY e.created_at DESC';

  const escalations = db.prepare(query).all(...params);
  return NextResponse.json({ escalations });
}

export async function PUT(request) {
  const db = getDb();
  const { id, action } = await request.json(); // action: 'acknowledge' or 'resolve'

  const statusMap = { acknowledge: 'acknowledged', resolve: 'resolved' };
  const newStatus = statusMap[action];

  if (!newStatus) return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

  db.prepare(`UPDATE escalations SET status = ?, resolved_at = ${action === 'resolve' ? 'CURRENT_TIMESTAMP' : 'NULL'} WHERE id = ?`).run(newStatus, id);

  return NextResponse.json({ success: true });
}
