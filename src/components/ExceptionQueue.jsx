import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  DollarSign,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { fetchCases } from '../services/api';
import {
  formatCurrency,
  formatCurrencyExact,
  formatExceptionName,
  getExceptionBadgeClass,
  getPriorityBadgeClass,
  getStatusPillClass
} from '../utils/formatters';

export default function ExceptionQueue({ onSelectCase, role }) {
  const [cases, setCases] = useState([]);
  const [total, setTotal] = useState(0);
  const [filteredExposure, setFilteredExposure] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  // Filters state
  const [search, setSearch] = useState('');
  const [exceptionType, setExceptionType] = useState('');
  const [priority, setPriority] = useState('');
  const [status, setStatus] = useState('');
  const [bank, setBank] = useState('');
  const [sortBy, setSortBy] = useState('financial_exposure');
  const [sortOrder, setSortOrder] = useState('desc');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await fetchCases({
        page,
        pageSize,
        search,
        exception_type: exceptionType,
        priority,
        status,
        bank,
        sortBy,
        sortOrder
      });
      setCases(data.cases);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setFilteredExposure(data.filteredExposure);
    } catch (err) {
      console.error('Error fetching cases:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [page, pageSize, search, exceptionType, priority, status, bank, sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearch('');
    setExceptionType('');
    setPriority('');
    setStatus('');
    setBank('');
    setSortBy('financial_exposure');
    setSortOrder('desc');
    setPage(1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Filter Toolbar */}
      <div className="filter-bar">
        {/* Search */}
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search by Transaction ID (e.g. TX0000240), Case ID, Merchant..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        {/* Dropdown Filters */}
        <div className="filter-selects">
          {/* Exception Type */}
          <select
            className="select-input"
            value={exceptionType}
            onChange={(e) => { setExceptionType(e.target.value); setPage(1); }}
          >
            <option value="">All Exception Types</option>
            <option value="MISSING_GATEWAY">Missing Gateway</option>
            <option value="MISSING_SETTLEMENT">Missing Settlement</option>
            <option value="AMOUNT_MISMATCH">Amount Mismatch</option>
            <option value="STATUS_MISMATCH">Status Mismatch</option>
            <option value="DUPLICATE_GATEWAY">Duplicate Gateway</option>
            <option value="SETTLEMENT_DELAY">Settlement Delay</option>
          </select>

          {/* Priority */}
          <select
            className="select-input"
            value={priority}
            onChange={(e) => { setPriority(e.target.value); setPage(1); }}
          >
            <option value="">All Priorities</option>
            <option value="HIGH">HIGH Priority</option>
            <option value="MEDIUM">MEDIUM Priority</option>
            <option value="LOW">LOW Priority</option>
          </select>

          {/* Status */}
          <select
            className="select-input"
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          >
            <option value="">All Case Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN PROGRESS</option>
            <option value="ESCALATED">ESCALATED</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>

          {/* Bank */}
          <select
            className="select-input"
            value={bank}
            onChange={(e) => { setBank(e.target.value); setPage(1); }}
          >
            <option value="">All Partner Banks</option>
            <option value="Bank_A">Bank A</option>
            <option value="Bank_B">Bank B</option>
            <option value="Bank_C">Bank C</option>
            <option value="Bank_D">Bank D</option>
            <option value="Bank_E">Bank E</option>
            <option value="Bank_F">Bank F</option>
          </select>

          {/* Reset button */}
          {(search || exceptionType || priority || status || bank) && (
            <button className="btn btn-secondary btn-sm" onClick={handleResetFilters}>
              <RefreshCw size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Queue Summary Banner */}
      <div style={{
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        padding: '0.75rem 1rem',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-md)',
        fontSize: '0.8125rem'
      }}>
        <div>
          Showing <strong>{cases.length}</strong> of <strong>{total.toLocaleString('en-IN')}</strong> matching exception cases
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
          <div>
            Total Financial Exposure of Filtered Queue: <strong style={{ color: '#f87171' }}>{formatCurrency(filteredExposure)}</strong>
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => handleSort('case_id')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <span>Case ID</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th>Transaction ID</th>
              <th>Exception Pattern</th>
              <th>Bank</th>
              <th className="sortable" onClick={() => handleSort('financial_exposure')} style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.25rem' }}>
                  <span>Exposure (₹)</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th className="sortable" onClick={() => handleSort('priority')}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <span>Priority</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th>Status</th>
              <th>Assigned Team</th>
              <th className="sortable" onClick={() => handleSort('resolution_time_hours')} style={{ textAlign: 'right' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.25rem' }}>
                  <span>Age / Resolution</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th style={{ textAlign: 'center' }}>Investigate</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: '3rem' }}>
                  Loading exception cases...
                </td>
              </tr>
            ) : cases.length === 0 ? (
              <tr>
                <td colSpan={10} style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  No exception cases match the selected search and filter criteria.
                </td>
              </tr>
            ) : (
              cases.map(c => (
                <tr key={c.case_id} onClick={() => onSelectCase(c.case_id)}>
                  <td className="mono" style={{ fontWeight: '600', color: 'var(--text-main)' }}>
                    {c.case_id}
                  </td>
                  <td className="mono" style={{ color: '#60a5fa' }}>
                    {c.transaction_id}
                  </td>
                  <td>
                    <span className={`badge ${getExceptionBadgeClass(c.exception_type)}`}>
                      {formatExceptionName(c.exception_type)}
                    </span>
                  </td>
                  <td style={{ fontWeight: '500' }}>{c.bank}</td>
                  <td style={{ textAlign: 'right', fontWeight: '700', color: c.financial_exposure >= 2500 ? '#f87171' : 'var(--text-main)' }}>
                    {formatCurrencyExact(c.financial_exposure)}
                  </td>
                  <td>
                    <span
                      className={`badge ${getPriorityBadgeClass(c.priority)}`}
                      title={c.priority_reason || 'Calculated by rule engine'}
                      style={{ cursor: 'help' }}
                    >
                      {c.priority}
                    </span>
                  </td>
                  <td>
                    <span className={`status-pill ${getStatusPillClass(c.case_status)}`}>
                      {c.case_status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {c.assigned_team}
                  </td>
                  <td style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {c.resolution_time_hours} hrs
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectCase(c.case_id);
                      }}
                    >
                      <Eye size={14} />
                      <span>Compare</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="pagination">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span>Page <strong>{page}</strong> of <strong>{totalPages}</strong></span>
          <span style={{ color: 'var(--text-muted)' }}>| Show</span>
          <select
            className="select-input"
            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
            value={pageSize}
            onChange={(e) => { setPageSize(parseInt(e.target.value)); setPage(1); }}
          >
            <option value={15}>15 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
            <option value={100}>100 rows</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className="btn btn-secondary btn-sm"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft size={14} />
            <span>Previous</span>
          </button>
          <button
            className="btn btn-secondary btn-sm"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            <span>Next</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
