from datetime import datetime

# Global feedback store
AI_OVERRIDE_LOGS = []

def record_ai_override(case_id, original_priority, new_priority, reason, author='Analyst'):
    record = {
        'case_id': case_id,
        'original_priority': original_priority,
        'new_priority': new_priority,
        'reason': reason,
        'author': author,
        'timestamp': datetime.now().isoformat()
    }
    AI_OVERRIDE_LOGS.insert(0, record)
    return record

def get_feedback_metrics():
    total_overrides = len(AI_OVERRIDE_LOGS)
    total_investigated = 3000 # Total cases baseline

    override_rate_pct = round((total_overrides / total_investigated * 100.0), 2) if total_investigated > 0 else 0.0

    by_reason = {}
    for log in AI_OVERRIDE_LOGS:
        r = log.get('reason', 'Other')
        by_reason[r] = by_reason.get(r, 0) + 1

    return {
        "totalOverrides": total_overrides,
        "totalInvestigatedCases": total_investigated,
        "aiOverrideRatePct": override_rate_pct,
        "overridesByReason": by_reason,
        "recentOverrides": AI_OVERRIDE_LOGS[:10]
    }
