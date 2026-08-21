import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '..');

export let bankMap = new Map();
export let gwMap = new Map(); // tx_id -> array of gateway rows
export let stlMap = new Map();
export let groundTruthMap = new Map();
export let casesMap = new Map();
export let casesList = [];
export let auditLogs = new Map(); // case_id -> array of log events

function readCsv(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
}

export function computePriority(exposure, exceptionType, caseAgeHours = 0) {
  const fe = parseFloat(exposure) || 0;
  
  if (fe >= 2500 || (fe >= 1500 && (exceptionType === 'AMOUNT_MISMATCH' || exceptionType === 'DUPLICATE_GATEWAY')) || caseAgeHours > 24) {
    return {
      level: 'HIGH',
      reason: `High Exposure (₹${fe.toLocaleString('en-IN')}) >= ₹2,500 or high-weight exception type (${exceptionType})`
    };
  } else if (fe >= 1000 || exceptionType === 'STATUS_MISMATCH' || exceptionType === 'MISSING_SETTLEMENT' || caseAgeHours > 12) {
    return {
      level: 'MEDIUM',
      reason: `Moderate Exposure (₹${fe.toLocaleString('en-IN')}) or medium-weight exception type (${exceptionType})`
    };
  } else {
    return {
      level: 'LOW',
      reason: `Exposure (₹${fe.toLocaleString('en-IN')}) < ₹1,000`
    };
  }
}

export async function loadData() {
  console.log('Loading CSV datasets...');
  const t0 = Date.now();

  const [bankData, gwData, stlData, gtData, casesData] = await Promise.all([
    readCsv(path.join(DATA_DIR, 'bank_transactions.csv')),
    readCsv(path.join(DATA_DIR, 'gateway_transactions.csv')),
    readCsv(path.join(DATA_DIR, 'settlement_transactions.csv')),
    readCsv(path.join(DATA_DIR, 'reconciliation_ground_truth.csv')),
    readCsv(path.join(DATA_DIR, 'reconciliation_cases.csv'))
  ]);

  // Index Bank transactions
  bankData.forEach(row => {
    row.amount = parseFloat(row.amount);
    bankMap.set(row.transaction_id, row);
  });

  // Index Gateway transactions (multi-map for duplicate handling)
  gwData.forEach(row => {
    row.amount = parseFloat(row.amount);
    if (!gwMap.has(row.transaction_id)) {
      gwMap.set(row.transaction_id, []);
    }
    gwMap.get(row.transaction_id).push(row);
  });

  // Index Settlement transactions
  stlData.forEach(row => {
    row.amount = parseFloat(row.amount);
    stlMap.set(row.transaction_id, row);
  });

  // Index Ground Truth
  gtData.forEach(row => {
    row.financial_exposure = parseFloat(row.financial_exposure);
    groundTruthMap.set(row.transaction_id, row);
  });

  // Index Cases
  casesList = casesData.map(row => {
    const fe = parseFloat(row.financial_exposure);
    const age = parseFloat(row.resolution_time_hours) || 5;
    const prio = computePriority(fe, row.exception_type, age);
    
    const bankTx = bankMap.get(row.transaction_id) || {};
    
    const enriched = {
      case_id: row.case_id,
      transaction_id: row.transaction_id,
      exception_type: row.exception_type,
      financial_exposure: fe,
      assigned_team: row.assigned_team,
      case_status: row.case_status,
      resolution_time_hours: age,
      false_positive: parseInt(row.false_positive) || 0,
      priority: prio.level,
      priority_reason: prio.reason,
      calculated_priority: prio.level,
      original_priority: row.priority,
      bank: bankTx.bank || 'Unknown',
      merchant: bankTx.merchant || 'Unknown',
      customer_id: bankTx.customer_id || 'N/A',
      transaction_type: bankTx.transaction_type || 'P2M',
      timestamp: bankTx.timestamp || '',
      resolution_notes: row.case_status === 'RESOLVED' ? 'Resolved per standard reconciliation protocol.' : '',
      updated_at: new Date().toISOString()
    };
    
    casesMap.set(row.case_id, enriched);
    
    // Initial Audit Log
    auditLogs.set(row.case_id, [
      {
        timestamp: new Date().toISOString(),
        action: 'CASE_CREATED',
        author: 'System Auto-Ingest',
        details: `Case created for ${row.exception_type} with exposure ₹${fe.toLocaleString('en-IN')}`
      }
    ]);
    
    return enriched;
  });

  console.log(`Loaded ${bankMap.size} bank txs, ${gwData.length} gw txs, ${stlMap.size} stl txs, ${casesList.length} cases in ${Date.now() - t0}ms`);
}
