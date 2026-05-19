'use client';
import { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function ManagerCheckins() {
  const { currentUser, addToast } = useApp();
  const [teamMembers, setTeamMembers] = useState([]);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [goals, setGoals] = useState([]);
  const [quarter, setQuarter] = useState('Q1');
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/users?managerId=${currentUser.id}`).then(r => r.json()).then(d => {
      setTeamMembers(d.users || []); setLoading(false);
      if (d.users?.length > 0) setSelectedEmp(d.users[0]);
    });
  }, [currentUser.id]);

  const fetchEmpData = useCallback(async () => {
    if (!selectedEmp) return;
    const [goalsRes, commentsRes] = await Promise.all([
      fetch(`/api/goals?employeeId=${selectedEmp.id}&status=approved`).then(r => r.json()),
      fetch(`/api/checkins/comments?employeeId=${selectedEmp.id}&quarter=${quarter}`).then(r => r.json()),
    ]);
    setGoals((goalsRes.goals || []).filter(g => g.status === 'approved'));
    setComments(commentsRes.comments || []);
  }, [selectedEmp, quarter]);

  useEffect(() => { fetchEmpData(); }, [fetchEmpData]);

  const submitComment = async () => {
    if (!comment.trim()) { addToast('Please enter a comment', 'error'); return; }
    await fetch('/api/checkins/comments', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId: selectedEmp.id, managerId: currentUser.id, quarter, comment })
    });
    addToast('Check-in comment saved! 💬', 'success');
    setComment(''); fetchEmpData();
  };

  return (
    <DashboardLayout>
      <Header title="Team Check-ins" subtitle="Review planned vs actual achievement" />
      <div className="page-content">
        <div className="tabs animate-fade">
          {['Q1', 'Q2', 'Q3', 'Q4'].map(q => (
            <button key={q} className={`tab ${quarter === q ? 'active' : ''}`} onClick={() => setQuarter(q)}>{q}</button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading...</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '20px' }}>
            <div className="card animate-fade" style={{ height: 'fit-content' }}>
              <div className="card-header"><h3 className="card-title" style={{ fontSize: '14px' }}>Team</h3></div>
              <div style={{ padding: '8px' }}>
                {teamMembers.map(m => (
                  <button key={m.id} className={`sidebar-link ${selectedEmp?.id === m.id ? 'active' : ''}`}
                    onClick={() => setSelectedEmp(m)}>
                    <div className="avatar avatar-sm" style={{ background: m.avatar_color }}>{m.name.charAt(0)}</div>
                    <span style={{ fontSize: '13px' }}>{m.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              {selectedEmp && (
                <>
                  <div className="card animate-fade" style={{ marginBottom: '20px' }}>
                    <div className="card-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div className="avatar" style={{ background: selectedEmp.avatar_color }}>{selectedEmp.name.charAt(0)}</div>
                        <h3 className="card-title">{selectedEmp.name} — {quarter} Review</h3>
                      </div>
                    </div>
                    <div className="card-body" style={{ padding: 0 }}>
                      {goals.length === 0 ? (
                        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>No approved goals found</div>
                      ) : (
                        <div className="table-container" style={{ border: 'none' }}>
                          <table>
                            <thead><tr><th>Goal</th><th>Weight</th><th>Target</th><th>Actual</th><th>Status</th><th>Score</th></tr></thead>
                            <tbody>
                              {goals.map(g => {
                                const ci = g.checkins?.find(c => c.quarter === quarter);
                                const score = ci?.progress_score || 0;
                                return (
                                  <tr key={g.id}>
                                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{g.title}</td>
                                    <td>{g.weightage}%</td>
                                    <td>{g.target_value || g.target_date || '0'}</td>
                                    <td style={{ fontWeight: 600 }}>{ci?.actual_value ?? ci?.completion_date ?? '—'}</td>
                                    <td>
                                      <span className={`badge ${ci?.status === 'completed' ? 'badge-success' : ci?.status === 'on_track' ? 'badge-info' : ci?.status === 'delayed' ? 'badge-danger' : 'badge-neutral'}`}>
                                        {ci?.status?.replace('_', ' ') || 'No data'}
                                      </span>
                                    </td>
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <div className="progress-bar" style={{ width: '60px' }}>
                                          <div className={`progress-fill ${score >= 80 ? 'green' : score >= 50 ? 'blue' : 'yellow'}`} style={{ width: `${Math.min(score, 100)}%` }} />
                                        </div>
                                        <span style={{ fontSize: '12px', fontWeight: 700 }}>{Math.round(score)}%</span>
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

                  <div className="card animate-fade stagger-2">
                    <div className="card-header"><h3 className="card-title">💬 Check-in Comment</h3></div>
                    <div className="card-body">
                      <div className="form-group">
                        <textarea className="form-textarea" value={comment} onChange={e => setComment(e.target.value)}
                          placeholder="Document your check-in discussion..." rows={3} />
                      </div>
                      <button className="btn btn-primary btn-sm" onClick={submitComment}>💬 Save Comment</button>

                      {comments.length > 0 && (
                        <div style={{ marginTop: '20px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                          <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px', color: 'var(--text-muted)' }}>Previous Comments</div>
                          {comments.map(c => (
                            <div key={c.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border-light)', fontSize: '13px' }}>
                              <div style={{ color: 'var(--text-secondary)' }}>{c.comment}</div>
                              <div style={{ color: 'var(--text-muted)', fontSize: '11px', marginTop: '4px' }}>{new Date(c.created_at).toLocaleString()}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
