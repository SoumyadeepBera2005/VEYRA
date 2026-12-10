import { useEffect, useState, useCallback } from 'react';
import dayjs from 'dayjs';
import {
  FolderLock,
  Upload,
  FileText,
  Download,
  Eye,
  Trash2,
  AlertCircle,
  ShieldCheck,
  Camera,
  Loader2,
  X,
} from 'lucide-react';
import api from '../services/api';
import CameraCaptureModal from '../components/CameraCaptureModal';
import { inferDocumentFromText, recognizeDocumentDetails } from '../utils/medicineOcr';

const CATEGORIES = [
  { value: 'prescription', label: 'Prescription' },
  { value: 'lab_report', label: 'Lab Report' },
  { value: 'discharge_summary', label: 'Discharge Summary' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'other', label: 'Other' },
];

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function Locker() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('prescription');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [showCamera, setShowCamera] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null); // { doc, url }
  const [busyDocId, setBusyDocId] = useState(null);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await api.get('/locker');
      setDocuments(res.data.documents || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const scanImageFile = async (imageSource, fileName = '') => {
    // 1. Instant 0ms pre-fill from filename so the user never waits
    if (fileName) {
      const instant = inferDocumentFromText('', fileName);
      setTitle(instant.title);
      setCategory(instant.category);
    }

    // 2. Fast resized OCR with 8s timeout to refine title, category & notes
    setScanning(true);
    setScanNote('');
    try {
      const detected = await recognizeDocumentDetails(imageSource, fileName);
      if (detected.title) {
        setTitle(detected.title);
      }
      if (detected.category) {
        setCategory(detected.category);
      }
      if (detected.notes) {
        setNotes((prev) => (prev.trim() ? prev : detected.notes));
      }
      setScanNote(`Auto-filled: "${detected.title}" (${detected.category.replace('_', ' ')})`);
    } catch {
      if (fileName) {
        const fallback = inferDocumentFromText('', fileName);
        setScanNote(`Auto-filled from file: "${fallback.title}"`);
      } else {
        setScanNote('Could not read text clearly. Please enter title manually.');
      }
    } finally {
      setScanning(false);
    }
  };

  const handleFileSelect = (selected) => {
    setFile(selected || null);
    setScanNote('');
    if (!selected) return;
    if (selected.type.startsWith('image/')) {
      scanImageFile(selected, selected.name);
    } else {
      const instant = inferDocumentFromText('', selected.name);
      setTitle(instant.title);
      setCategory(instant.category);
      setScanNote(`Auto-filled from file: "${instant.title}"`);
    }
  };

  const handleCameraCapture = async (dataUrl) => {
    setShowCamera(false);
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const capturedFile = new File([blob], `document-${Date.now()}.jpg`, { type: 'image/jpeg' });
      setFile(capturedFile);
      setTitle('');
      await scanImageFile(dataUrl, '');
    } catch {
      setError('Could not process captured photo.');
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    if (!file) {
      setError('Please choose a PDF or image file (max 5 MB).');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('category', category);
    if (notes.trim()) formData.append('notes', notes.trim());
    formData.append('file', file);

    setUploading(true);
    try {
      await api.post('/locker', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setTitle('');
      setNotes('');
      setFile(null);
      setScanNote('');
      await fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const closePreview = () => {
    if (previewDoc?.url) {
      URL.revokeObjectURL(previewDoc.url);
    }
    setPreviewDoc(null);
  };

  const handleOpenFile = async (doc, download = false) => {
    setError('');
    setBusyDocId(doc.id);
    try {
      const res = await api.get(`/locker/${doc.id}/file${download ? '?download=1' : ''}`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: doc.mime_type || res.data?.type || 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);

      if (download) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = doc.original_filename || `${doc.title}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      } else {
        setPreviewDoc({ doc, url: blobUrl });
      }
    } catch (err) {
      let msg = 'Could not open document.';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) msg = parsed.message;
        } catch {
          // ignore parse error
        }
      } else if (err.response?.data?.message) {
        msg = err.response.data.message;
      }
      setError(msg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setBusyDocId(null);
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`/locker/${id}`);
    await fetchDocuments();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">Document Locker</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Securely store prescriptions, lab reports, and important health documents.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#16A34A] bg-green-50 border border-green-200 px-3 py-1.5 rounded-xl self-start">
          <ShieldCheck className="w-4 h-4" /> Private &amp; Account-Protected
        </div>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4"
      >
        <h2 className="text-base font-bold text-[#0F172A]">Upload Document</h2>
        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Document Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Blood Sugar Report Dec"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm min-h-[44px]"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              File or Camera (PDF, JPG, PNG, max 5MB) <span className="text-red-500">*</span>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCamera(true)}
                disabled={scanning}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-blue-50 hover:text-[#2563EB] hover:border-blue-200 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[44px] shrink-0"
                title="Scan document with camera"
              >
                <Camera className="w-4 h-4" /> Camera
              </button>
              <input
                type="file"
                accept=".pdf,image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
                className="w-full min-w-0 text-xs text-slate-600 file:mr-2 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#2563EB] hover:file:bg-blue-100"
              />
            </div>
            {file && (
              <p className="text-[11px] text-slate-500 mt-1 truncate">Selected: {file.name}</p>
            )}
            {scanning && (
              <p className="text-xs text-[#2563EB] mt-1 flex items-center gap-1.5 font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Scanning document to auto-fill title &amp; category...
              </p>
            )}
            {scanNote && !scanning && (
              <p className="text-xs text-[#16A34A] mt-1 font-medium">{scanNote}</p>
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes (optional)</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional notes about this document"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploading}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 inline-flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Upload className="w-4 h-4" />
            <span>{uploading ? 'Uploading...' : 'Save to Locker'}</span>
          </button>
        </div>
      </form>

      {/* Document List */}
      {loading ? (
        <div className="h-40 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : documents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto mb-3">
            <FolderLock className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-[#0F172A]">Your locker is empty</h2>
          <p className="text-sm text-slate-500 mt-1">
            Upload prescriptions or lab reports above to keep them safe and accessible.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-[#0F172A] truncate">{doc.title}</h3>
                  <p className="text-xs text-slate-500 capitalize mt-0.5">
                    {doc.category.replace('_', ' ')} • {formatBytes(doc.file_size)} •{' '}
                    {dayjs(doc.created_at).format('MMM D, YYYY')}
                  </p>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{doc.original_filename}</p>
                  {doc.notes && <p className="text-xs text-slate-600 mt-1.5">{doc.notes}</p>}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={busyDocId === doc.id}
                  onClick={() => handleOpenFile(doc, false)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  <Eye className="w-3.5 h-3.5" /> {busyDocId === doc.id ? 'Opening...' : 'View'}
                </button>
                <button
                  type="button"
                  disabled={busyDocId === doc.id}
                  onClick={() => handleOpenFile(doc, true)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 inline-flex items-center gap-1.5 min-h-[40px]"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(doc.id)}
                  className="px-3 py-2 rounded-xl border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5 min-h-[40px] ml-auto"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCamera && (
        <CameraCaptureModal
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}

      {/* In-App Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#0F172A] truncate">
                  {previewDoc.doc.title}
                </h3>
                <p className="text-xs text-slate-500 truncate">
                  {previewDoc.doc.original_filename}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenFile(previewDoc.doc, true)}
                  className="px-3 py-1.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1.5 min-h-[36px]"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button
                  type="button"
                  onClick={closePreview}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-100 p-4 flex items-center justify-center">
              {previewDoc.doc.mime_type === 'application/pdf' ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.doc.title}
                  className="w-full h-[70vh] rounded-xl bg-white border border-slate-200"
                />
              ) : (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.doc.title}
                  className="max-w-full max-h-[70vh] object-contain rounded-xl shadow-sm"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
