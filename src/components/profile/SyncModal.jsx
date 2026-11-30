import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Clock,
  Copy,
  Download,
  Link2,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import {
  encodeSyncCode,
  decodeSyncCode,
  buildSyncShareUrl,
} from '../../utils/syncCode.js';
import {
  createP2PSenderSession,
  createP2PReceiverSession,
  formatSixDigitCode,
  SYNC_TTL_SECONDS,
} from '../../services/p2pSync.js';
import { calculateLevel, getRankInfo } from '../../utils/gamification.js';

export function SyncModal({
  open,
  initialCode = null,
  language,
  getExportSnapshot,
  onImportSnapshot,
  onClose,
}) {
  const [tab, setTab] = useState(initialCode ? 'offline' : 'live'); // 'live' | 'qr' | 'offline'
  const [liveRole, setLiveRole] = useState('send'); // 'send' | 'receive'

  // --- Live 6-Digit P2P State ---
  const sessionRef = useRef(null);
  const [liveStatus, setLiveStatus] = useState({ state: 'idle' });
  const [liveError, setLiveError] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(SYNC_TTL_SECONDS);
  const [digitInput, setDigitInput] = useState('');
  const [liveReceivedSnapshot, setLiveReceivedSnapshot] = useState(null);

  // --- QR & Offline Code State ---
  const [exportCode, setExportCode] = useState('');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedKind, setCopiedKind] = useState(null); // 'code' | 'link' | null
  const [offlineMode, setOfflineMode] = useState(initialCode ? 'import' : 'export');
  const [importInput, setImportInput] = useState(initialCode || '');
  const [decodedPreview, setDecodedPreview] = useState(null);
  const [importError, setImportError] = useState(null);
  const [importSuccess, setImportSuccess] = useState(false);

  const destroyLiveSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.destroy();
      sessionRef.current = null;
    }
  }, []);

  // Aufräumen beim Schließen oder Tab-Wechsel
  useEffect(() => {
    if (!open || tab !== 'live') {
      destroyLiveSession();
    }
    return () => {
      destroyLiveSession();
    };
  }, [open, tab, destroyLiveSession]);

  // Countdown für den 6-stelligen Sender-Code
  useEffect(() => {
    if (liveStatus.state !== 'waiting' && liveStatus.state !== 'awaiting_approval') return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [liveStatus.state]);

  // Offline-Code & QR-Code bei Bedarf generieren (100 % lokal im Browser)
  useEffect(() => {
    if (!open || (tab !== 'qr' && tab !== 'offline')) return;
    let active = true;

    encodeSyncCode(getExportSnapshot())
      .then(async (code) => {
        if (!active) return;
        setExportCode(code);

        if (tab === 'qr') {
          const QRCode = await import('qrcode');
          const shareUrl = buildSyncShareUrl(code);
          const url = await QRCode.toDataURL(shareUrl, {
            width: 392,
            margin: 1,
            color: { dark: '#241E1A', light: '#FFFDF9' },
            errorCorrectionLevel: 'M',
          });
          if (active) setQrDataUrl(url);
        }
      })
      .catch(() => {
        if (active) setExportCode('');
      });

    return () => {
      active = false;
    };
  }, [open, tab, getExportSnapshot]);

  // Wenn ein QR-/Direkt-Link (#sync=...) geöffnet wurde, sofort validieren
  useEffect(() => {
    if (!open || !initialCode) return;
    let active = true;
    decodeSyncCode(initialCode, language.id)
      .then((snap) => {
        if (active) {
          setDecodedPreview(snap);
          setImportError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setDecodedPreview(null);
          setImportError(err.message);
        }
      });
    return () => {
      active = false;
    };
  }, [open, initialCode, language.id]);

  if (!open || typeof document === 'undefined') return null;

  const handleClose = () => {
    destroyLiveSession();
    setLiveStatus({ state: 'idle' });
    setLiveError(null);
    setLiveReceivedSnapshot(null);
    setImportSuccess(false);
    onClose();
  };

  // --- Live P2P Sender starten ---
  const handleStartSender = async () => {
    destroyLiveSession();
    setLiveError(null);
    setLiveReceivedSnapshot(null);
    setSecondsLeft(SYNC_TTL_SECONDS);
    setLiveStatus({ state: 'starting' });

    try {
      sessionRef.current = await createP2PSenderSession({
        languageId: language.id,
        snapshot: getExportSnapshot(),
        onStatusChange: (next) => setLiveStatus(next),
        onError: (msg) => {
          setLiveError(msg);
          setLiveStatus({ state: 'idle' });
        },
      });
    } catch {
      setLiveError('Live-Modus konnte nicht gestartet werden. Nutze alternativ QR oder Offline-Code.');
      setLiveStatus({ state: 'idle' });
    }
  };

  // --- Live P2P Receiver verbinden ---
  const handleConnectReceiver = async () => {
    destroyLiveSession();
    setLiveError(null);
    setLiveReceivedSnapshot(null);
    setImportSuccess(false);

    try {
      sessionRef.current = await createP2PReceiverSession({
        languageId: language.id,
        sixDigitCode: digitInput,
        onStatusChange: (next) => setLiveStatus(next),
        onReceiveSnapshot: (snapshot) => setLiveReceivedSnapshot(snapshot),
        onError: (msg) => {
          setLiveError(msg);
          setLiveStatus({ state: 'idle' });
        },
      });
    } catch {
      setLiveError('Verbindung fehlgeschlagen. Nutze alternativ QR oder Offline-Code.');
      setLiveStatus({ state: 'idle' });
    }
  };

  const handleCopyText = async (text, kind) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKind(kind);
      setTimeout(() => setCopiedKind(null), 2200);
    } catch {
      setCopiedKind(null);
    }
  };

  const handleOfflineInputChange = async (value) => {
    setImportInput(value);
    setImportSuccess(false);

    if (!value.trim()) {
      setDecodedPreview(null);
      setImportError(null);
      return;
    }

    try {
      const snapshot = await decodeSyncCode(value, language.id);
      setDecodedPreview(snapshot);
      setImportError(null);
    } catch (err) {
      setDecodedPreview(null);
      setImportError(err.message);
    }
  };

  const handleApplySnapshot = (snapshot) => {
    if (!snapshot) return;
    onImportSnapshot(snapshot);
    setImportSuccess(true);
    setTimeout(() => {
      handleClose();
    }, 850);
  };

  const renderSnapshotPreview = (snap) => {
    if (!snap) return null;
    const lvl = calculateLevel(snap.xp).level;
    const rank = getRankInfo(snap.elo, language.ranks).current;
    const count = snap.completedLessons.length;
    return (
      <div className="sync-preview animate-enter">
        Empfangener Stand: <strong>{rank?.name} ({snap.elo} Elo)</strong> · Level {lvl} ·{' '}
        {snap.xp} XP · {count} {count === 1 ? 'Lektion' : 'Lektionen'}
      </div>
    );
  };

  const formattedTimer = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return createPortal(
    <div className="modal-backdrop animate-enter" role="dialog" aria-modal="true" onClick={handleClose}>
      <div
        className="modal-card"
        style={{ maxWidth: '410px', maxHeight: '90dvh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={19} style={{ color: 'var(--accent)' }} />
            <span>Gerätewechsel</span>
          </h3>
          <button type="button" onClick={handleClose} className="icon-btn" aria-label="Schließen">
            <X size={20} />
          </button>
        </div>

        <div className="sync-tabs sync-tabs--3" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'live'}
            onClick={() => {
              setTab('live');
              setLiveError(null);
            }}
            className={`sync-tab ${tab === 'live' ? 'is-active' : ''}`}
          >
            6-Stellen Live
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'qr'}
            onClick={() => setTab('qr')}
            className={`sync-tab ${tab === 'qr' ? 'is-active' : ''}`}
          >
            QR & Link
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'offline'}
            onClick={() => setTab('offline')}
            className={`sync-tab ${tab === 'offline' ? 'is-active' : ''}`}
          >
            Offline-Code
          </button>
        </div>

        {/* === TAB 1: 6-STELLIGER LIVE-CODE (WEBRTC P2P, KEIN EIGENER SERVER) === */}
        {tab === 'live' && (
          <>
            <div className="sync-subtabs">
              <button
                type="button"
                onClick={() => {
                  destroyLiveSession();
                  setLiveRole('send');
                  setLiveStatus({ state: 'idle' });
                  setLiveError(null);
                  setLiveReceivedSnapshot(null);
                }}
                className={`sync-subtab ${liveRole === 'send' ? 'is-active' : ''}`}
              >
                Senden (Gerät 1)
              </button>
              <button
                type="button"
                onClick={() => {
                  destroyLiveSession();
                  setLiveRole('receive');
                  setLiveStatus({ state: 'idle' });
                  setLiveError(null);
                  setLiveReceivedSnapshot(null);
                }}
                className={`sync-subtab ${liveRole === 'receive' ? 'is-active' : ''}`}
              >
                Empfangen (Gerät 2)
              </button>
            </div>

            {liveRole === 'send' ? (
              <>
                {liveStatus.state === 'idle' && (
                  <>
                    <p className="modal-desc">
                      Erzeuge einen 6-stelligen Einmal-Code und tippe ihn auf deinem zweiten Gerät
                      ein. Die Übertragung läuft direkt von Browser zu Browser ohne Datenbank.
                    </p>
                    <button
                      type="button"
                      onClick={handleStartSender}
                      className="btn btn--primary btn--full"
                    >
                      <Wifi size={18} />
                      <span>6-stelligen Code erzeugen</span>
                    </button>
                  </>
                )}

                {liveStatus.state === 'starting' && (
                  <div className="sync-big-code-card">
                    <Loader2 size={28} className="animate-spin" style={{ color: 'var(--accent)' }} />
                    <span className="modal-desc">Erzeuge sicheren Einmal-Kanal…</span>
                  </div>
                )}

                {liveStatus.state === 'waiting' && (
                  <div className="sync-big-code-card animate-enter">
                    <div className="task-kicker">Code auf Gerät 2 eingeben</div>
                    <div className="sync-big-code">{formatSixDigitCode(liveStatus.code)}</div>
                    <div className="sync-countdown">
                      <Clock size={13} />
                      <span>Gültig für {formattedTimer} · Warte auf Verbindung…</span>
                    </div>
                  </div>
                )}

                {liveStatus.state === 'awaiting_approval' && (
                  <div className="sync-verify-box animate-enter">
                    <div className="task-kicker" style={{ color: 'var(--gold-ink)' }}>
                      Verbindungsanfrage erkannt
                    </div>
                    <p className="modal-desc" style={{ margin: 0 }}>
                      Prüfe, ob auf deinem zweiten Gerät derselbe Prüfcode steht:
                    </p>
                    <div className="sync-verify-code">{liveStatus.verifyCode}</div>
                    <div className="modal-actions" style={{ marginTop: '4px' }}>
                      <button
                        type="button"
                        onClick={() => sessionRef.current?.reject()}
                        className="btn btn--secondary btn--sm"
                      >
                        Ablehnen
                      </button>
                      <button
                        type="button"
                        onClick={() => sessionRef.current?.approve()}
                        className="btn btn--success btn--sm"
                      >
                        Freigeben
                      </button>
                    </div>
                  </div>
                )}

                {liveStatus.state === 'sending' && (
                  <div className="sync-big-code-card">
                    <Loader2 size={24} className="animate-spin" style={{ color: 'var(--success)' }} />
                    <span className="modal-desc">Übertrage Lernstand verschlüsselt…</span>
                  </div>
                )}

                {liveStatus.state === 'sent' && (
                  <div className="sync-preview animate-enter">
                    ✓ Lernstand erfolgreich übertragen! Der Einmal-Code wurde sofort geschlossen.
                  </div>
                )}

                {(liveStatus.state === 'expired' || liveStatus.state === 'rejected') && (
                  <>
                    <div className="sync-error">
                      {liveStatus.state === 'expired'
                        ? 'Code nach 2 Minuten automatisch abgelaufen.'
                        : 'Anfrage abgelehnt und Kanal geschlossen.'}
                    </div>
                    <button
                      type="button"
                      onClick={handleStartSender}
                      className="btn btn--secondary btn--full btn--sm"
                    >
                      <RefreshCw size={15} />
                      <span>Neuen Code erzeugen</span>
                    </button>
                  </>
                )}
              </>
            ) : (
              <>
                {!liveReceivedSnapshot && (
                  <>
                    <p className="modal-desc">
                      Gib den 6-stelligen Code von deinem ersten Gerät ein:
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={7}
                      value={formatSixDigitCode(digitInput)}
                      onChange={(e) => setDigitInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000 000"
                      className="sync-digit-input"
                      aria-label="6-stelliger Sync-Code"
                      disabled={
                        liveStatus.state === 'connecting' ||
                        liveStatus.state === 'waiting_sender_approval'
                      }
                    />

                    {liveStatus.state === 'waiting_sender_approval' ? (
                      <div className="sync-verify-box animate-enter">
                        <div className="task-kicker" style={{ color: 'var(--gold-ink)' }}>
                          Verbunden · Warte auf Freigabe
                        </div>
                        <div className="sync-verify-code">{liveStatus.verifyCode}</div>
                        <p className="modal-desc" style={{ margin: 0 }}>
                          Tippe auf Gerät 1 auf <strong>„Freigeben“</strong>, wenn dieser Prüfcode
                          übereinstimmt.
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleConnectReceiver}
                        disabled={digitInput.length !== 6 || liveStatus.state === 'connecting'}
                        className="btn btn--primary btn--full"
                      >
                        {liveStatus.state === 'connecting' ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : (
                          <Wifi size={18} />
                        )}
                        <span>
                          {liveStatus.state === 'connecting' ? 'Verbinde…' : 'Mit Gerät 1 verbinden'}
                        </span>
                      </button>
                    )}
                  </>
                )}

                {liveReceivedSnapshot && !importSuccess && (
                  <>
                    {renderSnapshotPreview(liveReceivedSnapshot)}
                    <button
                      type="button"
                      onClick={() => handleApplySnapshot(liveReceivedSnapshot)}
                      className="btn btn--success btn--full"
                    >
                      <Download size={18} />
                      <span>Fortschritt übernehmen</span>
                    </button>
                  </>
                )}

                {importSuccess && (
                  <div className="sync-preview animate-enter">
                    ✓ Lernstand erfolgreich übernommen!
                  </div>
                )}
              </>
            )}

            {liveError && (
              <div className="sync-error">
                <div>{liveError}</div>
                <button
                  type="button"
                  onClick={() => setTab('offline')}
                  className="subtle-toggle"
                  style={{ marginTop: '8px' }}
                >
                  Zum Offline-Code wechseln
                </button>
              </div>
            )}

            <div className="sync-security-note">
              <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: '1px', color: 'var(--success)' }} />
              <span>
                DTLS-verschlüsselt, 2 Min gültig, Freigabe-Pflicht & strikte Whitelist-Prüfung (max.
                32 KB, keine fremden Felder).
              </span>
            </div>
          </>
        )}

        {/* === TAB 2: QR-CODE & DIREKT-LINK (100 % OFFLINE / KEIN SERVER) === */}
        {tab === 'qr' && (
          <>
            <p className="modal-desc">
              Scanne den QR-Code einfach mit der Kamera deines zweiten Geräts oder teile den
              Direkt-Link – funktioniert komplett ohne Server.
            </p>

            <div className="sync-qr-frame">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="Parla Sync QR-Code" className="sync-qr-img" />
              ) : (
                <div style={{ padding: '48px 0' }}>
                  <QrCode size={36} style={{ color: 'var(--ink-muted)' }} />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleCopyText(buildSyncShareUrl(exportCode), 'link')}
              disabled={!exportCode}
              className={`btn btn--full ${copiedKind === 'link' ? 'btn--success' : 'btn--primary'}`}
            >
              {copiedKind === 'link' ? <Check size={18} /> : <Link2 size={18} />}
              <span>{copiedKind === 'link' ? 'Direkt-Link kopiert!' : 'Direkt-Link kopieren'}</span>
            </button>
          </>
        )}

        {/* === TAB 3: OFFLINE-CODE FALLBACK === */}
        {tab === 'offline' && (
          <>
            <div className="sync-subtabs">
              <button
                type="button"
                onClick={() => setOfflineMode('export')}
                className={`sync-subtab ${offlineMode === 'export' ? 'is-active' : ''}`}
              >
                Code kopieren
              </button>
              <button
                type="button"
                onClick={() => setOfflineMode('import')}
                className={`sync-subtab ${offlineMode === 'import' ? 'is-active' : ''}`}
              >
                Code einfügen
              </button>
            </div>

            {offlineMode === 'export' ? (
              <>
                <p className="modal-desc">
                  Kompakter Offline-Code als Fallback (z. B. wenn das WLAN WebRTC blockiert).
                </p>
                <div className="sync-code-box" aria-label="Offline-Transfer-Code">
                  {exportCode || 'Erzeuge Code…'}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyText(exportCode, 'code')}
                  disabled={!exportCode}
                  className={`btn btn--full ${copiedKind === 'code' ? 'btn--success' : 'btn--primary'}`}
                >
                  {copiedKind === 'code' ? <Check size={18} /> : <Copy size={18} />}
                  <span>{copiedKind === 'code' ? 'Code kopiert!' : 'Offline-Code kopieren'}</span>
                </button>
              </>
            ) : (
              <>
                <p className="modal-desc">
                  Füge hier einen Offline-Code (<code>PARLA1-…</code>) oder Direkt-Link ein:
                </p>
                <textarea
                  value={importInput}
                  onChange={(e) => handleOfflineInputChange(e.target.value)}
                  placeholder="PARLA1-…"
                  className="sync-textarea"
                  aria-label="Offline-Code einfügen"
                />

                {importError && <div className="sync-error">{importError}</div>}
                {decodedPreview && !importSuccess && renderSnapshotPreview(decodedPreview)}
                {importSuccess && (
                  <div className="sync-preview animate-enter">
                    ✓ Lernstand erfolgreich übernommen!
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleApplySnapshot(decodedPreview)}
                  disabled={!decodedPreview || importSuccess}
                  className="btn btn--success btn--full"
                >
                  <Download size={18} />
                  <span>Fortschritt übernehmen</span>
                </button>
              </>
            )}
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
