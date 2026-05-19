import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const managerId = searchParams.get('managerId');
  const role = searchParams.get('role');

  let query = 'SELECT * FROM users WHERE 1=1';
  const params = [];
  if (managerId) { query += ' AND manager_id = ?'; params.push(managerId); }
  if (role) { query += ' AND role = ?'; params.push(role); }
  query += ' ORDER BY name';

  return NextResponse.json({ users: db.prepare(query).all(...params) });
}
