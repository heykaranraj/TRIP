import React from 'react';
import {
  ShieldAlert,
  UserCheck,
  Briefcase,
  DollarSign,
  Activity,
  FileSpreadsheet,
  SlidersHorizontal,
  Search,
  Cpu,
  Layers,
  Settings as SettingsIcon,
  CheckCircle2
} from 'lucide-react';

export default function Header({ currentTab, setTab, currentRole, setRole, kpis }) {
  const roles = [
    { id: 'ANALYST', label: 'Reconciliation Analyst', icon: UserCheck, color: '#60a5fa' },
    { id: 'OPERATIONS_MANAGER', label: 'Operations Manager', icon: Briefcase, color: '#f59e0b' },
    { id: 'FINANCE_MANAGER', label: 'Finance Manager', icon: DollarSign, color: '#10b981' },
    { id: 'ADMIN_DS', label: 'Admin / Data Scientist', icon: Activity, color: '#a78bfa' },
  ];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'queue', label: 'Investigation Queue', icon: ShieldAlert, badge: kpis?.highPriorityCount },
    { id: 'cases', label: 'Cases Directory', icon: FileSpreadsheet },
    { id: 'analytics', label: 'Analytics & Insights', icon: SlidersHorizontal },
    { id: 'search', label: 'Transaction Search', icon: Search },
    { id: 'model', label: 'Model Intelligence', icon: Cpu },
    { id: 'operations', label: 'Operations Center', icon: Layers },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <header style={{
      background: 'rgba(11, 15, 25, 0.95)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      backdropFilter: 'blur(16px)',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      {/* Top Banner & Persona Selector */}
      <div style={{
        maxWidth: '1440px',
        margin: '0 auto',
        padding: '0.65rem 1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
      }}>
        {/* Brand Logo & Ticker */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.6rem',
            background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.2) 0%, rgba(139, 92, 246, 0.2) 100%)',
            padding: '0.4rem 0.8rem',
            borderRadius: '8px',
            border: '1px solid rgba(59, 130, 246, 0.3)'
          }}>
            <ShieldAlert style={{ width: '1.25rem', height: '1.25rem', color: '#60a5fa' }} />
            <div>
              <span style={{ fontWeight: 700, fontSize: '0.95rem', letterSpacing: '-0.01em', color: '#ffffff' }}>TRIP</span>
              <span style={{ fontSize: '0.72rem', color: '#9ca3af', marginLeft: '0.4rem', fontWeight: 500 }}>Banking Ops v10.0</span>
            </div>
          </div>

          {/* System Status Indicator */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.75rem',
            color: '#34d399',
            background: 'rgba(16, 185, 129, 0.1)',
            padding: '0.25rem 0.6rem',
            borderRadius: '20px',
            border: '1px solid rgba(16, 185, 129, 0.2)'
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399', boxShadow: '0 0 8px #34d399' }}></span>
            <span>Python Sub-20ms Engine Active</span>
          </div>
        </div>

        {/* Persona Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.72rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Persona:</span>
          <div style={{ display: 'flex', background: 'rgba(17, 24, 39, 0.8)', padding: '0.15rem', borderRadius: '8px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
            {roles.map(r => {
              const Icon = r.icon;
              const active = currentRole === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setRole(r.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    padding: '0.3rem 0.65rem',
                    borderRadius: '6px',
                    border: 'none',
                    background: active ? 'rgba(31, 41, 55, 0.9)' : 'transparent',
                    color: active ? '#ffffff' : '#9ca3af',
                    fontSize: '0.75rem',
                    fontWeight: active ? 600 : 400,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <Icon style={{ width: '0.85rem', height: '0.85rem', color: active ? r.color : '#6b7280' }} />
                  <span>{r.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '0 1.5rem', display: 'flex', gap: '0.3rem', overflowX: 'auto' }}>
        {tabs.map(t => {
          const Icon = t.icon;
          const active = currentTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.75rem 0.9rem',
                border: 'none',
                background: 'transparent',
                color: active ? '#ffffff' : '#9ca3af',
                fontWeight: active ? 600 : 400,
                fontSize: '0.82rem',
                cursor: 'pointer',
                borderBottom: active ? '2px solid #3b82f6' : '2px solid transparent',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
            >
              <Icon style={{ width: '0.95rem', height: '0.95rem', color: active ? '#60a5fa' : '#6b7280' }} />
              <span>{t.label}</span>
              {t.badge !== undefined && t.badge > 0 && (
                <span style={{
                  background: 'rgba(239, 68, 68, 0.2)',
                  color: '#f87171',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  fontSize: '0.68rem',
                  padding: '0.05rem 0.4rem',
                  borderRadius: '10px',
                  fontWeight: 600
                }}>
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
}
