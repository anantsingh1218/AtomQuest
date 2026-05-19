'use client';
import { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function EmployeeCheckin() {
  const { currentUser, addToast } = useApp();
  const [goals, setGoals] = useState([]);
  const [quarter, setQuarter] = useState('Q1');
  const [checkinData, setCheckinData] = useState({});
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const [goalsRes, commentsRes] = await Promise.all([
      fetch(`/api/goals?employeeId=${currentUser.id}&status=approved`).then(r => r.json()),
      fetch(`/api/checkins/comments?employeeId=${currentUser.id}&quarter=${quarter}`).then(r => r.json()),
    ]);
    const approvedGoals = (goalsRes.goals || []).filter(g => g.status === 'approved');
    setGoals(approvedGoals);
    setComments(commentsRes.comments || []);

    const initData = {};
    for (const g of approvedGoals) {
      const existing = g.checkins?.find(c => c.quarter === quarter);
      initData[g.id] = {
        actual_value: existing?.actual_value ?? '',
        completion_date: existing?.completion_date ?? '',
        status: existing?.status ?? 'not_started',
        comment: existing?.employee_comment ?? '',
        progress_score: existing?.progress_score ?? 0,
      };
    }
    setCheckinData(initData);
    setLoading(false);
  }, [currentUser.id, quarter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSave = async (goalId) => {
    const d = checkinData[goalId];
    const goal = goals.find(g => g.id === goalId);
    const payload = {
      goalId, quarter,
      actualValue: d.actual_value !== '' ? Number(d.actual_value) : null,
      completionDate: d.completion_date || null,
      status: d.status,
      employeeComment: d.comment,
    };
    const res = await fetch('/api/checkins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) { addToast(data.error, 'error'); return; }
    setCheckinData(prev => ({ ...prev, [goalId]: { ...prev[goalId], progress_score: data.score } }));
    addToast(`${quarter} check-in saved for "${goal.title}"`, 'success');
  };

  const updateField = (goalId, field, value) => {
    setCheckinData(prev => ({ ...prev, [goalId]: { ...prev[goalId], [field]: value } }));
  };

  return (
    <DashboardLayout>
      <Header title="Quarterly Check-in" subtitle="Log your achievement against planned targets" />
      <div className="page-content">
        <div className="tabs animate-fade">
          {['Q1', 'Q2', 'Q3', 'Q4'].map(q => (
            <button key={q} className={`tab ${quarter === q ? 'active' : ''}`} onClick={() => setQuarter(q)}>
              {q} {q === 'Q1' ? '(Jul)' : q === 'Q2' ? '(Oct)' : q === 'Q3' ? '(Jan)' : '(Mar/Apr)'}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading...</div>
        ) : goals.length === 0 ? (
          <div className="empty-state animate-fade">
            <div className="empty-state-icon">📝</div>
            <div className="empty-state-title">No Approved Goals</div>
            <div className="empty-state-desc">Your goals need to be approved before you can log check-ins.</div>
          </div>
        ) : (
          <>
            {goals.map((g, i) => {
              const d = checkinData[g.id] || {};
              const score = d.progress_score || 0;
              return (
                <div key={g.id} className={`card animate-fade stagger-${Math.min(i+1, 6)}`} style={{ marginBottom: '16px' }}>
                  <div className="card-header">
                    <div>
                      <h3 className="card-title">{g.title}</h3>
                      <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
                        <span className="badge badge-violet">{g.thrust_area_name}</span>
                        <span className="badge badge-neutral">Target: {g.target_value || g.target_date || 'Zero'}</span>
                        <span className="badge badge-info">Weight: {g.weightage}%</span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '28px', fontWeight: 800, color: score >= 80 ? 'var(--success)' : score >= 50 ? 'var(--accent)' : 'var(--warning)' }}>{Math.round(score)}%</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Progress Score</div>
                    </div>
                  </div>
                  <div className="card-body">
                    <div className="form-row">
                      {g.uom_type === 'timeline' ? (
                        <div className="form-group">
                          <label className="form-label">Completion Date</label>
                          <input className="form-input" type="date" value={d.completion_date || ''} onChange={e => updateField(g.id, 'completion_date', e.target.value)} />
                        </div>
                      ) : g.uom_type === 'zero' ? (
                        <div className="form-group">
                          <label className="form-label">Actual Count (Zero = Success)</label>
                          <input className="form-input" type="number" min="0" value={d.actual_value} onChange={e => updateField(g.id, 'actual_value', e.target.value)} />
                        </div>
                      ) : (
                        <div className="form-group">
                          <label className="form-label">Actual Achievement</label>
                          <input className="form-input" type="number" value={d.actual_value} onChange={e => updateField(g.id, 'actual_value', e.target.value)} placeholder={`Target: ${g.target_value}`} />
                        </div>
                      )}
                      <div className="form-group">
                        <label className="form-label">Status</label>
                        <select className="form-select" value={d.status} onChange={e => updateField(g.id, 'status', e.target.value)}>
                          <option value="not_started">Not Started</option>
                          <option value="on_track">On Track</option>
                          <option value="completed">Completed</option>
                          <option value="delayed">Delayed</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Comment</label>
                      <textarea className="form-textarea" value={d.comment || ''} onChange={e => updateField(g.id, 'comment', e.target.value)} placeholder="Add progress notes..." rows={2} />
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={() => handleSave(g.id)}>💾 Save {quarter} Check-in</button>
                  </div>
                </div>
              );
            })}

            {comments.length > 0 && (
              <div className="card animate-fade" style={{ marginTop: '24px' }}>
                <div className="card-header"><h3 className="card-title">💬 Manager Feedback</h3></div>
                <div className="card-body">
                  {comments.map(c => (
                    <div key={c.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600 }}>{c.manager_name}</div>
                      <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>{c.comment}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>{new Date(c.created_at).toLocaleDateString()}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
