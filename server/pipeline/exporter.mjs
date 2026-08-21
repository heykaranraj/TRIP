import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../..');

export function exportReconciliationResultsCsv(reconciliationResults) {
  const outputPath = path.join(DATA_DIR, 'reconciliation_results.csv');
  console.log(`Writing reconciliation_results.csv (${reconciliationResults.length} records) to ${outputPath}...`);

  const headers = [
    'transaction_id',
    'bank_amount',
    'gateway_amount',
    'settlement_amount',
    'bank_status',
    'gateway_status',
    'settlement_status',
    'bank_timestamp',
    'gateway_timestamp',
    'settlement_timestamp',
    'reconciliation_status',
    'exception_type',
    'amount_difference',
    'financial_exposure',
    'priority_score',
    'priority'
  ];

  const csvRows = [];
  csvRows.push(headers.join(','));

  reconciliationResults.forEach(r => {
    const row = [
      r.transaction_id,
      r.bank_amount,
      r.gateway_amount !== undefined ? r.gateway_amount : '',
      r.settlement_amount !== undefined ? r.settlement_amount : '',
      r.bank_status,
      r.gateway_status,
      r.settlement_status,
      r.bank_timestamp,
      r.gateway_timestamp,
      r.settlement_timestamp,
      r.reconciliation_status,
      r.exception_type,
      r.amount_difference,
      r.financial_exposure,
      r.priority_score,
      r.priority
    ];
    csvRows.push(row.join(','));
  });

  fs.writeFileSync(outputPath, csvRows.join('\n'), 'utf8');
  console.log(`Successfully exported reconciliation_results.csv! Size: ${(fs.statSync(outputPath).size / 1024 / 1024).toFixed(2)} MB`);
  return outputPath;
}
