import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET(request) {
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');

  if (userId) {
    const notifications = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20').all(userId);
    return NextResponse.json({ notifications });
  }
  return NextResponse.json({ notifications: [] });
}

export async function PUT(request) {
  const db = getDb();
  const { id } = await request.json();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(id);
  return NextResponse.json({ success: true });
}
