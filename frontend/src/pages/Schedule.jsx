import { useEffect, useState, useCallback } from 'react';
import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight, Check, SkipForward, Clock } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTimeStr, getStatusBadge } from '../utils/formatters';

export default function Schedule() {
  const { settings } = useAuth();
  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'weekly'
  const [anchorDate, setAnchorDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [medicines, setMedicines] = useState([]);
  const [selectedMedicineId, setSelectedMedicineId] = useState('');
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const startDate =
    viewMode === 'daily'
      ? anchorDate
      : dayjs(anchorDate).startOf('week').format('YYYY-MM-DD');
  const endDate =
    viewMode === 'daily'
      ? anchorDate
      : dayjs(anchorDate).startOf('week').add(6, 'day').format('YYYY-MM-DD');

  useEffect(() => {
    api.get('/medicines').then((res) => setMedicines(res.data.medicines || []));
  }, []);

  const fetchSchedule = useCallback(async () => {
    setLoading(true);
    try {
      const params = { start_date: startDate, end_date: endDate };
      if (selectedMedicineId) params.medicine_id = selectedMedicineId;
      const res = await api.get('/schedule', { params });
      setSchedule(res.data.schedule || []);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, selectedMedicineId]);

  useEffect(() => {
    fetchSchedule();
    const handler = () => fetchSchedule();
    window.addEventListener('meditrack:refresh', handler);
    return () => window.removeEventListener('meditrack:refresh', handler);
  }, [fetchSchedule]);

  const handleNavigate = (dir) => {
    const unit = viewMode === 'daily' ? 'day' : 'week';
    setAnchorDate((prev) => dayjs(prev).add(dir, unit).format('YYYY-MM-DD'));
  };

  const handleAction = async (item, status) => {
    // Optimistic UI update for instant feedback
    setSchedule((prev) =>
      prev.map((s) => (s.occurrence_key === item.occurrence_key ? { ...s, status } : s))
    );
    setActionLoading(item.occurrence_key);
    try {
      await api.post('/logs', {
        medicine_id: item.medicine_id,
        scheduled_at: item.scheduled_at,
        status,
      });
      window.dispatchEvent(new CustomEvent('meditrack:refresh'));
      await fetchSchedule();
    } finally {
      setActionLoading(null);
    }
  };

  const timeFmt = settings?.time_format || '12h';

  // Group schedule by date for clean timeline rendering
  const grouped = schedule.reduce((acc, item) => {
    if (!acc[item.date]) acc[item.date] = [];
    acc[item.date].push(item);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Schedule</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track daily and weekly medication timelines.
          </p>
        </div>

        {/* Daily / Weekly Toggle */}
        <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 self-start">
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] ${
              viewMode === 'daily' ? 'bg-[#2563EB] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Daily
          </button>
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] ${
              viewMode === 'weekly' ? 'bg-[#2563EB] text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Weekly
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavigate(-1)}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Previous"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="text-sm font-semibold text-[#0F172A] px-2">
            {viewMode === 'daily'
              ? dayjs(startDate).format('ddd, MMM D, YYYY')
              : `${dayjs(startDate).format('MMM D')} – ${dayjs(endDate).format('MMM D, YYYY')}`}
          </div>
          <button
            type="button"
            onClick={() => handleNavigate(1)}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Next"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(dayjs().format('YYYY-MM-DD'))}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-[#2563EB] hover:bg-blue-50 min-h-[44px]"
          >
            Today
          </button>
        </div>

        <select
          value={selectedMedicineId}
          onChange={(e) => setSelectedMedicineId(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm min-h-[44px] sm:w-56"
        >
          <option value="">All medicines</option>
          {medicines.map((m) => (
            <option key={m.id} value={m.id}>
              {m.medicine_name}
            </option>
          ))}
        </select>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : Object.keys(grouped).length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center text-sm text-slate-500">
          No scheduled doses found for this period.
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([dateStr, items]) => (
            <div key={dateStr} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-bold text-[#0F172A] mb-3">
                {dayjs(dateStr).format('dddd, MMM D, YYYY')}
              </h2>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.occurrence_key}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1 shrink-0">
                        <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                        {formatTimeStr(item.reminder_time, timeFmt)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm text-[#0F172A]">
                            {item.medicine_name}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadge(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {item.dosage}
                          {item.instructions ? ` • ${item.instructions}` : ''}
                        </p>
                      </div>
                    </div>

                    {(item.status === 'DUE' || item.status === 'UPCOMING' || item.status === 'MISSED') && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={actionLoading === item.occurrence_key}
                          onClick={() => handleAction(item, 'TAKEN')}
                          className="px-3.5 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700 inline-flex items-center gap-1 min-h-[40px]"
                        >
                          <Check className="w-3.5 h-3.5" /> Taken
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading === item.occurrence_key}
                          onClick={() => handleAction(item, 'SKIPPED')}
                          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1 min-h-[40px]"
                        >
                          <SkipForward className="w-3.5 h-3.5" /> Skip
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
