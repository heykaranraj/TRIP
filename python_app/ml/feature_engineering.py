import os
import pandas as pd
import numpy as np

def build_time_aware_features(recon_results):
    df = pd.DataFrame(recon_results)
    
    # Ensure datetime format
    df['timestamp_dt'] = pd.to_datetime(df['bank_timestamp'])
    df['month'] = df['timestamp_dt'].dt.month
    df['hour'] = df['timestamp_dt'].dt.hour
    df['day_of_week'] = df['timestamp_dt'].dt.dayofweek

    # Sort by timestamp for time-aware rolling features
    df = df.sort_values('timestamp_dt').reset_index(drop=True)

    # Targets
    df['is_exception'] = (df['exception_type'] != 'NONE').astype(int)
    df['high_operational_impact'] = ((df['financial_exposure'] >= 2500) | (df['exception_type'].isin(['AMOUNT_MISMATCH', 'DUPLICATE_GATEWAY']))).astype(int)

    # Compute time-aware historical rate features (lagged cumulative rates)
    # 1. Bank historical exception rate
    df['bank_cum_tx'] = df.groupby('bank').cumcount()
    df['bank_cum_exp'] = df.groupby('bank')['is_exception'].cumsum() - df['is_exception']
    df['bank_hist_exception_rate'] = (df['bank_cum_exp'] / (df['bank_cum_tx'] + 1)).fillna(0.03)

    # 2. Merchant historical exception rate
    df['merch_cum_tx'] = df.groupby('merchant').cumcount()
    df['merch_cum_exp'] = df.groupby('merchant')['is_exception'].cumsum() - df['is_exception']
    df['merchant_hist_exception_rate'] = (df['merch_cum_exp'] / (df['merch_cum_tx'] + 1)).fillna(0.03)

    # Amount features
    df['amount_log'] = np.log1p(df['bank_amount'])
    
    # Categorical One-Hot Encodings
    df_bank_ohe = pd.get_dummies(df['bank'], prefix='bank', drop_first=False)
    
    # Combine feature set
    feature_cols = [
        'bank_amount', 'amount_log', 'hour', 'day_of_week',
        'bank_hist_exception_rate', 'merchant_hist_exception_rate'
    ] + list(df_bank_ohe.columns)

    X = pd.concat([df[feature_cols[:-len(df_bank_ohe.columns)]], df_bank_ohe], axis=1)
    y_exception = df['is_exception']
    y_type = df['exception_type']
    y_priority = df['high_operational_impact']

    # Time-based split:
    # Train: Jan–Apr 2026 (month <= 4)
    # Validation: May 2026 (month == 5)
    # Test: June 2026 (month == 6)
    train_idx = df[df['month'] <= 4].index
    val_idx = df[df['month'] == 5].index
    test_idx = df[df['month'] == 6].index

    return {
        'df': df,
        'X': X,
        'y_exception': y_exception,
        'y_type': y_type,
        'y_priority': y_priority,
        'feature_cols': list(X.columns),
        'train_idx': train_idx,
        'val_idx': val_idx,
        'test_idx': test_idx
    }
