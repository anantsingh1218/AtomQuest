'use client';
import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

const PHASES = [
  { key: 'goal_setting', label: 'Goal Setting', icon: '📝', color: 'var(--accent)' },
  { key: 'q1_checkin', label: 'Q1 Check-in', icon: '📊', color: 'var(--info)' },
  { key: 'q2_checkin', label: 'Q2 Check-in', icon: '📊', color: 'var(--violet)' },
  { key: 'q3_checkin', label: 'Q3 Check-in', icon: '📊', color: 'var(--warning)' },
  { key: 'q4_annual', label: 'Q4 / Annual', icon: '🏆', color: 'var(--success)' },
];

export default function CycleManagement() {
  const { addToast } = useApp();
  const [cycles, setCycles] = useState([]);
  const [allGoals, setAllGoals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/cycles').then(r => r.json()),
      fetch('/api/goals').then(r => r.json()),
    ]).then(([c, g]) => { setCycles(c.cycles || []); setAllGoals(g.goals || []); setLoading(false); });
  }, []);

  const changePhase = async (cycleId, phase) => {
    await fetch('/api/cycles', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: cycleId, current_phase: phase })
    });
    addToast(`Phase changed to ${phase.replace('_', ' ')}`, 'success');
    setCycles(prev => prev.map(c => c.id === cycleId ? { ...c, current_phase: phase } : c));
  };

  const unlockGoal = async (goalId) => {
    const res = await fetch('/api/goals/unlock', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goalId, adminId: 1 })
    });
    if (res.ok) {
      addToast('Goal unlocked for editing', 'success');
      const g = await fetch('/api/goals').then(r => r.json());
      setAllGoals(g.goals || []);
    }
  };

  const lockedGoals = allGoals.filter(g => g.status === 'approved');

  return (
    <DashboardLayout>
      <Header title="Cycle Management" subtitle="Configure goal cycles and manage exceptions" />
      <div className="page-content">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading...</div>
        ) : (
          <>
            {cycles.map(cycle => (
              <div key={cycle.id} className="card animate-fade" style={{ marginBottom: '24px' }}>
                <div className="card-header">
                  <div>
                    <h3 className="card-title">{cycle.name}</h3>
                    <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Current Phase: <strong style={{ color: 'var(--accent)' }}>{cycle.current_phase.replace(/_/g, ' ')}</strong>
                    </div>
                  </div>
                  <span className={`badge ${cycle.is_active ? 'badge-success' : 'badge-neutral'}`}>
                    {cycle.is_active ? '🟢 Active' : 'Inactive'}
                  </span>
                </div>
                <div className="card-body">
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {PHASES.map(p => (
                      <button key={p.key} onClick={() => changePhase(cycle.id, p.key)}
                        className={`btn btn-sm ${cycle.current_phase === p.key ? 'btn-primary' : 'btn-secondary'}`}>
                        {p.icon} {p.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ marginTop: '20px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>Schedule</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px,1fr))', gap: '10px', fontSize: '12px' }}>
                      <div><span style={{ color: 'var(--text-muted)' }}>Goal Setting:</span> {cycle.goal_setting_start}</div>
                      <div><span style={{ color: 'var(--text-muted)' }}>Q1:</span> {cycle.q1_start}</div>
                      <div><span style={{ color: 'var(--text-muted)' }}>Q2:</span> {cycle.q2_start}</div>
                      <div><span style={{ color: 'var(--text-muted)' }}>Q3:</span> {cycle.q3_start}</div>
                      <div><span style={{ color: 'var(--text-muted)' }}>Q4:</span> {cycle.q4_start}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <div className="card animate-fade stagger-2">
              <div className="card-header">
                <h3 className="card-title">🔓 Goal Unlock (Exception Handling)</h3>
                <span className="badge badge-info">{lockedGoals.length} locked goals</span>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                <div className="table-container" style={{ border: 'none' }}>
                  <table>
                    <thead><tr><th>Employee</th><th>Goal</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>
                      {lockedGoals.map(g => (
                        <tr key={g.id}>
                          <td style={{ fontWeight: 500 }}>{g.employee_name}</td>
                          <td>{g.title}</td>
                          <td><span className="badge badge-success">{g.status}</span></td>
                          <td>
                            <button className="btn btn-warning btn-sm" onClick={() => unlockGoal(g.id)}>🔓 Unlock</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
