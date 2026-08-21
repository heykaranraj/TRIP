import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../..');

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

// Sanitize & normalize string/number/timestamp fields
function sanitizeRow(row) {
  const cleaned = {};
  for (const key of Object.keys(row)) {
    const cleanKey = key.trim();
    let val = row[key];
    if (typeof val === 'string') {
      val = val.trim();
    }
    cleaned[cleanKey] = val;
  }
  return cleaned;
}

export async function ingestOperationalData() {
  const bankPath = path.join(DATA_DIR, 'bank_transactions.csv');
  const gwPath = path.join(DATA_DIR, 'gateway_transactions.csv');
  const stlPath = path.join(DATA_DIR, 'settlement_transactions.csv');

  if (!fs.existsSync(bankPath) || !fs.existsSync(gwPath) || !fs.existsSync(stlPath)) {
    throw new Error('Data Ingestion Error: Required CSV operational files are missing from workspace.');
  }

  const [rawBank, rawGw, rawStl] = await Promise.all([
    readCsv(bankPath),
    readCsv(gwPath),
    readCsv(stlPath)
  ]);

  // Schema Validation
  const reqBankCols = ['transaction_id', 'timestamp', 'amount', 'bank', 'merchant', 'status'];
  const reqGwCols = ['transaction_id', 'gateway_id', 'timestamp', 'amount', 'gateway_status'];
  const reqStlCols = ['transaction_id', 'settlement_id', 'amount', 'settlement_status', 'settlement_timestamp'];

  const validateSchema = (data, name, reqCols) => {
    if (data.length === 0) throw new Error(`Data Ingestion Error: File ${name} is empty.`);
    const sample = sanitizeRow(data[0]);
    for (const col of reqCols) {
      if (!(col in sample)) {
        throw new Error(`Data Ingestion Schema Error: Column '${col}' is missing in ${name}.`);
      }
    }
  };

  validateSchema(rawBank, 'bank_transactions.csv', reqBankCols);
  validateSchema(rawGw, 'gateway_transactions.csv', reqGwCols);
  validateSchema(rawStl, 'settlement_transactions.csv', reqStlCols);

  // Stats Counters
  const qualityReport = {
    recordsPerSource: {
      bank: rawBank.length,
      gateway: rawGw.length,
      settlement: rawStl.length
    },
    uniqueTransactionIds: {
      bank: new Set(),
      gateway: new Set(),
      settlement: new Set()
    },
    missingValues: 0,
    invalidAmounts: 0,
    invalidTimestamps: 0,
    duplicateIds: {
      bank: 0,
      gateway: 0,
      settlement: 0
    },
    dateRanges: {
      bank: { min: null, max: null },
      gateway: { min: null, max: null },
      settlement: { min: null, max: null }
    }
  };

  // Clean Bank Data
  const bankClean = [];
  const bankSeen = new Set();
  rawBank.forEach(r => {
    const row = sanitizeRow(r);
    const txId = row.transaction_id;
    if (!txId) qualityReport.missingValues++;
    if (bankSeen.has(txId)) qualityReport.duplicateIds.bank++;
    bankSeen.add(txId);
    qualityReport.uniqueTransactionIds.bank.add(txId);

    const amt = parseFloat(row.amount);
    if (isNaN(amt) || amt <= 0) qualityReport.invalidAmounts++;

    const dt = new Date(row.timestamp);
    if (isNaN(dt.getTime())) qualityReport.invalidTimestamps++;
    else {
      const ts = dt.toISOString();
      if (!qualityReport.dateRanges.bank.min || ts < qualityReport.dateRanges.bank.min) qualityReport.dateRanges.bank.min = ts;
      if (!qualityReport.dateRanges.bank.max || ts > qualityReport.dateRanges.bank.max) qualityReport.dateRanges.bank.max = ts;
    }

    bankClean.push({
      ...row,
      amount: amt,
      status: row.status ? row.status.toUpperCase() : 'SUCCESS'
    });
  });

  // Clean Gateway Data
  const gwClean = [];
  const gwSeen = new Set();
  rawGw.forEach(r => {
    const row = sanitizeRow(r);
    const txId = row.transaction_id;
    if (!txId) qualityReport.missingValues++;
    if (gwSeen.has(txId)) qualityReport.duplicateIds.gateway++;
    gwSeen.add(txId);
    qualityReport.uniqueTransactionIds.gateway.add(txId);

    const amt = parseFloat(row.amount);
    if (isNaN(amt) || amt <= 0) qualityReport.invalidAmounts++;

    const dt = new Date(row.timestamp);
    if (isNaN(dt.getTime())) qualityReport.invalidTimestamps++;
    else {
      const ts = dt.toISOString();
      if (!qualityReport.dateRanges.gateway.min || ts < qualityReport.dateRanges.gateway.min) qualityReport.dateRanges.gateway.min = ts;
      if (!qualityReport.dateRanges.gateway.max || ts > qualityReport.dateRanges.gateway.max) qualityReport.dateRanges.gateway.max = ts;
    }

    gwClean.push({
      ...row,
      amount: amt,
      gateway_status: row.gateway_status ? row.gateway_status.toUpperCase() : 'SUCCESS'
    });
  });

  // Clean Settlement Data
  const stlClean = [];
  const stlSeen = new Set();
  rawStl.forEach(r => {
    const row = sanitizeRow(r);
    const txId = row.transaction_id;
    if (!txId) qualityReport.missingValues++;
    if (stlSeen.has(txId)) qualityReport.duplicateIds.settlement++;
    stlSeen.add(txId);
    qualityReport.uniqueTransactionIds.settlement.add(txId);

    const amt = parseFloat(row.amount);
    if (isNaN(amt) || amt <= 0) qualityReport.invalidAmounts++;

    const dt = new Date(row.settlement_timestamp);
    if (isNaN(dt.getTime())) qualityReport.invalidTimestamps++;
    else {
      const ts = dt.toISOString();
      if (!qualityReport.dateRanges.settlement.min || ts < qualityReport.dateRanges.settlement.min) qualityReport.dateRanges.settlement.min = ts;
      if (!qualityReport.dateRanges.settlement.max || ts > qualityReport.dateRanges.settlement.max) qualityReport.dateRanges.settlement.max = ts;
    }

    stlClean.push({
      ...row,
      amount: amt,
      settlement_status: row.settlement_status ? row.settlement_status.toUpperCase() : 'SETTLED'
    });
  });

  // Detect Orphan Records (present in Gateway or Settlement but NOT in Bank)
  const orphanGateway = gwClean.filter(g => !qualityReport.uniqueTransactionIds.bank.has(g.transaction_id));
  const orphanSettlement = stlClean.filter(s => !qualityReport.uniqueTransactionIds.bank.has(s.transaction_id));

  const orphanReport = {
    totalOrphans: orphanGateway.length + orphanSettlement.length,
    orphanGatewayRecords: orphanGateway,
    orphanSettlementRecords: orphanSettlement
  };

  // Convert Set sizes for final JSON summary
  const summaryReport = {
    recordsPerSource: qualityReport.recordsPerSource,
    uniqueTransactionIds: {
      bank: qualityReport.uniqueTransactionIds.bank.size,
      gateway: qualityReport.uniqueTransactionIds.gateway.size,
      settlement: qualityReport.uniqueTransactionIds.settlement.size
    },
    missingValues: qualityReport.missingValues,
    invalidAmounts: qualityReport.invalidAmounts,
    invalidTimestamps: qualityReport.invalidTimestamps,
    duplicateIds: qualityReport.duplicateIds,
    dateRanges: qualityReport.dateRanges,
    orphanSummary: {
      orphanGatewayCount: orphanGateway.length,
      orphanSettlementCount: orphanSettlement.length,
      totalOrphans: orphanGateway.length + orphanSettlement.length
    }
  };

  return {
    bankClean,
    gwClean,
    stlClean,
    qualityReport: summaryReport,
    orphanReport
  };
}
