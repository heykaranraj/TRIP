export function formatCurrency(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '₹0';
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

export function formatCurrencyExact(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) return '₹0.00';
  return '₹' + parseFloat(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function formatExceptionName(type) {
  const map = {
    MISSING_GATEWAY: 'Missing Gateway',
    MISSING_SETTLEMENT: 'Missing Settlement',
    AMOUNT_MISMATCH: 'Amount Mismatch',
    STATUS_MISMATCH: 'Status Mismatch',
    DUPLICATE_GATEWAY: 'Duplicate Gateway',
    SETTLEMENT_DELAY: 'Settlement Delay',
    MATCHED: 'Matched'
  };
  return map[type] || type;
}

export function getExceptionBadgeClass(type) {
  const map = {
    MISSING_GATEWAY: 'badge-missing-gw',
    MISSING_SETTLEMENT: 'badge-missing-stl',
    AMOUNT_MISMATCH: 'badge-amount-mismatch',
    STATUS_MISMATCH: 'badge-status-mismatch',
    DUPLICATE_GATEWAY: 'badge-dup-gw',
    SETTLEMENT_DELAY: 'badge-delay',
    MATCHED: 'badge-matched'
  };
  return map[type] || 'badge-low';
}

export function getPriorityBadgeClass(priority) {
  if (priority === 'HIGH') return 'badge-high';
  if (priority === 'MEDIUM') return 'badge-medium';
  return 'badge-low';
}

export function getStatusPillClass(status) {
  if (status === 'OPEN') return 'status-open';
  if (status === 'IN_PROGRESS') return 'status-in-progress';
  if (status === 'ESCALATED') return 'status-escalated';
  if (status === 'RESOLVED') return 'status-resolved';
  return '';
}
