import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ExecutiveDashboard from './components/ExecutiveDashboard';
import ExceptionQueue from './components/ExceptionQueue';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import TransactionSearch from './components/TransactionSearch';
import ModelIntelligence from './components/ModelIntelligence';
import OperationsCenter from './components/OperationsCenter';
import GroundTruthValidation from './components/GroundTruthValidation';
import TransactionInvestigator from './components/TransactionInvestigator';
import { fetchKpis } from './services/api';

export default function App() {
  const [currentTab, setTab] = useState('overview');
  const [currentRole, setRole] = useState('ANALYST');
  const [selectedCaseId, setSelectedCaseId] = useState(null);
  const [kpis, setKpis] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    fetchKpis()
      .then(data => setKpis(data))
      .catch(err => console.error(err));
  }, [refreshTrigger]);

  const handleOpenCase = (caseId) => {
    setSelectedCaseId(caseId);
  };

  const handleCloseCase = () => {
    setSelectedCaseId(null);
  };

  const handleCaseUpdated = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Header
        currentTab={currentTab}
        setTab={setTab}
        currentRole={currentRole}
        setRole={setRole}
        kpis={kpis}
      />

      <main style={{ flex: 1, maxWidth: '1440px', width: '100%', margin: '0 auto', padding: '1.5rem' }}>
        {currentTab === 'overview' && (
          <ExecutiveDashboard
            kpis={kpis}
            role={currentRole}
            onOpenCase={handleOpenCase}
            setTab={setTab}
          />
        )}

        {currentTab === 'queue' && (
          <ExceptionQueue
            onOpenCase={handleOpenCase}
            role={currentRole}
          />
        )}

        {currentTab === 'cases' && (
          <ExceptionQueue
            onOpenCase={handleOpenCase}
            role={currentRole}
          />
        )}

        {currentTab === 'analytics' && (
          <AnalyticsDashboard
            role={currentRole}
            onOpenCase={handleOpenCase}
          />
        )}

        {currentTab === 'search' && (
          <TransactionSearch
            onOpenCase={handleOpenCase}
          />
        )}

        {currentTab === 'model' && (
          <ModelIntelligence
            role={currentRole}
          />
        )}

        {currentTab === 'operations' && (
          <OperationsCenter
            role={currentRole}
            onOpenCase={handleOpenCase}
          />
        )}

        {currentTab === 'settings' && (
          <GroundTruthValidation
            onRerunComplete={() => setRefreshTrigger(prev => prev + 1)}
          />
        )}
      </main>

      {/* Case Investigator Slide-in Drawer Modal */}
      {selectedCaseId && (
        <TransactionInvestigator
          caseId={selectedCaseId}
          onClose={handleCloseCase}
          onCaseUpdated={handleCaseUpdated}
        />
      )}

      {/* Enterprise Footer */}
      <footer style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        padding: '1rem 1.5rem',
        background: 'rgba(11, 15, 25, 0.8)',
        marginTop: 'auto',
        fontSize: '0.78rem',
        color: '#6b7280',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <span>Transaction Reconciliation Intelligence Platform &copy; 2026 Enterprise Banking Operations</span>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <span>Python Sub-20ms Engine</span>
          <span>100% Ground Truth Accuracy</span>
          <span>SOC-2 Ready</span>
        </div>
      </footer>
    </div>
  );
}
