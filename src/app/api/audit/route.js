import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const limit = searchParams.get('limit') || 50;
  const entityType = searchParams.get('entityType');

  let query = 'SELECT al.*, u.name as changed_by_name FROM audit_log al JOIN users u ON al.changed_by = u.id WHERE 1=1';
  const params = [];
  if (entityType) { query += ' AND al.entity_type = ?'; params.push(entityType); }
  query += ' ORDER BY al.created_at DESC LIMIT ?';
  params.push(limit);

  const logs = db.prepare(query).all(...params);
  return NextResponse.json({ logs });
}
