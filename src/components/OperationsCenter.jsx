import React, { useState, useEffect } from 'react';
import { Layers, Sliders, ShieldAlert, CheckCircle2, DollarSign, Clock, Users, ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function OperationsCenter({ role, onOpenCase }) {
  const [capacity, setCapacity] = useState(100);
  const [summary, setSummary] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/operations/summary?capacity=${capacity}`).then(res => res.json()),
      fetch('/api/operations/simulation').then(res => res.json())
    ])
      .then(([sum, sim]) => {
        setSummary(sum);
        setSimulation(sim);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [capacity]);

  if (loading || !summary) {
    return <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>Loading Intelligent Operations Center...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginBottom: '0.4rem' }}>
            Intelligent Operations & Capacity Planning Center
          </h2>
          <p style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
            Configure daily investigation capacity limits, monitor SLA breach urgency, and evaluate financial risk coverage curves.
          </p>
        </div>

        {/* Capacity Slider Control */}
        <div style={{ background: 'rgba(15, 23, 42, 0.8)', padding: '0.75rem 1.25rem', borderRadius: '10px', border: '1px solid rgba(59, 130, 246, 0.3)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Sliders style={{ width: '1.1rem', height: '1.1rem', color: '#60a5fa' }} />
          <div>
            <div style={{ fontSize: '0.72rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>Daily Capacity Limit:</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#ffffff', fontFamily: 'JetBrains Mono' }}>{capacity} cases / day</div>
          </div>
          <input
            type="range"
            min="25"
            max="500"
            step="25"
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            style={{ accentColor: '#3b82f6', cursor: 'pointer' }}
          />
        </div>
      </div>

      {/* Summary KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem' }}>
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>Recommended Work Queue</span>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ffffff', marginTop: '0.4rem' }}>{summary.recommendedCasesCount} cases</div>
          <span style={{ fontSize: '0.75rem', color: '#60a5fa' }}>Top priority recommendations</span>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>Financial Exposure Covered</span>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#10b981', marginTop: '0.4rem', fontFamily: 'JetBrains Mono' }}>
            {formatCurrency(summary.recommendedExposureCovered)}
          </div>
          <span style={{ fontSize: '0.75rem', color: '#34d399' }}>{summary.exposureCoveragePct}% of total portfolio risk</span>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>SLA Breached Alerts</span>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#f87171', marginTop: '0.4rem' }}>{summary.slaBreachedCount} cases</div>
          <span style={{ fontSize: '0.75rem', color: '#fca5a5' }}>Requires urgent intervention</span>
        </div>

        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <span style={{ fontSize: '0.75rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>Total Open Queue</span>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#ffffff', marginTop: '0.4rem' }}>{summary.totalOpenCases} cases</div>
          <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>{summary.totalOpenCases - summary.recommendedCasesCount} remaining queue</span>
        </div>
      </div>

      {/* Capacity Simulation Table */}
      {simulation && simulation.simulation && (
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#ffffff', marginBottom: '1rem' }}>
            Capacity Simulation & Exposure Coverage Curve ($K \in [25, 50, 100, 250, 500]$)
          </h3>
          <div className="data-table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Analyst Capacity ($K$)</th>
                  <th>Precision@K (ML)</th>
                  <th>Recall@K (ML)</th>
                  <th>Financial Exposure Covered (₹)</th>
                  <th>Exposure Covered %</th>
                  <th>Exposure Uplift vs Baseline (₹)</th>
                </tr>
              </thead>
              <tbody>
                {simulation.simulation.map((s, idx) => (
                  <tr key={idx} style={{ background: s.capacity_k === capacity ? 'rgba(59, 130, 246, 0.15)' : 'transparent' }}>
                    <td style={{ fontWeight: 700, color: '#ffffff', fontFamily: 'JetBrains Mono' }}>Top {s.capacity_k} cases/day</td>
                    <td style={{ color: '#60a5fa' }}>{(s.intelligent.precision_at_k * 100).toFixed(1)}%</td>
                    <td style={{ color: '#34d399' }}>{(s.intelligent.recall_at_k * 100).toFixed(1)}%</td>
                    <td style={{ fontWeight: 700, color: '#ffffff', fontFamily: 'JetBrains Mono' }}>{formatCurrency(s.intelligent.financial_exposure_captured)}</td>
                    <td style={{ color: '#10b981', fontWeight: 700 }}>{s.intelligent.exposure_captured_pct}%</td>
                    <td style={{ color: s.exposure_uplift_rupees >= 0 ? '#34d399' : '#f87171', fontFamily: 'JetBrains Mono' }}>
                      +{formatCurrency(s.exposure_uplift_rupees)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
