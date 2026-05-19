'use client';
import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function AuditTrail() {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/audit?limit=100${filter ? `&entityType=${filter}` : ''}`).then(r => r.json()).then(d => { setLogs(d.logs || []); setLoading(false); });
  }, [filter]);

  const actionColors = { created: 'badge-info', submitted: 'badge-warning', approved: 'badge-success', returned: 'badge-danger', admin_edit: 'badge-violet', unlocked: 'badge-warning', manager_edit: 'badge-info', phase_change: 'badge-neutral' };

  return (
    <DashboardLayout>
      <Header title="Audit Trail" subtitle="Complete log of all goal changes" />
      <div className="page-content">
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }} className="animate-fade">
          {['', 'goal', 'cycle'].map(f => (
            <button key={f} className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(f)}>
              {f === '' ? '📋 All' : f === 'goal' ? '🎯 Goals' : '🔄 Cycles'}
            </button>
          ))}
        </div>

        <div className="card animate-fade">
          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</div>
            ) : (
              <div className="table-container" style={{ border: 'none' }}>
                <table>
                  <thead><tr><th>Timestamp</th><th>Type</th><th>Action</th><th>Field</th><th>Old Value</th><th>New Value</th><th>Changed By</th><th>Reason</th></tr></thead>
                  <tbody>
                    {logs.map((l, i) => (
                      <tr key={l.id} className={`animate-fade stagger-${Math.min(i+1, 6)}`}>
                        <td style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>{new Date(l.created_at).toLocaleString()}</td>
                        <td><span className="badge badge-neutral">{l.entity_type} #{l.entity_id}</span></td>
                        <td><span className={`badge ${actionColors[l.action] || 'badge-neutral'}`}>{l.action}</span></td>
                        <td style={{ fontSize: '13px' }}>{l.field_changed || '—'}</td>
                        <td style={{ fontSize: '13px', color: 'var(--danger)' }}>{l.old_value || '—'}</td>
                        <td style={{ fontSize: '13px', color: 'var(--success)' }}>{l.new_value || '—'}</td>
                        <td style={{ fontSize: '13px', fontWeight: 500 }}>{l.changed_by_name}</td>
                        <td style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{l.change_reason || '—'}</td>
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
