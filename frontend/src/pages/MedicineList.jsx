import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pill, Edit2, Pause, Play, Trash2, Clock } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatTimeStr, getFrequencyLabel, WEEKDAYS } from '../utils/formatters';

export default function MedicineList() {
  const { settings } = useAuth();
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const fetchMedicines = useCallback(async () => {
    try {
      const res = await api.get('/medicines');
      setMedicines(res.data.medicines || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMedicines();
  }, [fetchMedicines]);

  const handleToggleStatus = async (med) => {
    await api.patch(`/medicines/${med.id}/status`, { is_active: !med.is_active });
    await fetchMedicines();
  };

  const handleDelete = async (id) => {
    await api.delete(`/medicines/${id}`);
    setConfirmDeleteId(null);
    await fetchMedicines();
  };

  const timeFmt = settings?.time_format || '12h';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Medicine List</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            View, edit, pause, or remove your scheduled medicines.
          </p>
        </div>
        <Link
          to="/medicines/add"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Medicine</span>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-36 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          <div className="h-36 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        </div>
      ) : medicines.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto mb-3">
            <Pill className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F172A]">No medicines added yet</h2>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Add your first medicine to start receiving reminders and tracking doses.
          </p>
          <Link
            to="/medicines/add"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 min-h-[44px]"
          >
            <Plus className="w-4 h-4" /> Add Medicine
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {medicines.map((med) => (
            <div
              key={med.id}
              className={`bg-white rounded-2xl border shadow-sm p-5 flex flex-col justify-between gap-4 ${
                med.is_active ? 'border-slate-200' : 'border-slate-200 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[#0F172A]">{med.medicine_name}</h2>
                    <p className="text-xs text-slate-500 capitalize mt-0.5">
                      {med.medicine_type} • {med.dosage} • {getFrequencyLabel(med.frequency)}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0 ${
                      med.is_active
                        ? 'bg-green-50 text-[#16A34A] border-green-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {med.is_active ? 'Active' : 'Paused'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mt-3">
                  {med.reminder_times?.map((t, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-xs font-medium bg-blue-50 text-[#2563EB] px-2.5 py-1 rounded-lg"
                    >
                      <Clock className="w-3 h-3" />
                      {formatTimeStr(t, timeFmt)}
                    </span>
                  ))}
                </div>

                {med.frequency === 'selected_days' && med.reminder_days?.length > 0 && (
                  <p className="text-xs text-slate-500 mt-2">
                    Days:{' '}
                    {med.reminder_days
                      .map((d) => WEEKDAYS.find((w) => w.value === d)?.short)
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}

                {med.instructions && (
                  <p className="text-xs text-slate-600 mt-2">Instructions: {med.instructions}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                <Link
                  to={`/medicines/${med.id}/edit`}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Edit
                </Link>
                <button
                  type="button"
                  onClick={() => handleToggleStatus(med)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  {med.is_active ? (
                    <>
                      <Pause className="w-3.5 h-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" /> Resume
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(med.id)}
                  className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5 min-h-[40px] ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-lg max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0F172A]">Delete Medicine?</h3>
            <p className="text-sm text-slate-600">
              This will stop future reminders for this medicine. Your past dose history will be preserved.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDeleteId)}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 min-h-[44px]"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
