'use client';
import { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

const UOM_LABELS = {
  'numeric_min': 'Numeric (Higher Better)', 'numeric_max': 'Numeric (Lower Better)',
  'percent_min': '% (Higher Better)', 'percent_max': '% (Lower Better)',
  'timeline': 'Timeline', 'zero': 'Zero-based'
};

export default function ManagerApprovals() {
  const { currentUser, addToast } = useApp();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState({});
  const [returnComment, setReturnComment] = useState('');
  const [returnGoalIds, setReturnGoalIds] = useState(null);

  const fetchGoals = useCallback(() => {
    fetch(`/api/goals?managerId=${currentUser.id}&status=submitted`)
      .then(r => r.json()).then(d => { setGoals(d.goals || []); setLoading(false); });
  }, [currentUser.id]);

  useEffect(() => { fetchGoals(); }, [fetchGoals]);

  const goalsByEmployee = {};
  goals.forEach(g => {
    if (!goalsByEmployee[g.employee_id]) goalsByEmployee[g.employee_id] = { name: g.employee_name, color: g.avatar_color, goals: [] };
    goalsByEmployee[g.employee_id].goals.push(g);
  });

  const handleEdit = (goalId, field, value) => {
    setEdits(prev => ({ ...prev, [goalId]: { ...(prev[goalId] || {}), [field]: value } }));
  };

  const handleApprove = async (empId) => {
    const empGoals = goalsByEmployee[empId].goals;
    const goalIds = empGoals.map(g => g.id);
    const res = await fetch('/api/goals/approve', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goalIds, action: 'approve', managerId: currentUser.id, edits })
    });
    if (res.ok) { addToast(`Goals approved for ${goalsByEmployee[empId].name}! ✅`, 'success'); fetchGoals(); setEdits({}); }
    else { const d = await res.json(); addToast(d.error, 'error'); }
  };

  const handleReturn = async () => {
    if (!returnComment.trim()) { addToast('Please add a comment for rework', 'error'); return; }
    const res = await fetch('/api/goals/approve', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ goalIds: returnGoalIds, action: 'return', managerId: currentUser.id, comment: returnComment })
    });
    if (res.ok) { addToast('Goals returned for rework', 'info'); setReturnGoalIds(null); setReturnComment(''); fetchGoals(); }
  };

  return (
    <DashboardLayout>
      <Header title="Goal Approvals" subtitle="Review and approve team goal sheets" />
      <div className="page-content">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading...</div>
        ) : Object.keys(goalsByEmployee).length === 0 ? (
          <div className="empty-state animate-fade">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">All Caught Up!</div>
            <div className="empty-state-desc">No goal sheets pending your approval.</div>
          </div>
        ) : (
          Object.entries(goalsByEmployee).map(([empId, emp]) => {
            const totalW = emp.goals.reduce((s, g) => s + (edits[g.id]?.weightage ?? g.weightage), 0);
            return (
              <div key={empId} className="card animate-fade" style={{ marginBottom: '20px' }}>
                <div className="card-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div className="avatar avatar-lg" style={{ background: emp.color }}>{emp.name.charAt(0)}</div>
                    <div>
                      <h3 className="card-title">{emp.name}</h3>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        {emp.goals.length} goals · Weightage: {totalW}%
                        {totalW !== 100 && <span style={{ color: 'var(--danger)', marginLeft: '8px' }}>⚠️ Not 100%</span>}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="btn btn-danger btn-sm" onClick={() => setReturnGoalIds(emp.goals.map(g => g.id))}>↩️ Return</button>
                    <button className="btn btn-success btn-sm" onClick={() => handleApprove(empId)}>✅ Approve All</button>
                  </div>
                </div>
                <div className="card-body" style={{ padding: 0 }}>
                  <div className="table-container" style={{ border: 'none' }}>
                    <table>
                      <thead>
                        <tr><th>Goal</th><th>Thrust Area</th><th>UoM</th><th>Target</th><th>Weightage</th></tr>
                      </thead>
                      <tbody>
                        {emp.goals.map(g => (
                          <tr key={g.id}>
                            <td>
                              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{g.is_shared ? '🔗 ' : ''}{g.title}</div>
                              {g.description && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{g.description}</div>}
                            </td>
                            <td><span className="badge badge-violet">{g.thrust_area_name}</span></td>
                            <td style={{ fontSize: '12px' }}>{UOM_LABELS[g.uom_type]}</td>
                            <td>
                              <input className="form-input" type={g.uom_type === 'timeline' ? 'date' : 'number'} defaultValue={g.target_value || g.target_date || 0}
                                onChange={e => handleEdit(g.id, g.uom_type === 'timeline' ? 'target_date' : 'target_value', e.target.value)}
                                style={{ width: '120px', padding: '6px 10px', fontSize: '13px' }} />
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <input className="form-input" type="number" min="10" max="100" defaultValue={g.weightage}
                                  onChange={e => handleEdit(g.id, 'weightage', Number(e.target.value))}
                                  style={{ width: '70px', padding: '6px 10px', fontSize: '13px' }} />
                                <span style={{ fontSize: '13px' }}>%</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {returnGoalIds && (
          <div className="modal-overlay" onClick={() => setReturnGoalIds(null)}>
            <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '480px' }}>
              <div className="modal-header">
                <h3 className="modal-title">Return for Rework</h3>
                <button className="modal-close" onClick={() => setReturnGoalIds(null)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Feedback / Reason *</label>
                  <textarea className="form-textarea" value={returnComment} onChange={e => setReturnComment(e.target.value)} placeholder="Explain what needs to be revised..." rows={4} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setReturnGoalIds(null)}>Cancel</button>
                <button className="btn btn-danger" onClick={handleReturn}>↩️ Return for Rework</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
