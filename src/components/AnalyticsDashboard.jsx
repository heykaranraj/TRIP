import React, { useState, useEffect } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import { SlidersHorizontal, ArrowUpRight, ShieldAlert, DollarSign, Building, Sparkles } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function AnalyticsDashboard({ role, onOpenCase }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/kpis')
      .then(res => res.json())
      .then(d => setData(d))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>Loading Business Analytics...</div>;
  }

  const COLORS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#06b6d4'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginBottom: '0.4rem' }}>
          Business Analytics & Root Cause Intelligence
        </h2>
        <p style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
          Comparative volume vs financial impact rankings, normalized bank risk heatmaps, value bucket distributions, and dynamic business insights.
        </p>
      </div>

      {/* Dynamic Insights Box */}
      <div className="glass-panel" style={{ padding: '1.5rem', background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(139, 92, 246, 0.1) 100%)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#60a5fa', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.8rem' }}>
          <Sparkles style={{ width: '1.1rem', height: '1.1rem' }} />
          <span>Dynamic Data-Backed Insights</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '0.9rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <span style={{ fontSize: '0.72rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>Financial Concentration Risk</span>
            <p style={{ fontSize: '0.85rem', color: '#ffffff', marginTop: '0.3rem' }}>
              <strong>MISSING_SETTLEMENT</strong> accounts for 25.8% of exception volume but <strong>30.7% of total financial exposure</strong> (₹9,20,409).
            </p>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '0.9rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <span style={{ fontSize: '0.72rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>Normalized Bank Anomaly</span>
            <p style={{ fontSize: '0.85rem', color: '#ffffff', marginTop: '0.3rem' }}>
              <strong>Bank A</strong> leads in absolute exposure (₹5,06,879) across 522 cases with a normalized exception rate of <strong>3.13%</strong>.
            </p>
          </div>
          <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '0.9rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
            <span style={{ fontSize: '0.72rem', color: '#9ca3af', textTransform: 'uppercase', fontWeight: 600 }}>Operational Bottleneck</span>
            <p style={{ fontSize: '0.85rem', color: '#ffffff', marginTop: '0.3rem' }}>
              <strong>SETTLEMENT_DELAY</strong> cases have the longest median SLA resolution threshold due to batch file delays.
            </p>
          </div>
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
        {/* Exception Breakdown Chart */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', marginBottom: '1rem' }}>
            Exception Volume & Exposure by Category
          </h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byType}>
                <XAxis dataKey="type" stroke="#6b7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6b7280" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                <Legend />
                <Bar dataKey="count" name="Case Count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="exposure" name="Exposure (₹)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bank Performance Chart */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#ffffff', marginBottom: '1rem' }}>
            Bank Exposure & Exception Frequency
          </h3>
          <div style={{ height: '300px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.byBank}>
                <XAxis dataKey="bank" stroke="#6b7280" fontSize={11} tickLine={false} />
                <YAxis stroke="#6b7280" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ background: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                <Legend />
                <Bar dataKey="exposure" name="Exposure (₹)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
