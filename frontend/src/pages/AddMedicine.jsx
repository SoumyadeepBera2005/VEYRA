import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import MedicineForm from '../components/MedicineForm';

export default function AddMedicine() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/medicines/${id}`)
      .then((res) => setInitialData(res.data.medicine))
      .catch(() => setError('Could not load medicine details.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleSubmit = async (payload) => {
    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        await api.put(`/medicines/${id}`, payload);
      } else {
        await api.post('/medicines', payload);
      }
      window.dispatchEvent(new CustomEvent('meditrack:refresh'));
      navigate('/medicines');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save medicine.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          {isEdit ? 'Edit Medicine' : 'Add Medicine'}
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {isEdit
            ? 'Update your medicine schedule and reminder times.'
            : 'Enter your medicine details and set reminder times.'}
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">Loading medicine...</div>
        ) : (
          <MedicineForm
            initialData={initialData}
            onSubmit={handleSubmit}
            onCancel={() => navigate(-1)}
            submitLabel={isEdit ? 'Update Medicine' : 'Save Medicine'}
            loading={saving}
          />
        )}
      </div>
    </div>
  );
}
