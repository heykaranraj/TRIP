import os
import pandas as pd
import numpy as np

def compute_intelligent_priority_queue(recon_results, cases_list, predictions_cases_df=None):
    # Map predictions if available
    ml_prob_map = {}
    if predictions_cases_df is not None and not predictions_cases_df.empty:
        for _, row in predictions_cases_df.iterrows():
            ml_prob_map[row['case_id']] = float(row.get('priority_probability', 0.5))

    priority_queue = []

    for c in cases_list:
        case_id = c['case_id']
        tx_id = c['transaction_id']
        etype = c['exception_type']
        exp = float(c['financial_exposure'])
        rule_prio = c['priority']
        rule_score = float(c.get('priority_score', 50.0))

        # Factors:
        # 1. Exposure Score (0-40 pts)
        exp_score = min(40.0, (exp / 50000.0) * 40.0)

        # 2. ML High Impact Probability (0-30 pts)
        ml_prob = ml_prob_map.get(case_id, 0.65)
        ml_score = ml_prob * 30.0

        # 3. Severity & Exception Type Score (0-15 pts)
        severity_map = {
            'MISSING_SETTLEMENT': 15.0,
            'MISSING_GATEWAY': 14.0,
            'AMOUNT_MISMATCH': 12.0,
            'DUPLICATE_GATEWAY': 10.0,
            'STATUS_MISMATCH': 8.0,
            'SETTLEMENT_DELAY': 5.0
        }
        severity_score = severity_map.get(etype, 5.0)

        # 4. Age & SLA Score (0-15 pts)
        age_hrs = float(c.get('case_age_hours', 12.0))
        age_score = min(15.0, (age_hrs / 48.0) * 15.0)

        # Intelligent Priority Score (0-100)
        intelligent_score = min(100.0, round(exp_score + ml_score + severity_score + age_score, 1))

        # Intelligent Priority Level
        if intelligent_score >= 80.0:
            intelligent_level = 'CRITICAL'
            sla_limit_hrs = 2.0
        elif intelligent_score >= 60.0:
            intelligent_level = 'HIGH'
            sla_limit_hrs = 6.0
        elif intelligent_score >= 30.0:
            intelligent_level = 'MEDIUM'
            sla_limit_hrs = 24.0
        else:
            intelligent_level = 'LOW'
            sla_limit_hrs = 72.0

        # SLA Status
        sla_hours_remaining = round(sla_limit_hrs - age_hrs, 1)
        sla_status = 'SLA_BREACHED' if sla_hours_remaining < 0 else 'WITHIN_SLA'

        # Case Age Bucket
        if age_hrs < 2.0:
            age_bucket = '< 2 hours'
        elif age_hrs < 6.0:
            age_bucket = '2–6 hours'
        elif age_hrs < 24.0:
            age_bucket = '6–24 hours'
        elif age_hrs < 72.0:
            age_bucket = '1–3 days'
        else:
            age_bucket = '> 3 days'

        # Recommended Action Context
        rec_actions = {
            'MISSING_GATEWAY': 'Verify gateway authorization logs and API payload response with merchant processor.',
            'MISSING_SETTLEMENT': 'Verify settlement file batch and merchant settlement account credit state.',
            'AMOUNT_MISMATCH': 'Compare source amounts across Bank and Settlement ledger to verify net variance.',
            'DUPLICATE_GATEWAY': 'Determine whether duplicate authorization calls represent genuine dual charges or retry attempts.',
            'STATUS_MISMATCH': 'Reconcile Bank SUCCESS state with Gateway FAILED transaction status payload.',
            'SETTLEMENT_DELAY': 'Verify whether transaction timestamp exceeds standard 2.0-hour SLA settlement window.'
        }

        # Score Explanation Breakdown
        explanation = {
            'financialExposureWeight': round(exp_score, 1),
            'mlProbabilityWeight': round(ml_score, 1),
            'exceptionSeverityWeight': round(severity_score, 1),
            'ageSlaWeight': round(age_score, 1),
            'mlHighImpactProbability': round(ml_prob * 100.0, 1),
            'rationale': f"₹{exp:,.2f} exposure ({exp_score:.1f} pts) + {ml_prob*100:.0f}% ML impact prob ({ml_score:.1f} pts) + {etype} severity ({severity_score:.1f} pts)."
        }

        record = {
            **c,
            'baseline_priority': rule_prio,
            'baseline_score': rule_score,
            'intelligent_priority': intelligent_level,
            'intelligent_score': intelligent_score,
            'ml_high_impact_probability': round(ml_prob, 4),
            'sla_limit_hours': sla_limit_hrs,
            'sla_hours_remaining': sla_hours_remaining,
            'sla_status': sla_status,
            'age_bucket': age_bucket,
            'recommended_action': rec_actions.get(etype, 'Investigate transaction logs across 3 operational systems.'),
            'priority_explanation': explanation
        }
        priority_queue.append(record)

    # Sort queue by intelligent_score descending
    priority_queue = sorted(priority_queue, key=lambda x: x['intelligent_score'], reverse=True)
    return priority_queue
