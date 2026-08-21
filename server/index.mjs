import express from 'express';
import cors from 'cors';
import { ingestOperationalData } from './pipeline/ingestion.mjs';
import { buildCanonicalModel } from './pipeline/canonicalModel.mjs';
import { runDeterministicReconciliation } from './pipeline/reconRules.mjs';
import { exportReconciliationResultsCsv } from './pipeline/exporter.mjs';
import { generateOperationalCases } from './pipeline/caseGenerator.mjs';
import { evaluateGroundTruth } from './validation/evaluator.mjs';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3001;

// Global Pipeline State
let globalQualityReport = null;
let globalOrphanReport = null;
let globalCanonicalMap = null;
let globalReconResults = [];
let globalCasesList = [];
let globalCasesMap = new Map();
let globalAuditLogs = new Map();

export async function runFullPipeline(options = {}) {
  console.log('=== Executing Phase 2 Deterministic Data Pipeline ===');
  const t0 = Date.now();

  // 1. Data Ingestion & Sanitization
  const { bankClean, gwClean, stlClean, qualityReport, orphanReport } = await ingestOperationalData();
  globalQualityReport = qualityReport;
  globalOrphanReport = orphanReport;

  // 2. Build Canonical Model
  globalCanonicalMap = buildCanonicalModel(bankClean, gwClean, stlClean);

  // 3. Run Deterministic Reconciliation Engine
  const { summary, reconciliationResults } = runDeterministicReconciliation(globalCanonicalMap, options);
  globalReconResults = reconciliationResults;

  // 4. Export reconciliation_results.csv to root workspace
  exportReconciliationResultsCsv(globalReconResults);

  // 5. Generate Operational Cases (All initial cases have case_status = OPEN)
  const { casesList, casesMap } = generateOperationalCases(globalReconResults);
  globalCasesList = casesList;
  globalCasesMap = casesMap;

  // Initialize Audit Logs
  casesList.forEach(c => {
    if (!globalAuditLogs.has(c.case_id)) {
      globalAuditLogs.set(c.case_id, [
        {
          timestamp: new Date().toISOString(),
          action: 'CASE_CREATED',
          author: 'Reconciliation Engine Pipeline',
          details: `Case created for ${c.exception_type} with financial exposure ₹${c.financial_exposure.toLocaleString('en-IN')}`
        }
      ]);
    }
  });

  console.log(`=== Pipeline Complete in ${Date.now() - t0}ms ===`);
}

