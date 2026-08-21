import os
import joblib
import pandas as pd
from datetime import datetime
from fastapi import FastAPI, HTTPException, Query, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from .ingestion import ingest_operational_data
from .canonical_model import build_canonical_model
from .recon_engine import run_deterministic_reconciliation
from .exporter import export_reconciliation_results
from .case_manager import generate_operational_cases
from .evaluator import evaluate_ground_truth
from .ml.pipeline_runner import run_ml_pipeline
from .intelligent_priority import compute_intelligent_priority_queue
from .capacity_simulation import run_capacity_simulation
from .case_actions import handle_case_action
from .search import search_transactions
from .feedback import record_ai_override, get_feedback_metrics
from .strategy import get_product_strategy_data

app = FastAPI(
    title="Transaction Reconciliation Intelligence Platform (Enterprise Engine)",
    version="10.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Memory State
GLOBAL_STATE = {
    'quality_report': None,
    'orphan_report': None,
    'canonical_map': {},
    'recon_results': [],
    'cases_list': [],
    'cases_map': {},
    'audit_logs': {},
    'ml_evaluation': None,
    'priority_queue': [],
    'capacity_simulation': None,
    'kpis_cache': None,
    'initialized': False
}

def precompute_kpis():
    total_tx = len(GLOBAL_STATE['canonical_map'])
    cases_list = GLOBAL_STATE['cases_list']
    exception_count = len(cases_list)
    matched_count = total_tx - exception_count
    exception_rate = f"{((exception_count / total_tx) * 100.0):.2f}%"

    high_prio = 0
    med_prio = 0
    low_prio = 0
    total_exp = 0.0
    unresolved_exp = 0.0
    resolved_exp = 0.0

    open_cases = 0
    in_prog_cases = 0
    escalated_cases = 0
    resolved_cases = 0

    total_res_time = 0.0
    resolved_count = 0

    by_type_stats = {}
    by_bank_stats = {}
    monthly_trend = {}
    status_dist = {"OPEN": 0, "IN_PROGRESS": 0, "ESCALATED": 0, "RESOLVED": 0}

    for c in cases_list:
        exp = float(c['financial_exposure'])
        total_exp += exp

        prio = c['priority']
        if prio == 'HIGH': high_prio += 1
        elif prio == 'MEDIUM': med_prio += 1
        else: low_prio += 1

        c_status = c['case_status']
        status_dist[c_status] = status_dist.get(c_status, 0) + 1

        if c_status == 'RESOLVED':
            resolved_cases += 1
            resolved_exp += exp
            total_res_time += c.get('resolution_time_hours', 0.0)
            resolved_count += 1
        else:
            unresolved_exp += exp
            if c_status == 'OPEN': open_cases += 1
            elif c_status == 'IN_PROGRESS': in_prog_cases += 1
            elif c_status == 'ESCALATED': escalated_cases += 1

        # By Type
        etype = c['exception_type']
        if etype not in by_type_stats:
            by_type_stats[etype] = {'count': 0, 'exposure': 0.0}
        by_type_stats[etype]['count'] += 1
        by_type_stats[etype]['exposure'] += exp

        # By Bank
        bank_name = c['bank']
        if bank_name not in by_bank_stats:
            by_bank_stats[bank_name] = {'count': 0, 'exposure': 0.0}
        by_bank_stats[bank_name]['count'] += 1
        by_bank_stats[bank_name]['exposure'] += exp

        # Monthly Trend
        ts = c.get('timestamp', '')
        if ts and len(ts) >= 7:
            month = ts[:7]
            if month not in monthly_trend:
                monthly_trend[month] = {'month': month, 'count': 0, 'exposure': 0.0}
            monthly_trend[month]['count'] += 1
            monthly_trend[month]['exposure'] += exp

    avg_res_time = round(total_res_time / resolved_count, 1) if resolved_count > 0 else 0.0

    trend_array = sorted(list(monthly_trend.values()), key=lambda x: x['month'])
    by_type_array = [{'type': k, 'count': v['count'], 'exposure': round(v['exposure'])} for k, v in by_type_stats.items()]
    by_bank_array = sorted([{'bank': k, 'count': v['count'], 'exposure': round(v['exposure'])} for k, v in by_bank_stats.items()], key=lambda x: x['bank'])

    GLOBAL_STATE['kpis_cache'] = {
        "totalTransactions": total_tx,
        "matchedTransactions": matched_count,
        "exceptionCount": exception_count,
        "exceptionRate": exception_rate,
        "highPriorityCount": high_prio,
        "mediumPriorityCount": med_prio,
        "lowPriorityCount": low_prio,
        "totalFinancialExposure": round(total_exp),
        "unresolvedFinancialExposure": round(unresolved_exp),
        "resolvedFinancialExposure": round(resolved_exp),
        "openCases": open_cases,
        "inProgressCases": in_prog_cases,
        "escalatedCases": escalated_cases,
        "resolvedCases": resolved_cases,
        "avgResolutionTimeHours": avg_res_time,
        "byType": by_type_array,
        "byBank": by_bank_array,
        "monthlyTrend": trend_array,
        "statusDistribution": status_dist
    }

def ensure_pipeline(delay_threshold_hours=2.0, force_rerun=False):
    if GLOBAL_STATE['initialized'] and not force_rerun:
        return

    print("=== Pre-Warming Python Enterprise Pipeline in Memory ===")
    df_bank, df_gw, df_stl, quality_report, orphan_report = ingest_operational_data()
    canonical_map = build_canonical_model(df_bank, df_gw, df_stl)
    summary, recon_results = run_deterministic_reconciliation(canonical_map, delay_threshold_hours=delay_threshold_hours)
    
    # Export output CSV
    export_reconciliation_results(recon_results)

    # Operational Cases Generator
    cases_list, cases_map, audit_logs = generate_operational_cases(recon_results)

    # Run Machine Learning Pipeline
    ml_eval = run_ml_pipeline()

    # Predictions Cases DataFrame
    DATA_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    preds_cases_path = os.path.join(DATA_DIR, 'predictions_cases.csv')
    df_preds_cases = pd.read_csv(preds_cases_path) if os.path.exists(preds_cases_path) else None

    # Compute Intelligent Priority Queue
    priority_queue = compute_intelligent_priority_queue(recon_results, cases_list, df_preds_cases)

    # Run Capacity Simulation
    cap_sim = run_capacity_simulation(priority_queue)

    GLOBAL_STATE['quality_report'] = quality_report
    GLOBAL_STATE['orphan_report'] = orphan_report
    GLOBAL_STATE['canonical_map'] = canonical_map
    GLOBAL_STATE['recon_results'] = recon_results
    GLOBAL_STATE['cases_list'] = cases_list
    GLOBAL_STATE['cases_map'] = cases_map
    GLOBAL_STATE['audit_logs'] = audit_logs
    GLOBAL_STATE['ml_evaluation'] = ml_eval
    GLOBAL_STATE['priority_queue'] = priority_queue
    GLOBAL_STATE['capacity_simulation'] = cap_sim
    GLOBAL_STATE['initialized'] = True
    
    precompute_kpis()
    print(f"=== Python Engine Memory State Ready. Instant Pre-Cached Response Active ({len(canonical_map)} txs). ===")

# Pre-warm pipeline state synchronously during import
ensure_pipeline()

# Core API Endpoints
@app.get("/api/quality-report")
def get_quality_report():
    ensure_pipeline()
    return {
        "qualityReport": GLOBAL_STATE['quality_report'],
        "orphanSummary": GLOBAL_STATE['quality_report']['orphanSummary'] if GLOBAL_STATE['quality_report'] else {}
    }

@app.get("/api/orphans")
def get_orphans():
    ensure_pipeline()
    return GLOBAL_STATE['orphan_report'] or {"totalOrphans": 0, "orphanGatewayRecords": [], "orphanSettlementRecords": []}

@app.get("/api/kpis")
def get_kpis():
    ensure_pipeline()
    return GLOBAL_STATE['kpis_cache']

@app.get("/api/cases")
def get_cases(
    page: int = 1,
    pageSize: int = 25,
    search: str = "",
    exception_type: str = "",
    priority: str = "",
    status: str = "",
    bank: str = "",
    sortBy: str = "financial_exposure",
    sortOrder: str = "desc"
):
    ensure_pipeline()
    filtered = GLOBAL_STATE['cases_list']

    if search:
        q = search.lower()
        filtered = [c for c in filtered if (
            q in c['case_id'].lower() or
            q in c['transaction_id'].lower() or
            q in str(c.get('customer_id', '')).lower() or
            q in str(c.get('merchant', '')).lower()
        )]

    if exception_type:
        types = [t.strip() for t in exception_type.split(',')]
        filtered = [c for c in filtered if c['exception_type'] in types]

    if priority:
        prios = [p.strip() for p in priority.split(',')]
        filtered = [c for c in filtered if c['priority'] in prios]

    if status:
        statuses = [s.strip() for s in status.split(',')]
        filtered = [c for c in filtered if c['case_status'] in statuses]

    if bank:
        banks = [b.strip() for b in bank.split(',')]
        filtered = [c for c in filtered if c['bank'] in banks]

    def sort_key(c):
        val = c.get(sortBy, 0)
        if sortBy == 'priority':
            order = {'HIGH': 3, 'MEDIUM': 2, 'LOW': 1}
            return order.get(c['priority'], 0)
        return val

    reverse = sortOrder == 'desc'
    filtered = sorted(filtered, key=sort_key, reverse=reverse)

    total = len(filtered)
    filtered_exposure = sum(c['financial_exposure'] for c in filtered)

    start = (page - 1) * pageSize
    paginated = filtered[start:start + pageSize]

    return {
        "total": total,
        "page": page,
        "pageSize": pageSize,
        "totalPages": (total + pageSize - 1) // pageSize if pageSize > 0 else 1,
        "filteredExposure": round(filtered_exposure),
        "cases": paginated
    }

@app.get("/api/cases/{case_id}")
def get_case_detail(case_id: str):
    ensure_pipeline()
    c = GLOBAL_STATE['cases_map'].get(case_id)
    if not c:
        raise HTTPException(status_code=404, detail="Case not found")

    tx_id = c['transaction_id']
    canonical_tx = GLOBAL_STATE['canonical_map'].get(tx_id)
    case_logs = GLOBAL_STATE['audit_logs'].get(case_id, [])

    discrepancy = []
    etype = c['exception_type']
    if etype == 'MISSING_GATEWAY':
        discrepancy.append({
            "field": "Gateway Record",
            "bankValue": f"₹{canonical_tx.get('amount', 0):,.2f} ({canonical_tx.get('bank_status', 'SUCCESS')})",
            "gwValue": "MISSING IN GATEWAY SYSTEM",
            "stlValue": f"₹{canonical_tx.get('settlement_amount', 0):,.2f}" if canonical_tx.get('settlement_amount') else "N/A",
            "explanation": "Transaction authorized in Bank system but missing in gateway_transactions.csv."
        })
    elif etype == 'MISSING_SETTLEMENT':
        discrepancy.append({
            "field": "Settlement Record",
            "bankValue": f"₹{canonical_tx.get('amount', 0):,.2f} ({canonical_tx.get('bank_status', 'SUCCESS')})",
            "gwValue": f"₹{canonical_tx.get('gateway_amount', 0):,.2f} ({canonical_tx.get('gateway_status')})" if canonical_tx.get('gateway_amount') else "N/A",
            "stlValue": "MISSING IN SETTLEMENT SYSTEM",
            "explanation": "Transaction succeeded in Bank and Gateway systems but settlement files lack a corresponding record."
        })
    elif etype == 'AMOUNT_MISMATCH':
        b_amt = canonical_tx.get('amount', 0)
        stl_amt = canonical_tx.get('settlement_amount')
        gw_amt = canonical_tx.get('gateway_amount')
        if stl_amt is not None and b_amt != stl_amt:
            discrepancy.append({
                "field": "Amount (Bank vs Settlement)",
                "bankValue": f"₹{b_amt:,.2f}",
                "gwValue": f"₹{gw_amt:,.2f}" if gw_amt else "N/A",
                "stlValue": f"₹{stl_amt:,.2f}",
                "explanation": f"Amount discrepancy between Bank (₹{b_amt:,.2f}) and Settlement (₹{stl_amt:,.2f}). Net Variance: ₹{abs(b_amt - stl_amt):,.2f}."
            })
    elif etype == 'STATUS_MISMATCH':
        discrepancy.append({
            "field": "Transaction Status",
            "bankValue": canonical_tx.get('bank_status', 'SUCCESS'),
            "gwValue": canonical_tx.get('gateway_status', 'FAILED'),
            "stlValue": canonical_tx.get('settlement_status', 'SETTLED'),
            "explanation": f"Bank status '{canonical_tx.get('bank_status')}' conflicts with Gateway status '{canonical_tx.get('gateway_status')}'."
        })
    elif etype == 'DUPLICATE_GATEWAY':
        gw_count = len(canonical_tx.get('gateway_records', []))
        discrepancy.append({
            "field": "Gateway Transaction Multiplicity",
            "bankValue": "Single Transaction Record",
            "gwValue": f"{gw_count} Duplicate Records Found",
            "stlValue": "Single Settlement Record",
            "explanation": f"Multiple authorization attempts registered in Gateway for transaction ID {tx_id}."
        })
    elif etype == 'SETTLEMENT_DELAY':
        discrepancy.append({
            "field": "Settlement Latency Window",
            "bankValue": canonical_tx.get('timestamp', 'N/A'),
            "gwValue": canonical_tx.get('gateway_timestamp', 'N/A'),
            "stlValue": canonical_tx.get('settlement_timestamp', 'N/A'),
            "explanation": "Settlement timestamp delayed beyond standard 2.0-hour SLA window."
        })

    return {
        "case": c,
        "bankSystem": {
            "transaction_id": canonical_tx.get('transaction_id'),
            "amount": canonical_tx.get('amount'),
            "status": canonical_tx.get('bank_status'),
            "bank": canonical_tx.get('bank'),
            "merchant": canonical_tx.get('merchant'),
            "customer_id": canonical_tx.get('customer_id'),
            "account_id": canonical_tx.get('account_id'),
            "timestamp": canonical_tx.get('timestamp'),
            "transaction_type": canonical_tx.get('transaction_type'),
            "device": canonical_tx.get('device'),
            "network": canonical_tx.get('network'),
            "city": canonical_tx.get('city')
        } if canonical_tx else None,
        "gatewaySystem": canonical_tx.get('gateway_records', []) if canonical_tx else [],
        "settlementSystem": {
            "settlement_id": canonical_tx.get('settlement_id', f"STL_{tx_id}"),
            "amount": canonical_tx.get('settlement_amount'),
            "settlement_status": canonical_tx.get('settlement_status'),
            "settlement_timestamp": canonical_tx.get('settlement_timestamp'),
            "bank": canonical_tx.get('bank'),
            "merchant": canonical_tx.get('merchant')
        } if canonical_tx else None,
        "discrepancy": discrepancy,
        "auditLogs": case_logs
    }

@app.patch("/api/cases/{case_id}")
def update_case_detail(case_id: str, payload: dict = Body(...)):
    ensure_pipeline()
    c = GLOBAL_STATE['cases_map'].get(case_id)
    if not c:
        raise HTTPException(status_code=404, detail="Case not found")

    old_status = c['case_status']
    old_team = c['assigned_team']
    old_prio = c['priority']

    new_status = payload.get('case_status')
    new_team = payload.get('assigned_team')
    new_prio = payload.get('priority')
    new_notes = payload.get('resolution_notes')
    author = payload.get('author', 'Reconciliation Analyst')

    if new_status: c['case_status'] = new_status
    if new_team: c['assigned_team'] = new_team
    if new_prio: c['priority'] = new_prio
    if new_notes is not None: c['resolution_notes'] = new_notes

    logs = GLOBAL_STATE['audit_logs'].get(case_id, [])
    changes = []
    if new_status and new_status != old_status: changes.append(f"Status: {old_status} -> {new_status}")
    if new_team and new_team != old_team: changes.append(f"Team: {old_team} -> {new_team}")
    if new_prio and new_prio != old_prio: changes.append(f"Priority: {old_prio} -> {new_prio}")
    if new_notes: changes.append(f'Added Note: "{new_notes}"')

    logs.insert(0, {
        'timestamp': datetime.now().isoformat(),
        'action': 'CASE_UPDATED',
        'author': author,
        'details': ' | '.join(changes) if changes else 'Updated case details'
    })
    GLOBAL_STATE['audit_logs'][case_id] = logs
    precompute_kpis()

    return {"success": True, "case": c, "auditLogs": logs}

@app.get("/api/validation")
def get_validation():
    ensure_pipeline()
    return evaluate_ground_truth(GLOBAL_STATE['recon_results'])

# PHASE 4 MACHINE LEARNING ENDPOINTS
@app.get("/api/ml/evaluation")
def get_ml_evaluation():
    ensure_pipeline()
    return GLOBAL_STATE['ml_evaluation'] or {}

# PHASE 6 INTELLIGENT OPERATIONS CENTER ENDPOINTS
@app.get("/api/operations/summary")
def get_operations_summary(capacity: int = 100):
    ensure_pipeline()
    queue = GLOBAL_STATE['priority_queue']
    total_open = len(queue)
    critical_count = sum(1 for c in queue if c['intelligent_priority'] == 'CRITICAL')
    high_count = sum(1 for c in queue if c['intelligent_priority'] == 'HIGH')
    sla_breached_count = sum(1 for c in queue if c['sla_status'] == 'SLA_BREACHED')
    total_exposure = sum(c['financial_exposure'] for c in queue)

    top_k = queue[:capacity]
    top_k_exposure = sum(c['financial_exposure'] for c in top_k)
    exposure_coverage_pct = round((top_k_exposure / total_exposure * 100.0), 2) if total_exposure > 0 else 0.0

    return {
        "totalOpenCases": total_open,
        "criticalCasesCount": critical_count,
        "highCasesCount": high_count,
        "slaBreachedCount": sla_breached_count,
        "dailyCapacity": capacity,
        "recommendedCasesCount": len(top_k),
        "totalFinancialExposure": round(total_exposure),
        "recommendedExposureCovered": round(top_k_exposure),
        "exposureCoveragePct": exposure_coverage_pct
    }

@app.get("/api/operations/queue")
def get_operations_queue(
    capacity: int = 100,
    search: str = "",
    priority: str = "",
    exception_type: str = "",
    bank: str = "",
    status: str = "",
    page: int = 1,
    pageSize: int = 25
):
    ensure_pipeline()
    filtered = GLOBAL_STATE['priority_queue']

    if search:
        q = search.lower()
        filtered = [c for c in filtered if (
            q in c['case_id'].lower() or
            q in c['transaction_id'].lower() or
            q in str(c.get('merchant', '')).lower()
        )]

    if priority:
        prios = [p.strip() for p in priority.split(',')]
        filtered = [c for c in filtered if c['intelligent_priority'] in prios]

    if exception_type:
        types = [t.strip() for t in exception_type.split(',')]
        filtered = [c for c in filtered if c['exception_type'] in types]

    if bank:
        banks = [b.strip() for b in bank.split(',')]
        filtered = [c for c in filtered if c['bank'] in banks]

    if status:
        statuses = [s.strip() for s in status.split(',')]
        filtered = [c for c in filtered if c['case_status'] in statuses]

    recommended_queue = filtered[:capacity]
    remaining_queue = filtered[capacity:]

    total = len(filtered)
    start = (page - 1) * pageSize
    paginated_recommended = recommended_queue[start:start + pageSize]

    return {
        "totalOpen": total,
        "capacityLimit": capacity,
        "recommendedTotal": len(recommended_queue),
        "remainingTotal": len(remaining_queue),
        "page": page,
        "pageSize": pageSize,
        "cases": paginated_recommended
    }

@app.get("/api/operations/simulation")
def get_capacity_simulation():
    ensure_pipeline()
    return GLOBAL_STATE['capacity_simulation'] or {}

@app.post("/api/operations/case-action")
def execute_case_action(payload: dict = Body(...)):
    ensure_pipeline()
    case_id = payload.get('case_id')
    action_type = payload.get('action_type')

    ok, msg, updated_case = handle_case_action(
        GLOBAL_STATE['cases_map'],
        GLOBAL_STATE['audit_logs'],
        case_id,
        action_type,
        payload
    )

    if not ok:
        raise HTTPException(status_code=400, detail=msg)

    precompute_kpis()
    return {"success": True, "message": msg, "case": updated_case, "auditLogs": GLOBAL_STATE['audit_logs'].get(case_id, [])}

# PHASE 7 GLOBAL SEARCH & FEEDBACK ENDPOINTS
@app.get("/api/search/transaction")
def get_transaction_search(q: str = Query("")):
    ensure_pipeline()
    return search_transactions(
        q,
        GLOBAL_STATE['canonical_map'],
        GLOBAL_STATE['cases_map'],
        GLOBAL_STATE['audit_logs'],
        GLOBAL_STATE['recon_results']
    )

@app.post("/api/feedback/override")
def post_ai_override(payload: dict = Body(...)):
    ensure_pipeline()
    case_id = payload.get('case_id')
    orig_prio = payload.get('original_priority')
    new_prio = payload.get('new_priority')
    reason = payload.get('reason', 'Analyst override')
    author = payload.get('author', 'Analyst')

    record = record_ai_override(case_id, orig_prio, new_prio, reason, author)
    return {"success": True, "override": record, "metrics": get_feedback_metrics()}

@app.get("/api/feedback/summary")
def get_feedback_summary():
    ensure_pipeline()
    return get_feedback_metrics()

# PHASE 9 PRODUCT STRATEGY ENDPOINT
@app.get("/api/strategy/summary")
def get_strategy_summary():
    ensure_pipeline()
    return get_product_strategy_data()

@app.post("/api/recon/rerun")
def rerun_recon(payload: dict = Body(...)):
    threshold = float(payload.get('settlement_delay_threshold_hours', 2.0))
    ensure_pipeline(delay_threshold_hours=threshold, force_rerun=True)
    eval_metrics = evaluate_ground_truth(GLOBAL_STATE['recon_results'])
    return {
        "success": True,
        "summary": {
            "totalProcessed": len(GLOBAL_STATE['canonical_map']),
            "exceptionCount": len(GLOBAL_STATE['cases_list']),
            "matchedCount": len(GLOBAL_STATE['canonical_map']) - len(GLOBAL_STATE['cases_list'])
        },
        "evaluation": eval_metrics,
        "mlEvaluation": GLOBAL_STATE['ml_evaluation'],
        "capacitySimulation": GLOBAL_STATE['capacity_simulation']
    }

# Serve Built Web UI Static Assets directly from Python FastAPI Server
dist_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dist')
if os.path.exists(dist_path):
    app.mount("/assets", StaticFiles(directory=os.path.join(dist_path, "assets")), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        if full_path.startswith("api"):
            raise HTTPException(status_code=404, detail="API route not found")
        file_p = os.path.join(dist_path, full_path)
        if os.path.exists(file_p) and os.path.isfile(file_p):
            return FileResponse(file_p)
        return FileResponse(os.path.join(dist_path, "index.html"))
