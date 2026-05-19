import Database from 'better-sqlite3';
import path from 'path';

let db = null;

export function getDb() {
  if (db) return db;
  
  const dbPath = path.join(process.cwd(), 'atomquest.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  
  initSchema(db);
  seedData(db);
  
  return db;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('employee','manager','admin')),
      department TEXT NOT NULL,
      manager_id INTEGER,
      avatar_color TEXT DEFAULT '#6366F1',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (manager_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS goal_cycles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      year TEXT NOT NULL,
      current_phase TEXT DEFAULT 'goal_setting',
      goal_setting_start DATE,
      q1_start DATE,
      q2_start DATE,
      q3_start DATE,
      q4_start DATE,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS thrust_areas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      department TEXT,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      cycle_id INTEGER NOT NULL,
      thrust_area_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      uom_type TEXT NOT NULL CHECK(uom_type IN ('numeric_min','numeric_max','percent_min','percent_max','timeline','zero')),
      target_value REAL,
      target_date DATE,
      weightage REAL NOT NULL CHECK(weightage >= 10 AND weightage <= 100),
      status TEXT DEFAULT 'draft' CHECK(status IN ('draft','submitted','approved','returned','locked')),
      is_shared INTEGER DEFAULT 0,
      shared_from_goal_id INTEGER,
      shared_from_user_id INTEGER,
      approved_by INTEGER,
      approved_at DATETIME,
      return_comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (employee_id) REFERENCES users(id),
      FOREIGN KEY (cycle_id) REFERENCES goal_cycles(id),
      FOREIGN KEY (thrust_area_id) REFERENCES thrust_areas(id),
      FOREIGN KEY (approved_by) REFERENCES users(id),
      FOREIGN KEY (shared_from_goal_id) REFERENCES goals(id)
    );

    CREATE TABLE IF NOT EXISTS quarterly_checkins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      goal_id INTEGER NOT NULL,
      quarter TEXT NOT NULL CHECK(quarter IN ('Q1','Q2','Q3','Q4')),
      actual_value REAL,
      completion_date DATE,
      status TEXT DEFAULT 'not_started' CHECK(status IN ('not_started','on_track','completed','delayed')),
      progress_score REAL,
      employee_comment TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (goal_id) REFERENCES goals(id),
      UNIQUE(goal_id, quarter)
    );

    CREATE TABLE IF NOT EXISTS checkin_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      manager_id INTEGER NOT NULL,
      quarter TEXT NOT NULL,
      cycle_id INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (employee_id) REFERENCES users(id),
      FOREIGN KEY (manager_id) REFERENCES users(id),
      FOREIGN KEY (cycle_id) REFERENCES goal_cycles(id)
    );

    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      field_changed TEXT,
      old_value TEXT,
      new_value TEXT,
      changed_by INTEGER NOT NULL,
      change_reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (changed_by) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      link TEXT,
      is_read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS escalations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      target_user_id INTEGER NOT NULL,
      escalated_to_id INTEGER,
      cycle_id INTEGER NOT NULL,
      status TEXT DEFAULT 'open' CHECK(status IN ('open','acknowledged','resolved')),
      message TEXT,
      due_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      FOREIGN KEY (target_user_id) REFERENCES users(id),
      FOREIGN KEY (escalated_to_id) REFERENCES users(id),
      FOREIGN KEY (cycle_id) REFERENCES goal_cycles(id)
    );
  `);
}

function seedData(db) {
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (userCount.count > 0) return;

  // Seed Users
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, role, department, manager_id, avatar_color) 
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const users = [
    ['Vikram Desai', 'vikram.desai@atomquest.com', 'admin', 'Human Resources', null, '#8B5CF6'],
    ['Meera Patel', 'meera.patel@atomquest.com', 'manager', 'Engineering', null, '#EC4899'],
    ['Anant Singh', 'anant.singh@atomquest.com', 'employee', 'Engineering', 2, '#6366F1'],
    ['Priya Sharma', 'priya.sharma@atomquest.com', 'employee', 'Engineering', 2, '#14B8A6'],
    ['Rahul Verma', 'rahul.verma@atomquest.com', 'employee', 'Engineering', 2, '#F59E0B'],
    ['Sneha Gupta', 'sneha.gupta@atomquest.com', 'manager', 'Sales', null, '#EF4444'],
    ['Arjun Mehta', 'arjun.mehta@atomquest.com', 'employee', 'Sales', 6, '#3B82F6'],
    ['Kavita Nair', 'kavita.nair@atomquest.com', 'employee', 'Sales', 6, '#10B981'],
  ];

  const insertMany = db.transaction(() => {
    for (const u of users) {
      insertUser.run(...u);
    }
  });
  insertMany();

  // Seed Goal Cycle
  db.prepare(`
    INSERT INTO goal_cycles (name, year, current_phase, goal_setting_start, q1_start, q2_start, q3_start, q4_start, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run('FY 2025-26', '2025-26', 'goal_setting', '2025-05-01', '2025-07-01', '2025-10-01', '2026-01-01', '2026-03-01', 1);

  // Seed Thrust Areas
  const insertThrust = db.prepare(`
    INSERT INTO thrust_areas (name, description, department, is_active) VALUES (?, ?, ?, 1)
  `);

  const thrustAreas = [
    ['Revenue Growth', 'Drive top-line revenue through new and existing channels', 'All'],
    ['Customer Satisfaction', 'Improve NPS, reduce churn, enhance customer experience', 'All'],
    ['Operational Excellence', 'Streamline processes, reduce TAT, improve efficiency', 'All'],
    ['Innovation & Technology', 'Adopt new technologies, drive digital transformation', 'Engineering'],
    ['Cost Optimization', 'Reduce operational costs, improve margins', 'All'],
    ['People Development', 'Talent acquisition, training, retention', 'Human Resources'],
    ['Quality & Compliance', 'Maintain quality standards, regulatory compliance', 'All'],
    ['Market Expansion', 'Enter new markets, expand customer base', 'Sales'],
  ];

  const insertThrustMany = db.transaction(() => {
    for (const t of thrustAreas) {
      insertThrust.run(...t);
    }
  });
  insertThrustMany();

  // Seed some sample goals for demo
  const insertGoal = db.prepare(`
    INSERT INTO goals (employee_id, cycle_id, thrust_area_id, title, description, uom_type, target_value, target_date, weightage, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleGoals = [
    [3, 1, 1, 'Increase Platform Revenue', 'Drive 20% increase in platform subscription revenue through upselling and cross-selling initiatives', 'numeric_min', 2000000, null, 25, 'approved'],
    [3, 1, 4, 'Launch ML Pipeline v2', 'Design and deploy the next-generation ML inference pipeline with 3x throughput improvement', 'timeline', null, '2025-12-31', 20, 'approved'],
    [3, 1, 3, 'Reduce API Response Time', 'Bring P95 API latency below 200ms across all endpoints', 'numeric_max', 200, null, 20, 'approved'],
    [3, 1, 5, 'Cut Infrastructure Costs', 'Reduce cloud infrastructure spending by optimizing resource usage', 'percent_min', 15, null, 15, 'approved'],
    [3, 1, 7, 'Zero Critical Incidents', 'Maintain zero critical production incidents for the fiscal year', 'zero', 0, null, 20, 'approved'],
  ];

  // Seed checkins for approved goals
  const insertCheckin = db.prepare(`
    INSERT INTO quarterly_checkins (goal_id, quarter, actual_value, status, progress_score, employee_comment)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const seedGoalsAndCheckins = db.transaction(() => {
    for (const g of sampleGoals) {
      insertGoal.run(...g);
    }
    // Q1 check-ins for Anant's goals
    insertCheckin.run(1, 'Q1', 550000, 'on_track', 27.5, 'Good progress in Q1, closed 3 enterprise deals');
    insertCheckin.run(2, 'Q1', null, 'on_track', 25, 'Architecture design complete, implementation started');
    insertCheckin.run(3, 'Q1', 320, 'on_track', 62.5, 'Identified bottlenecks, optimization in progress');
    insertCheckin.run(4, 'Q1', 4, 'on_track', 26.7, 'Migrated 2 services to spot instances');
    insertCheckin.run(5, 'Q1', 0, 'completed', 100, 'Zero incidents maintained');
  });
  seedGoalsAndCheckins();

  // Seed some goals for other employees (submitted, pending approval)
  const pendingGoals = [
    [4, 1, 2, 'Improve Customer NPS', 'Raise NPS from 42 to 55 through better onboarding and support', 'numeric_min', 55, null, 30, 'submitted'],
    [4, 1, 4, 'Implement CI/CD Pipeline', 'Set up fully automated CI/CD with staging environments', 'timeline', null, '2025-09-30', 25, 'submitted'],
    [4, 1, 3, 'Reduce Bug Resolution Time', 'Decrease average bug resolution time from 5 days to 2 days', 'numeric_max', 2, null, 25, 'submitted'],
    [4, 1, 7, 'Zero Data Breaches', 'Maintain zero security incidents and data breaches', 'zero', 0, null, 20, 'submitted'],
  ];

  const seedPending = db.transaction(() => {
    for (const g of pendingGoals) {
      insertGoal.run(...g);
    }
  });
  seedPending();

  // Seed notifications
  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, type, title, message, link, is_read) VALUES (?, ?, ?, ?, ?, ?)
  `);

  const notifications = [
    [2, 'approval_pending', 'Goals Pending Approval', 'Priya Sharma has submitted her goal sheet for review', '/manager/approvals', 0],
    [3, 'goals_approved', 'Goals Approved', 'Your goal sheet has been approved by Meera Patel', '/employee/goals', 1],
    [1, 'system', 'Cycle Active', 'FY 2025-26 goal setting phase is now active', '/admin/cycles', 1],
    [2, 'checkin_reminder', 'Q1 Check-in Due', 'Quarterly check-ins are due for your team members', '/manager/checkins', 0],
  ];

  const seedNotifs = db.transaction(() => {
    for (const n of notifications) {
      insertNotif.run(...n);
    }
  });
  seedNotifs();

  // Seed audit log entries
  const insertAudit = db.prepare(`
    INSERT INTO audit_log (entity_type, entity_id, action, field_changed, old_value, new_value, changed_by, change_reason)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const auditEntries = [
    ['goal', 1, 'submitted', 'status', 'draft', 'submitted', 3, 'Initial submission'],
    ['goal', 1, 'approved', 'status', 'submitted', 'approved', 2, 'Goals look well aligned'],
    ['goal', 2, 'approved', 'status', 'submitted', 'approved', 2, null],
    ['goal', 3, 'approved', 'status', 'submitted', 'approved', 2, null],
    ['goal', 4, 'approved', 'status', 'submitted', 'approved', 2, null],
    ['goal', 5, 'approved', 'status', 'submitted', 'approved', 2, null],
    ['goal', 6, 'submitted', 'status', 'draft', 'submitted', 4, 'Initial submission'],
  ];

  const seedAudit = db.transaction(() => {
    for (const a of auditEntries) {
      insertAudit.run(...a);
    }
  });
  seedAudit();
}

// Helper: compute progress score based on UoM
export function computeProgressScore(uomType, target, actual, targetDate, completionDate) {
  if (actual === null || actual === undefined) return 0;

  switch (uomType) {
    case 'numeric_min':
    case 'percent_min':
      // Higher is better
      return target > 0 ? Math.min((actual / target) * 100, 150) : 0;

    case 'numeric_max':
    case 'percent_max':
      // Lower is better
      return actual > 0 ? Math.min((target / actual) * 100, 150) : 100;

    case 'timeline':
      if (!completionDate || !targetDate) return 0;
      const deadline = new Date(targetDate);
      const completed = new Date(completionDate);
      if (completed <= deadline) return 100;
      const daysLate = Math.ceil((completed - deadline) / (1000 * 60 * 60 * 24));
      return Math.max(100 - (daysLate * 5), 0); // 5% penalty per day late

    case 'zero':
      return actual === 0 ? 100 : 0;

    default:
      return 0;
  }
}
