import { calculateFinancialExposure } from './exposureCalculator.mjs';
import { calculatePriorityScore } from './priorityScorer.mjs';

export function runDeterministicReconciliation(canonicalMap, options = {}) {
  const delayThresholdHours = options.settlement_delay_threshold_hours || 2.0;

  const reconciliationResults = [];
  const summary = {
    totalProcessed: canonicalMap.size,
    matchedCount: 0,
    exceptionCount: 0,
    byType: {
      MISSING_GATEWAY: 0,
      MISSING_SETTLEMENT: 0,
      DUPLICATE_GATEWAY: 0,
      AMOUNT_MISMATCH: 0,
      STATUS_MISMATCH: 0,
      SETTLEMENT_DELAY: 0
    }
  };

  for (const [txId, tx] of canonicalMap.entries()) {
    let exceptionType = 'NONE';
    let reconciliationStatus = 'MATCHED';

    const bAmt = tx.amount;
    const bStat = tx.bank_status;
    const bTime = new Date(tx.timestamp).getTime();

    const gwRows = tx.gateway_records || [];
    const stlAmt = tx.settlement_amount;
    const stlStat = tx.settlement_status;
    const stlTime = tx.settlement_timestamp ? new Date(tx.settlement_timestamp).getTime() : null;

    // Rule 1: Missing Gateway
    if (!gwRows || gwRows.length === 0) {
      exceptionType = 'MISSING_GATEWAY';
      reconciliationStatus = 'UNMATCHED';
    } 
    // Rule 2: Missing Settlement
    else if (stlAmt === null || stlAmt === undefined) {
      exceptionType = 'MISSING_SETTLEMENT';
      reconciliationStatus = 'UNMATCHED';
    } 
    // Rule 3: Duplicate Gateway
    else if (gwRows.length > 1) {
      exceptionType = 'DUPLICATE_GATEWAY';
      reconciliationStatus = 'UNMATCHED';
    } 
    // Rule 4: Amount Mismatch
    else if (Math.abs(bAmt - gwRows[0].amount) > 0.01 || Math.abs(bAmt - stlAmt) > 0.01) {
      exceptionType = 'AMOUNT_MISMATCH';
      reconciliationStatus = 'UNMATCHED';
    } 
    // Rule 5: Status Mismatch
    else if (bStat !== gwRows[0].gateway_status) {
      exceptionType = 'STATUS_MISMATCH';
      reconciliationStatus = 'UNMATCHED';
    } 
    // Rule 6: Settlement Delay
    else if (stlTime && bTime) {
      const delayHrs = (stlTime - bTime) / (1000 * 3600);
      if (delayHrs > delayThresholdHours) {
        exceptionType = 'SETTLEMENT_DELAY';
        reconciliationStatus = 'DELAYED';
      }
    }

    if (reconciliationStatus === 'MATCHED') {
      summary.matchedCount++;
    } else {
      summary.exceptionCount++;
      summary.byType[exceptionType] = (summary.byType[exceptionType] || 0) + 1;
    }

    // Exposure & Priority Scoring
    const { financial_exposure, amount_difference } = calculateFinancialExposure(exceptionType, tx);
    const { priority_score, priority, priority_reason } = calculatePriorityScore(financial_exposure, exceptionType);

    const resultRecord = {
      transaction_id: txId,
      bank_amount: bAmt,
      gateway_amount: gwRows.length > 0 ? gwRows[0].amount : '',
      settlement_amount: stlAmt !== null ? stlAmt : '',
      bank_status: bStat,
      gateway_status: gwRows.length > 0 ? gwRows[0].gateway_status : '',
      settlement_status: stlStat || '',
      bank_timestamp: tx.timestamp,
      gateway_timestamp: tx.gateway_timestamp || '',
      settlement_timestamp: tx.settlement_timestamp || '',
      reconciliation_status: reconciliationStatus,
      exception_type: exceptionType,
      amount_difference,
      financial_exposure,
      priority_score,
      priority,
      priority_reason,
      bank: tx.bank,
      merchant: tx.merchant,
      customer_id: tx.customer_id
    };

    reconciliationResults.push(resultRecord);
  }

  return {
    summary,
    reconciliationResults
  };
}
