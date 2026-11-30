/**
 * Sicherheitsgehärtete Serialisierung, Whitelist-Validierung & Offline-Transfer-Codes.
 *
 * Wird sowohl für den 6-stelligen WebRTC-Live-Transfer als auch für QR-Direktlinks
 * und den Offline-Fallback-Code (`PARLA1-...`) verwendet.
 */

const PREFIX = 'PARLA1-';
export const MAX_SYNC_BYTES = 32_768; // 32 KB Schutz gegen DoS / übergroße Payloads

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const SAFE_ID_RE = /^[a-z0-9_]{1,48}$/i;
const SAFE_MISTAKE_ID_RE = /^[a-z0-9_.-]{1,64}$/i;
const SAFE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function clampInt(value, min, max, fallback) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function sanitizeLabel(text, fallback = '') {
  if (typeof text !== 'string') return fallback;
  const cleaned = Array.from(text)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim();
  return cleaned.slice(0, 120) || fallback;
}

/**
 * Erzeugt ein minimales, bereinigtes Payload-Objekt für Transfer (P2P, QR & Offline-Code).
 */
export function packCompactPayload(snapshot) {
  const compactCompletions = {};
  let lessonCount = 0;
  Object.entries(snapshot.lessonCompletions || {}).forEach(([id, count]) => {
    if (lessonCount >= 200 || FORBIDDEN_KEYS.has(id) || !SAFE_ID_RE.test(id)) return;
    const safeCount = clampInt(count, 0, 999, 0);
    if (safeCount > 0) {
      compactCompletions[id] = safeCount;
      lessonCount += 1;
    }
  });

  const compactActivity = {};
  let dateCount = 0;
  Object.entries(snapshot.dailyActivity || {}).forEach(([dateKey, mins]) => {
    if (dateCount >= 400 || FORBIDDEN_KEYS.has(dateKey) || !SAFE_DATE_RE.test(dateKey)) return;
    const safeMins = clampInt(mins, 0, 1440, 0);
    if (safeMins > 0) {
      compactActivity[dateKey] = safeMins;
      dateCount += 1;
    }
  });

  const compactDecks = {};
  let deckCount = 0;
  Object.entries(snapshot.deckProgress || {}).forEach(([id, entry]) => {
    if (deckCount >= 300 || FORBIDDEN_KEYS.has(id) || !SAFE_ID_RE.test(id)) return;
    const lvl = clampInt(typeof entry === 'number' ? entry : entry?.level, 0, 3, 0);
    if (lvl > 0) {
      compactDecks[id] = lvl;
      deckCount += 1;
    }
  });

  const compactMistakes = {};
  let mistakeCount = 0;
  Object.entries(snapshot.mistakeStats || {}).forEach(([id, entry]) => {
    if (mistakeCount >= 100 || FORBIDDEN_KEYS.has(id) || !SAFE_MISTAKE_ID_RE.test(id)) return;
    const count = clampInt(typeof entry === 'number' ? entry : entry?.count, 0, 999, 0);
    const label = sanitizeLabel(typeof entry === 'object' ? entry?.label : id, id);
    if (count > 0) {
      compactMistakes[id] = [count, label];
      mistakeCount += 1;
    }
  });

  const rawPrefs = isPlainObject(snapshot.preferences) ? snapshot.preferences : {};
  const compactPrefs = {
    darkMode: Boolean(rawPrefs.darkMode),
    slowSpeech: Boolean(rawPrefs.slowSpeech),
    soundEffects: rawPrefs.soundEffects !== false,
  };

  return {
    v: 1,
    l: typeof snapshot.languageId === 'string' && SAFE_ID_RE.test(snapshot.languageId)
      ? snapshot.languageId
      : 'it',
    x: clampInt(snapshot.xp, 0, 500_000, 0),
    e: clampInt(snapshot.elo, 700, 3_000, 800),
    c: compactCompletions,
    d: compactActivity,
    k: compactDecks,
    m: compactMistakes,
    p: compactPrefs,
  };
}

/**
 * Strikte Whitelist-Validierung eines empfangenen Payloads (P2P oder Offline-Code).
 * Schützt gegen Prototype Pollution, übergroße Objekte, manipulierte Datentypen und Fremd-Daten.
 */
