import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldAlert,
  AlertOctagon,
  Building,
  CreditCard,
  CheckCircle2,
  Clock,
  UserCheck,
  Save,
  MessageSquare,
  History,
  Info,
  HelpCircle,
  Sparkles,
  Check
} from 'lucide-react';
import { fetchCaseDetail, updateCase } from '../services/api';
import {
  formatCurrency,
  formatCurrencyExact,
  formatExceptionName,
  getExceptionBadgeClass,
  getPriorityBadgeClass,
  getStatusPillClass
} from '../utils/formatters';

export default function TransactionInvestigator({ caseId, onClose, onCaseUpdated }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  // Editable form state
  const [status, setStatus] = useState('');
  const [assignedTeam, setAssignedTeam] = useState('');
  const [priority, setPriority] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (!caseId) return;
    setLoading(true);
    fetchCaseDetail(caseId)
      .then(data => {
        setDetail(data);
        setStatus(data.case.case_status);
        setAssignedTeam(data.case.assigned_team);
        setPriority(data.case.priority);
        setResolutionNotes(data.case.resolution_notes || '');
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load case detail:', err);
        setLoading(false);
      });
  }, [caseId]);

  const handleSave = async () => {
    setErrorMessage('');
    // Validation: Resolution notes required when marking as RESOLVED
    if (status === 'RESOLVED' && !resolutionNotes.trim()) {
      setErrorMessage('Resolution notes are mandatory before resolving a reconciliation case.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateCase(caseId, {
        case_status: status,
        assigned_team: assignedTeam,
        priority: priority,
        resolution_notes: resolutionNotes,
        author: 'Reconciliation Analyst'
      });

      setDetail(prev => ({
        ...prev,
        case: updated.case,
        auditLogs: updated.auditLogs
      }));

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      if (onCaseUpdated) onCaseUpdated();
    } catch (err) {
      console.error('Failed to update case:', err);
      setErrorMessage('Error saving case updates.');
    } finally {
      setSaving(false);
    }
  };

  if (!caseId) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
              padding: '0.5rem',
              borderRadius: 'var(--radius-md)',
              color: 'white'
            }}>
              <ShieldAlert size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'white' }}>
                  Case Investigation: {caseId}
                </h2>
                {detail && (
                  <span className={`badge ${getExceptionBadgeClass(detail.case.exception_type)}`}>
                    {formatExceptionName(detail.case.exception_type)}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Transaction ID: <span className="mono" style={{ color: '#60a5fa' }}>{detail?.case?.transaction_id}</span> | Customer: {detail?.case?.customer_id} | Merchant: {detail?.case?.merchant}
              </div>
            </div>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            style={{ padding: '0.375rem', borderRadius: '50%' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {loading || !detail ? (
            <div style={{ padding: '4rem', textAlign: 'center' }}>Loading 3-system comparison details...</div>
          ) : (
            <>
              {/* Discrepancy Inspector Banner */}
              <div className="discrepancy-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div className="discrepancy-title">
                      <AlertOctagon size={20} />
                      <span>Reconciliation Exception: {formatExceptionName(detail.case.exception_type)}</span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-main)', marginTop: '0.25rem' }}>
                      Financial Exposure: <strong style={{ color: '#f87171', fontSize: '1rem' }}>{formatCurrencyExact(detail.case.financial_exposure)}</strong>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span className={`badge ${getPriorityBadgeClass(detail.case.priority)}`} style={{ fontSize: '0.85rem', padding: '0.3rem 0.6rem' }}>
                      {detail.case.priority} PRIORITY
                    </span>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Rule Reason: {detail.case.priority_reason}
                    </div>
                  </div>
                </div>

                {/* Specific Discrepancy Breakdown Callouts */}
                {detail.discrepancy && detail.discrepancy.map((disc, idx) => (
                  <div key={idx} className="discrepancy-item">
                    <div style={{ fontWeight: '600', color: '#fca5a5', marginBottom: '0.25rem' }}>
                      Key Discrepancy: {disc.field}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', margin: '0.5rem 0' }}>
                      <div>Bank: <strong style={{ color: '#34d399' }}>{disc.bankValue}</strong></div>
                      <div>Gateway: <strong style={{ color: '#60a5fa' }}>{disc.gwValue}</strong></div>
                      <div>Settlement: <strong style={{ color: '#f59e0b' }}>{disc.stlValue}</strong></div>
                    </div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                      💡 {disc.explanation}
                    </div>
                  </div>
                ))}
              </div>

              {/* 3-System Side-by-Side Comparison */}
              <div>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: '700', color: 'white', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Building size={16} style={{ color: 'var(--accent-blue)' }} />
                  <span>3-System Side-by-Side Record Comparison</span>
                </h3>

                <div className="system-grid">
                  {/* 1. Bank System Card */}
                  <div className="system-card" style={{ borderColor: 'rgba(59, 130, 246, 0.3)' }}>
                    <div className="system-card-header" style={{ color: '#60a5fa' }}>
                      <span>Bank System</span>
                      <Building size={16} />
                    </div>

                    {detail.bankSystem ? (
                      <div>
                        <div className="kv-pair">
                          <span className="kv-key">Transaction ID</span>
                          <span className="kv-val mono">{detail.bankSystem.transaction_id}</span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Amount</span>
                          <span className="kv-val" style={{ fontWeight: '700', color: '#34d399' }}>
                            {formatCurrencyExact(detail.bankSystem.amount)}
                          </span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Status</span>
                          <span className="kv-val" style={{ color: '#34d399', fontWeight: '600' }}>
                            {detail.bankSystem.status}
                          </span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Bank Name</span>
                          <span className="kv-val">{detail.bankSystem.bank}</span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Customer ID</span>
                          <span className="kv-val mono">{detail.bankSystem.customer_id}</span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Account ID</span>
                          <span className="kv-val mono">{detail.bankSystem.account_id}</span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Timestamp</span>
                          <span className="kv-val">{detail.bankSystem.timestamp}</span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Tx Type / Device</span>
                          <span className="kv-val">{detail.bankSystem.transaction_type} ({detail.bankSystem.device})</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: '#ef4444', textAlign: 'center', padding: '2rem' }}>
                        No Record Found in Bank System
                      </div>
                    )}
                  </div>

                  {/* 2. Gateway System Card */}
                  <div className="system-card" style={{ borderColor: 'rgba(139, 92, 246, 0.3)' }}>
                    <div className="system-card-header" style={{ color: '#a78bfa' }}>
                      <span>Payment Gateway</span>
                      <CreditCard size={16} />
                    </div>

                    {detail.gatewaySystem && detail.gatewaySystem.length > 0 ? (
                      <div>
                        {detail.gatewaySystem.map((gw, gIdx) => (
                          <div key={gIdx} style={{
                            marginBottom: gIdx < detail.gatewaySystem.length - 1 ? '1rem' : 0,
                            paddingBottom: gIdx < detail.gatewaySystem.length - 1 ? '1rem' : 0,
                            borderBottom: gIdx < detail.gatewaySystem.length - 1 ? '1px dashed #374151' : 'none'
                          }}>
                            {detail.gatewaySystem.length > 1 && (
                              <div style={{ fontSize: '0.7rem', fontWeight: '700', color: '#c4b5fd', marginBottom: '0.25rem' }}>
                                GATEWAY ATTEMPT #{gIdx + 1} ({gw.gateway_id})
                              </div>
                            )}
                            <div className="kv-pair">
                              <span className="kv-key">Gateway ID</span>
                              <span className="kv-val mono">{gw.gateway_id}</span>
                            </div>
                            <div className="kv-pair">
                              <span className="kv-key">Amount</span>
                              <span className={`kv-val ${detail.bankSystem && Math.abs(gw.amount - detail.bankSystem.amount) > 0.01 ? 'diff-highlight' : ''}`}>
                                {formatCurrencyExact(gw.amount)}
                              </span>
                            </div>
                            <div className="kv-pair">
                              <span className="kv-key">Gateway Status</span>
                              <span className={`kv-val ${gw.gateway_status === 'FAILED' ? 'diff-highlight' : ''}`}>
                                {gw.gateway_status}
                              </span>
                            </div>
                            <div className="kv-pair">
                              <span className="kv-key">Processed Time</span>
                              <span className="kv-val">{gw.processed_timestamp}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ color: '#ef4444', textAlign: 'center', padding: '2rem 1rem' }}>
                        ⚠️ MISSING IN GATEWAY SYSTEM
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                          No gateway authorization log exists for transaction ID {detail.case.transaction_id}.
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3. Settlement System Card */}
                  <div className="system-card" style={{ borderColor: 'rgba(245, 158, 11, 0.3)' }}>
                    <div className="system-card-header" style={{ color: '#fbbf24' }}>
                      <span>Settlement System</span>
                      <CheckCircle2 size={16} />
                    </div>

                    {detail.settlementSystem ? (
                      <div>
                        <div className="kv-pair">
                          <span className="kv-key">Settlement ID</span>
                          <span className="kv-val mono">{detail.settlementSystem.settlement_id}</span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Settlement Amount</span>
                          <span className={`kv-val ${detail.bankSystem && Math.abs(detail.settlementSystem.amount - detail.bankSystem.amount) > 0.01 ? 'diff-highlight' : ''}`}>
                            {formatCurrencyExact(detail.settlementSystem.amount)}
                          </span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Settlement Status</span>
                          <span className="kv-val" style={{ color: '#fbbf24', fontWeight: '600' }}>
                            {detail.settlementSystem.settlement_status}
                          </span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Settlement Time</span>
                          <span className="kv-val">{detail.settlementSystem.settlement_timestamp}</span>
                        </div>
                        <div className="kv-pair">
                          <span className="kv-key">Bank / Merchant</span>
                          <span className="kv-val">{detail.settlementSystem.bank} / {detail.settlementSystem.merchant}</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: '#ef4444', textAlign: 'center', padding: '2rem 1rem' }}>
                        ⚠️ MISSING IN SETTLEMENT SYSTEM
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                          Transaction was not included in bank settlement files.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Case Management Action Controls */}
              <div className="card" style={{ background: 'var(--bg-surface)' }}>
                <div className="card-header">
                  <div className="card-title">
                    <UserCheck size={18} style={{ color: 'var(--accent-blue)' }} />
                    <span>Case Management & Resolution Workflow</span>
                  </div>

                  {saveSuccess && (
                    <div className="badge badge-matched" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Check size={14} />
                      <span>Case Saved Successfully</span>
                    </div>
                  )}
                </div>

                {errorMessage && (
                  <div style={{
                    background: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#f87171',
                    padding: '0.5rem 0.75rem',
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.8125rem',
                    marginBottom: '1rem'
                  }}>
                    ⚠️ {errorMessage}
                  </div>
                )}

                <div className="grid-cols-3" style={{ marginBottom: '1rem' }}>
                  {/* Status Dropdown */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
                      CASE STATUS
                    </label>
                    <select
                      className="select-input"
                      style={{ width: '100%' }}
                      value={status}
                      onChange={e => setStatus(e.target.value)}
                    >
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="ESCALATED">ESCALATED</option>
                      <option value="RESOLVED">RESOLVED</option>
                    </select>
                  </div>

                  {/* Assigned Team */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
                      ASSIGNED TEAM
                    </label>
                    <select
                      className="select-input"
                      style={{ width: '100%' }}
                      value={assignedTeam}
                      onChange={e => setAssignedTeam(e.target.value)}
                    >
                      <option value="Recon_Team_A">Recon Team A</option>
                      <option value="Recon_Team_B">Recon Team B</option>
                      <option value="Recon_Team_C">Recon Team C</option>
                      <option value="Recon_Team_D">Recon Team D</option>
                    </select>
                  </div>

                  {/* Priority Override */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
                      CASE PRIORITY
                    </label>
                    <select
                      className="select-input"
                      style={{ width: '100%' }}
                      value={priority}
                      onChange={e => setPriority(e.target.value)}
                    >
                      <option value="HIGH">HIGH Priority</option>
                      <option value="MEDIUM">MEDIUM Priority</option>
                      <option value="LOW">LOW Priority</option>
                    </select>
                  </div>
                </div>

                {/* Resolution Notes Input */}
                <div style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', color: 'var(--text-muted)', marginBottom: '0.375rem' }}>
                    RESOLUTION NOTES {status === 'RESOLVED' && <span style={{ color: '#ef4444' }}>* Required</span>}
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Enter detailed investigation finding, resolution justification, or escalation root cause..."
                    value={resolutionNotes}
                    onChange={e => setResolutionNotes(e.target.value)}
                    style={{
                      width: '100%',
                      background: 'var(--bg-dark)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)',
                      padding: '0.625rem',
                      color: 'white',
                      fontSize: '0.8125rem',
                      outline: 'none',
                      resize: 'vertical'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    <Save size={16} />
                    <span>{saving ? 'Saving Updates...' : 'Save Case Updates'}</span>
                  </button>
                </div>
              </div>

              {/* Case Audit History Log */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">
                    <History size={18} style={{ color: 'var(--text-muted)' }} />
                    <span>Case Audit Trail & Activity Log</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {detail.auditLogs && detail.auditLogs.length > 0 ? (
                    detail.auditLogs.map((log, idx) => (
                      <div key={idx} style={{
                        padding: '0.5rem 0.75rem',
                        background: 'var(--bg-dark)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.75rem',
                        borderLeft: '3px solid var(--accent-blue)'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
                          <span><strong>{log.author}</strong> ({log.action})</span>
                          <span>{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                        <div style={{ color: 'var(--text-main)' }}>{log.details}</div>
                      </div>
                    ))
                  ) : (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>No previous logs.</div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Close Window
          </button>
        </div>
      </div>
    </div>
  );
}
