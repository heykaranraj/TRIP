import os
import pandas as pd

DATA_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def evaluate_ground_truth(reconciliation_results):
    gt_path = os.path.join(DATA_DIR, 'reconciliation_ground_truth.csv')
    if not os.path.exists(gt_path):
        raise FileNotFoundError("Validation Error: reconciliation_ground_truth.csv not found.")

    df_gt = pd.read_csv(gt_path)
    df_gt['transaction_id'] = df_gt['transaction_id'].astype(str).str.strip()
    df_gt['exception_type'] = df_gt['exception_type'].astype(str).str.strip()

    gt_map = df_gt.set_index('transaction_id')['exception_type'].to_dict()

    exception_types = [
        'NONE',
        'MISSING_GATEWAY',
        'MISSING_SETTLEMENT',
        'AMOUNT_MISMATCH',
        'STATUS_MISMATCH',
        'DUPLICATE_GATEWAY',
        'SETTLEMENT_DELAY'
    ]

    confusion_matrix = {actual: {pred: 0 for pred in exception_types} for actual in exception_types}

    total_tx = 0
    correct_classifications = 0
    true_positives = 0
    false_positives = 0
    false_negatives = 0
    true_negatives = 0

    for res in reconciliation_results:
        total_tx += 1
        tx_id = res['transaction_id']
        pred_type = res['exception_type']
        actual_type = gt_map.get(tx_id, 'NONE')

        if actual_type in confusion_matrix and pred_type in confusion_matrix[actual_type]:
            confusion_matrix[actual_type][pred_type] += 1

        is_gt_exp = actual_type != 'NONE'
        is_pred_exp = pred_type != 'NONE'

        if pred_type == actual_type:
            correct_classifications += 1

        if is_gt_exp and is_pred_exp:
            true_positives += 1
        elif not is_gt_exp and is_pred_exp:
            false_positives += 1
        elif is_gt_exp and not is_pred_exp:
            false_negatives += 1
        elif not is_gt_exp and not is_pred_exp:
            true_negatives += 1

    accuracy = round((correct_classifications / total_tx) * 100.0, 2)
    total_gt_exps = true_positives + false_negatives
    detection_rate = round((true_positives / total_gt_exps) * 100.0, 2) if total_gt_exps > 0 else 100.0
    false_pos_rate = round((false_positives / (false_positives + true_negatives)) * 100.0, 2) if (false_positives + true_negatives) > 0 else 0.0
    false_neg_rate = round((false_negatives / total_gt_exps) * 100.0, 2) if total_gt_exps > 0 else 0.0
    precision = round((true_positives / (true_positives + false_positives)) * 100.0, 2) if (true_positives + false_positives) > 0 else 100.0
    recall = detection_rate

    category_accuracy = {}
    for etype in exception_types:
        tot = sum(confusion_matrix[etype].values())
        corr = confusion_matrix[etype][etype]
        category_accuracy[etype] = f"{round((corr / tot) * 100.0, 2):.2f}" if tot > 0 else "100.00"

    return {
        "totalTransactions": total_tx,
        "matchedCount": total_tx - (true_positives + false_positives),
        "exceptionCount": true_positives + false_positives,
        "groundTruthExceptionsCount": total_gt_exps,
        "overallAccuracy": f"{accuracy:.2f}%",
        "detectionRate": f"{detection_rate:.2f}%",
        "falsePositiveRate": f"{false_pos_rate:.2f}%",
        "falseNegativeRate": f"{false_neg_rate:.2f}%",
        "precision": f"{precision:.2f}%",
        "recall": f"{recall:.2f}%",
        "categoryAccuracy": category_accuracy,
        "confusionMatrix": confusion_matrix
    }
