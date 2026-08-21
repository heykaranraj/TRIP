import pandas as pd
import numpy as np

def run_capacity_simulation(priority_queue, capacities=[25, 50, 100, 250, 500]):
    df_queue = pd.DataFrame(priority_queue)
    total_cases = len(df_queue)
    total_portfolio_exposure = df_queue['financial_exposure'].sum()

    # Define ground-truth high impact cases for evaluation (exposure >= 2500 or severe type)
    df_queue['is_actual_high_impact'] = ((df_queue['financial_exposure'] >= 2500) | (df_queue['exception_type'].isin(['AMOUNT_MISMATCH', 'DUPLICATE_GATEWAY']))).astype(int)
    total_high_impact = df_queue['is_actual_high_impact'].sum()

    # Order 1: Intelligent Priority Order
    df_intelligent = df_queue.sort_values('intelligent_score', ascending=False).reset_index(drop=True)

    # Order 2: Baseline Rule-Based Priority Order
    df_baseline = df_queue.sort_values('baseline_score', ascending=False).reset_index(drop=True)

    results = []

    for k in capacities:
        if k > total_cases:
            continue

        # Intelligent Top K
        top_intel = df_intelligent.head(k)
        intel_hits = top_intel['is_actual_high_impact'].sum()
        intel_p_at_k = round(float(intel_hits / k), 4)
        intel_r_at_k = round(float(intel_hits / total_high_impact), 4) if total_high_impact > 0 else 0.0
        intel_exp_captured = round(float(top_intel['financial_exposure'].sum()), 2)
        intel_exp_pct = round(float((intel_exp_captured / total_portfolio_exposure) * 100.0), 2)

        # Baseline Top K
        top_base = df_baseline.head(k)
        base_hits = top_base['is_actual_high_impact'].sum()
        base_p_at_k = round(float(base_hits / k), 4)
        base_r_at_k = round(float(base_hits / total_high_impact), 4) if total_high_impact > 0 else 0.0
        base_exp_captured = round(float(top_base['financial_exposure'].sum()), 2)
        base_exp_pct = round(float((base_exp_captured / total_portfolio_exposure) * 100.0), 2)

        results.append({
            'capacity_k': k,
            'intelligent': {
                'precision_at_k': intel_p_at_k,
                'recall_at_k': intel_r_at_k,
                'high_impact_cases_captured': int(intel_hits),
                'financial_exposure_captured': intel_exp_captured,
                'exposure_captured_pct': intel_exp_pct
            },
            'baseline': {
                'precision_at_k': base_p_at_k,
                'recall_at_k': base_r_at_k,
                'high_impact_cases_captured': int(base_hits),
                'financial_exposure_captured': base_exp_captured,
                'exposure_captured_pct': base_exp_pct
            },
            'exposure_uplift_rupees': round(intel_exp_captured - base_exp_captured, 2)
        })

    return {
        'totalCases': total_cases,
        'totalPortfolioExposure': round(float(total_portfolio_exposure), 2),
        'totalHighImpactCases': int(total_high_impact),
        'simulation': results
    }
