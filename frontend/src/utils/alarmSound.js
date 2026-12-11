let audioCtx = null;
let alarmIntervalId = null;
let chimeAudio = null;
let chimeUrl = null;
let unlocked = false;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

// Generate an in-memory 3-tone WAV chime so HTML5 <audio> works reliably on mobile browsers
function getChimeUrl() {
  if (chimeUrl) return chimeUrl;
  if (typeof window === 'undefined') return null;

  const sampleRate = 22050;
  const notes = [880, 1046.5, 1318.5]; // A5, C6, E6
  const noteDur = 0.18;
  const totalSamples = Math.floor(sampleRate * (notes.length * noteDur + 0.15));
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, totalSamples * 2, true);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.min(notes.length - 1, Math.floor(t / noteDur));
    const localT = t - noteIdx * noteDur;
    let sample = 0;
    if (localT >= 0 && localT <= noteDur) {
      const env = Math.sin((Math.PI * localT) / noteDur);
      sample = Math.sin(2 * Math.PI * notes[noteIdx] * t) * env * 0.65;
    }
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  chimeUrl = URL.createObjectURL(blob);
  return chimeUrl;
}

function getChimeAudio() {
  if (typeof Audio === 'undefined') return null;
  if (!chimeAudio) {
    const url = getChimeUrl();
    if (!url) return null;
    chimeAudio = new Audio(url);
    chimeAudio.preload = 'auto';
  }
  return chimeAudio;
}

export function unlockAudio() {
  if (unlocked && audioCtx?.state === 'running') return;

  const ctx = getAudioContext();
  if (ctx) {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      // Silent 1-sample buffer unlocks WebAudio on iOS Safari & Android Chrome
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
    } catch {
      // ignore
    }
  }

  const audio = getChimeAudio();
  if (audio && !unlocked) {
    const prevMuted = audio.muted;
    audio.muted = true;
    audio
      .play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = prevMuted;
        unlocked = true;
      })
      .catch(() => {
        audio.muted = prevMuted;
      });
  }
}

export function playAlarmChime() {
  // Vibrate on supported mobile devices
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([300, 150, 300, 150, 400]);
    } catch {
      // ignore
    }
  }

  // Primary: HTML5 Audio WAV (reliable on Android Chrome & iOS)
  const audio = getChimeAudio();
  if (audio) {
    try {
      audio.muted = false;
      audio.volume = 1.0;
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          playWebAudioFallback();
        });
      }
      return;
    } catch {
      // fall through to Web Audio API
    }
  }

  playWebAudioFallback();
}

function playWebAudioFallback() {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  const now = ctx.currentTime;
  const notes = [880, 1046.5, 1318.5];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.16);

    gain.gain.setValueAtTime(0.001, now + idx * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.35, now + idx * 0.16 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + idx * 0.16);
    osc.stop(now + idx * 0.16 + 0.38);
  });
}

export function startAlarmLoop() {
  if (alarmIntervalId) return;
  playAlarmChime();
  alarmIntervalId = setInterval(() => {
    playAlarmChime();
  }, 3000);
}

export function stopAlarmLoop() {
  if (alarmIntervalId) {
    clearInterval(alarmIntervalId);
    alarmIntervalId = null;
  }
  if (chimeAudio) {
    try {
      chimeAudio.pause();
      chimeAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(0);
    } catch {
      // ignore
    }
  }
}
