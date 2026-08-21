export function calculatePriorityScore(financialExposure, exceptionType, ageHours = 5.0) {
  const fe = parseFloat(financialExposure) || 0;
  
  // 1. Financial Exposure Weight (0 to 60 points)
  const financialWeight = Math.min(60, fe / 100);

  // 2. Exception Type Severity Weight (10 to 30 points)
  const exceptionWeights = {
    AMOUNT_MISMATCH: 30,
    DUPLICATE_GATEWAY: 30,
    MISSING_GATEWAY: 20,
    MISSING_SETTLEMENT: 20,
    STATUS_MISMATCH: 10,
    SETTLEMENT_DELAY: 10,
    NONE: 0
  };
  const exceptionWeight = exceptionWeights[exceptionType] || 10;

  // 3. Case Age Weight (0 to 10 points)
  const ageWeight = Math.min(10, ageHours * 0.5);

  const rawScore = financialWeight + exceptionWeight + ageWeight;
  const score = parseFloat(rawScore.toFixed(1));

  let priorityLevel = 'LOW';
  if (score >= 50.0 || fe >= 2500) {
    priorityLevel = 'HIGH';
  } else if (score >= 25.0 || fe >= 1000) {
    priorityLevel = 'MEDIUM';
  } else {
    priorityLevel = 'LOW';
  }

  const explanation = `Score: ${score} [Financial (${financialWeight.toFixed(1)}) + Exception ${exceptionType} (${exceptionWeight}) + Age (${ageWeight.toFixed(1)})] => ${priorityLevel}`;

  return {
    priority_score: score,
    priority: priorityLevel,
    priority_reason: explanation
  };
}
