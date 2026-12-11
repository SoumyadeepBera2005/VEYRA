import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  Plus,
  CheckCircle2,
  XCircle,
  Activity,
  Clock,
  Check,
  SkipForward,
  Bell,
  Stethoscope,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTimeStr, formatDateTime, getStatusBadge } from '../utils/formatters';

export default function Dashboard() {
  const { user, settings } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
      window.dispatchEvent(
        new CustomEvent('meditrack:schedule-data', { detail: res.data?.today_schedule || [] })
      );
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    const handler = () => fetchDashboard();
    window.addEventListener('meditrack:refresh', handler);
    return () => window.removeEventListener('meditrack:refresh', handler);
  }, [fetchDashboard]);

  const handleDoseAction = async (item, status) => {
    // Optimistic UI update so button click feels instant
    setData((prev) => {
      if (!prev) return prev;
      const updatedSchedule = prev.today_schedule.map((s) =>
        s.occurrence_key === item.occurrence_key ? { ...s, status } : s
      );
      const nextUpcoming =
        updatedSchedule.find((i) => i.status === 'DUE') ||
        updatedSchedule.find((i) => i.status === 'UPCOMING') ||
        null;
      const takenToday = updatedSchedule.filter((i) => i.status === 'TAKEN').length;
      const missedToday = updatedSchedule.filter((i) => i.status === 'MISSED').length;
      return {
        ...prev,
        today_schedule: updatedSchedule,
        upcoming_reminder: nextUpcoming,
        stats: {
          ...prev.stats,
          taken_today: takenToday,
          missed_today: missedToday,
        },
      };
    });

    setActionLoading(item.occurrence_key);
    try {
      await api.post('/logs', {
        medicine_id: item.medicine_id,
        scheduled_at: item.scheduled_at,
        status,
      });
      await fetchDashboard();
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-20 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          <div className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          <div className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {
    taken_today: 0,
    missed_today: 0,
    skipped_today: 0,
    total_today: 0,
    adherence_rate: 100,
  };
  const todaySchedule = data?.today_schedule || [];
  const upcoming = data?.upcoming_reminder;
  const weeklyAdherence = data?.weekly_adherence || [];
  const recentActivity = data?.recent_activity || [];
  const nextAppointment = data?.next_appointment;
  const timeFmt = settings?.time_format || '12h';

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            Hello, {user?.name || 'there'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {dayjs(data?.today || undefined).format('dddd, MMMM D, YYYY')}
          </p>
        </div>
        <Link
          to="/medicines/add"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Medicine</span>
        </Link>
      </div>

      {/* Upcoming Reminder Highlight */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                Next Reminder
              </span>
              {upcoming ? (
                <>
                  <h2 className="text-lg font-bold text-[#0F172A] mt-0.5">
                    {upcoming.medicine_name} — {upcoming.dosage}
                  </h2>
                  <p className="text-sm text-slate-600 flex items-center gap-1.5 mt-0.5">
                    <Clock className="w-4 h-4 text-slate-400" />
                    <span>{formatTimeStr(upcoming.reminder_time, timeFmt)}</span>
                    {upcoming.instructions && <span>• {upcoming.instructions}</span>}
                  </p>
                </>
              ) : (
                <p className="text-sm text-slate-600 mt-1">
                  All scheduled medicines for today are completed or none scheduled.
                </p>
              )}
            </div>
          </div>

          {upcoming && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={actionLoading === upcoming.occurrence_key}
                onClick={() => handleDoseAction(upcoming, 'TAKEN')}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold hover:bg-green-700 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <Check className="w-4 h-4" /> Mark Taken
              </button>
              <button
                type="button"
                disabled={actionLoading === upcoming.occurrence_key}
                onClick={() => handleDoseAction(upcoming, 'SKIPPED')}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 flex items-center justify-center gap-1.5 min-h-[44px]"
              >
                <SkipForward className="w-4 h-4" /> Skip
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Taken Today</p>
            <p className="text-2xl font-bold text-[#0F172A] mt-1">{stats.taken_today}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-green-50 text-[#16A34A] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Missed Today</p>
            <p className="text-2xl font-bold text-[#0F172A] mt-1">{stats.missed_today}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
            <XCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-500 font-medium">Adherence Rate</p>
            <p className="text-2xl font-bold text-[#0F172A] mt-1">{stats.adherence_rate}%</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center">
            <Activity className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Next Doctor Visit Banner */}
      {nextAppointment && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Next Doctor Visit
              </p>
              <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                {nextAppointment.doctor_name}
                {nextAppointment.clinic_name ? ` • ${nextAppointment.clinic_name}` : ''}
              </p>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>
                  {dayjs(nextAppointment.appointment_date).format('ddd, MMM D, YYYY')}
                  {nextAppointment.appointment_time
                    ? ` at ${formatTimeStr(nextAppointment.appointment_time, timeFmt)}`
                    : ''}
                </span>
              </p>
            </div>
          </div>
          <Link
            to="/appointments"
            className="text-xs font-semibold text-[#2563EB] hover:underline self-start sm:self-center"
          >
            Manage visits →
          </Link>
        </div>
      )}

      {/* Today's Medicines + Weekly Adherence Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">Today&apos;s Medicines</h2>
            <Link to="/schedule" className="text-xs font-semibold text-[#2563EB] hover:underline">
              View full schedule
            </Link>
          </div>

          {todaySchedule.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-500 mb-3">No medicines scheduled for today.</p>
              <Link
                to="/medicines/add"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
              >
                <Plus className="w-4 h-4" /> Add your first medicine
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {todaySchedule.map((item) => (
                <div
                  key={item.occurrence_key}
                  className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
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
                    <p className="text-xs text-slate-500 mt-1">
                      {formatTimeStr(item.reminder_time, timeFmt)} • {item.dosage}
                      {item.instructions ? ` • ${item.instructions}` : ''}
                    </p>
                  </div>

                  {(item.status === 'DUE' || item.status === 'UPCOMING' || item.status === 'MISSED') && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={actionLoading === item.occurrence_key}
                        onClick={() => handleDoseAction(item, 'TAKEN')}
                        className="px-3 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700 min-h-[40px]"
                      >
                        Take
                      </button>
                      <button
                        type="button"
                        disabled={actionLoading === item.occurrence_key}
                        onClick={() => handleDoseAction(item, 'SKIPPED')}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 min-h-[40px]"
                      >
                        Skip
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weekly Chart & Recent Activity */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <h2 className="text-base font-bold text-[#0F172A] mb-3">7-Day Adherence</h2>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyAdherence} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Adherence']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                  />
                  <Bar dataKey="adherence" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#0F172A]">Recent Activity</h2>
              <Link to="/history" className="text-xs font-semibold text-[#2563EB] hover:underline">
                History
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No recent activity yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {recentActivity.map((act) => (
                  <li key={act.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A] truncate">{act.medicine_name}</p>
                      <p className="text-slate-500">
                        {formatDateTime(act.action_time || act.scheduled_at, timeFmt)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold border shrink-0 ${getStatusBadge(
                        act.status
                      )}`}
                    >
                      {act.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
