export function generateOperationalCases(reconciliationResults) {
  const teams = ['Recon_Team_A', 'Recon_Team_B', 'Recon_Team_C', 'Recon_Team_D'];
  const teamAssignmentMap = {
    MISSING_GATEWAY: 'Recon_Team_A',
    MISSING_SETTLEMENT: 'Recon_Team_B',
    AMOUNT_MISMATCH: 'Recon_Team_C',
    DUPLICATE_GATEWAY: 'Recon_Team_A',
    STATUS_MISMATCH: 'Recon_Team_D',
    SETTLEMENT_DELAY: 'Recon_Team_D'
  };

  const casesList = [];
  const casesMap = new Map();
  let caseCounter = 1;

  const exceptionsOnly = reconciliationResults.filter(r => r.exception_type !== 'NONE');

  exceptionsOnly.forEach(r => {
    const caseId = `CASE${String(caseCounter).padStart(7, '0')}`;
    caseCounter++;

    const assignedTeam = teamAssignmentMap[r.exception_type] || teams[caseCounter % 4];

    const caseRecord = {
      case_id: caseId,
      transaction_id: r.transaction_id,
      exception_type: r.exception_type,
      financial_exposure: r.financial_exposure,
      amount_difference: r.amount_difference,
      priority: r.priority,
      priority_score: r.priority_score,
      priority_reason: r.priority_reason,
      case_status: 'OPEN',
      assigned_team: assignedTeam,
      created_at: new Date().toISOString(),
      resolution_time_hours: 0,
      resolution_notes: '',
      bank: r.bank,
      merchant: r.merchant,
      customer_id: r.customer_id,
      timestamp: r.bank_timestamp
    };

    casesList.push(caseRecord);
    casesMap.set(caseId, caseRecord);
  });

  console.log(`Generated ${casesList.length} operational cases (Initial status: OPEN).`);
  return { casesList, casesMap };
}
