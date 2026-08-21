export async function fetchKpis() {
  const res = await fetch('/api/kpis');
  if (!res.ok) throw new Error('Failed to fetch KPIs');
  return res.json();
}

export async function fetchCases(params = {}) {
  const query = new URLSearchParams();
  Object.keys(params).forEach(k => {
    if (params[k] !== undefined && params[k] !== '') {
      query.append(k, params[k]);
    }
  });

  const res = await fetch(`/api/cases?${query.toString()}`);
  if (!res.ok) throw new Error('Failed to fetch cases');
  return res.json();
}

export async function fetchCaseDetail(caseId) {
  const res = await fetch(`/api/cases/${caseId}`);
  if (!res.ok) throw new Error(`Failed to fetch case ${caseId}`);
  return res.json();
}

export async function updateCase(caseId, payload) {
  const res = await fetch(`/api/cases/${caseId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Failed to update case ${caseId}`);
  return res.json();
}

export async function fetchValidationMetrics() {
  const res = await fetch('/api/validation');
  if (!res.ok) throw new Error('Failed to fetch ground truth validation metrics');
  return res.json();
}

export async function rerunReconciliation(payload) {
  const res = await fetch('/api/recon/rerun', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to rerun reconciliation');
  return res.json();
}