// Executive KPI Helper
function computeExecutiveKpis() {
  const totalTx = globalCanonicalMap.size;
  const exceptionCount = globalCasesList.length;
  const matchedCount = totalTx - exceptionCount;
  const exceptionRate = ((exceptionCount / totalTx) * 100).toFixed(2);

  let highPriorityCount = 0;
  let mediumPriorityCount = 0;
  let lowPriorityCount = 0;
  let totalExposure = 0;
  let unresolvedExposure = 0;
  let resolvedExposure = 0;

  let openCases = 0;
  let inProgressCases = 0;
  let escalatedCases = 0;
  let resolvedCases = 0;

  let totalResolutionTime = 0;
  let resolvedCountForAvg = 0;

  const byTypeStats = {};
  const byBankStats = {};
  const monthlyTrend = {};
  const statusDist = { OPEN: 0, IN_PROGRESS: 0, ESCALATED: 0, RESOLVED: 0 };

  globalCasesList.forEach(c => {
    totalExposure += c.financial_exposure;
    if (c.priority === 'HIGH') highPriorityCount++;
    else if (c.priority === 'MEDIUM') mediumPriorityCount++;
    else lowPriorityCount++;

    statusDist[c.case_status] = (statusDist[c.case_status] || 0) + 1;

    if (c.case_status === 'RESOLVED') {
      resolvedCases++;
      resolvedExposure += c.financial_exposure;
      totalResolutionTime += c.resolution_time_hours;
      resolvedCountForAvg++;
    } else {
      unresolvedExposure += c.financial_exposure;
      if (c.case_status === 'OPEN') openCases++;
      else if (c.case_status === 'IN_PROGRESS') inProgressCases++;
      else if (c.case_status === 'ESCALATED') escalatedCases++;
    }

    // By Type
    if (!byTypeStats[c.exception_type]) {
      byTypeStats[c.exception_type] = { count: 0, exposure: 0 };
    }
    byTypeStats[c.exception_type].count++;
    byTypeStats[c.exception_type].exposure += c.financial_exposure;

    // By Bank
    if (!byBankStats[c.bank]) {
      byBankStats[c.bank] = { count: 0, exposure: 0 };
    }
    byBankStats[c.bank].count++;
    byBankStats[c.bank].exposure += c.financial_exposure;

    // Monthly trend
    if (c.timestamp) {
      const month = c.timestamp.substring(0, 7);
      if (!monthlyTrend[month]) {
        monthlyTrend[month] = { month, count: 0, exposure: 0 };
      }
      monthlyTrend[month].count++;
      monthlyTrend[month].exposure += c.financial_exposure;
    }
  });

  const avgResolutionTime = resolvedCountForAvg > 0
    ? (totalResolutionTime / resolvedCountForAvg).toFixed(1)
    : '0.0';

  const trendArray = Object.values(monthlyTrend).sort((a, b) => a.month.localeCompare(b.month));
  const byTypeArray = Object.keys(byTypeStats).map(type => ({
    type,
    count: byTypeStats[type].count,
    exposure: Math.round(byTypeStats[type].exposure)
  }));
  const byBankArray = Object.keys(byBankStats).map(bank => ({
    bank,
    count: byBankStats[bank].count,
    exposure: Math.round(byBankStats[bank].exposure)
  })).sort((a, b) => a.bank.localeCompare(b.bank));

  return {
    totalTransactions: totalTx,
    matchedTransactions: matchedCount,
    exceptionCount,
    exceptionRate: `${exceptionRate}%`,
    highPriorityCount,
    mediumPriorityCount,
    lowPriorityCount,
    totalFinancialExposure: Math.round(totalExposure),
    unresolvedFinancialExposure: Math.round(unresolvedExposure),
    resolvedFinancialExposure: Math.round(resolvedExposure),
    openCases,
    inProgressCases,
    escalatedCases,
    resolvedCases,
    avgResolutionTimeHours: parseFloat(avgResolutionTime),
    byType: byTypeArray,
    byBank: byBankArray,
    monthlyTrend: trendArray,
    statusDistribution: statusDist
  };
}

// REST Endpoints

// Data Quality Report Endpoint
app.get('/api/quality-report', (req, res) => {
  res.json({
    qualityReport: globalQualityReport,
    orphanSummary: globalOrphanReport?.orphanSummary
  });
});

// Orphans Detail Endpoint
app.get('/api/orphans', (req, res) => {
  res.json(globalOrphanReport || { totalOrphans: 0, orphanGatewayRecords: [], orphanSettlementRecords: [] });
});

// Executive KPIs Endpoint
app.get('/api/kpis', (req, res) => {
  res.json(computeExecutiveKpis());
});

// Operational Cases List Endpoint
app.get('/api/cases', (req, res) => {
  let {
    page = 1,
    pageSize = 25,
    search = '',
    exception_type = '',
    priority = '',
    status = '',
    bank = '',
    sortBy = 'financial_exposure',
    sortOrder = 'desc'
  } = req.query;

  page = parseInt(page);
  pageSize = parseInt(pageSize);

  let filtered = globalCasesList;

  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter(c =>
      c.case_id.toLowerCase().includes(q) ||
      c.transaction_id.toLowerCase().includes(q) ||
      (c.customer_id && c.customer_id.toLowerCase().includes(q)) ||
      (c.merchant && c.merchant.toLowerCase().includes(q))
    );
  }

  if (exception_type) {
    const types = exception_type.split(',').map(t => t.trim());
    filtered = filtered.filter(c => types.includes(c.exception_type));
  }

  if (priority) {
    const prios = priority.split(',').map(p => p.trim());
    filtered = filtered.filter(c => prios.includes(c.priority));
  }

  if (status) {
    const statuses = status.split(',').map(s => s.trim());
    filtered = filtered.filter(c => statuses.includes(c.case_status));
  }

  if (bank) {
    const banks = bank.split(',').map(b => b.trim());
    filtered = filtered.filter(c => banks.includes(c.bank));
  }

  filtered = [...filtered].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];

    if (sortBy === 'priority') {
      const order = { HIGH: 3, MEDIUM: 2, LOW: 1 };
      valA = order[a.priority] || 0;
      valB = order[b.priority] || 0;
    }

    if (typeof valA === 'string') {
      return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortOrder === 'asc' ? (valA - valB) : (valB - valA);
  });

  const total = filtered.length;
  const filteredExposure = filtered.reduce((acc, c) => acc + c.financial_exposure, 0);

  const start = (page - 1) * pageSize;
  const paginated = filtered.slice(start, start + pageSize);

  res.json({
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    filteredExposure: Math.round(filteredExposure),
    cases: paginated
  });
});

