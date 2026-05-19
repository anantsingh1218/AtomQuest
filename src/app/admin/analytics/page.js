'use client';
import { useState, useEffect, useRef } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import Header from '@/components/Header';

export default function Analytics() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const barRef = useRef(null);
  const pieRef = useRef(null);
  const lineRef = useRef(null);
  const chartsInit = useRef(false);

  useEffect(() => {
    fetch('/api/reports').then(r => r.json()).then(d => { setReport(d); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!report || chartsInit.current) return;
    chartsInit.current = true;

    import('chart.js').then(({ Chart, registerables }) => {
      Chart.register(...registerables);

      // Thrust Area Bar Chart
      if (barRef.current) {
        new Chart(barRef.current, {
          type: 'bar',
          data: {
            labels: (report.goalsByThrust || []).map(t => t.name),
            datasets: [{ label: 'Goals', data: (report.goalsByThrust || []).map(t => t.count),
              backgroundColor: ['#6366F1', '#8B5CF6', '#EC4899', '#14B8A6', '#F59E0B', '#EF4444', '#3B82F6', '#10B981'],
              borderRadius: 8, borderSkipped: false }]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, grid: { color: '#F1F5F9' } }, x: { grid: { display: false } } } }
        });
      }

      // UoM Pie Chart
      if (pieRef.current) {
        const uomLabels = { numeric_min: 'Numeric ↑', numeric_max: 'Numeric ↓', percent_min: '% ↑', percent_max: '% ↓', timeline: 'Timeline', zero: 'Zero-based' };
        new Chart(pieRef.current, {
          type: 'doughnut',
          data: {
            labels: (report.goalsByUom || []).map(u => uomLabels[u.uom_type] || u.uom_type),
            datasets: [{ data: (report.goalsByUom || []).map(u => u.count),
              backgroundColor: ['#6366F1', '#8B5CF6', '#EC4899', '#14B8A6', '#F59E0B', '#3B82F6'],
              borderWidth: 0, hoverOffset: 8 }]
          },
          options: { responsive: true, maintainAspectRatio: false, cutout: '60%',
            plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true } } } }
        });
      }

      // Quarterly Trend Line Chart
      if (lineRef.current) {
        new Chart(lineRef.current, {
          type: 'line',
          data: {
            labels: (report.completionByQuarter || []).map(q => q.quarter),
            datasets: [{
              label: 'Avg Score', data: (report.completionByQuarter || []).map(q => Math.round(q.avg_score || 0)),
              borderColor: '#6366F1', backgroundColor: 'rgba(99,102,241,.1)', fill: true,
              tension: .4, pointRadius: 6, pointBackgroundColor: '#6366F1', pointBorderColor: '#fff', pointBorderWidth: 2
            }, {
              label: 'Check-ins', data: (report.completionByQuarter || []).map(q => q.count),
              borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,.1)', fill: true,
              tension: .4, pointRadius: 6, pointBackgroundColor: '#10B981', pointBorderColor: '#fff', pointBorderWidth: 2
            }]
          },
          options: { responsive: true, maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, grid: { color: '#F1F5F9' } }, x: { grid: { display: false } } },
            plugins: { legend: { position: 'top', labels: { usePointStyle: true } } } }
        });
      }
    });
  }, [report]);

  const managerData = report?.managerCheckins || [];

  return (
    <DashboardLayout>
      <Header title="Analytics" subtitle="Organization-wide goal analytics and trends" />
      <div className="page-content">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-muted)' }}>Loading analytics...</div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
              <div className="card animate-fade stagger-1">
                <div className="card-header"><h3 className="card-title">📊 Goals by Thrust Area</h3></div>
                <div className="card-body"><div className="chart-container"><canvas ref={barRef} /></div></div>
              </div>
              <div className="card animate-fade stagger-2">
                <div className="card-header"><h3 className="card-title">📈 UoM Distribution</h3></div>
                <div className="card-body"><div className="chart-container"><canvas ref={pieRef} /></div></div>
              </div>
            </div>

            <div className="card animate-fade stagger-3" style={{ marginBottom: '20px' }}>
              <div className="card-header"><h3 className="card-title">📉 Quarter-on-Quarter Trends</h3></div>
              <div className="card-body"><div className="chart-container"><canvas ref={lineRef} /></div></div>
            </div>

            <div className="card animate-fade stagger-4">
              <div className="card-header"><h3 className="card-title">👔 Manager Effectiveness</h3></div>
              <div className="card-body">
                {managerData.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>No data yet</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px,1fr))', gap: '16px' }}>
                    {managerData.map(m => {
                      const pct = m.total_reports > 0 ? Math.round((m.checked_in / m.total_reports) * 100) : 0;
                      return (
                        <div key={m.name} style={{ padding: '20px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
                          <div style={{ fontWeight: 600, marginBottom: '8px' }}>{m.name}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px' }}>{m.checked_in}/{m.total_reports} reports checked in</div>
                          <div className="progress-bar" style={{ height: '12px' }}>
                            <div className={`progress-fill ${pct === 100 ? 'green' : 'blue'}`} style={{ width: `${pct}%` }} />
                          </div>
                          <div style={{ textAlign: 'right', fontSize: '14px', fontWeight: 700, marginTop: '6px', color: pct >= 80 ? 'var(--success)' : 'var(--accent)' }}>{pct}%</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
