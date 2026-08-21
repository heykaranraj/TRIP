from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import f1_score, precision_score, recall_score, confusion_matrix

def train_and_evaluate_model_b(X, y_type, train_idx, test_idx):
    X_exp = X[y_type != 'NONE']
    y_exp = y_type[y_type != 'NONE']

    train_mask = X_exp.index.isin(train_idx)
    test_mask = X_exp.index.isin(test_idx)

    X_train, y_train = X_exp[train_mask], y_exp[train_mask]
    X_test, y_test = X_exp[test_mask], y_exp[test_mask]

    clf = RandomForestClassifier(n_estimators=30, max_depth=6, random_state=42, n_jobs=-1)
    clf.fit(X_train, y_train)

    preds = clf.predict(X_test)
    classes = list(clf.classes_)

    macro_f1 = f1_score(y_test, preds, average='macro', zero_division=0)
    weighted_f1 = f1_score(y_test, preds, average='weighted', zero_division=0)

    per_class_p = precision_score(y_test, preds, average=None, labels=classes, zero_division=0)
    per_class_r = recall_score(y_test, preds, average=None, labels=classes, zero_division=0)

    class_metrics = {}
    for i, c in enumerate(classes):
        class_metrics[c] = {
            'precision': round(float(per_class_p[i]), 4),
            'recall': round(float(per_class_r[i]), 4)
        }

    cm = confusion_matrix(y_test, preds, labels=classes).tolist()

    return clf, {
        'macro_f1': round(float(macro_f1), 4),
        'weighted_f1': round(float(weighted_f1), 4),
        'classes': classes,
        'class_metrics': class_metrics,
        'confusion_matrix': cm
    }