// Single Case Detail & 3-System Comparison Endpoint
app.get('/api/cases/:id', (req, res) => {
  const caseId = req.params.id;
  const c = globalCasesMap.get(caseId);

  if (!c) {
    return res.status(404).json({ error: 'Case not found' });
  }

  const txId = c.transaction_id;
  const canonicalTx = globalCanonicalMap.get(txId);
  const caseLogs = globalAuditLogs.get(caseId) || [];

  let discrepancy = [];
  if (c.exception_type === 'MISSING_GATEWAY') {
    discrepancy.push({
      field: 'Gateway Record',
      bankValue: `₹${canonicalTx?.amount?.toLocaleString('en-IN') || 0} (${canonicalTx?.bank_status || 'SUCCESS'})`,
      gwValue: 'MISSING IN GATEWAY SYSTEM',
      stlValue: canonicalTx?.settlement_amount ? `₹${canonicalTx.settlement_amount.toLocaleString('en-IN')}` : 'N/A',
      explanation: 'Transaction was authorized in the Bank system but has no record in gateway_transactions.csv.'
    });
  } else if (c.exception_type === 'MISSING_SETTLEMENT') {
    discrepancy.push({
      field: 'Settlement Record',
      bankValue: `₹${canonicalTx?.amount?.toLocaleString('en-IN') || 0} (${canonicalTx?.bank_status || 'SUCCESS'})`,
      gwValue: canonicalTx?.gateway_amount ? `₹${canonicalTx.gateway_amount.toLocaleString('en-IN')} (${canonicalTx.gateway_status})` : 'N/A',
      stlValue: 'MISSING IN SETTLEMENT SYSTEM',
      explanation: 'Transaction succeeded in Bank and Gateway systems but settlement files lack a corresponding record.'
    });
  } else if (c.exception_type === 'AMOUNT_MISMATCH') {
    const bAmt = canonicalTx?.amount;
    const gwAmt = canonicalTx?.gateway_amount;
    const stlAmt = canonicalTx?.settlement_amount;

    if (stlAmt !== null && bAmt !== stlAmt) {
      discrepancy.push({
        field: 'Amount (Bank vs Settlement)',
        bankValue: `₹${bAmt?.toLocaleString('en-IN')}`,
        gwValue: gwAmt ? `₹${gwAmt.toLocaleString('en-IN')}` : 'N/A',
        stlValue: `₹${stlAmt.toLocaleString('en-IN')}`,
        explanation: `Amount discrepancy detected between Bank (₹${bAmt}) and Settlement (₹${stlAmt}). Net Variance: ₹${Math.abs(bAmt - stlAmt).toLocaleString('en-IN')}.`
      });
    }
  } else if (c.exception_type === 'STATUS_MISMATCH') {
    discrepancy.push({
      field: 'Transaction Status',
      bankValue: canonicalTx?.bank_status || 'SUCCESS',
      gwValue: canonicalTx?.gateway_status || 'FAILED',
      stlValue: canonicalTx?.settlement_status || 'SETTLED',
      explanation: `Bank system records status as '${canonicalTx?.bank_status}' while Gateway reports status as '${canonicalTx?.gateway_status}'.`
    });
  } else if (c.exception_type === 'DUPLICATE_GATEWAY') {
    const count = canonicalTx?.gateway_records?.length || 2;
    discrepancy.push({
      field: 'Gateway Transaction Multiplicity',
      bankValue: 'Single Transaction Record',
      gwValue: `${count} Duplicate Records Found`,
      stlValue: 'Single Settlement Record',
      explanation: `Multiple authorization attempts registered in Gateway for transaction ID ${txId}.`
    });
  } else if (c.exception_type === 'SETTLEMENT_DELAY') {
    const bTime = canonicalTx?.timestamp ? new Date(canonicalTx.timestamp) : null;
    const stlTime = canonicalTx?.settlement_timestamp ? new Date(canonicalTx.settlement_timestamp) : null;
    const diffHours = (bTime && stlTime) ? ((stlTime - bTime) / (1000 * 3600)).toFixed(1) : 'N/A';

    discrepancy.push({
      field: 'Settlement Latency Window',
      bankValue: canonicalTx?.timestamp || 'N/A',
      gwValue: canonicalTx?.gateway_timestamp || 'N/A',
      stlValue: canonicalTx?.settlement_timestamp || 'N/A',
      explanation: `Settlement took ${diffHours} hours post-transaction timestamp, exceeding expected SLA window.`
    });
  }

  res.json({
    case: c,
    bankSystem: canonicalTx ? {
      transaction_id: canonicalTx.transaction_id,
      amount: canonicalTx.amount,
      status: canonicalTx.bank_status,
      bank: canonicalTx.bank,
      merchant: canonicalTx.merchant,
      customer_id: canonicalTx.customer_id,
      account_id: canonicalTx.account_id,
      timestamp: canonicalTx.timestamp,
      transaction_type: canonicalTx.transaction_type,
      device: canonicalTx.device,
      network: canonicalTx.network,
      city: canonicalTx.city
    } : null,
    gatewaySystem: canonicalTx ? canonicalTx.gateway_records : [],
    settlementSystem: canonicalTx ? {
      settlement_id: canonicalTx.settlement_id || `STL_${txId}`,
      amount: canonicalTx.settlement_amount,
      settlement_status: canonicalTx.settlement_status,
      settlement_timestamp: canonicalTx.settlement_timestamp,
      bank: canonicalTx.bank,
      merchant: canonicalTx.merchant
    } : null,
    discrepancy,
    auditLogs: caseLogs
  });
});

