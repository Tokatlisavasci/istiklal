import { GoogleGenAI } from '@google/genai';
import { Compass, Loader2, Square, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface GenieWorldModalProps {
  open: boolean;
  onClose: () => void;
}

type GenieKey =
  | 'key_w'
  | 'key_a'
  | 'key_s'
  | 'key_d'
  | 'arrow_up'
  | 'arrow_down'
  | 'arrow_left'
  | 'arrow_right';

interface ActiveSessionHandle {
  sendKey: (action: 'key_down' | 'key_up', input: GenieKey) => Promise<void>;
  steerWorld: (text: string) => Promise<void>;
  stop: () => Promise<void>;
}

const DEFAULT_WORLD_PROMPT =
  'First-person continuous walking POV down Istanbul Istiklal Caddesi at golden twilight. Historic Pera stone facades, warm glowing cafes, cobblestones reflecting lantern light, a classic red nostalgic tramway gliding along steel rails ahead, authentic ambient city street footsteps and distant tram bell sound.';

const STEER_PRESETS = [
  {
    label: 'Yağmurlu Gece',
    prompt:
      'Gentle evening rain begins falling over Istiklal Caddesi, wet cobblestones reflecting warm amber café lights and tram headlights.',
  },
  {
    label: 'Nostaljik Tramvay',
    prompt:
      'The classic red Taksim-Tünel tramway glides right beside the camera with warm interior lights and brass bell ringing.',
  },
  {
    label: 'Galata Manzarası',
    prompt:
      'Walking toward Tünel Square as the illuminated stone Galata Tower rises above the rooftops in warm sunset mist.',
  },
];

export function GenieWorldModal({ open, onClose }: GenieWorldModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const sessionRef = useRef<ActiveSessionHandle | null>(null);
  const heldKeysRef = useRef<Set<GenieKey>>(new Set());

  const [status, setStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>(
    'idle',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(120);
  const [customSteer, setCustomSteer] = useState('');

  const stopSession = useCallback(async () => {
    const handle = sessionRef.current;
    sessionRef.current = null;
    heldKeysRef.current.clear();
    if (handle) {
      await handle.stop();
    }
    setStatus('idle');
  }, []);

  const startSession = useCallback(async () => {
    if (status === 'connecting' || status === 'live') return;
    setStatus('connecting');
    setErrorMsg(null);
    setRemainingSec(120);

    try {
      const resp = await fetch('/api/genie/session', { method: 'POST' });
      const data = (await resp.json()) as {
        interactionId?: string;
        authToken?: string;
        error?: string;
      };
      if (!resp.ok || !data.interactionId || !data.authToken) {
        throw new Error(
          data.error ||
            'Genie 4 oturumu başlatılamadı. Ücretli Gemini API anahtarı gerekiyor.',
        );
      }

      const videoEl = videoRef.current;
      if (!videoEl) {
        throw new Error('Video oynatıcısı hazır değil.');
      }

      const clientAi = new GoogleGenAI({
        apiKey: data.authToken,
        apiVersion: 'v1beta',
      });

      const session = await clientAi.interactions.connect(data.interactionId, {
        transport: 'webrtc',
      });
      session.transport.setVideoElement(videoEl);

      const ended = (async () => {
        try {
          for await (const event of session.receive()) {
            if (event.event_type === 'error') {
              setErrorMsg(
                event.error?.message ?? 'Genie 4 akış hatası oluştu.',
              );
              setStatus('error');
            } else if (event.event_type === 'interaction.completed') {
              setStatus('idle');
            }
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : String(err));
          setStatus('error');
        }
      })();

      await session.send({
        event_type: 'world_setup',
        world_prompt: { text: DEFAULT_WORLD_PROMPT },
      });

      const sendKey = (action: 'key_down' | 'key_up', input: GenieKey) =>
        session.send({ event_type: 'user_action', action, input });

      let cooldownUntil = 0;
      const steerWorld = async (text: string) => {
        if (Date.now() < cooldownUntil) return;
        cooldownUntil = Date.now() + 2000;
        for (let i = 0; i < 10; i++) {
          await session.send(text);
          await new Promise((r) => setTimeout(r, 150));
        }
      };

      const stop = async () => {
        try {
          await session.complete();
          await ended;
        } catch {
          session.detach();
        }
      };

      sessionRef.current = { sendKey, steerWorld, stop };
      setStatus('live');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setStatus('error');
    }
  }, [status]);

  // Countdown cap (120s max Genie 4 session)
  useEffect(() => {
    if (status !== 'live') return;
    const id = window.setInterval(() => {
      setRemainingSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Cleanup on modal close or unmount (always call session.complete())
  useEffect(() => {
    if (!open && sessionRef.current) {
      void stopSession();
    }
  }, [open, stopSession]);

  useEffect(() => {
    return () => {
      if (sessionRef.current) {
        void sessionRef.current.stop();
        sessionRef.current = null;
      }
    };
  }, []);

  // Forward WASD & Arrow keys to Genie 4 WebRTC session while live
  useEffect(() => {
    if (!open || status !== 'live') return;
    const mapCode = (code: string): GenieKey | null => {
      switch (code) {
        case 'KeyW':
          return 'key_w';
        case 'KeyA':
          return 'key_a';
        case 'KeyS':
          return 'key_s';
        case 'KeyD':
          return 'key_d';
        case 'ArrowUp':
          return 'arrow_up';
        case 'ArrowDown':
          return 'arrow_down';
        case 'ArrowLeft':
          return 'arrow_left';
        case 'ArrowRight':
          return 'arrow_right';
        default:
          return null;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (
        document.activeElement &&
        document.activeElement.tagName === 'INPUT'
      ) {
        return;
      }
      const mapped = mapCode(e.code);
      if (mapped && sessionRef.current) {
        heldKeysRef.current.add(mapped);
        void sessionRef.current.sendKey('key_down', mapped);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const mapped = mapCode(e.code);
      if (mapped && heldKeysRef.current.has(mapped) && sessionRef.current) {
        heldKeysRef.current.delete(mapped);
        void sessionRef.current.sendKey('key_up', mapped);
      }
    };

    const onBlur = () => {
      if (!sessionRef.current) return;
      for (const k of heldKeysRef.current) {
        void sessionRef.current.sendKey('key_up', k);
      }
      heldKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [open, status]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d0a08]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Genie 4 Canlı İstiklal Keşfi"
    >
      <div className="w-full max-w-4xl rounded-xl border border-[#c89d54]/40 bg-[#1a1410] p-5 text-[#f6efe4] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#c89d54]/20 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f3d498]">
              Canlı Dünya Keşfi · Genie 4
            </h2>
            <p className="text-xs text-[#cbbba6]">
              İstiklal Caddesi gerçek zamanlı interaktif video dünya simülasyonu (WASD + Ok tuşları)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void stopSession().then(onClose);
            }}
            aria-label="Canlı Dünyayı Kapat"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#c89d54]/30 bg-[#261d17] text-[#f3d498] hover:bg-[#352820]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-lg border border-[#c89d54]/25 bg-[#0e0b09]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
          {status !== 'live' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#140f0c]/90 p-6 text-center">
              {status === 'connecting' ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-[#e5b357]" />
                  <p className="text-sm font-medium text-[#f6efe4]">
                    Genie 4 WebRTC oturumu başlatılıyor...
                  </p>
                </>
              ) : (
                <>
                  <Compass className="h-9 w-9 text-[#e5b357]" />
                  <p className="max-w-md text-sm text-[#e3d7c6]">
                    İstiklal Caddesini gerçek zamanlı üretken 720p interaktif
                    dünya akışıyla deneyimleyin.
                  </p>
                  {errorMsg && (
                    <p className="max-w-lg rounded-lg border border-red-400/35 bg-red-950/60 px-4 py-2 text-xs text-red-200">
                      {errorMsg}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void startSession()}
                    className="rounded-lg bg-[#d99b38] px-5 py-2.5 text-sm font-semibold text-[#17110c] hover:bg-[#eab254]"
                  >
                    Canlı Dünyayı Başlat
                  </button>
                </>
              )}
            </div>
          )}

          {status === 'live' && (
            <div className="pointer-events-none absolute top-3 right-3 rounded-md bg-[#120d0a]/85 px-2.5 py-1 font-mono-num text-xs text-[#f3d498]">
              {remainingSec} sn
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {STEER_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={status !== 'live'}
                onClick={() => {
                  if (sessionRef.current) {
                    void sessionRef.current.steerWorld(preset.prompt);
                  }
                }}
                className="rounded-lg border border-[#c89d54]/30 bg-[#261d17] px-3 py-2 text-xs font-medium text-[#f3d498] hover:bg-[#362920] disabled:opacity-45"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customSteer}
              onChange={(e) => setCustomSteer(e.target.value)}
              placeholder="Sahneyi yönlendir..."
              disabled={status !== 'live'}
              className="rounded-lg border border-[#c89d54]/30 bg-[#120d0a] px-3 py-2 text-xs text-[#f6efe4] placeholder-[#8f7f6c] focus:outline-none focus:border-[#e5b357] disabled:opacity-45"
            />
            <button
              type="button"
              disabled={status !== 'live' || !customSteer.trim()}
              onClick={() => {
                if (sessionRef.current && customSteer.trim()) {
                  void sessionRef.current.steerWorld(customSteer.trim());
                  setCustomSteer('');
                }
              }}
              className="rounded-lg bg-[#d99b38] px-3 py-2 text-xs font-semibold text-[#17110c] disabled:opacity-45"
            >
              Uygula
            </button>
            {status === 'live' && (
              <button
                type="button"
                onClick={() => void stopSession()}
                className="flex items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-950/60 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/70"
              >
                <Square className="h-3.5 w-3.5" />
                Durdur
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
