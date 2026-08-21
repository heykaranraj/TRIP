import os
import pandas as pd

DATA_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def export_reconciliation_results(reconciliation_results):
    output_path = os.path.join(DATA_DIR, 'reconciliation_results.csv')
    
    df = pd.DataFrame(reconciliation_results)
    
    cols = [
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
    ]
    
    # Filter to required columns
    df_export = df[cols]
    df_export.to_csv(output_path, index=False)
    
    print(f"Exported reconciliation_results.csv ({len(df_export)} rows) to {output_path}")
    return output_path