// Update Operational Case Endpoint
app.patch('/api/cases/:id', (req, res) => {
  const caseId = req.params.id;
  const c = globalCasesMap.get(caseId);

  if (!c) {
    return res.status(404).json({ error: 'Case not found' });
  }

  const { case_status, assigned_team, priority, resolution_notes, author = 'Reconciliation Analyst' } = req.body;

  const oldStatus = c.case_status;
  const oldTeam = c.assigned_team;
  const oldPriority = c.priority;

  if (case_status) c.case_status = case_status;
  if (assigned_team) c.assigned_team = assigned_team;
  if (priority) c.priority = priority;
  if (resolution_notes !== undefined) c.resolution_notes = resolution_notes;
  c.updated_at = new Date().toISOString();

  const logs = globalAuditLogs.get(caseId) || [];
  const changes = [];
  if (case_status && case_status !== oldStatus) changes.push(`Status: ${oldStatus} -> ${case_status}`);
  if (assigned_team && assigned_team !== oldTeam) changes.push(`Team: ${oldTeam} -> ${assigned_team}`);
  if (priority && priority !== oldPriority) changes.push(`Priority: ${oldPriority} -> ${priority}`);
  if (resolution_notes) changes.push(`Added Note: "${resolution_notes}"`);

  logs.unshift({
    timestamp: new Date().toISOString(),
    action: 'CASE_UPDATED',
    author,
    details: changes.join(' | ') || 'Updated case details'
  });
  globalAuditLogs.set(caseId, logs);

  res.json({ success: true, case: c, auditLogs: logs });
});

// Ground Truth Validation Endpoint
app.get('/api/validation', async (req, res) => {
  try {
    const evaluation = await evaluateGroundTruth(globalReconResults);
    res.json(evaluation);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dynamic Re-run Reconciliation Pipeline Endpoint
app.post('/api/recon/rerun', async (req, res) => {
  try {
    const { settlement_delay_threshold_hours = 2.0 } = req.body;
    await runFullPipeline({ settlement_delay_threshold_hours: parseFloat(settlement_delay_threshold_hours) });
    const evaluation = await evaluateGroundTruth(globalReconResults);
    res.json({
      success: true,
      summary: {
        totalProcessed: globalCanonicalMap.size,
        exceptionCount: globalCasesList.length,
        matchedCount: globalCanonicalMap.size - globalCasesList.length
      },
      evaluation
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Initialize server and run full deterministic pipeline on startup
runFullPipeline().then(() => {
  app.listen(PORT, () => {
    console.log(`=== Phase 2 Data Pipeline & API Server running on http://localhost:${PORT} ===`);
  });
}).catch(err => {
  console.error('Pipeline initialization failed:', err);
});
