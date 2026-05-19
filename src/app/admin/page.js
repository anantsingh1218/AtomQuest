'use client';
import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function AdminDashboard() {
  const { currentUser } = useApp();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/reports').then(r => r.json()).then(d => { setReport(d); setLoading(false); });
  }, []);

  if (loading) return (
    <DashboardLayout>
      <Header title="Admin Dashboard" subtitle="Organization-wide goal oversight" />
      <div className="page-content"><div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading...</div></div>
    </DashboardLayout>
  );

  const s = report?.summary || {};

  return (
    <DashboardLayout>
      <Header title="Admin Dashboard" subtitle="Organization-wide goal oversight" />
      <div className="page-content">
        <div className="stats-grid animate-fade">
          <div className="stat-card stagger-1 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>👥</div>
            <div className="stat-card-value">{s.totalEmployees}</div>
            <div className="stat-card-label">Total Employees</div>
          </div>
          <div className="stat-card stagger-2 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--violet-light)', color: 'var(--violet)' }}>🎯</div>
            <div className="stat-card-value">{s.totalGoals}</div>
            <div className="stat-card-label">Total Goals</div>
          </div>
          <div className="stat-card stagger-3 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>✅</div>
            <div className="stat-card-value">{s.approvedGoals}</div>
            <div className="stat-card-label">Approved Goals</div>
          </div>
          <div className="stat-card stagger-4 animate-fade">
            <div className="stat-card-icon" style={{ background: 'var(--warning-light)', color: 'var(--warning)' }}>⏳</div>
            <div className="stat-card-value">{s.pendingGoals}</div>
            <div className="stat-card-label">Pending Approval</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
          <div className="card animate-fade stagger-3">
            <div className="card-header"><h3 className="card-title">Goal Status Distribution</h3></div>
            <div className="card-body">
              {(report?.goalsByStatus || []).map(s => (
                <div key={s.status} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-light)' }}>
                  <span className={`badge ${s.status === 'approved' ? 'badge-success' : s.status === 'submitted' ? 'badge-warning' : s.status === 'draft' ? 'badge-neutral' : 'badge-danger'}`}>{s.status}</span>
                  <span style={{ fontWeight: 700, fontSize: '18px' }}>{s.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="card animate-fade stagger-4">
            <div className="card-header"><h3 className="card-title">Goals by Thrust Area</h3></div>
            <div className="card-body">
              {(report?.goalsByThrust || []).map(t => (
                <div key={t.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-light)' }}>
                  <span style={{ fontSize: '13px', fontWeight: 500 }}>{t.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div className="progress-bar" style={{ width: '80px' }}>
                      <div className="progress-fill blue" style={{ width: `${(t.count / (s.totalGoals || 1)) * 100}%` }} />
                    </div>
                    <span style={{ fontWeight: 700 }}>{t.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card animate-fade stagger-5">
          <div className="card-header"><h3 className="card-title">Employee Goal Completion</h3></div>
          <div className="card-body" style={{ padding: 0 }}>
            <div className="table-container" style={{ border: 'none' }}>
              <table>
                <thead><tr><th>Employee</th><th>Department</th><th>Goals</th><th>Approved</th><th>Avg Score</th></tr></thead>
                <tbody>
                  {(report?.employeeCompletion || []).map(e => (
                    <tr key={e.name}>
                      <td style={{ fontWeight: 600 }}>{e.name}</td>
                      <td>{e.department}</td>
                      <td>{e.total_goals}</td>
                      <td>
                        <span className={`badge ${e.approved_goals === e.total_goals && e.total_goals > 0 ? 'badge-success' : 'badge-warning'}`}>
                          {e.approved_goals} / {e.total_goals}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div className="progress-bar" style={{ width: '60px' }}>
                            <div className={`progress-fill ${(e.avg_score||0) >= 70 ? 'green' : 'blue'}`} style={{ width: `${Math.min(e.avg_score || 0, 100)}%` }} />
                          </div>
                          <span style={{ fontSize: '12px', fontWeight: 700 }}>{Math.round(e.avg_score || 0)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
