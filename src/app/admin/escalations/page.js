'use client';
import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';
import { useApp } from '@/context/AppContext';

export default function Escalations() {
  const { addToast } = useApp();
  const [escalations, setEscalations] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchEscalations = () => {
    fetch('/api/escalations').then(r => r.json()).then(d => { setEscalations(d.escalations || []); setLoading(false); });
  };

  useEffect(() => {
    fetchEscalations();
  }, []);

  const handleAction = async (id, action) => {
    const res = await fetch('/api/escalations', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, action })
    });
    if (res.ok) {
      addToast(`Escalation ${action}d! ✅`, 'success');
      fetchEscalations();
    }
  };

  return (
    <DashboardLayout>
      <Header title="Escalations" subtitle="Monitor and manage system-generated escalations" />
      <div className="page-content">
        <div className="card animate-fade">
          <div className="card-header"><h3 className="card-title">⚡ Active Escalations</h3></div>
          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
            ) : escalations.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">⚡</div>
                <div className="empty-state-title">No Escalations</div>
                <div className="empty-state-desc">All processes are running smoothly.</div>
              </div>
            ) : (
              <div className="table-container" style={{ border: 'none' }}>
                <table>
                  <thead>
                    <tr><th>Type</th><th>Target User</th><th>Escalated To</th><th>Message</th><th>Status</th><th>Created At</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {escalations.map((e, i) => (
                      <tr key={e.id} className={`animate-fade stagger-${Math.min(i+1, 6)}`}>
                        <td><span className="badge badge-info">{e.type.replace(/_/g, ' ')}</span></td>
                        <td style={{ fontWeight: 500 }}>
                          {e.target_user_name}
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{e.target_user_email}</div>
                        </td>
                        <td>{e.escalated_to_name || 'HR Admin'}</td>
                        <td style={{ maxWidth: '250px', whiteSpace: 'normal', fontSize: '13px' }}>{e.message}</td>
                        <td>
                          <span className={`badge ${e.status === 'resolved' ? 'badge-success' : e.status === 'acknowledged' ? 'badge-warning' : 'badge-danger'}`}>
                            {e.status}
                          </span>
                        </td>
                        <td style={{ fontSize: '12px' }}>{new Date(e.created_at).toLocaleString()}</td>
                        <td>
                          {e.status === 'open' && <button className="btn btn-warning btn-sm" onClick={() => handleAction(e.id, 'acknowledge')}>Acknowledge</button>}
                          {e.status === 'acknowledged' && <button className="btn btn-success btn-sm" onClick={() => handleAction(e.id, 'resolve')}>Resolve</button>}
                          {e.status === 'resolved' && <span style={{ color: 'var(--success)' }}>✅</span>}
                        </td>
                      </tr>
                    ))}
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
