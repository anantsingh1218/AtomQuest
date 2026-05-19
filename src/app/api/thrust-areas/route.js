import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const db = getDb();
  const areas = db.prepare('SELECT * FROM thrust_areas WHERE is_active = 1 ORDER BY name').all();
  return NextResponse.json({ thrustAreas: areas });
}
