export function calculateFinancialExposure(exceptionType, canonicalTx) {
  const bankAmt = canonicalTx.amount || 0;
  const gwAmt = canonicalTx.gateway_amount;
  const stlAmt = canonicalTx.settlement_amount;

  let exposure = 0;
  let amountDifference = 0;

  switch (exceptionType) {
    case 'MISSING_GATEWAY':
      exposure = bankAmt;
      amountDifference = bankAmt;
      break;

    case 'MISSING_SETTLEMENT':
      exposure = bankAmt;
      amountDifference = bankAmt;
      break;

    case 'AMOUNT_MISMATCH':
      if (stlAmt !== null && stlAmt !== undefined) {
        amountDifference = Math.abs(bankAmt - stlAmt);
      } else if (gwAmt !== null && gwAmt !== undefined) {
        amountDifference = Math.abs(bankAmt - gwAmt);
      } else {
        amountDifference = bankAmt;
      }
      // Financial exposure is the net variance / un-reconciled delta
      exposure = amountDifference > 0 ? amountDifference : bankAmt;
      break;

    case 'STATUS_MISMATCH':
      exposure = bankAmt;
      amountDifference = 0;
      break;

    case 'DUPLICATE_GATEWAY':
      // Avoid double counting: exposure is equal to the single transaction bank amount
      exposure = bankAmt;
      amountDifference = 0;
      break;

    case 'SETTLEMENT_DELAY':
      exposure = bankAmt;
      amountDifference = 0;
      break;

    default:
      exposure = 0;
      amountDifference = 0;
      break;
  }

  return {
    financial_exposure: parseFloat(exposure.toFixed(2)),
    amount_difference: parseFloat(amountDifference.toFixed(2))
  };
}
