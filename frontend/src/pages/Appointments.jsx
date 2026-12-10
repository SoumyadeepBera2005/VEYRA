import { useEffect, useState, useCallback } from 'react';
import dayjs from 'dayjs';
import { Stethoscope, Plus, Calendar, Clock, MapPin, Check, Trash2, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTimeStr } from '../utils/formatters';

export default function Appointments() {
  const { settings } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [doctorName, setDoctorName] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [appointmentTime, setAppointmentTime] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchAppointments = useCallback(async () => {
    try {
      const res = await api.get('/appointments');
      setAppointments(res.data.appointments || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post('/appointments', {
        doctor_name: doctorName,
        specialty: specialty || null,
        clinic_name: clinicName || null,
        appointment_date: appointmentDate,
        appointment_time: appointmentTime || null,
        notes: notes || null,
      });
      setDoctorName('');
      setSpecialty('');
      setClinicName('');
      setNotes('');
      setShowForm(false);
      await fetchAppointments();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save appointment.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatus = async (id, status) => {
    await api.patch(`/appointments/${id}/status`, { status });
    await fetchAppointments();
  };

  const handleDelete = async (id) => {
    await api.delete(`/appointments/${id}`);
    await fetchAppointments();
  };

  const timeFmt = settings?.time_format || '12h';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Doctor Visits</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Keep track of your upcoming and past doctor check-up dates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close Form' : 'Add Doctor Visit'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-[#0F172A]">Schedule Doctor Visit</h2>
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Doctor Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={150}
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="e.g. Dr. Ananya Sen"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Specialty (optional)
              </label>
              <input
                type="text"
                maxLength={100}
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                placeholder="e.g. Cardiologist, General Physician"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Clinic / Hospital (optional)
              </label>
              <input
                type="text"
                maxLength={150}
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
                placeholder="e.g. City Care Clinic"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Visit Date <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Time (optional)
                </label>
                <input
                  type="time"
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Reason / Notes (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Follow-up checkup, bring blood test report"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 min-h-[44px]"
            >
              {saving ? 'Saving...' : 'Save Visit'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : appointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto mb-3">
            <Stethoscope className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F172A]">No doctor visits added</h2>
          <p className="text-sm text-slate-500 mt-1">
            Add your next doctor appointment date so you never forget a follow-up.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {appointments.map((appt) => (
            <div
              key={appt.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0F172A]">{appt.doctor_name}</h3>
                    {appt.specialty && (
                      <p className="text-xs text-slate-500">{appt.specialty}</p>
                    )}
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${
                      appt.status === 'COMPLETED'
                        ? 'bg-green-50 text-[#16A34A] border-green-200'
                        : appt.status === 'CANCELLED'
                        ? 'bg-slate-100 text-slate-500 border-slate-200'
                        : 'bg-blue-50 text-[#2563EB] border-blue-200'
                    }`}
                  >
                    {appt.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                    {dayjs(appt.appointment_date).format('ddd, MMM D, YYYY')}
                  </span>
                  {appt.appointment_time && (
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[#2563EB]" />
                      {formatTimeStr(appt.appointment_time, timeFmt)}
                    </span>
                  )}
                </div>

                {appt.clinic_name && (
                  <p className="text-xs text-slate-600 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{appt.clinic_name}</span>
                  </p>
                )}
                {appt.notes && <p className="text-xs text-slate-500">{appt.notes}</p>}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                {appt.status === 'UPCOMING' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(appt.id, 'COMPLETED')}
                    className="px-3 py-2 rounded-xl bg-[#16A34A] text-white text-xs font-semibold hover:bg-green-700 inline-flex items-center gap-1 min-h-[40px]"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark Completed
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(appt.id)}
                  className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1 min-h-[40px] ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
