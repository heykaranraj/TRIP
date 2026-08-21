import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  CartesianGrid
} from 'recharts';
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Clock,
  DollarSign,
  TrendingUp,
  FileCheck,
  Building2,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import MetricCard from './MetricCard';
import { formatCurrency, formatExceptionName } from '../utils/formatters';

const STATUS_COLORS = {
  OPEN: '#ef4444',
  IN_PROGRESS: '#3b82f6',
  ESCALATED: '#8b5cf6',
  RESOLVED: '#10b981'
};

const EXCEPTION_COLORS = {
  MISSING_GATEWAY: '#ef4444',
  MISSING_SETTLEMENT: '#f59e0b',
  AMOUNT_MISMATCH: '#8b5cf6',
  STATUS_MISMATCH: '#ec4899',
  DUPLICATE_GATEWAY: '#06b6d4',
  SETTLEMENT_DELAY: '#3b82f6'
};

export default function ExecutiveDashboard({ kpis, role, onNavigateQueue }) {
  if (!kpis) return <div style={{ padding: '3rem', textAlign: 'center' }}>Loading dashboard metrics...</div>;

  // Format status donut chart data
  const statusPieData = [
    { name: 'Open', value: kpis.statusDistribution.OPEN, color: STATUS_COLORS.OPEN },
    { name: 'In Progress', value: kpis.statusDistribution.IN_PROGRESS, color: STATUS_COLORS.IN_PROGRESS },
    { name: 'Escalated', value: kpis.statusDistribution.ESCALATED, color: STATUS_COLORS.ESCALATED },
    { name: 'Resolved', value: kpis.statusDistribution.RESOLVED, color: STATUS_COLORS.RESOLVED }
  ];

  // Format type chart data
  const typeChartData = kpis.byType.map(item => ({
    name: formatExceptionName(item.type),
    count: item.count,
    exposure: item.exposure,
    color: EXCEPTION_COLORS[item.type] || '#3b82f6'
  }));

  // Format monthly trend data
  const trendChartData = kpis.monthlyTrend.map(item => ({
    month: item.month,
    Count: item.count,
    'Exposure (₹)': Math.round(item.exposure)
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Persona Banner Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(37, 99, 235, 0.15) 0%, rgba(124, 58, 237, 0.15) 100%)',
        border: '1px solid rgba(59, 130, 246, 0.3)',
        borderRadius: 'var(--radius-lg)',
        padding: '1rem 1.25rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'white', marginBottom: '0.25rem' }}>
            {role === 'ANALYST' && 'Reconciliation Analyst Dashboard'}
            {role === 'OPERATIONS' && 'Operations Performance & SLA Command Center'}
            {role === 'FINANCE' && 'Financial Exposure & Asset Recovery Dashboard'}
          </h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            {role === 'ANALYST' && 'Prioritized active exception cases requiring investigation, side-by-side comparison, and resolution notes.'}
            {role === 'OPERATIONS' && 'Operational metrics tracking exception volumes, resolution speed, team workloads, and bank error rates.'}
            {role === 'FINANCE' && 'Financial impact breakdown, unresolved risk exposure, high-value transaction audits, and recovered funds.'}
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => onNavigateQueue()}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <span>Open Exception Queue</span>
          <ArrowUpRight size={16} />
        </button>
      </div>

      {/* KPI Cards Grid - Customized based on Persona */}
      <div className="grid-cols-4">
        <MetricCard
          label="Total Transactions"
          value={kpis.totalTransactions.toLocaleString('en-IN')}
          subtext="Processed in Jan–Jun 2026"
          icon={Layers}
          color="blue"
        />
        
        <MetricCard
          label="Matched Transactions"
          value={`${kpis.matchedTransactions.toLocaleString('en-IN')} (${(100 - parseFloat(kpis.exceptionRate)).toFixed(1)}%)`}
          subtext="Clean 3-System Reconciliation"
          icon={CheckCircle2}
          color="emerald"
        />

        <MetricCard
          label="Reconciliation Exceptions"
          value={`${kpis.exceptionCount.toLocaleString('en-IN')} (${kpis.exceptionRate})`}
          subtext={`${kpis.highPriorityCount} High Priority Cases`}
          icon={ShieldAlert}
          color="crimson"
        />

        <MetricCard
          label={role === 'FINANCE' ? 'Unresolved Financial Exposure' : 'Total Financial Exposure'}
          value={formatCurrency(role === 'FINANCE' ? kpis.unresolvedFinancialExposure : kpis.totalFinancialExposure)}
          subtext={role === 'FINANCE' ? `Out of ${formatCurrency(kpis.totalFinancialExposure)} total` : `${kpis.resolvedCases} cases resolved (${formatCurrency(kpis.resolvedFinancialExposure)})`}
          icon={DollarSign}
          color={role === 'FINANCE' ? 'crimson' : 'amber'}
        />
      </div>

      {/* Sub-KPI Bar for Operational Detail */}
      <div className="grid-cols-4">
        <MetricCard
          label="Open Cases"
          value={kpis.openCases}
          subtext="Awaiting initial review"
          icon={AlertTriangle}
          color="crimson"
        />
        <MetricCard
          label="In-Progress Cases"
          value={kpis.inProgressCases}
          subtext="Under active investigation"
          icon={Clock}
          color="blue"
        />
        <MetricCard
          label="Escalated Cases"
          value={kpis.escalatedCases}
          subtext="Sent to Lead / Ops Manager"
          icon={ShieldAlert}
          color="violet"
        />
        <MetricCard
          label="Avg Resolution Time"
          value={`${kpis.avgResolutionTimeHours} hrs`}
          subtext={`SLA Target: 12.0 hrs (${kpis.resolvedCases} cases closed)`}
          icon={TrendingUp}
          color="emerald"
        />
      </div>

      {/* Main Charts Row 1: Trend over Time & Status Distribution */}
      <div className="grid-cols-3">
        {/* Monthly Exception Trend Chart (2 Spans) */}
        <div className="card" style={{ gridColumn: 'span 2' }}>
          <div className="card-header">
            <div>
              <div className="card-title">
                <TrendingUp size={18} style={{ color: 'var(--accent-blue)' }} />
                <span>Monthly Exception Trend & Financial Exposure</span>
              </div>
              <div className="card-subtitle">Volume of flagged exceptions vs financial exposure by month (2026)</div>
            </div>
          </div>

          <div style={{ height: '300px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendChartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
                <YAxis yAxisId="left" stroke="#9ca3af" fontSize={12} />
                <YAxis yAxisId="right" orientation="right" stroke="#60a5fa" fontSize={12} tickFormatter={(v) => `₹${Math.round(v/1000)}k`} />
                <Tooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '6px', color: '#fff' }}
                  formatter={(val, name) => [name.includes('Exposure') ? formatCurrency(val) : val, name]}
                />
                <Legend />
                <Bar yAxisId="left" dataKey="Count" fill="#ef4444" radius={[4, 4, 0, 0]} name="Exception Count" />
                <Bar yAxisId="right" dataKey="Exposure (₹)" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Financial Exposure (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Case Status Distribution Donut Chart */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <FileCheck size={18} style={{ color: 'var(--accent-emerald)' }} />
                <span>Case Status Distribution</span>
              </div>
              <div className="card-subtitle">Breakdown across 3,000 exception cases</div>
            </div>
          </div>

          <div style={{ height: '240px', width: '100%', position: 'relative' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {statusPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '6px', color: '#fff' }}
                  formatter={(val, name) => [`${val} cases (${((val/3000)*100).toFixed(1)}%)`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
            
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'white' }}>3,000</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>TOTAL CASES</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', marginTop: '0.5rem' }}>
            {statusPieData.map(item => (
              <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color }} />
                <span style={{ color: 'var(--text-muted)' }}>{item.name}:</span>
                <strong style={{ color: 'var(--text-main)' }}>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Charts Row 2: Exception Types & Bank Distribution */}
      <div className="grid-cols-2">
        {/* Exception Types Breakdown */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <ShieldAlert size={18} style={{ color: 'var(--accent-amber)' }} />
                <span>Exceptions by Category</span>
              </div>
              <div className="card-subtitle">Volume and financial exposure breakdown by exception pattern</div>
            </div>
          </div>

          <div style={{ height: '280px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart layout="vertical" data={typeChartData} margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                <XAxis type="number" stroke="#9ca3af" fontSize={12} />
                <YAxis type="category" dataKey="name" stroke="#9ca3af" fontSize={11} width={130} />
                <Tooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '6px', color: '#fff' }}
                  formatter={(val, name, props) => [
                    name === 'count' ? `${val} cases` : formatCurrency(val),
                    name === 'count' ? 'Case Volume' : 'Financial Exposure'
                  ]}
                />
                <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Exceptions by Bank Distribution */}
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                <Building2 size={18} style={{ color: 'var(--accent-cyan)' }} />
                <span>Exception Distribution by Partner Bank</span>
              </div>
              <div className="card-subtitle">Comparing error rates across Bank_A through Bank_F</div>
            </div>
          </div>

          <div style={{ height: '280px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kpis.byBank} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                <XAxis dataKey="bank" stroke="#9ca3af" fontSize={12} />
                <YAxis stroke="#9ca3af" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#1f2937', border: '1px solid #374151', borderRadius: '6px', color: '#fff' }}
                  formatter={(val, name) => [name === 'exposure' ? formatCurrency(val) : val, name === 'exposure' ? 'Exposure' : 'Cases']}
                />
                <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} name="count" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
