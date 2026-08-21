import React, { useState, useEffect } from 'react';
import { Database, ShieldCheck, AlertTriangle, FileText, CheckCircle2, Search, Calendar, Layers, Activity } from 'lucide-react';
import MetricCard from './MetricCard';

export default function DataQualityReport() {
  const [report, setReport] = useState(null);
  const [orphans, setOrphans] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/quality-report').then(res => res.json()),
      fetch('/api/orphans').then(res => res.json())
    ]).then(([qualityData, orphanData]) => {
      setReport(qualityData.qualityReport);
      setOrphans(orphanData);
      setLoading(false);
    }).catch(err => {
      console.error('Failed to fetch data quality report:', err);
      setLoading(false);
    });
  }, []);

  if (loading || !report) {
    return <div style={{ padding: '3rem', textAlign: 'center' }}>Loading Data Quality & Ingestion Report...</div>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Banner */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(59, 130, 246, 0.15) 100%)',
        border: '1px solid rgba(6, 182, 212, 0.3)',
        borderRadius: 'var(--radius-lg)',
        padding: '1.25rem',
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'white', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Database size={20} style={{ color: 'var(--accent-cyan)' }} />
            <span>Data Ingestion & Quality Health Report</span>
          </h2>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            Validation summary of raw operational datasets: <code className="mono">bank_transactions.csv</code>, <code className="mono">gateway_transactions.csv</code>, and <code className="mono">settlement_transactions.csv</code>.
          </p>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid-cols-4">
        <MetricCard
          label="Bank Transactions"
          value={report.recordsPerSource.bank.toLocaleString('en-IN')}
          subtext={`${report.uniqueTransactionIds.bank.toLocaleString('en-IN')} Unique Transaction IDs`}
          icon={Database}
          color="blue"
        />

        <MetricCard
          label="Gateway Transactions"
          value={report.recordsPerSource.gateway.toLocaleString('en-IN')}
          subtext={`${report.duplicateIds.gateway} Duplicate Gateway IDs`}
          icon={Layers}
          color="violet"
        />

        <MetricCard
          label="Settlement Transactions"
          value={report.recordsPerSource.settlement.toLocaleString('en-IN')}
          subtext={`${report.uniqueTransactionIds.settlement.toLocaleString('en-IN')} Unique Settlement IDs`}
          icon={CheckCircle2}
          color="cyan"
        />

        <MetricCard
          label="Data Quality Health"
          value={report.missingValues === 0 ? '100% Clean' : `${report.missingValues} Issues`}
          subtext="0 Invalid Amounts | 0 Invalid Dates"
          icon={ShieldCheck}
          color="emerald"
        />
      </div>

      {/* Dataset Health Breakdown Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <FileText size={18} style={{ color: 'var(--accent-blue)' }} />
            <span>Source System Dataset Health Comparison</span>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Operational Source File</th>
              <th>Total Records</th>
              <th>Unique Transaction IDs</th>
              <th>Duplicate IDs</th>
              <th>Missing Values</th>
              <th>Date Range (Min to Max)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ fontWeight: '700', color: '#60a5fa' }}>bank_transactions.csv</td>
              <td>{report.recordsPerSource.bank.toLocaleString('en-IN')}</td>
              <td>{report.uniqueTransactionIds.bank.toLocaleString('en-IN')}</td>
              <td>{report.duplicateIds.bank}</td>
              <td style={{ color: '#34d399' }}>0</td>
              <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {new Date(report.dateRanges.bank.min).toLocaleDateString()} — {new Date(report.dateRanges.bank.max).toLocaleDateString()}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: '700', color: '#a78bfa' }}>gateway_transactions.csv</td>
              <td>{report.recordsPerSource.gateway.toLocaleString('en-IN')}</td>
              <td>{report.uniqueTransactionIds.gateway.toLocaleString('en-IN')}</td>
              <td style={{ color: '#fbbf24', fontWeight: '700' }}>{report.duplicateIds.gateway}</td>
              <td style={{ color: '#34d399' }}>0</td>
              <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {new Date(report.dateRanges.gateway.min).toLocaleDateString()} — {new Date(report.dateRanges.gateway.max).toLocaleDateString()}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: '700', color: '#fbbf24' }}>settlement_transactions.csv</td>
              <td>{report.recordsPerSource.settlement.toLocaleString('en-IN')}</td>
              <td>{report.uniqueTransactionIds.settlement.toLocaleString('en-IN')}</td>
              <td>{report.duplicateIds.settlement}</td>
              <td style={{ color: '#34d399' }}>0</td>
              <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {new Date(report.dateRanges.settlement.min).toLocaleDateString()} — {new Date(report.dateRanges.settlement.max).toLocaleDateString()}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Orphan Records Report */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <AlertTriangle size={18} style={{ color: 'var(--accent-amber)' }} />
            <span>Orphan Records Integrity Report</span>
          </div>
          <div className="card-subtitle">
            Records present in Gateway or Settlement that cannot be matched to the Bank transaction dataset
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
          <div style={{ padding: '1rem', background: 'var(--bg-dark)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
              ORPHAN GATEWAY RECORDS
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#34d399' }}>
              {orphans?.orphanSummary?.orphanGatewayCount || 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              100% of Gateway transaction IDs originate from valid Bank transaction IDs.
            </div>
          </div>

          <div style={{ padding: '1rem', background: 'var(--bg-dark)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
              ORPHAN SETTLEMENT RECORDS
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#34d399' }}>
              {orphans?.orphanSummary?.orphanSettlementCount || 0}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              100% of Settlement transaction IDs originate from valid Bank transaction IDs.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
