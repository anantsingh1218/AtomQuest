'use client';
import { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function SharedGoals() {
  const { currentUser, addToast } = useApp();
  const [teamMembers, setTeamMembers] = useState([]);
  const [thrustAreas, setThrustAreas] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [form, setForm] = useState({ thrust_area_id: '', title: '', description: '', uom_type: 'numeric_min', target_value: '', target_date: '' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(`/api/users?managerId=${currentUser.id}`).then(r => r.json()),
      fetch('/api/thrust-areas').then(r => r.json()),
    ]).then(([u, t]) => { setTeamMembers(u.users || []); setThrustAreas(t.thrustAreas || []); });
  }, [currentUser.id]);

  const toggleMember = (id) => {
    setSelectedMembers(prev => prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]);
  };

  const handlePush = async () => {
    if (!form.title || !form.thrust_area_id || selectedMembers.length === 0) {
      addToast('Fill all fields and select at least one team member', 'error'); return;
    }
    setCreating(true);

    // First create the source goal under the manager
    const goalRes = await fetch('/api/goals', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, employee_id: currentUser.id, weightage: 10, target_value: form.target_value ? Number(form.target_value) : null })
    });
    const goalData = await goalRes.json();
    if (!goalRes.ok) { addToast(goalData.error, 'error'); setCreating(false); return; }

    // Then push to team members
    const pushRes = await fetch('/api/shared-goals', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sourceGoalId: goalData.id, targetEmployeeIds: selectedMembers, managerId: currentUser.id })
    });
    if (pushRes.ok) {
      addToast(`Shared goal pushed to ${selectedMembers.length} team member(s)! 🔗`, 'success');
      setForm({ thrust_area_id: '', title: '', description: '', uom_type: 'numeric_min', target_value: '', target_date: '' });
      setSelectedMembers([]);
    }
    setCreating(false);
  };

  return (
    <DashboardLayout>
      <Header title="Shared Goals" subtitle="Push departmental KPIs to team members" />
      <div className="page-content">
        <div className="card animate-fade">
          <div className="card-header"><h3 className="card-title">🔗 Create & Push Shared Goal</h3></div>
          <div className="card-body">
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Thrust Area *</label>
                <select className="form-select" value={form.thrust_area_id} onChange={e => setForm({ ...form, thrust_area_id: e.target.value })}>
                  <option value="">Select...</option>
                  {thrustAreas.map(ta => <option key={ta.id} value={ta.id}>{ta.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">UoM Type</label>
                <select className="form-select" value={form.uom_type} onChange={e => setForm({ ...form, uom_type: e.target.value })}>
                  <option value="numeric_min">Numeric (Higher Better)</option>
                  <option value="numeric_max">Numeric (Lower Better)</option>
                  <option value="percent_min">% (Higher Better)</option>
                  <option value="percent_max">% (Lower Better)</option>
                  <option value="timeline">Timeline</option>
                  <option value="zero">Zero-based</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Goal Title *</label>
              <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g., Achieve Department Revenue Target" />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Describe the shared KPI..." rows={2} />
            </div>
            <div className="form-group">
              <label className="form-label">{form.uom_type === 'timeline' ? 'Target Date' : 'Target Value'}</label>
              <input className="form-input" type={form.uom_type === 'timeline' ? 'date' : 'number'}
                value={form.uom_type === 'timeline' ? form.target_date : form.target_value}
                onChange={e => setForm({ ...form, [form.uom_type === 'timeline' ? 'target_date' : 'target_value']: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label">Assign To *</label>
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                {teamMembers.map(m => (
                  <button key={m.id} onClick={() => toggleMember(m.id)}
                    className={`btn btn-sm ${selectedMembers.includes(m.id) ? 'btn-primary' : 'btn-secondary'}`}>
                    {selectedMembers.includes(m.id) ? '✅' : '➕'} {m.name}
                  </button>
                ))}
              </div>
              <div className="form-hint">Recipients can only adjust weightage. Title and target are read-only.</div>
            </div>

            <button className="btn btn-primary" onClick={handlePush} disabled={creating}>
              {creating ? '⏳ Pushing...' : '🚀 Push Shared Goal'}
            </button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
