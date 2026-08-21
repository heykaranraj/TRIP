export function buildCanonicalModel(bankClean, gwClean, stlClean) {
  // Index Gateway by transaction_id (multi-map)
  const gwMap = new Map();
  gwClean.forEach(g => {
    if (!gwMap.has(g.transaction_id)) {
      gwMap.set(g.transaction_id, []);
    }
    gwMap.get(g.transaction_id).push(g);
  });

  // Index Settlement by transaction_id
  const stlMap = new Map();
  stlClean.forEach(s => {
    stlMap.set(s.transaction_id, s);
  });

  // Build Normalized Canonical Map
  const canonicalMap = new Map();

  bankClean.forEach(b => {
    const txId = b.transaction_id;
    const gwRows = gwMap.get(txId) || [];
    const stlRow = stlMap.get(txId) || null;

    const firstGw = gwRows.length > 0 ? gwRows[0] : null;

    const canonicalTx = {
      transaction_id: txId,
      timestamp: b.timestamp,
      amount: b.amount,
      bank: b.bank,
      merchant: b.merchant,
      customer_id: b.customer_id || 'N/A',
      account_id: b.account_id || 'N/A',
      transaction_type: b.transaction_type || 'P2M',
      device: b.device || 'N/A',
      network: b.network || 'N/A',
      city: b.city || 'N/A',
      bank_status: b.status || 'SUCCESS',
      
      gateway_amount: firstGw ? firstGw.amount : null,
      gateway_status: firstGw ? firstGw.gateway_status : null,
      gateway_timestamp: firstGw ? (firstGw.processed_timestamp || firstGw.timestamp) : null,
      gateway_records: gwRows,
      
      settlement_amount: stlRow ? stlRow.amount : null,
      settlement_status: stlRow ? stlRow.settlement_status : null,
      settlement_timestamp: stlRow ? stlRow.settlement_timestamp : null,
      settlement_id: stlRow ? stlRow.settlement_id : null
    };

    canonicalMap.set(txId, canonicalTx);
  });

  return canonicalMap;
}
