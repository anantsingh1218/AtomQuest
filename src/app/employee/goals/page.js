'use client';
import { useState, useEffect, useCallback } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

const UOM_LABELS = {
  'numeric_min': 'Numeric (Higher is Better)', 'numeric_max': 'Numeric (Lower is Better)',
  'percent_min': '% (Higher is Better)', 'percent_max': '% (Lower is Better)',
  'timeline': 'Timeline (Date-based)', 'zero': 'Zero-based (Zero = Success)'
};

export default function EmployeeGoals() {
  const { currentUser, addToast } = useApp();
  const [goals, setGoals] = useState([]);
  const [thrustAreas, setThrustAreas] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editGoal, setEditGoal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    thrust_area_id: '', title: '', description: '', uom_type: 'numeric_min',
    target_value: '', target_date: '', weightage: 10
  });

  const fetchGoals = useCallback(() => {
    fetch(`/api/goals?employeeId=${currentUser.id}`)
      .then(r => r.json()).then(d => { setGoals(d.goals || []); setLoading(false); });
  }, [currentUser.id]);

  useEffect(() => {
    fetchGoals();
    fetch('/api/thrust-areas').then(r => r.json()).then(d => setThrustAreas(d.thrustAreas || []));
  }, [fetchGoals]);

  const activeGoals = goals.filter(g => g.status !== 'returned' || true);
  const totalWeight = goals.filter(g => !['returned'].includes(g.status)).reduce((s, g) => s + g.weightage, 0);
  const draftGoals = goals.filter(g => g.status === 'draft' || g.status === 'returned');
  const canSubmit = draftGoals.length > 0 && Math.abs(totalWeight - 100) < 0.01;

  const resetForm = () => setForm({ thrust_area_id: '', title: '', description: '', uom_type: 'numeric_min', target_value: '', target_date: '', weightage: 10 });

  const handleSave = async () => {
    if (!form.title || !form.thrust_area_id) { addToast('Please fill in required fields', 'error'); return; }
    const payload = { ...form, employee_id: currentUser.id, weightage: Number(form.weightage), target_value: form.target_value ? Number(form.target_value) : null };

    const url = editGoal ? '/api/goals' : '/api/goals';
    const method = editGoal ? 'PUT' : 'POST';
    if (editGoal) payload.id = editGoal.id;

    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) { addToast(data.error, 'error'); return; }
    addToast(editGoal ? 'Goal updated!' : 'Goal created!', 'success');
    setShowModal(false); resetForm(); setEditGoal(null); fetchGoals();
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this goal?')) return;
    const res = await fetch(`/api/goals?id=${id}`, { method: 'DELETE' });
    if (res.ok) { addToast('Goal deleted', 'success'); fetchGoals(); }
    else { const d = await res.json(); addToast(d.error, 'error'); }
  };

  const handleSubmit = async () => {
    if (!canSubmit) { addToast(`Total weightage must be exactly 100%. Currently: ${totalWeight}%`, 'error'); return; }
    setSubmitting(true);
    const res = await fetch('/api/goals/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ employeeId: currentUser.id }) });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) { addToast(data.error, 'error'); return; }
    addToast('Goals submitted for approval! 🎉', 'success'); fetchGoals();
  };

  const openEdit = (g) => {
    setEditGoal(g);
    setForm({ thrust_area_id: g.thrust_area_id, title: g.title, description: g.description || '', uom_type: g.uom_type, target_value: g.target_value || '', target_date: g.target_date || '', weightage: g.weightage });
    setShowModal(true);
  };

  return (
    <DashboardLayout>
      <Header title="My Goals" subtitle="Create, manage, and submit your goal sheet" />
      <div className="page-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }} className="animate-fade">
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            <span className={`badge ${totalWeight === 100 ? 'badge-success' : 'badge-warning'}`}>
              Weightage: {totalWeight}% / 100%
            </span>
            <span className="badge badge-neutral">{goals.length} / 8 goals</span>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            {draftGoals.length > 0 && (
              <button className="btn btn-primary" disabled={!canSubmit || submitting} onClick={handleSubmit}>
                {submitting ? '⏳ Submitting...' : '📤 Submit for Approval'}
              </button>
            )}
            <button className="btn btn-primary" onClick={() => { resetForm(); setEditGoal(null); setShowModal(true); }} disabled={goals.filter(g=>g.status!=='returned').length >= 8}>
              ➕ Add Goal
            </button>
          </div>
        </div>

        <div className="weightage-bar animate-fade stagger-1">
          <span className="weightage-bar-label">Total Weightage</span>
          <div className="weightage-bar-track">
            <div className="weightage-bar-fill" style={{ width: `${Math.min(totalWeight, 100)}%`, background: totalWeight === 100 ? 'linear-gradient(90deg,#10B981,#34D399)' : totalWeight > 100 ? 'linear-gradient(90deg,#EF4444,#F87171)' : 'linear-gradient(90deg,var(--accent),var(--violet))' }} />
          </div>
          <span className="weightage-bar-value" style={{ color: totalWeight === 100 ? 'var(--success)' : 'var(--accent)' }}>{totalWeight}%</span>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading goals...</div>
        ) : goals.length === 0 ? (
          <div className="empty-state animate-fade">
            <div className="empty-state-icon">🎯</div>
            <div className="empty-state-title">Start Building Your Goal Sheet</div>
            <div className="empty-state-desc">Click &quot;Add Goal&quot; to begin. You can create up to 8 goals with a total weightage of 100%.</div>
            <button className="btn btn-primary btn-lg" onClick={() => setShowModal(true)}>➕ Create First Goal</button>
          </div>
        ) : (
          goals.map((g, i) => (
            <div key={g.id} className={`goal-card animate-fade stagger-${Math.min(i+1, 6)}`}>
              <div className="goal-card-header">
                <div>
                  <div className="goal-card-title">
                    {g.is_shared ? '🔗 ' : ''}{g.title}
                  </div>
                  {g.description && <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '4px', maxWidth: '500px' }}>{g.description}</div>}
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="badge badge-violet" style={{ fontSize: '16px', fontWeight: 700 }}>{g.weightage}%</span>
                  <span className={`badge ${g.status === 'approved' ? 'badge-success' : g.status === 'submitted' ? 'badge-warning' : g.status === 'returned' ? 'badge-danger' : 'badge-neutral'}`}>{g.status}</span>
                </div>
              </div>
              <div className="goal-card-meta">
                <span className="goal-card-meta-item">📂 {g.thrust_area_name}</span>
                <span className="goal-card-meta-item">📏 {UOM_LABELS[g.uom_type] || g.uom_type}</span>
                <span className="goal-card-meta-item">🎯 Target: {g.target_value || g.target_date || 'Zero'}</span>
              </div>
              {g.return_comment && (
                <div style={{ marginTop: '10px', padding: '10px 14px', background: 'var(--danger-light)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: '#991B1B' }}>
                  💬 Manager feedback: {g.return_comment}
                </div>
              )}
              {(g.status === 'draft' || g.status === 'returned') && (
                <div className="goal-card-actions">
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(g)} disabled={g.is_shared && g.status !== 'returned'}>✏️ Edit</button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(g.id)}>🗑️ Delete</button>
                </div>
              )}
            </div>
          ))
        )}

        {showModal && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">{editGoal ? 'Edit Goal' : 'Create New Goal'}</h3>
                <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Thrust Area *</label>
                  <select className="form-select" value={form.thrust_area_id} onChange={e => setForm({ ...form, thrust_area_id: e.target.value })} disabled={editGoal?.is_shared}>
                    <option value="">Select thrust area...</option>
                    {thrustAreas.map(ta => <option key={ta.id} value={ta.id}>{ta.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Goal Title *</label>
                  <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Enter goal title" disabled={editGoal?.is_shared} />
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe this goal in detail..." disabled={editGoal?.is_shared} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Unit of Measurement *</label>
                    <select className="form-select" value={form.uom_type} onChange={e => setForm({ ...form, uom_type: e.target.value })} disabled={editGoal?.is_shared}>
                      {Object.entries(UOM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Weightage (%) *</label>
                    <input className="form-input" type="number" min="10" max="100" value={form.weightage} onChange={e => setForm({ ...form, weightage: e.target.value })} />
                    <div className="form-hint">Min: 10% | Remaining: {100 - totalWeight + (editGoal?.weightage || 0)}%</div>
                  </div>
                </div>
                {form.uom_type === 'timeline' ? (
                  <div className="form-group">
                    <label className="form-label">Target Date</label>
                    <input className="form-input" type="date" value={form.target_date} onChange={e => setForm({ ...form, target_date: e.target.value })} disabled={editGoal?.is_shared} />
                  </div>
                ) : form.uom_type !== 'zero' ? (
                  <div className="form-group">
                    <label className="form-label">Target Value</label>
                    <input className="form-input" type="number" value={form.target_value} onChange={e => setForm({ ...form, target_value: e.target.value })} placeholder="Enter target value" disabled={editGoal?.is_shared} />
                  </div>
                ) : null}
              </div>
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={handleSave}>
                  {editGoal ? '💾 Update Goal' : '✨ Create Goal'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
