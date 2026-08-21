from .exposure import calculate_financial_exposure
from .priority import calculate_priority_score

def run_deterministic_reconciliation(canonical_map, delay_threshold_hours=2.0):
    reconciliation_results = []
    summary = {
        'totalProcessed': len(canonical_map),
        'matchedCount': 0,
        'exceptionCount': 0,
        'byType': {
            'MISSING_GATEWAY': 0,
            'MISSING_SETTLEMENT': 0,
            'DUPLICATE_GATEWAY': 0,
            'AMOUNT_MISMATCH': 0,
            'STATUS_MISMATCH': 0,
            'SETTLEMENT_DELAY': 0
        }
    }

    for tx_id, tx in canonical_map.items():
        exception_type = 'NONE'
        reconciliation_status = 'MATCHED'

        b_amt = tx['amount']
        b_stat = tx['bank_status']

        gw_rows = tx.get('gateway_records', [])
        stl_amt = tx.get('settlement_amount')
        stl_stat = tx.get('settlement_status')
        delay_hrs = tx.get('settlement_delay_hours', 0.0)

        # Rule 1: Missing Gateway
        if not gw_rows or len(gw_rows) == 0:
            exception_type = 'MISSING_GATEWAY'
            reconciliation_status = 'UNMATCHED'
        # Rule 2: Missing Settlement
        elif stl_amt is None:
            exception_type = 'MISSING_SETTLEMENT'
            reconciliation_status = 'UNMATCHED'
        # Rule 3: Duplicate Gateway
        elif len(gw_rows) > 1:
            exception_type = 'DUPLICATE_GATEWAY'
            reconciliation_status = 'UNMATCHED'
        # Rule 4: Amount Mismatch
        elif abs(b_amt - gw_rows[0]['amount']) > 0.01 or abs(b_amt - stl_amt) > 0.01:
            exception_type = 'AMOUNT_MISMATCH'
            reconciliation_status = 'UNMATCHED'
        # Rule 5: Status Mismatch
        elif b_stat != gw_rows[0]['gateway_status']:
            exception_type = 'STATUS_MISMATCH'
            reconciliation_status = 'UNMATCHED'
        # Rule 6: Settlement Delay
        elif delay_hrs > delay_threshold_hours:
            exception_type = 'SETTLEMENT_DELAY'
            reconciliation_status = 'DELAYED'

        if reconciliation_status == 'MATCHED':
            summary['matchedCount'] += 1
        else:
            summary['exceptionCount'] += 1
            summary['byType'][exception_type] = summary['byType'].get(exception_type, 0) + 1

        # Calculate Financial Exposure & Priority
        exposure, amount_diff = calculate_financial_exposure(exception_type, tx)
        prio_score, prio_level, prio_reason = calculate_priority_score(exposure, exception_type)

        first_gw = gw_rows[0] if len(gw_rows) > 0 else {}

        record = {
            'transaction_id': tx_id,
            'bank_amount': b_amt,
            'gateway_amount': first_gw.get('amount', ''),
            'settlement_amount': stl_amt if stl_amt is not None else '',
            'bank_status': b_stat,
            'gateway_status': first_gw.get('gateway_status', ''),
            'settlement_status': stl_stat if stl_stat else '',
            'bank_timestamp': tx['timestamp'],
            'gateway_timestamp': tx.get('gateway_timestamp', ''),
            'settlement_timestamp': tx.get('settlement_timestamp', ''),
            'reconciliation_status': reconciliation_status,
            'exception_type': exception_type,
            'amount_difference': amount_diff,
            'financial_exposure': exposure,
            'priority_score': prio_score,
            'priority': prio_level,
            'priority_reason': prio_reason,
            'bank': tx.get('bank', 'N/A'),
            'merchant': tx.get('merchant', 'N/A'),
            'customer_id': tx.get('customer_id', 'N/A')
        }

        reconciliation_results.append(record)

    return summary, reconciliation_results
