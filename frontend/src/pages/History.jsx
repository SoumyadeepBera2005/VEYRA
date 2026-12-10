import { useEffect, useState, useCallback } from 'react';
import dayjs from 'dayjs';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatTimeStr, getStatusBadge } from '../utils/formatters';

export default function History() {
  const { settings } = useAuth();
  const [startDate, setStartDate] = useState(dayjs().subtract(29, 'day').format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [medicineId, setMedicineId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({ taken: 0, missed: 0, skipped: 0, total: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/medicines').then((res) => setMedicines(res.data.medicines || []));
  }, []);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = { start_date: startDate, end_date: endDate };
      if (medicineId) params.medicine_id = medicineId;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get('/history', { params });
      setHistory(res.data.history || []);
      setSummary(res.data.summary || { taken: 0, missed: 0, skipped: 0, total: 0 });
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, medicineId, statusFilter]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const timeFmt = settings?.time_format || '12h';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Medicine History</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Review your taken, missed, and skipped medication records.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center sm:text-left">
          <p className="text-xs text-slate-500 font-medium">Taken</p>
          <p className="text-xl sm:text-2xl font-bold text-[#16A34A] mt-1">{summary.taken}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center sm:text-left">
          <p className="text-xs text-slate-500 font-medium">Missed</p>
          <p className="text-xl sm:text-2xl font-bold text-red-600 mt-1">{summary.missed}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center sm:text-left">
          <p className="text-xs text-slate-500 font-medium">Skipped</p>
          <p className="text-xl sm:text-2xl font-bold text-[#F59E0B] mt-1">{summary.skipped}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">From</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">To</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm min-h-[44px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Medicine</label>
          <select
            value={medicineId}
            onChange={(e) => setMedicineId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm min-h-[44px]"
          >
            <option value="">All medicines</option>
            {medicines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.medicine_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm min-h-[44px]"
          >
            <option value="">All statuses</option>
            <option value="TAKEN">Taken</option>
            <option value="MISSED">Missed</option>
            <option value="SKIPPED">Skipped</option>
          </select>
        </div>
      </div>

      {/* History List (Cards on Mobile, Table on Desktop) */}
      {loading ? (
        <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : history.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-500">
          No medication history found for the selected filters.
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {history.map((row) => (
              <div
                key={row.occurrence_key}
                className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-[#0F172A]">{row.medicine_name}</span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadge(
                      row.status
                    )}`}
                  >
                    {row.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {row.dosage} • Scheduled: {dayjs(row.date).format('MMM D, YYYY')}{' '}
                  {formatTimeStr(row.reminder_time, timeFmt)}
                </p>
                {row.action_time && (
                  <p className="text-xs text-slate-500">
                    Actioned: {formatDateTime(row.action_time, timeFmt)}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Desktop / Tablet Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3.5 px-4">Medicine</th>
                  <th className="py-3.5 px-4">Dosage</th>
                  <th className="py-3.5 px-4">Scheduled</th>
                  <th className="py-3.5 px-4">Action Time</th>
                  <th className="py-3.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {history.map((row) => (
                  <tr key={row.occurrence_key} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">{row.medicine_name}</td>
                    <td className="py-3.5 px-4 text-slate-600">{row.dosage}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {dayjs(row.date).format('MMM D, YYYY')} •{' '}
                      {formatTimeStr(row.reminder_time, timeFmt)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {row.action_time ? formatDateTime(row.action_time, timeFmt) : '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                          row.status
                        )}`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
