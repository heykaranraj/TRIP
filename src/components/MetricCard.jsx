import React from 'react';

export default function MetricCard({ label, value, subtext, icon: Icon, color = 'blue', trend, trendText }) {
  const colorMap = {
    blue: { iconBg: 'rgba(59, 130, 246, 0.15)', iconColor: '#60a5fa', border: 'rgba(59, 130, 246, 0.3)' },
    emerald: { iconBg: 'rgba(16, 185, 129, 0.15)', iconColor: '#34d399', border: 'rgba(16, 185, 129, 0.3)' },
    crimson: { iconBg: 'rgba(239, 68, 68, 0.15)', iconColor: '#f87171', border: 'rgba(239, 68, 68, 0.3)' },
    amber: { iconBg: 'rgba(245, 158, 11, 0.15)', iconColor: '#fbbf24', border: 'rgba(245, 158, 11, 0.3)' },
    violet: { iconBg: 'rgba(139, 92, 246, 0.15)', iconColor: '#a78bfa', border: 'rgba(139, 92, 246, 0.3)' },
    cyan: { iconBg: 'rgba(6, 182, 212, 0.15)', iconColor: '#38bdf8', border: 'rgba(6, 182, 212, 0.3)' }
  };

  const style = colorMap[color] || colorMap.blue;

  return (
    <div className="card metric-card">
      <div className="metric-header">
        <span className="metric-label">{label}</span>
        {Icon && (
          <div className="metric-icon" style={{ background: style.iconBg, color: style.iconColor }}>
            <Icon size={18} />
          </div>
        )}
      </div>

      <div className="metric-value">{value}</div>

      {(subtext || trendText) && (
        <div className="metric-sub">
          {trendText && (
            <span className={trend === 'positive' ? 'metric-trend-positive' : 'metric-trend-negative'}>
              {trendText}
            </span>
          )}
          {subtext && <span>{subtext}</span>}
        </div>
      )}
    </div>
  );
}
