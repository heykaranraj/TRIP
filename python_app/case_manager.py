from datetime import datetime

def generate_operational_cases(reconciliation_results):
    team_map = {
        'MISSING_GATEWAY': 'Recon_Team_A',
        'MISSING_SETTLEMENT': 'Recon_Team_B',
        'AMOUNT_MISMATCH': 'Recon_Team_C',
        'DUPLICATE_GATEWAY': 'Recon_Team_A',
        'STATUS_MISMATCH': 'Recon_Team_D',
        'SETTLEMENT_DELAY': 'Recon_Team_D'
    }

    cases_list = []
    cases_map = {}
    audit_logs = {}

    counter = 1
    exceptions_only = [r for r in reconciliation_results if r['exception_type'] != 'NONE']

    for r in exceptions_only:
        case_id = f"CASE{counter:07d}"
        counter += 1

        assigned_team = team_map.get(r['exception_type'], 'Recon_Team_A')

        case_record = {
            'case_id': case_id,
            'transaction_id': r['transaction_id'],
            'exception_type': r['exception_type'],
            'financial_exposure': r['financial_exposure'],
            'amount_difference': r['amount_difference'],
            'priority': r['priority'],
            'priority_score': r['priority_score'],
            'priority_reason': r['priority_reason'],
            'case_status': 'OPEN',
            'assigned_team': assigned_team,
            'created_at': datetime.now().isoformat(),
            'resolution_time_hours': 0.0,
            'resolution_notes': '',
            'bank': r.get('bank', 'N/A'),
            'merchant': r.get('merchant', 'N/A'),
            'customer_id': r.get('customer_id', 'N/A'),
            'timestamp': r.get('bank_timestamp', '')
        }

        cases_list.append(case_record)
        cases_map[case_id] = case_record
        audit_logs[case_id] = [
            {
                'timestamp': datetime.now().isoformat(),
                'action': 'CASE_CREATED',
                'author': 'Python Reconciliation Engine',
                'details': f"Case created for {r['exception_type']} with exposure ₹{r['financial_exposure']:,.2f}"
            }
        ]

    return cases_list, cases_map, audit_logs
