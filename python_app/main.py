import sys
import os

# Ensure package root is in path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from python_app.ingestion import ingest_operational_data
from python_app.canonical_model import build_canonical_model
from python_app.recon_engine import run_deterministic_reconciliation
from python_app.exporter import export_reconciliation_results
from python_app.case_manager import generate_operational_cases
from python_app.evaluator import evaluate_ground_truth

def main():
    print("===============================================================")
    print("=== TRANSACTION RECONCILIATION INTELLIGENCE PLATFORM (PYTHON) ===")
    print("===============================================================")

    # 1. Data Ingestion
    df_bank, df_gw, df_stl, quality_report, orphan_report = ingest_operational_data()
    print(f"\n[1/5] Ingested {len(df_bank)} Bank, {len(df_gw)} Gateway, {len(df_stl)} Settlement records.")
    print(f"      Duplicates in Gateway: {quality_report['duplicateIds']['gateway']}")
    print(f"      Total Orphans: {orphan_report['totalOrphans']}")

    # 2. Canonical Model
    canonical_map = build_canonical_model(df_bank, df_gw, df_stl)
    print(f"\n[2/5] Built canonical model for {len(canonical_map)} transactions.")

    # 3. Deterministic Reconciliation Engine
    summary, recon_results = run_deterministic_reconciliation(canonical_map, delay_threshold_hours=2.0)
    print(f"\n[3/5] Reconciliation Complete:")
    print(f"      - Matched: {summary['matchedCount']:,}")
    print(f"      - Flagged Exceptions: {summary['exceptionCount']:,}")
    for etype, count in summary['byType'].items():
        print(f"        * {etype}: {count:,}")

    # 4. Export CSV Output
    output_path = export_reconciliation_results(recon_results)
    print(f"\n[4/5] Output CSV saved: {output_path}")

    # 5. Cases & Ground Truth Evaluation
    cases_list, cases_map, audit_logs = generate_operational_cases(recon_results)
    eval_metrics = evaluate_ground_truth(recon_results)
    
    print(f"\n[5/5] Ground Truth Validation Metrics:")
    print(f"      - Overall Accuracy: {eval_metrics['overallAccuracy']}")
    print(f"      - Exception Detection Rate: {eval_metrics['detectionRate']}")
    print(f"      - False Positive Rate: {eval_metrics['falsePositiveRate']}")
    print(f"      - Precision: {eval_metrics['precision']} | Recall: {eval_metrics['recall']}")
    print("===============================================================")

if __name__ == "__main__":
    main()
