import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier

def evaluate_precision_at_k(y_true, scores, k=100):
    df_eval = pd.DataFrame({'true': y_true, 'score': scores})
    df_eval = df_eval.sort_values('score', ascending=False)
    top_k = df_eval.head(k)

    precision_at_k = top_k['true'].sum() / float(k)
    total_true = df_eval['true'].sum()
    recall_at_k = top_k['true'].sum() / float(total_true) if total_true > 0 else 0.0

    return round(float(precision_at_k), 4), round(float(recall_at_k), 4)

def train_and_evaluate_model_c(X, y_priority, df, train_idx, test_idx):
    exp_mask = y_priority.index[y_priority.index.isin(X.index[df['is_exception'] == 1])]

    train_exp_idx = exp_mask[exp_mask.isin(train_idx)]
    test_exp_idx = exp_mask[exp_mask.isin(test_idx)]

    X_train, y_train = X.loc[train_exp_idx], y_priority.loc[train_exp_idx]
    X_test, y_test = X.loc[test_exp_idx], y_priority.loc[test_exp_idx]

    model_c = GradientBoostingClassifier(n_estimators=30, max_depth=4, random_state=42)
    model_c.fit(X_train, y_train)

    probs = model_c.predict_proba(X_test)[:, 1]

    ml_p100, ml_r100 = evaluate_precision_at_k(y_test, probs, k=100)
    rule_scores = df.loc[test_exp_idx, 'priority_score'].values
    rule_p100, rule_r100 = evaluate_precision_at_k(y_test, rule_scores, k=100)

    benchmark = {
        'rule_based': {
            'precision_at_100': rule_p100,
            'recall_at_100': rule_r100,
            'high_value_cases_captured': int(round(rule_p100 * 100))
        },
        'ml_model': {
            'precision_at_100': ml_p100,
            'recall_at_100': ml_r100,
            'high_value_cases_captured': int(round(ml_p100 * 100))
        },
        'recommendation': 'ML Model demonstrates superior operational precision in identifying top high-impact cases' if ml_p100 > rule_p100 else 'Rule-Based Baseline retains equivalent or superior prioritization efficiency'
    }

    return model_c, benchmark
