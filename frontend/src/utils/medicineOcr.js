import { createWorker } from 'tesseract.js';

const NOISE_PATTERNS = [
  /^(rx|ip|bp|usp|mfg|exp|batch|b\.?\s*no|mrp|rs|inr|lot|lic|reg)/i,
  /\b(store in|keep out|reach of children|schedule\s*[a-z]|caution|warning|manufactured by|marketed by|composition|each\s+(tablet|capsule|film|ml)|dosage|directed by|physician)\b/i,
  /^[\d\s\-./:%]+$/,
];

let workerPromise = null;

async function getOcrWorker() {
  if (!workerPromise) {
    workerPromise = createWorker('eng').catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

async function resizeImageForOcr(imageSource, maxDim = 1024) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let objectUrl = null;

    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
        resolve(imageSource);
      }
    };

    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(imageSource);
    };

    if (imageSource instanceof File || imageSource instanceof Blob) {
      objectUrl = URL.createObjectURL(imageSource);
      img.src = objectUrl;
    } else {
      img.src = imageSource;
    }
  });
}

async function runOcrWithTimeout(imageSource, timeoutMs = 9000) {
  const resized = await resizeImageForOcr(imageSource);
  const ocrTask = (async () => {
    const worker = await getOcrWorker();
    const res = await worker.recognize(resized);
    return res?.data?.text || '';
  })();

  const timeoutTask = new Promise((_resolve, reject) => {
    setTimeout(() => reject(new Error('OCR_TIMEOUT')), timeoutMs);
  });

  return Promise.race([ocrTask, timeoutTask]);
}

export function extractMedicineNameCandidates(rawText) {
  if (!rawText) return { bestName: '', candidates: [] };

  const lines = rawText
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/[|~`*_]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((line) => line.length >= 3 && line.length <= 60)
    .filter((line) => /[a-zA-Z]{3,}/.test(line))
    .filter((line) => !NOISE_PATTERNS.some((re) => re.test(line)));

  const unique = [];
  const seen = new Set();
  for (const line of lines) {
    const key = line.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(line);
    }
  }

  const scored = [...unique].sort((a, b) => {
    const score = (s) => {
      let pts = 0;
      if (/\d+\s*(mg|mcg|g|ml|iu)\b/i.test(s)) pts += 3;
      if (/^[A-Z][a-zA-Z0-9\s\-+]{2,35}$/.test(s)) pts += 2;
      if (s.split(' ').length <= 4) pts += 2;
      return pts;
    };
    return score(b) - score(a);
  });

  return {
    bestName: scored[0] || '',
    candidates: scored.slice(0, 5),
  };
}

export async function recognizeMedicineName(imageSource) {
  const text = await runOcrWithTimeout(imageSource, 10000);
  return extractMedicineNameCandidates(text);
}

export function inferDocumentFromText(rawText, fileName = '') {
  const combined = `${fileName.replace(/[-_]/g, ' ')} ${rawText || ''}`.toLowerCase();

  let category = 'other';
  let fallbackTitle = 'Medical Document';

  if (/\b(blood|cbc|hemoglobin|glucose|sugar|lipid|thyroid|tsh|hba1c|urine|stool|pathology|diagnostic|lab|labrotary|laboratory|report|x-?ray|ultrasound|mri|ct scan|ecg)\b/i.test(combined)) {
    category = 'lab_report';
    if (/\b(blood|cbc|hemoglobin|hba1c|sugar|glucose|lipid)\b/i.test(combined)) {
      fallbackTitle = 'Blood Test Report';
    } else if (/\b(x-?ray|ultrasound|mri|ct scan|ecg)\b/i.test(combined)) {
      fallbackTitle = 'Scan / Imaging Report';
    } else {
      fallbackTitle = 'Lab Report';
    }
  } else if (/\b(discharge|admission|ipd|ward|surgery|summary)\b/i.test(combined)) {
    category = 'discharge_summary';
    fallbackTitle = 'Discharge Summary';
  } else if (/\b(insurance|policy|mediclaim|claim|tpa)\b/i.test(combined)) {
    category = 'insurance';
    fallbackTitle = 'Insurance Document';
  } else if (/\b(rx|prescription|dr\.|doctor|tablet|capsule|syrup|mg|dose|clinic|hospital)\b/i.test(combined)) {
    category = 'prescription';
    fallbackTitle = 'Doctor Prescription';
  }

  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/[|~`*_]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 4 && l.length <= 70 && /[a-zA-Z]{3,}/.test(l));

  const keywordLine = lines.find((l) =>
    /\b(report|prescription|blood|test|summary|insurance|cbc|thyroid|lipid|sugar|x-?ray|ecg|laboratory|pathology)\b/i.test(l)
  );

  // Clean filename fallback if OCR had no better line
  let cleanFileTitle = '';
  if (!keywordLine && fileName) {
    cleanFileTitle = fileName
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (cleanFileTitle.length > 2) {
      cleanFileTitle = cleanFileTitle.replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }

  const title = (keywordLine || (category !== 'other' ? fallbackTitle : cleanFileTitle || fallbackTitle)).slice(0, 150);
  const notesLine = lines.find((l) => l !== title && l.length >= 8) || '';

  return { title, category, notes: notesLine.slice(0, 200) };
}

export async function recognizeDocumentDetails(imageSource, fileName = '') {
  const text = await runOcrWithTimeout(imageSource, 8000);
  return inferDocumentFromText(text, fileName);
}
