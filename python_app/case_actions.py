from datetime import datetime

def handle_case_action(cases_map, audit_logs_map, case_id, action_type, payload):
    c = cases_map.get(case_id)
    if not c:
        return False, "Case not found", None

    author = payload.get('author', 'Reconciliation Analyst')
    timestamp = datetime.now().isoformat()
    detail_str = ""

    if action_type == 'RESOLVE':
        c['case_status'] = 'RESOLVED'
        c['resolution_category'] = payload.get('resolution_category', 'RECONCILED')
        c['resolution_notes'] = payload.get('resolution_notes', 'Resolved by analyst.')
        detail_str = f"Resolved case. Category: {c['resolution_category']} | Notes: {c['resolution_notes']}"

    elif action_type == 'ESCALATE':
        c['case_status'] = 'ESCALATED'
        c['assigned_team'] = payload.get('target_team', 'L2_Engineering')
        c['escalation_reason'] = payload.get('escalation_reason', 'Complex cross-system discrepancy.')
        detail_str = f"Escalated case to {c['assigned_team']}. Reason: {c['escalation_reason']}"

    elif action_type == 'FALSE_POSITIVE':
        c['case_status'] = 'RESOLVED'
        c['resolution_category'] = 'FALSE_POSITIVE'
        c['resolution_notes'] = payload.get('reason', 'Marked as false positive.')
        detail_str = f"Marked as FALSE_POSITIVE. Reason: {c['resolution_notes']}"

    elif action_type == 'OVERRIDE_PRIORITY':
        old_prio = c.get('priority', 'MEDIUM')
        new_prio = payload.get('new_priority', 'CRITICAL')
        c['priority'] = new_prio
        c['intelligent_priority'] = new_prio
        c['priority_override_reason'] = payload.get('reason', 'Manual priority override by analyst.')
        detail_str = f"Priority overridden from {old_prio} to {new_prio}. Reason: {c['priority_override_reason']}"

    # Audit Trail Entry
    logs = audit_logs_map.get(case_id, [])
    log_entry = {
        'timestamp': timestamp,
        'action': action_type,
        'author': author,
        'details': detail_str
    }
    logs.insert(0, log_entry)
    audit_logs_map[case_id] = logs

    return True, "Success", c
