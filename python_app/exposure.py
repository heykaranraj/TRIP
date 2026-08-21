def calculate_financial_exposure(exception_type, canonical_tx):
    bank_amt = canonical_tx.get('amount', 0.0)
    gw_amt = canonical_tx.get('gateway_amount')
    stl_amt = canonical_tx.get('settlement_amount')

    exposure = 0.0
    amount_difference = 0.0

    if exception_type in ['MISSING_GATEWAY', 'MISSING_SETTLEMENT']:
        exposure = bank_amt
        amount_difference = bank_amt
    elif exception_type == 'AMOUNT_MISMATCH':
        if stl_amt is not None:
            amount_difference = abs(bank_amt - stl_amt)
        elif gw_amt is not None:
            amount_difference = abs(bank_amt - gw_amt)
        else:
            amount_difference = bank_amt
        exposure = amount_difference if amount_difference > 0 else bank_amt
    elif exception_type in ['STATUS_MISMATCH', 'DUPLICATE_GATEWAY', 'SETTLEMENT_DELAY']:
        exposure = bank_amt
        amount_difference = 0.0
    else:
        exposure = 0.0
        amount_difference = 0.0

    return round(exposure, 2), round(amount_difference, 2)
