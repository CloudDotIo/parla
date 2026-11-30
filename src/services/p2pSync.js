import {
  packCompactPayload,
  validateAndUnpackPayload,
  MAX_SYNC_BYTES,
} from '../utils/syncCode.js';

/**
 * Direktes Browser-zu-Browser-Sync über WebRTC DataChannels (ohne eigenen Server / ohne Datenbank).
 *
 * Sicherheitskonzept:
 * 1. Kryptografisch zufälliger 6-stelliger Einmal-Code (`crypto.getRandomValues`).
 * 2. Harte Lebensdauer von 120 Sekunden; Kanal schließt sofort nach 1 Übertragung oder Ablehnung.
 * 3. Mutual Verification Code (4-stelliger SHA-256-Prüfcode auf beiden Geräten gegen Verwechslung/MITM).
 * 4. Sender-Freigabepflicht: Gerät 1 sendet erst Daten, nachdem der Nutzer aktiv bestätigt hat.
 * 5. Strikte Größen- (32 KB) & Whitelist-Schema-Prüfung auf Gerät 2 vor der Vorschau.
 */

export const SYNC_TTL_SECONDS = 120;

const VERIFY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function randomDigits(length = 6) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String(bytes[i] % 10);
  }
  return out;
}

function randomHexNonce(byteLength = 12) {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function deriveVerifyCode(sixDigitCode, senderNonce, receiverNonce) {
  const input = `parla-v1:${sixDigitCode}:${senderNonce}:${receiverNonce}`;
  const encoded = new TextEncoder().encode(input);
  let hashBytes;

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', encoded);
    hashBytes = new Uint8Array(buf);
  } else {
    // Fallback ohne SubtleCrypto (z. B. unsichere HTTP-IP im LAN)
    hashBytes = new Uint8Array(4);
    for (let i = 0; i < encoded.length; i++) {
      hashBytes[i % 4] = (hashBytes[i % 4] * 31 + encoded[i]) & 0xff;
    }
  }

  const chars = Array.from({ length: 4 }, (_, i) => {
    return VERIFY_ALPHABET[hashBytes[i] % VERIFY_ALPHABET.length];
  });
  return `${chars[0]}${chars[1]}-${chars[2]}${chars[3]}`;
}

function buildPeerId(languageId, sixDigitCode) {
  return `parla-sync-v1-${languageId}-${sixDigitCode}`;
}

export function formatSixDigitCode(code) {
  const digits = String(code || '').replace(/\D/g, '').slice(0, 6);
  return digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
}

async function loadPeerClass() {
  const mod = await import('peerjs');
  return mod.default || mod.Peer;
}

/**
 * Startet eine temporäre Sender-Sitzung auf Gerät 1.
 * Gibt ein Controller-Objekt mit `approve()`, `reject()` und `destroy()` zurück.
 */
export async function createP2PSenderSession({
  languageId,
  snapshot,
  onStatusChange,
  onError,
}) {
  const Peer = await loadPeerClass();
  const code = randomDigits(6);
  const peerId = buildPeerId(languageId, code);
  const compactPayload = packCompactPayload(snapshot);

  const peer = new Peer(peerId, { debug: 0 });
  let activeConn = null;
  let closed = false;
  let hasIncomingRequest = false;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearTimeout(ttlTimer);
    try {
      activeConn?.close();
    } catch {
      // ignore
    }
    try {
      peer.destroy();
    } catch {
      // ignore
    }
  };

  const ttlTimer = setTimeout(() => {
    if (!closed) {
      cleanup();
      onStatusChange({ state: 'expired', code });
    }
  }, SYNC_TTL_SECONDS * 1000);

  peer.on('open', () => {
    if (closed) return;
    onStatusChange({ state: 'waiting', code });
  });

  peer.on('connection', (conn) => {
    // Nur eine einzige Verbindung gleichzeitig zulassen (Single-Use-Schutz)
    if (closed || hasIncomingRequest) {
      try {
        conn.close();
      } catch {
        // ignore
      }
      return;
    }

    hasIncomingRequest = true;
    activeConn = conn;

    conn.on('data', async (msg) => {
      if (closed || !msg || typeof msg !== 'object') return;

      if (
        msg.type === 'hello' &&
        msg.v === 1 &&
        msg.languageId === languageId &&
        typeof msg.nonce === 'string' &&
        msg.nonce.length >= 12 &&
        msg.nonce.length <= 64
      ) {
        const senderNonce = randomHexNonce(12);
        const verifyCode = await deriveVerifyCode(code, senderNonce, msg.nonce);
        conn.send({ type: 'challenge', v: 1, nonce: senderNonce });
        onStatusChange({ state: 'awaiting_approval', code, verifyCode });
        return;
      }

      if (msg.type === 'ack') {
        onStatusChange({ state: 'sent', code });
        setTimeout(cleanup, 350);
      }
    });

    conn.on('close', () => {
      if (!closed) {
        hasIncomingRequest = false;
        activeConn = null;
        onStatusChange({ state: 'waiting', code });
      }
    });

    conn.on('error', () => {
      if (!closed) {
        cleanup();
        onError('Verbindung zum zweiten Gerät unterbrochen. Nutze alternativ QR oder Offline-Code.');
      }
    });
  });

  peer.on('error', (err) => {
    if (closed) return;
    cleanup();
    if (err?.type === 'unavailable-id') {
      onError('Dieser Zufallscode war kurz belegt – tippe bitte einfach auf „Neuen Code erzeugen“.');
      return;
    }
    onError(
      'Direktverbindung konnte nicht aufgebaut werden (evtl. blockiert das WLAN WebRTC). Nutze einfach den QR-Link oder Offline-Code.'
    );
  });

  return {
    code,
    approve() {
      if (closed || !activeConn) return;
      const serialized = JSON.stringify(compactPayload);
      if (new TextEncoder().encode(serialized).length > MAX_SYNC_BYTES) {
        onError('Fortschrittsdaten überschreiten das 32-KB-Limit.');
        cleanup();
        return;
      }
      onStatusChange({ state: 'sending', code });
      activeConn.send({ type: 'payload', v: 1, data: compactPayload });
    },
    reject() {
      if (closed) return;
      try {
        activeConn?.send({ type: 'rejected' });
      } catch {
        // ignore
      }
      cleanup();
      onStatusChange({ state: 'rejected', code });
    },
    destroy: cleanup,
  };
}

