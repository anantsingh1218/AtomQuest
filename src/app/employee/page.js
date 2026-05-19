'use client';
import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function EmployeeDashboard() {
  const { currentUser } = useApp();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/goals?employeeId=${currentUser.id}`)
      .then(r => r.json()).then(d => { setGoals(d.goals || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [currentUser.id]);

  const approved = goals.filter(g => g.status === 'approved');
  const draft = goals.filter(g => g.status === 'draft' || g.status === 'returned');
  const submitted = goals.filter(g => g.status === 'submitted');
  const totalWeight = goals.filter(g => g.status !== 'returned').reduce((s, g) => s + g.weightage, 0);

  const avgScore = approved.length > 0
    ? Math.round(approved.reduce((s, g) => {
        const latestCheckin = g.checkins?.[g.checkins.length - 1];
        return s + (latestCheckin?.progress_score || 0);
      }, 0) / approved.length)
    : 0;

  return (
    <DashboardLayout>
      <Header title="My Dashboard" subtitle={`Welcome back, ${currentUser.name.split(' ')[0]}! 👋`} />
      <div className="page-content">
        <div className="stats-grid animate-fade">
          <div className="stat-card stagger-1 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>🎯</div>
            <div className="stat-card-value">{goals.length}</div>
            <div className="stat-card-label">Total Goals</div>
          </div>
          <div className="stat-card stagger-2 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>✅</div>
            <div className="stat-card-value">{approved.length}</div>
            <div className="stat-card-label">Approved Goals</div>
          </div>
          <div className="stat-card stagger-3 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>⏳</div>
            <div className="stat-card-value">{submitted.length + draft.length}</div>
            <div className="stat-card-label">Pending / Draft</div>
          </div>
          <div className="stat-card stagger-4 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--violet-light)', color: 'var(--violet)' }}>📈</div>
            <div className="stat-card-value">{avgScore}%</div>
            <div className="stat-card-label">Avg Progress Score</div>
          </div>
        </div>

        <div className="card animate-fade stagger-3">
          <div className="card-header">
            <h2 className="card-title">Goal Sheet Overview</h2>
            <span className="badge badge-info">{totalWeight}% allocated</span>
          </div>
          <div className="card-body">
            <div className="weightage-bar">
              <span className="weightage-bar-label">Total Weightage</span>
              <div className="weightage-bar-track">
                <div className="weightage-bar-fill" style={{
                  width: `${Math.min(totalWeight, 100)}%`,
                  background: totalWeight === 100 ? 'linear-gradient(90deg,#10B981,#34D399)' : totalWeight > 100 ? 'linear-gradient(90deg,#EF4444,#F87171)' : 'linear-gradient(90deg,var(--accent),var(--violet))'
                }} />
              </div>
              <span className="weightage-bar-value" style={{ color: totalWeight === 100 ? 'var(--success)' : totalWeight > 100 ? 'var(--danger)' : 'var(--accent)' }}>{totalWeight}%</span>
            </div>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>Loading goals...</div>
            ) : goals.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🎯</div>
                <div className="empty-state-title">No Goals Yet</div>
                <div className="empty-state-desc">Head to &quot;My Goals&quot; to create your first goal for this cycle.</div>
              </div>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Weightage</th><th>Status</th><th>Progress</th>
                    </tr>
                  </thead>
                  <tbody>
                    {goals.map((g, i) => {
                      const latestCheckin = g.checkins?.[g.checkins.length - 1];
                      const score = latestCheckin?.progress_score || 0;
                      return (
                        <tr key={g.id} className={`animate-fade stagger-${i + 1}`}>
                          <td style={{ fontWeight: 600, color: 'var(--text-primary)', maxWidth: '200px' }}>{g.title}</td>
                          <td><span className="badge badge-violet">{g.thrust_area_name}</span></td>
                          <td style={{ fontSize: '12px' }}>{g.uom_type.replace('_', ' ')}</td>
                          <td>{g.target_value || g.target_date || '—'}</td>
                          <td><strong>{g.weightage}%</strong></td>
                          <td>
                            <span className={`badge ${g.status === 'approved' ? 'badge-success' : g.status === 'submitted' ? 'badge-warning' : g.status === 'returned' ? 'badge-danger' : 'badge-neutral'}`}>
                              {g.status}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div className="progress-bar" style={{ width: '80px' }}>
                                <div className={`progress-fill ${score >= 80 ? 'green' : score >= 50 ? 'blue' : score >= 25 ? 'yellow' : 'red'}`} style={{ width: `${Math.min(score, 100)}%` }} />
                              </div>
                              <span style={{ fontSize: '12px', fontWeight: 600 }}>{Math.round(score)}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
