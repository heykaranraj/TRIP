from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.metrics import precision_score, recall_score, f1_score, roc_auc_score, precision_recall_curve, auc, confusion_matrix

def train_and_evaluate_model_a(X, y, train_idx, val_idx, test_idx):
    X_train, y_train = X.iloc[train_idx], y.iloc[train_idx]
    X_test, y_test = X.iloc[test_idx], y.iloc[test_idx]

    models = {
        'Logistic Regression (Baseline)': LogisticRegression(max_iter=500, random_state=42),
        'Random Forest': RandomForestClassifier(n_estimators=30, max_depth=6, random_state=42, n_jobs=-1),
        'Gradient Boosting': GradientBoostingClassifier(n_estimators=30, max_depth=4, random_state=42)
    }

    comparison = []
    best_model = None
    best_name = ""
    best_f1 = -1.0

    for name, model in models.items():
        model.fit(X_train, y_train)
        preds = model.predict(X_test)
        probs = model.predict_proba(X_test)[:, 1]

        p = precision_score(y_test, preds, zero_division=0)
        r = recall_score(y_test, preds, zero_division=0)
        f1 = f1_score(y_test, preds, zero_division=0)
        roc_auc = roc_auc_score(y_test, probs)
        
        precisions, recalls, _ = precision_recall_curve(y_test, probs)
        pr_auc = auc(recalls, precisions)
        cm = confusion_matrix(y_test, preds).tolist()

        metrics = {
            'model': name,
            'precision': round(float(p), 4),
            'recall': round(float(r), 4),
            'f1': round(float(f1), 4),
            'roc_auc': round(float(roc_auc), 4),
            'pr_auc': round(float(pr_auc), 4),
            'confusion_matrix': cm
        }
        comparison.append(metrics)

        if f1 > best_f1:
            best_f1 = f1
            best_model = model
            best_name = name

    return best_model, best_name, comparison