/**
 * Verbindet Gerät 2 per 6-stelligem Code mit Gerät 1 und validiert den empfangenen Stand.
 */
export async function createP2PReceiverSession({
  languageId,
  sixDigitCode,
  onStatusChange,
  onReceiveSnapshot,
  onError,
}) {
  const digits = String(sixDigitCode || '').replace(/\D/g, '');
  if (digits.length !== 6) {
    onError('Bitte gib genau 6 Ziffern ein.');
    return { destroy() {} };
  }

  const Peer = await loadPeerClass();
  const targetPeerId = buildPeerId(languageId, digits);
  const receiverNonce = randomHexNonce(12);
  const peer = new Peer({ debug: 0 });
  let closed = false;
  let conn = null;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearTimeout(connectTimer);
    try {
      conn?.close();
    } catch {
      // ignore
    }
    try {
      peer.destroy();
    } catch {
      // ignore
    }
  };

  const connectTimer = setTimeout(() => {
    if (!closed) {
      cleanup();
      onError('Zeitüberschreitung: Prüfe den 6-stelligen Code oder nutze den Offline-Code.');
    }
  }, 35_000);

  onStatusChange({ state: 'connecting' });

  peer.on('open', () => {
    if (closed) return;
    conn = peer.connect(targetPeerId, { reliable: true, serialization: 'json' });

    conn.on('open', () => {
      if (closed) return;
      conn.send({ type: 'hello', v: 1, languageId, nonce: receiverNonce });
    });

    conn.on('data', async (msg) => {
      if (closed || !msg || typeof msg !== 'object') return;

      if (
        msg.type === 'challenge' &&
        msg.v === 1 &&
        typeof msg.nonce === 'string' &&
        msg.nonce.length >= 12 &&
        msg.nonce.length <= 64
      ) {
        clearTimeout(connectTimer);
        const verifyCode = await deriveVerifyCode(digits, msg.nonce, receiverNonce);
        onStatusChange({ state: 'waiting_sender_approval', verifyCode });
        return;
      }

      if (msg.type === 'rejected') {
        cleanup();
        onError('Übertragung wurde auf dem ersten Gerät abgelehnt.');
        return;
      }

      if (msg.type === 'payload' && msg.v === 1) {
        try {
          const validated = validateAndUnpackPayload(msg.data, languageId);
          conn.send({ type: 'ack' });
          onStatusChange({ state: 'received' });
          onReceiveSnapshot(validated);
          setTimeout(cleanup, 300);
        } catch (err) {
          cleanup();
          onError(err?.message || 'Empfangene Daten waren ungültig und wurden blockiert.');
        }
      }
    });

    conn.on('error', () => {
      if (!closed) {
        cleanup();
        onError('Verbindung fehlgeschlagen. Prüfe den Code oder nutze QR / Offline-Code.');
      }
    });
  });

  peer.on('error', (err) => {
    if (closed) return;
    cleanup();
    if (err?.type === 'peer-unavailable') {
      onError('Kein aktives Gerät mit diesem 6-stelligen Code gefunden (evtl. abgelaufen).');
      return;
    }
    onError(
      'Verbindung nicht möglich (evtl. blockiert das Netz WebRTC). Nutze alternativ QR oder Offline-Code.'
    );
  });

  return { destroy: cleanup };
}
