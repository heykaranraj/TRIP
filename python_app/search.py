import pandas as pd

def search_transactions(query, canonical_map, cases_map, audit_logs_map, recon_results):
    if not query:
        return {"found": False, "message": "Query parameter is required"}

    q = str(query).strip().lower()
    results = []

    # 1. Exact or partial match on transaction_id
    for tx_id, tx in canonical_map.items():
        if q in tx_id.lower() or q in str(tx.get('customer_id', '')).lower() or q in str(tx.get('merchant', '')).lower():
            # Find associated case if any
            assoc_case = None
            for c_id, c in cases_map.items():
                if c['transaction_id'] == tx_id:
                    assoc_case = c
                    break

            # Find matching recon result row
            recon_row = None
            for r in recon_results:
                if r['transaction_id'] == tx_id:
                    recon_row = r
                    break

            logs = audit_logs_map.get(assoc_case['case_id'], []) if assoc_case else []

            record = {
                "transaction_id": tx_id,
                "reconciliation_status": recon_row.get('reconciliation_status', 'MATCHED') if recon_row else 'MATCHED',
                "exception_type": recon_row.get('exception_type', 'NONE') if recon_row else 'NONE',
                "financial_exposure": recon_row.get('financial_exposure', 0.0) if recon_row else 0.0,
                "bankSystem": {
                    "transaction_id": tx_id,
                    "amount": tx.get('amount'),
                    "status": tx.get('bank_status'),
                    "timestamp": tx.get('timestamp'),
                    "bank": tx.get('bank'),
                    "merchant": tx.get('merchant'),
                    "customer_id": tx.get('customer_id'),
                    "account_id": tx.get('account_id'),
                    "device": tx.get('device'),
                    "network": tx.get('network'),
                    "city": tx.get('city')
                },
                "gatewaySystem": tx.get('gateway_records', []),
                "settlementSystem": {
                    "settlement_id": tx.get('settlement_id', f"STL_{tx_id}"),
                    "amount": tx.get('settlement_amount'),
                    "status": tx.get('settlement_status'),
                    "timestamp": tx.get('settlement_timestamp')
                } if tx.get('settlement_amount') is not None else None,
                "case": assoc_case,
                "auditLogs": logs
            }
            results.append(record)

            if len(results) >= 20: # Cap at top 20 matches
                break

    return {
        "found": len(results) > 0,
        "count": len(results),
        "query": query,
        "results": results
    }
