'use client';
import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function ManagerDashboard() {
  const { currentUser } = useApp();
  const [teamGoals, setTeamGoals] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`/api/goals?managerId=${currentUser.id}`).then(r => r.json()),
      fetch(`/api/users?managerId=${currentUser.id}`).then(r => r.json()),
    ]).then(([goalsData, usersData]) => {
      setTeamGoals(goalsData.goals || []);
      setTeamMembers(usersData.users || []);
      setLoading(false);
    });
  }, [currentUser.id]);

  const pending = teamGoals.filter(g => g.status === 'submitted').length;
  const approved = teamGoals.filter(g => g.status === 'approved').length;
  const avgScore = (() => {
    const scores = teamGoals.flatMap(g => (g.checkins || []).map(c => c.progress_score)).filter(s => s != null);
    return scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  })();

  // Group goals by employee
  const goalsByEmployee = {};
  teamGoals.forEach(g => {
    if (!goalsByEmployee[g.employee_id]) goalsByEmployee[g.employee_id] = { name: g.employee_name, color: g.avatar_color, goals: [] };
    goalsByEmployee[g.employee_id].goals.push(g);
  });

  return (
    <DashboardLayout>
      <Header title="Manager Dashboard" subtitle={`Team overview for ${currentUser.name}`} />
      <div className="page-content">
        <div className="stats-grid animate-fade">
          <div className="stat-card stagger-1 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>👥</div>
            <div className="stat-card-value">{teamMembers.length}</div>
            <div className="stat-card-label">Team Members</div>
          </div>
          <div className="stat-card stagger-2 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>⏳</div>
            <div className="stat-card-value">{pending}</div>
            <div className="stat-card-label">Pending Approvals</div>
          </div>
          <div className="stat-card stagger-3 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>✅</div>
            <div className="stat-card-value">{approved}</div>
            <div className="stat-card-label">Approved Goals</div>
          </div>
          <div className="stat-card stagger-4 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--violet-light)', color: 'var(--violet)' }}>📈</div>
            <div className="stat-card-value">{avgScore}%</div>
            <div className="stat-card-label">Avg Team Score</div>
          </div>
        </div>

        <div className="card animate-fade stagger-3">
          <div className="card-header"><h2 className="card-title">Team Goal Sheets</h2></div>
          <div className="card-body">
            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading...</div>
            ) : Object.keys(goalsByEmployee).length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">👥</div>
                <div className="empty-state-title">No Team Goals Yet</div>
                <div className="empty-state-desc">Your team members haven&apos;t created any goals yet.</div>
              </div>
            ) : (
              Object.entries(goalsByEmployee).map(([empId, emp]) => {
                const totalW = emp.goals.reduce((s, g) => s + g.weightage, 0);
                const statuses = emp.goals.map(g => g.status);
                const hasPending = statuses.includes('submitted');
                return (
                  <div key={empId} style={{ marginBottom: '20px', padding: '18px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: hasPending ? 'var(--warning-light)' : 'var(--bg-primary)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="avatar" style={{ background: emp.color }}>{emp.name.charAt(0)}</div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{emp.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{emp.goals.length} goals · {totalW}% allocated</div>
                        </div>
                      </div>
                      {hasPending && <span className="badge badge-warning">⏳ Pending Approval</span>}
                    </div>
                    <div className="table-container">
                      <table>
                        <thead><tr><th>Goal</th><th>Thrust Area</th><th>Weight</th><th>Status</th></tr></thead>
                        <tbody>
                          {emp.goals.map(g => (
                            <tr key={g.id}>
                              <td style={{ fontWeight: 500 }}>{g.title}</td>
                              <td><span className="badge badge-violet">{g.thrust_area_name}</span></td>
                              <td><strong>{g.weightage}%</strong></td>
                              <td><span className={`badge ${g.status === 'approved' ? 'badge-success' : g.status === 'submitted' ? 'badge-warning' : 'badge-neutral'}`}>{g.status}</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
