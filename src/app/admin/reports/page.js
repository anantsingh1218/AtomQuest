'use client';
import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';
import { useApp } from '@/context/AppContext';

export default function Reports() {
  const { addToast } = useApp();
  const [goals, setGoals] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/goals').then(r => r.json()),
      fetch('/api/reports').then(r => r.json()),
    ]).then(([g, r]) => { setGoals(g.goals || []); setReport(r); setLoading(false); });
  }, []);

  const exportCSV = () => {
    const rows = [['Employee', 'Goal Title', 'Thrust Area', 'UoM', 'Target', 'Weightage', 'Status', 'Q1 Actual', 'Q1 Score', 'Q2 Actual', 'Q2 Score', 'Q3 Actual', 'Q3 Score', 'Q4 Actual', 'Q4 Score']];
    goals.forEach(g => {
      const row = [g.employee_name, g.title, g.thrust_area_name, g.uom_type, g.target_value || g.target_date || '', g.weightage, g.status];
      ['Q1', 'Q2', 'Q3', 'Q4'].forEach(q => {
        const ci = g.checkins?.find(c => c.quarter === q);
        row.push(ci?.actual_value ?? '', ci?.progress_score ? Math.round(ci.progress_score) : '');
      });
      rows.push(row);
    });
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'goal_achievement_report.csv'; a.click();
    URL.revokeObjectURL(url);
    addToast('Report exported as CSV! 📥', 'success');
  };

  const completionData = report?.employeeCompletion || [];

  return (
    <DashboardLayout>
      <Header title="Reports" subtitle="Achievement reports and completion tracking" />
      <div className="page-content">
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }} className="animate-fade">
          <button className="btn btn-primary" onClick={exportCSV}>📥 Export CSV Report</button>
        </div>

        <div className="card animate-fade" style={{ marginBottom: '20px' }}>
          <div className="card-header"><h3 className="card-title">📊 Achievement Report — All Employees</h3></div>
          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
            ) : (
              <div className="table-container" style={{ border: 'none' }}>
                <table>
                  <thead>
                    <tr><th>Employee</th><th>Goal</th><th>Target</th><th>Weight</th><th>Q1</th><th>Q2</th><th>Q3</th><th>Q4</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {goals.map(g => (
                      <tr key={g.id}>
                        <td style={{ fontWeight: 500 }}>{g.employee_name}</td>
                        <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{g.title}</td>
                        <td>{g.target_value || g.target_date || '0'}</td>
                        <td>{g.weightage}%</td>
                        {['Q1', 'Q2', 'Q3', 'Q4'].map(q => {
                          const ci = g.checkins?.find(c => c.quarter === q);
                          return (
                            <td key={q}>
                              {ci ? (
                                <div>
                                  <div style={{ fontWeight: 600, fontSize: '13px' }}>{ci.actual_value ?? '—'}</div>
                                  <div style={{ fontSize: '11px', color: ci.progress_score >= 80 ? 'var(--success)' : 'var(--text-muted)' }}>
                                    {Math.round(ci.progress_score || 0)}%
                                  </div>
                                </div>
                              ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                            </td>
                          );
                        })}
                        <td><span className={`badge ${g.status === 'approved' ? 'badge-success' : 'badge-warning'}`}>{g.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card animate-fade stagger-2">
          <div className="card-header"><h3 className="card-title">✅ Completion Dashboard</h3></div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {completionData.map(e => {
                const pct = e.total_goals > 0 ? Math.round((e.approved_goals / e.total_goals) * 100) : 0;
                return (
                  <div key={e.name} style={{ padding: '16px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: pct === 100 ? 'var(--success-light)' : 'var(--bg-primary)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontWeight: 600, fontSize: '14px' }}>{e.name}</span>
                      <span className={`badge ${pct === 100 ? 'badge-success' : 'badge-warning'}`}>{pct}%</span>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '8px' }}>{e.department} · {e.approved_goals}/{e.total_goals} approved</div>
                    <div className="progress-bar">
                      <div className={`progress-fill ${pct === 100 ? 'green' : 'blue'}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
