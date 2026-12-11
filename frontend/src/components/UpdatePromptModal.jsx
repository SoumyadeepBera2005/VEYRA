import { useEffect, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';

const SEEN_VERSION_KEY = 'veyra_seen_version';
const APP_VERSION = '1.4.0';

export default function UpdatePromptModal() {
  const [updateInfo, setUpdateInfo] = useState(null);
  const [dismissedVersion, setDismissedVersion] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkForUpdate() {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data?.version) return;

        const seenVersion = localStorage.getItem(SEEN_VERSION_KEY);
        if (!seenVersion) {
          localStorage.setItem(SEEN_VERSION_KEY, APP_VERSION);
          return;
        }

        if (data.version !== seenVersion || data.version !== APP_VERSION) {
          setUpdateInfo(data);
        }
      } catch {
        // ignore offline errors
      }
    }

    checkForUpdate();
    const intervalId = setInterval(checkForUpdate, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      active = false;
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!updateInfo || dismissedVersion === updateInfo.version) {
    return null;
  }

  const handleDismiss = () => {
    localStorage.setItem(SEEN_VERSION_KEY, updateInfo.version);
    setDismissedVersion(updateInfo.version);
  };

  const handleUpdateNow = async () => {
    setUpdating(true);
    localStorage.setItem(SEEN_VERSION_KEY, updateInfo.version);
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
    } catch {
      // ignore
    }
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Update Available</h3>
              <p className="text-xs text-slate-500">Version {updateInfo.version}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
            aria-label="Close update popup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-600">
          {updateInfo.notes || 'New features and improvements are ready. Update now to load the latest version.'}
        </p>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={handleDismiss}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 min-h-[44px]"
          >
            Later
          </button>
          <button
            type="button"
            disabled={updating}
            onClick={handleUpdateNow}
            className="px-5 py-2 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 inline-flex items-center gap-1.5 min-h-[44px]"
          >
            <RefreshCw className={`w-4 h-4 ${updating ? 'animate-spin' : ''}`} />
            <span>{updating ? 'Updating...' : 'Update Now'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