export function validateAndUnpackPayload(payload, expectedLanguageId = 'it') {
  if (!isPlainObject(payload)) {
    throw new Error('Ungültiges Datenformat.');
  }

  const serializedSize = new TextEncoder().encode(JSON.stringify(payload)).length;
  if (serializedSize > MAX_SYNC_BYTES) {
    throw new Error('Übertragene Daten überschreiten das Sicherheitslimit.');
  }

  if (payload.v !== 1 || typeof payload.x !== 'number') {
    throw new Error('Keine gültigen Parla-Fortschrittsdaten enthalten.');
  }

  if (typeof payload.l !== 'string' || !SAFE_ID_RE.test(payload.l)) {
    throw new Error('Ungültige Sprachkennung im Transfer.');
  }

  if (payload.l !== expectedLanguageId) {
    throw new Error(
      `Diese Daten gehören zur Sprache „${payload.l}“, nicht zu „${expectedLanguageId}“.`
    );
  }

  const lessonCompletions = {};
  if (isPlainObject(payload.c)) {
    let count = 0;
    for (const key of Object.keys(payload.c)) {
      if (count >= 200) break;
      if (FORBIDDEN_KEYS.has(key) || !SAFE_ID_RE.test(key)) continue;
      const val = clampInt(payload.c[key], 0, 999, 0);
      if (val > 0) {
        lessonCompletions[key] = val;
        count += 1;
      }
    }
  }

  const dailyActivity = {};
  if (isPlainObject(payload.d)) {
    let count = 0;
    for (const key of Object.keys(payload.d)) {
      if (count >= 400) break;
      if (FORBIDDEN_KEYS.has(key) || !SAFE_DATE_RE.test(key)) continue;
      const val = clampInt(payload.d[key], 0, 1440, 0);
      if (val > 0) {
        dailyActivity[key] = val;
        count += 1;
      }
    }
  }

  const deckProgress = {};
  if (isPlainObject(payload.k)) {
    let count = 0;
    for (const key of Object.keys(payload.k)) {
      if (count >= 300) break;
      if (FORBIDDEN_KEYS.has(key) || !SAFE_ID_RE.test(key)) continue;
      const level = clampInt(payload.k[key], 0, 3, 0);
      if (level > 0) {
        deckProgress[key] = { level };
        count += 1;
      }
    }
  }

  const mistakeStats = {};
  if (isPlainObject(payload.m)) {
    let count = 0;
    for (const key of Object.keys(payload.m)) {
      if (count >= 100) break;
      if (FORBIDDEN_KEYS.has(key) || !SAFE_MISTAKE_ID_RE.test(key)) continue;
      const tuple = payload.m[key];
      if (!Array.isArray(tuple)) continue;
      const errCount = clampInt(tuple[0], 0, 999, 0);
      if (errCount > 0) {
        mistakeStats[key] = {
          count: errCount,
          label: sanitizeLabel(tuple[1], key),
        };
        count += 1;
      }
    }
  }

  const preferences = {};
  if (isPlainObject(payload.p)) {
    if (typeof payload.p.darkMode === 'boolean') preferences.darkMode = payload.p.darkMode;
    if (typeof payload.p.slowSpeech === 'boolean') preferences.slowSpeech = payload.p.slowSpeech;
    if (typeof payload.p.soundEffects === 'boolean') preferences.soundEffects = payload.p.soundEffects;
  }

  return {
    languageId: payload.l,
    xp: clampInt(payload.x, 0, 500_000, 0),
    elo: clampInt(payload.e, 700, 3_000, 800),
    lessonCompletions,
    completedLessons: Object.keys(lessonCompletions),
    dailyActivity,
    deckProgress,
    mistakeStats,
    preferences,
  };
}

function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressString(text) {
  const raw = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'undefined') {
    return { compressed: false, bytes: raw };
  }
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return { compressed: true, bytes: new Uint8Array(buffer) };
}

async function decompressBytes(bytes, compressed) {
  if (bytes.length > MAX_SYNC_BYTES) {
    throw new Error('Code ist ungewöhnlich groß und wurde aus Sicherheitsgründen abgelehnt.');
  }
  if (!compressed) {
    return new TextDecoder().decode(bytes);
  }
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Dieser Browser unterstützt keine Dekompression.');
  }
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  if (buffer.byteLength > MAX_SYNC_BYTES) {
    throw new Error('Entpackte Daten überschreiten das Sicherheitslimit.');
  }
  return new TextDecoder().decode(new Uint8Array(buffer));
}

export async function encodeSyncCode(snapshot) {
  const payload = packCompactPayload(snapshot);
  const json = JSON.stringify(payload);
  const { compressed, bytes } = await compressString(json);
  const modeFlag = compressed ? 'Z' : 'R';
  return `${PREFIX}${modeFlag}${bytesToBase64Url(bytes)}`;
}

export async function decodeSyncCode(rawInput, expectedLanguageId = 'it') {
  let cleaned = String(rawInput || '').trim();

  // Falls jemand einen kompletten Direkt-Link (#sync=PARLA1-...) einfügt, Code extrahieren
  const hashMatch = cleaned.match(/#sync=(PARLA1-[A-Za-z0-9_-]+)/);
  if (hashMatch) {
    cleaned = hashMatch[1];
  } else {
    cleaned = cleaned.replace(/\s+/g, '');
  }

  if (cleaned.length > MAX_SYNC_BYTES) {
    throw new Error('Eingabe überschreitet die maximal erlaubte Länge.');
  }

  if (!cleaned.startsWith(PREFIX) || cleaned.length < PREFIX.length + 4) {
    throw new Error('Ungültiger Code. Ein Parla-Code beginnt mit „PARLA1-“.');
  }

  const modeFlag = cleaned[PREFIX.length];
  const encodedBody = cleaned.slice(PREFIX.length + 1);
  if (modeFlag !== 'Z' && modeFlag !== 'R') {
    throw new Error('Unbekanntes Code-Format.');
  }

  let payload;
  try {
    const bytes = base64UrlToBytes(encodedBody);
    const json = await decompressBytes(bytes, modeFlag === 'Z');
    payload = JSON.parse(json);
  } catch (err) {
    if (err?.message?.includes('Sicherheitslimit') || err?.message?.includes('Sicherheitsgründen')) {
      throw err;
    }
    throw new Error('Der Code konnte nicht gelesen werden – bitte prüfe, ob er vollständig kopiert wurde.');
  }

  return validateAndUnpackPayload(payload, expectedLanguageId);
}

/**
 * Baut einen direkten Share-/QR-Link, der den Code im URL-Hash trägt
 * (Hashes werden niemals an Webserver gesendet!).
 */
export function buildSyncShareUrl(code) {
  if (typeof window === 'undefined') return code;
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#sync=${encodeURIComponent(code)}`;
}

/**
 * Prüft beim Laden der Seite, ob ein `#sync=PARLA1-...` Hash übergeben wurde.
 */
export function extractSyncCodeFromHash() {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  const match = hash.match(/^#sync=([^&]+)$/);
  if (!match) return null;
  try {
    const decoded = decodeURIComponent(match[1]);
    return decoded.startsWith(PREFIX) ? decoded : null;
  } catch {
    return null;
  }
}
