from datetime import datetime

def build_canonical_model(df_bank, df_gw, df_stl):
    gw_grouped = df_gw.groupby('transaction_id')
    stl_map = df_stl.set_index('transaction_id').to_dict('index')

    canonical_map = {}

    for _, row in df_bank.iterrows():
        tx_id = row['transaction_id']
        
        gw_rows = []
        if tx_id in gw_grouped.groups:
            gw_rows = gw_grouped.get_group(tx_id).to_dict('records')
            
        first_gw = gw_rows[0] if len(gw_rows) > 0 else None
        stl_row = stl_map.get(tx_id, None)

        b_ts = str(row['timestamp'])
        s_ts = str(stl_row['settlement_timestamp']) if stl_row else None
        gw_ts = str(first_gw.get('processed_timestamp', first_gw.get('timestamp', ''))) if first_gw else None

        # Precalculate settlement delay in hours if timestamps exist
        delay_hrs = 0.0
        if b_ts and s_ts:
            try:
                # Format: '2026-01-17 03:42:22'
                b_dt = datetime.fromisoformat(b_ts) if 'T' in b_ts else datetime.strptime(b_ts, "%Y-%m-%d %H:%M:%S")
                s_dt = datetime.fromisoformat(s_ts) if 'T' in s_ts else datetime.strptime(s_ts, "%Y-%m-%d %H:%M:%S")
                delay_hrs = (s_dt - b_dt).total_seconds() / 3600.0
            except Exception:
                delay_hrs = 0.0

        canonical_tx = {
            'transaction_id': tx_id,
            'timestamp': b_ts,
            'amount': float(row['amount']),
            'bank': str(row.get('bank', 'N/A')),
            'merchant': str(row.get('merchant', 'N/A')),
            'customer_id': str(row.get('customer_id', 'N/A')),
            'account_id': str(row.get('account_id', 'N/A')),
            'transaction_type': str(row.get('transaction_type', 'P2M')),
            'device': str(row.get('device', 'N/A')),
            'network': str(row.get('network', 'N/A')),
            'city': str(row.get('city', 'N/A')),
            'bank_status': str(row.get('status', 'SUCCESS')),

            'gateway_amount': float(first_gw['amount']) if first_gw else None,
            'gateway_status': str(first_gw['gateway_status']) if first_gw else None,
            'gateway_timestamp': gw_ts,
            'gateway_records': gw_rows,

            'settlement_amount': float(stl_row['amount']) if stl_row else None,
            'settlement_status': str(stl_row['settlement_status']) if stl_row else None,
            'settlement_timestamp': s_ts,
            'settlement_id': str(stl_row.get('settlement_id', '')) if stl_row else None,
            'settlement_delay_hours': delay_hrs
        }

        canonical_map[tx_id] = canonical_tx

    return canonical_map
