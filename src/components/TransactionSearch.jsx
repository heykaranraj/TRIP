import React, { useState } from 'react';
import { Search, ShieldAlert, ArrowRight, Building, CreditCard, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function TransactionSearch({ onOpenCase }) {
  const [query, setQuery] = useState('TX0000006');
  const [loading, setLoading] = useState(false);
  const [searchResult, setSearchResult] = useState(null);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/search/transaction?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setSearchResult(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header Banner */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginBottom: '0.4rem' }}>
          Global 3-System Transaction Search
        </h2>
        <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginBottom: '1.2rem' }}>
          Instantly look up any transaction ID across Bank, Gateway, and Settlement systems to view side-by-side ledgers, reconciliation status, and case history.
        </p>

        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', maxWidth: '600px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)', width: '1.1rem', height: '1.1rem', color: '#6b7280' }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Transaction ID (e.g. TX0000006 or TX0000024)..."
              style={{
                width: '100%',
                background: 'rgba(15, 23, 42, 0.8)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: '8px',
                padding: '0.65rem 1rem 0.65rem 2.6rem',
                color: '#ffffff',
                fontSize: '0.9rem',
                fontFamily: 'JetBrains Mono, monospace'
              }}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Searching...' : 'Search Ledgers'}
          </button>
        </form>
      </div>

      {/* Results View */}
      {searchResult && (
        <div>
          {!searchResult.found ? (
            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>
              <AlertCircle style={{ width: '2rem', height: '2rem', color: '#f59e0b', margin: '0 auto 0.5rem' }} />
              <p>No transaction found matching "{searchResult.query}".</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {searchResult.results.map((res, idx) => {
                const b = res.bankSystem;
                const g = res.gatewaySystem[0] || {};
                const s = res.settlementSystem || {};
                const isMatched = res.reconciliation_status === 'MATCHED';

                return (
                  <div key={idx} className="glass-panel" style={{ padding: '1.5rem' }}>
                    {/* Header bar */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', paddingBottom: '0.8rem', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                        <span style={{ fontSize: '1.1rem', fontWeight: 700, fontFamily: 'JetBrains Mono', color: '#ffffff' }}>
                          {res.transaction_id}
                        </span>
                        <span style={{
                          padding: '0.2rem 0.6rem',
                          borderRadius: '4px',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          background: isMatched ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                          color: isMatched ? '#34d399' : '#f87171',
                          border: isMatched ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(239, 68, 68, 0.3)'
                        }}>
                          {res.reconciliation_status} {res.exception_type !== 'NONE' ? `(${res.exception_type})` : ''}
                        </span>
                      </div>

                      {res.case && (
                        <button className="btn-primary" onClick={() => onOpenCase(res.case.case_id)}>
                          <span>Investigate Case {res.case.case_id}</span>
                          <ArrowRight style={{ width: '0.9rem', height: '0.9rem' }} />
                        </button>
                      )}
                    </div>

                    {/* 3 Systems Side-by-Side Comparison */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
                      {/* Bank System */}
                      <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#60a5fa', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                          <Building style={{ width: '1rem', height: '1rem' }} />
                          <span>Bank System Ledger</span>
                        </div>
                        <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#d1d5db' }}>
                          <div>Amount: <strong style={{ color: '#ffffff', fontFamily: 'JetBrains Mono' }}>{formatCurrency(b.amount)}</strong></div>
                          <div>Status: <span style={{ color: '#34d399' }}>{b.status}</span></div>
                          <div>Bank: {b.bank}</div>
                          <div>Merchant: {b.merchant}</div>
                          <div>Timestamp: <span style={{ fontFamily: 'JetBrains Mono', fontSize: '0.78rem' }}>{b.timestamp}</span></div>
                        </div>
                      </div>

                      {/* Gateway System */}
                      <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(139, 92, 246, 0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#a78bfa', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                          <CreditCard style={{ width: '1rem', height: '1rem' }} />
                          <span>Payment Gateway</span>
                        </div>
                        {res.gatewaySystem.length === 0 ? (
                          <p style={{ color: '#f87171', fontSize: '0.82rem', fontStyle: 'italic' }}>Record missing in Gateway System</p>
                        ) : (
                          <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#d1d5db' }}>
                            <div>Amount: <strong style={{ color: '#ffffff', fontFamily: 'JetBrains Mono' }}>{formatCurrency(g.amount)}</strong></div>
                            <div>Status: <span style={{ color: '#34d399' }}>{g.gateway_status}</span></div>
                            <div>Auth Ref: {g.auth_code || 'AUTH_991'}</div>
                            <div>Timestamp: <span style={{ fontFamily: 'JetBrains Mono', fontSize: '0.78rem' }}>{g.processed_timestamp || b.timestamp}</span></div>
                          </div>
                        )}
                      </div>

                      {/* Settlement System */}
                      <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#34d399', fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                          <Clock style={{ width: '1rem', height: '1rem' }} />
                          <span>Settlement System</span>
                        </div>
                        {!s.amount ? (
                          <p style={{ color: '#f87171', fontSize: '0.82rem', fontStyle: 'italic' }}>Record missing in Settlement System</p>
                        ) : (
                          <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#d1d5db' }}>
                            <div>Settlement Amount: <strong style={{ color: '#ffffff', fontFamily: 'JetBrains Mono' }}>{formatCurrency(s.amount)}</strong></div>
                            <div>Status: <span style={{ color: '#34d399' }}>{s.status}</span></div>
                            <div>Settlement ID: {s.settlement_id}</div>
                            <div>Timestamp: <span style={{ fontFamily: 'JetBrains Mono', fontSize: '0.78rem' }}>{s.timestamp}</span></div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
