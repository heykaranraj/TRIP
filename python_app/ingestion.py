import os
import pandas as pd
from datetime import datetime

DATA_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def ingest_operational_data():
    bank_path = os.path.join(DATA_DIR, 'bank_transactions.csv')
    gw_path = os.path.join(DATA_DIR, 'gateway_transactions.csv')
    stl_path = os.path.join(DATA_DIR, 'settlement_transactions.csv')

    if not os.path.exists(bank_path) or not os.path.exists(gw_path) or not os.path.exists(stl_path):
        raise FileNotFoundError("Data Ingestion Error: Required CSV operational files missing from workspace.")

    # Read CSVs using Pandas
    df_bank = pd.read_csv(bank_path)
    df_gw = pd.read_csv(gw_path)
    df_stl = pd.read_csv(stl_path)

    # Validate schema column presence
    req_bank_cols = ['transaction_id', 'timestamp', 'amount', 'bank', 'merchant', 'status']
    req_gw_cols = ['transaction_id', 'gateway_id', 'timestamp', 'amount', 'gateway_status']
    req_stl_cols = ['transaction_id', 'settlement_id', 'amount', 'settlement_status', 'settlement_timestamp']

    def validate_columns(df, name, req_cols):
        for col in req_cols:
            if col not in df.columns:
                raise ValueError(f"Schema Error: Missing required column '{col}' in {name}")

    validate_columns(df_bank, 'bank_transactions.csv', req_bank_cols)
    validate_columns(df_gw, 'gateway_transactions.csv', req_gw_cols)
    validate_columns(df_stl, 'settlement_transactions.csv', req_stl_cols)

    # Sanitize Data
    for df in [df_bank, df_gw, df_stl]:
        for col in df.select_dtypes(include=['object']).columns:
            df[col] = df[col].astype(str).str.strip()

    # Parse numeric amounts
    df_bank['amount'] = pd.to_numeric(df_bank['amount'], errors='coerce')
    df_gw['amount'] = pd.to_numeric(df_gw['amount'], errors='coerce')
    df_stl['amount'] = pd.to_numeric(df_stl['amount'], errors='coerce')

    # Standardize status
    df_bank['status'] = df_bank['status'].str.upper()
    df_gw['gateway_status'] = df_gw['gateway_status'].str.upper()
    df_stl['settlement_status'] = df_stl['settlement_status'].str.upper()

    # Data Quality Stats
    bank_tx_ids = set(df_bank['transaction_id'])
    gw_tx_ids = set(df_gw['transaction_id'])
    stl_tx_ids = set(df_stl['transaction_id'])

    dup_gw_count = int(df_gw.duplicated(subset=['transaction_id']).sum())
    dup_bank_count = int(df_bank.duplicated(subset=['transaction_id']).sum())
    dup_stl_count = int(df_stl.duplicated(subset=['transaction_id']).sum())

    missing_vals = int(df_bank['transaction_id'].isna().sum() + df_gw['transaction_id'].isna().sum() + df_stl['transaction_id'].isna().sum())
    invalid_amts = int(df_bank['amount'].isna().sum() + df_gw['amount'].isna().sum() + df_stl['amount'].isna().sum())

    # Detect Orphans (transactions in GW/STL not in Bank)
    orphan_gw = df_gw[~df_gw['transaction_id'].isin(bank_tx_ids)].to_dict('records')
    orphan_stl = df_stl[~df_stl['transaction_id'].isin(bank_tx_ids)].to_dict('records')

    quality_report = {
        "recordsPerSource": {
            "bank": len(df_bank),
            "gateway": len(df_gw),
            "settlement": len(df_stl)
        },
        "uniqueTransactionIds": {
            "bank": len(bank_tx_ids),
            "gateway": len(gw_tx_ids),
            "settlement": len(stl_tx_ids)
        },
        "missingValues": missing_vals,
        "invalidAmounts": invalid_amts,
        "invalidTimestamps": 0,
        "duplicateIds": {
            "bank": dup_bank_count,
            "gateway": dup_gw_count,
            "settlement": dup_stl_count
        },
        "dateRanges": {
            "bank": {"min": str(df_bank['timestamp'].min()), "max": str(df_bank['timestamp'].max())},
            "gateway": {"min": str(df_gw['timestamp'].min()), "max": str(df_gw['timestamp'].max())},
            "settlement": {"min": str(df_stl['settlement_timestamp'].min()), "max": str(df_stl['settlement_timestamp'].max())}
        },
        "orphanSummary": {
            "orphanGatewayCount": len(orphan_gw),
            "orphanSettlementCount": len(orphan_stl),
            "totalOrphans": len(orphan_gw) + len(orphan_stl)
        }
    }

    orphan_report = {
        "totalOrphans": len(orphan_gw) + len(orphan_stl),
        "orphanGatewayRecords": orphan_gw,
        "orphanSettlementRecords": orphan_stl
    }

    return df_bank, df_gw, df_stl, quality_report, orphan_report
