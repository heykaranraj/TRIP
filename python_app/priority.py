def calculate_priority_score(financial_exposure, exception_type, age_hours=5.0):
    fe = float(financial_exposure) if financial_exposure else 0.0

    # 1. Financial Exposure Weight (0 to 60)
    financial_weight = min(60.0, fe / 100.0)

    # 2. Exception Type Weight (10 to 30)
    exception_weights = {
        'AMOUNT_MISMATCH': 30,
        'DUPLICATE_GATEWAY': 30,
        'MISSING_GATEWAY': 20,
        'MISSING_SETTLEMENT': 20,
        'STATUS_MISMATCH': 10,
        'SETTLEMENT_DELAY': 10,
        'NONE': 0
    }
    exception_weight = exception_weights.get(exception_type, 10)

    # 3. Case Age Weight (0 to 10)
    age_weight = min(10.0, age_hours * 0.5)

    raw_score = financial_weight + exception_weight + age_weight
    score = round(raw_score, 1)

    if score >= 50.0 or fe >= 2500.0:
        priority_level = 'HIGH'
    elif score >= 25.0 or fe >= 1000.0:
        priority_level = 'MEDIUM'
    else:
        priority_level = 'LOW'

    explanation = f"Score: {score} [Financial ({financial_weight:.1f}) + Exception {exception_type} ({exception_weight}) + Age ({age_weight:.1f})] => {priority_level}"

    return score, priority_level, explanation
