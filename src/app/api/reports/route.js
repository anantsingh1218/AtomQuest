import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  const db = getDb();

  const totalEmployees = db.prepare("SELECT COUNT(*) as count FROM users WHERE role = 'employee'").get().count;
  const totalGoals = db.prepare('SELECT COUNT(*) as count FROM goals').get().count;
  const approvedGoals = db.prepare("SELECT COUNT(*) as count FROM goals WHERE status = 'approved'").get().count;
  const pendingGoals = db.prepare("SELECT COUNT(*) as count FROM goals WHERE status = 'submitted'").get().count;
  const avgScore = db.prepare('SELECT AVG(progress_score) as avg FROM quarterly_checkins WHERE progress_score IS NOT NULL').get().avg || 0;

  // Goals by status
  const goalsByStatus = db.prepare("SELECT status, COUNT(*) as count FROM goals GROUP BY status").all();

  // Goals by thrust area
  const goalsByThrust = db.prepare("SELECT ta.name, COUNT(*) as count FROM goals g JOIN thrust_areas ta ON g.thrust_area_id = ta.id GROUP BY ta.name").all();

  // Goals by UoM
  const goalsByUom = db.prepare("SELECT uom_type, COUNT(*) as count FROM goals GROUP BY uom_type").all();

  // Completion per quarter
  const completionByQuarter = db.prepare("SELECT quarter, COUNT(*) as count, AVG(progress_score) as avg_score FROM quarterly_checkins GROUP BY quarter ORDER BY quarter").all();

  // Employee completion rates
  const employeeCompletion = db.prepare(`
    SELECT u.name, u.department,
      COUNT(DISTINCT g.id) as total_goals,
      COUNT(DISTINCT CASE WHEN g.status = 'approved' THEN g.id END) as approved_goals,
      (SELECT AVG(qc.progress_score) FROM quarterly_checkins qc JOIN goals g2 ON qc.goal_id = g2.id WHERE g2.employee_id = u.id) as avg_score
    FROM users u
    LEFT JOIN goals g ON u.id = g.employee_id
    WHERE u.role = 'employee'
    GROUP BY u.id
  `).all();

  // Manager check-in completion
  const managerCheckins = db.prepare(`
    SELECT u.name,
      (SELECT COUNT(DISTINCT cc.employee_id) FROM checkin_comments cc WHERE cc.manager_id = u.id) as checked_in,
      (SELECT COUNT(*) FROM users u2 WHERE u2.manager_id = u.id) as total_reports
    FROM users u WHERE u.role = 'manager'
  `).all();

  return NextResponse.json({
    summary: { totalEmployees, totalGoals, approvedGoals, pendingGoals, avgScore: Math.round(avgScore) },
    goalsByStatus, goalsByThrust, goalsByUom, completionByQuarter, employeeCompletion, managerCheckins
  });
}
