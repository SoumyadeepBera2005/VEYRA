import { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, AlertCircle, Camera, ImagePlus, Loader2, X } from 'lucide-react';
import dayjs from 'dayjs';
import { MEDICINE_TYPES, FREQUENCY_OPTIONS, WEEKDAYS } from '../utils/formatters';
import { recognizeMedicineName } from '../utils/medicineOcr';
import CameraCaptureModal from './CameraCaptureModal';

export default function MedicineForm({ initialData, onSubmit, onCancel, submitLabel = 'Save Medicine', loading = false }) {
  const [medicineName, setMedicineName] = useState('');
  const [medicineType, setMedicineType] = useState('tablet');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('once_daily');
  const [reminderTimes, setReminderTimes] = useState(['09:00']);
  const [reminderDays, setReminderDays] = useState([1, 2, 3, 4, 5]);
  const [startDate, setStartDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');

  // Camera & OCR state for Medicine Name
  const fileInputRef = useRef(null);
  const [showCamera, setShowCamera] = useState(false);
  const [scanningOcr, setScanningOcr] = useState(false);
  const [ocrError, setOcrError] = useState('');
  const [ocrCandidates, setOcrCandidates] = useState([]);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (initialData) {
      setMedicineName(initialData.medicine_name || '');
      setMedicineType(initialData.medicine_type || 'tablet');
      setDosage(initialData.dosage || '');
      setFrequency(initialData.frequency || 'once_daily');
      setReminderTimes(
        initialData.reminder_times?.length ? initialData.reminder_times : ['09:00']
      );
      setReminderDays(
        initialData.reminder_days?.length ? initialData.reminder_days : [1, 2, 3, 4, 5]
      );
      setStartDate(initialData.start_date || dayjs().format('YYYY-MM-DD'));
      setEndDate(initialData.end_date || '');
      setInstructions(initialData.instructions || '');
      setNotes(initialData.notes || '');
      setIsActive(initialData.is_active !== undefined ? Boolean(initialData.is_active) : true);
    }
  }, [initialData]);

  const handleFrequencyChange = (nextFreq) => {
    setFrequency(nextFreq);
    const preset = FREQUENCY_OPTIONS.find((f) => f.value === nextFreq);
    if (preset && nextFreq !== 'custom' && nextFreq !== 'selected_days') {
      setReminderTimes(preset.defaultTimes);
    }
  };

  const handleTimeChange = (idx, value) => {
    setReminderTimes((prev) => prev.map((t, i) => (i === idx ? value : t)));
  };

  const addTimeSlot = () => {
    setReminderTimes((prev) => [...prev, '12:00']);
  };

  const removeTimeSlot = (idx) => {
    if (reminderTimes.length <= 1) return;
    setReminderTimes((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleDay = (dayVal) => {
    setReminderDays((prev) =>
      prev.includes(dayVal) ? prev.filter((d) => d !== dayVal) : [...prev, dayVal].sort((a, b) => a - b)
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!medicineName.trim()) {
      setError('Medicine name is required.');
      return;
    }
    if (!dosage.trim()) {
      setError('Dosage is required (e.g., 1 tablet or 5 ml).');
      return;
    }
    if (endDate && endDate < startDate) {
      setError('End date must be on or after the start date.');
      return;
    }
    if (frequency === 'selected_days' && reminderDays.length === 0) {
      setError('Please select at least one day of the week.');
      return;
    }

    onSubmit({
      medicine_name: medicineName.trim(),
      medicine_type: medicineType,
      dosage: dosage.trim(),
      frequency,
      reminder_times: reminderTimes.filter(Boolean),
      reminder_days: frequency === 'selected_days' ? reminderDays : [],
      start_date: startDate,
      end_date: endDate || null,
      instructions: instructions.trim() || null,
      notes: notes.trim() || null,
      is_active: isActive,
    });
  };

  const processMedicineImage = async (imageSource, displayUrl) => {
    setPreviewUrl(displayUrl);
    setOcrError('');
    setOcrCandidates([]);
    setScanningOcr(true);
    try {
      const { bestName, candidates } = await recognizeMedicineName(imageSource);
      if (bestName) {
        setMedicineName(bestName.slice(0, 150));
        setOcrCandidates(candidates);
      } else {
        setOcrError('Could not detect a clear medicine name. Please type it manually or try a clearer photo.');
      }
    } catch {
      setOcrError('Failed to scan image. Please enter the medicine name manually.');
    } finally {
      setScanningOcr(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    processMedicineImage(file, objectUrl);
    e.target.value = '';
  };

  const handleCameraCapture = (dataUrl) => {
    setShowCamera(false);
    processMedicineImage(dataUrl, dataUrl);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Medicine Name <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              maxLength={150}
              required
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              placeholder="e.g. Metformin 500mg"
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
            />
            <button
              type="button"
              onClick={() => setShowCamera(true)}
              disabled={scanningOcr}
              title="Take photo to capture medicine name"
              aria-label="Take photo to capture medicine name"
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] hover:border-blue-200 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
            >
              <Camera className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={scanningOcr}
              title="Upload photo to capture medicine name"
              aria-label="Upload photo to capture medicine name"
              className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] hover:border-blue-200 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
            >
              <ImagePlus className="w-5 h-5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {scanningOcr && (
            <p className="mt-1.5 text-xs text-[#2563EB] flex items-center gap-1.5 font-medium">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Reading medicine name from image...
            </p>
          )}

          {ocrError && (
            <p className="mt-1.5 text-xs text-amber-700">{ocrError}</p>
          )}

          {(previewUrl || ocrCandidates.length > 0) && !scanningOcr && (
            <div className="mt-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Scanned medicine"
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  )}
                  <span className="text-xs text-slate-600 truncate">
                    {ocrCandidates.length > 0
                      ? 'Tap a detected name or edit above:'
                      : 'Photo uploaded'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewUrl('');
                    setOcrCandidates([]);
                    setOcrError('');
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                  aria-label="Clear scanned preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {ocrCandidates.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {ocrCandidates.map((cand) => (
                    <button
                      key={cand}
                      type="button"
                      onClick={() => setMedicineName(cand.slice(0, 150))}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                        medicineName === cand
                          ? 'bg-[#2563EB] text-white border-[#2563EB]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                      }`}
                    >
                      {cand}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Medicine Type <span className="text-red-500">*</span>
          </label>
          <select
            value={medicineType}
            onChange={(e) => setMedicineType(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
          >
            {MEDICINE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Dosage <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            maxLength={100}
            required
            value={dosage}
            onChange={(e) => setDosage(e.target.value)}
            placeholder="e.g. 1 tablet or 5 ml"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Frequency <span className="text-red-500">*</span>
          </label>
          <select
            value={frequency}
            onChange={(e) => handleFrequencyChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
          >
            {FREQUENCY_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Reminder Times */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-slate-700">
            Reminder Times <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={addTimeSlot}
            className="text-xs font-semibold text-[#2563EB] hover:text-blue-700 flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-blue-50"
          >
            <Plus className="w-3.5 h-3.5" /> Add time
          </button>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {reminderTimes.map((time, idx) => (
            <div key={idx} className="flex items-center gap-1.5">
              <input
                type="time"
                required
                value={time}
                onChange={(e) => handleTimeChange(idx, e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
              />
              {reminderTimes.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTimeSlot(idx)}
                  className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 min-w-[44px] min-h-[44px] flex items-center justify-center"
                  aria-label="Remove time"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Weekday Selector for selected_days */}
      {frequency === 'selected_days' && (
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Reminder Days <span className="text-red-500">*</span>
          </label>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => {
              const selected = reminderDays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleDay(day.value)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors min-h-[44px] min-w-[52px] ${
                    selected
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Start Date <span className="text-red-500">*</span>
          </label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            End Date (optional)
          </label>
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Meal Timing / Instructions (optional)
          </label>
          <select
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] min-h-[44px]"
          >
            <option value="">Not specified (Optional)</option>
            <option value="Before food">Before food</option>
            <option value="After food">After food</option>
            <option value="With food">With food</option>
            <option value="Empty stomach">Empty stomach</option>
            <option value="At bedtime">At bedtime</option>
          </select>
        </div>

        <div className="flex items-center justify-between md:justify-start md:gap-4 pt-2 md:pt-7">
          <span className="text-sm font-medium text-slate-700">Schedule Status</span>
          <button
            type="button"
            onClick={() => setIsActive((v) => !v)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors min-h-[44px] ${
              isActive
                ? 'bg-green-50 text-[#16A34A] border-green-200'
                : 'bg-slate-100 text-slate-600 border-slate-200'
            }`}
          >
            {isActive ? 'Active' : 'Paused'}
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes (optional)</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Personal notes about this medication..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
        />
      </div>

      <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
        Note: MediTrack records your entered medicine instructions only and does not recommend medicines or dosages. Always follow your clinician&apos;s or pharmacist&apos;s advice.
      </p>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 min-h-[44px]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 min-h-[44px]"
        >
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
      {showCamera && (
        <CameraCaptureModal
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}
    </form>
  );
}
