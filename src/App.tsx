import { Compass, Play, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GenieWorldModal } from './components/GenieWorldModal';
import { ShopModal } from './components/ShopModal';
import { TouchJoystick } from './components/TouchJoystick';
import { IstiklalEngine } from './game/IstiklalEngine';
import {
  HudSnapshot,
  MISSIONS,
  ShopId,
  ShopItem,
} from './game/worldLogic';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  outcome: 'none',
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  cash: 120,
  respect: 0,
  wantedStars: 0,
  speedBoostActive: false,
  onTram: false,
  missionIndex: 0,
  missionStage: 'idle',
  missionTitle: MISSIONS[0].title,
  missionObjective: `Görev noktasına git: ${MISSIONS[0].giverName}`,
  completedMissions: 0,
  totalMissions: MISSIONS.length,
  elapsedSeconds: 0,
  activePrompt: null,
  playerX: -3.2,
  playerZ: -204,
  playerYaw: 0,
  cameraYaw: 0,
  districtName: 'Taksim Meydanı',
  tramZ: -168,
  activeMarkerX: MISSIONS[0].startX,
  activeMarkerZ: MISSIONS[0].startZ,
  toastMessage: null,
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IstiklalEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [activeShopId, setActiveShopId] = useState<ShopId | null>(null);
  const [genieOpen, setGenieOpen] = useState(false);

  const callbacksRef = useRef({
    onHudUpdate: (snapshot: HudSnapshot) => setHud(snapshot),
    onOpenShop: (shopId: ShopId) => setActiveShopId(shopId),
    onMuteChange: (nextMuted: boolean) => setMuted(nextMuted),
  });

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new IstiklalEngine(mountEl, {
      onHudUpdate: (s) => callbacksRef.current.onHudUpdate(s),
      onOpenShop: (id) => callbacksRef.current.onOpenShop(id),
      onMuteChange: (m) => callbacksRef.current.onMuteChange(m),
    });
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const startZ = params.get('zone') === 'galata' ? 236 : undefined;
      engine.startGame(startZ);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = useCallback(() => {
    setActiveShopId(null);
    engineRef.current?.startGame();
  }, []);

  const handleBuyItem = useCallback((shopId: ShopId, item: ShopItem) => {
    if (!engineRef.current) {
      return { ok: false, message: 'Oyun motoru hazır değil.' };
    }
    return engineRef.current.buyItem(shopId, item);
  }, []);

  const currentInventory = engineRef.current?.getResources().inventory ?? [];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#120e0b] text-[#f6efe4]">
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={canvasMountRef}
        data-testid="game-viewport"
        className="absolute inset-0 h-full w-full"
      />

      {/* TITLE SCREEN OVERLAY */}
      {hud.phase === 'title' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6 sm:p-10">
          {/* Calm upper-left negative space lockup */}
          <div className="max-w-lg rounded-xl bg-gradient-to-br from-[#140e0a]/80 via-[#140e0a]/45 to-transparent p-5 sm:p-7">
            {/* Bespoke Inline SVG Pera Art-Nouveau Emblem & Wordmark */}
            <svg
              viewBox="0 0 360 92"
              className="h-20 w-auto sm:h-24"
              aria-label="İstiklal 3D"
            >
              <g fill="none" stroke="#e5b357" strokeWidth="1.5">
                <path d="M8 14 L52 14 M8 78 L52 78" strokeOpacity="0.6" />
                <circle cx="30" cy="46" r="22" stroke="#f3d498" strokeWidth="2" />
                <path
                  d="M20 56 L30 26 L40 56 Z M25 46 L35 46"
                  stroke="#e5b357"
                  strokeWidth="2"
                />
                <circle cx="30" cy="21" r="2.5" fill="#d93829" stroke="none" />
              </g>
              <text
                x="68"
                y="46"
                fill="#f6efe4"
                fontFamily="Cormorant Garamond, Georgia, serif"
                fontWeight="700"
                fontSize="38"
                letterSpacing="2"
              >
                İSTİKLAL 3D
              </text>
              <text
                x="70"
                y="70"
                fill="#e5b357"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
                fontSize="12"
                letterSpacing="3"
              >
                BEYOĞLU · PERA AÇIK DÜNYA
              </text>
            </svg>

            <div className="pointer-events-auto mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className="flex items-center gap-2 rounded-lg bg-[#d99b38] px-6 py-3 text-sm font-bold text-[#140e09] shadow-lg transition-transform hover:bg-[#eab254] active:scale-95"
              >
                <Play className="h-4 w-4 fill-current" />
                Maceraya Başla
              </button>

              <button
                type="button"
                onClick={() => setGenieOpen(true)}
                className="flex items-center gap-2 rounded-lg border border-[#c89d54]/45 bg-[#1b140f]/85 px-4 py-3 text-xs font-semibold text-[#f3d498] hover:bg-[#2a1f17]"
              >
                <Compass className="h-4 w-4" />
                Canlı Dünya (Genie 4)
              </button>
            </div>
          </div>

          {/* Single Flat Bottom Control Hint */}
          <div className="flex justify-center pb-1">
            <div className="rounded-lg bg-[#140e0a]/78 px-4 py-1.5 text-center text-xs font-medium tracking-wide text-[#f4eadb] shadow-lg">
              WASD / Joystick Hareket · Sürükle: Etrafa Bak · C: Kamera Sıfırla · E Etkileşim · Shift Koşu · Space Zıpla
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE PLAYING HUD */}
      {hud.phase === 'playing' && (
        <>
          <GameHud
            hud={hud}
            muted={muted}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onPause={() => engineRef.current?.pauseGame()}
            onTriggerInteract={() =>
              engineRef.current?.triggerAction('interact')
            }
            onResetCamera={() => engineRef.current?.resetCameraLook()}
          />
          <TouchJoystick
            onMove={(dx, dz) => engineRef.current?.setTouchJoystick(dx, dz)}
            onSprint={(active) => engineRef.current?.setTouchSprint(active)}
            onJump={() => engineRef.current?.triggerAction('jump')}
            onInteract={() => engineRef.current?.triggerAction('interact')}
            hasInteractPrompt={Boolean(hud.activePrompt)}
          />
        </>
      )}

      {/* SHOP MODAL */}
      {hud.phase === 'playing' && activeShopId && (
        <ShopModal
          shopId={activeShopId}
          cash={hud.cash}
          inventory={currentInventory}
          onBuy={handleBuyItem}
          onClose={() => setActiveShopId(null)}
        />
      )}

      {/* PAUSE MODAL */}
      {hud.phase === 'paused' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0a08]/78 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Oyun Duraklatıldı"
        >
          <div className="w-full max-w-sm rounded-xl border border-[#c89d54]/40 bg-[#1a1410] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#f3d498]">
              Duraklatıldı
            </h2>
            <p className="mt-1 text-xs text-[#cbbba6]">
              Görev {Math.min(hud.completedMissions + 1, hud.totalMissions)}/
              {hud.totalMissions} · {hud.cash} ₺
            </p>

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.resumeGame()}
                className="rounded-lg bg-[#d99b38] px-5 py-2.5 text-sm font-bold text-[#140e09] hover:bg-[#eab254]"
              >
                Devam Et
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartGame()}
                className="rounded-lg border border-[#c89d54]/35 bg-[#261d17] px-5 py-2.5 text-sm font-semibold text-[#f6efe4] hover:bg-[#352820]"
              >
                Yeniden Başlat
              </button>
              <button
                type="button"
                onClick={() => setGenieOpen(true)}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#c89d54]/35 bg-[#261d17] px-5 py-2.5 text-sm font-semibold text-[#f3d498] hover:bg-[#352820]"
              >
                <Compass className="h-4 w-4" />
                Canlı Dünya (Genie 4)
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="rounded-lg border border-[#c89d54]/20 bg-transparent px-5 py-2 text-xs font-medium text-[#cbbba6] hover:bg-[#261d17]"
              >
                Ana Menüye Dön
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / GAME OVER MODAL */}
      {hud.phase === 'gameover' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d0a08]/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={
            hud.outcome === 'victory' ? 'Pera Efsanesi' : 'Macera Bitti'
          }
        >
          <div className="w-full max-w-md rounded-xl border border-[#c89d54]/45 bg-[#1a1410] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#f3d498]">
              {hud.outcome === 'victory'
                ? 'İstiklalin Ustası Oldun!'
                : 'Caddede Yığıldın'}
            </h2>
            <p className="mt-1 text-xs text-[#cbbba6]">
              {hud.outcome === 'victory'
                ? 'Taksimden Tünele tüm Pera görevlerini tamamladın.'
                : 'Taksimdeki simitçi ve kahvecilerden can yenileyerek tekrar dene.'}
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-[#c89d54]/20 bg-[#231b15] p-3">
                <div className="text-[10px] text-[#bfa990]">GÖREV</div>
                <div className="mt-1 font-mono-num text-lg font-bold text-[#f6efe4]">
                  {hud.completedMissions}/{hud.totalMissions}
                </div>
              </div>
              <div className="rounded-lg border border-[#c89d54]/20 bg-[#231b15] p-3">
                <div className="text-[10px] text-[#bfa990]">BAKİYE</div>
                <div className="mt-1 font-mono-num text-lg font-bold text-[#fbbf24]">
                  {hud.cash} ₺
                </div>
              </div>
              <div className="rounded-lg border border-[#c89d54]/20 bg-[#231b15] p-3">
                <div className="text-[10px] text-[#bfa990]">SAYGINLIK</div>
                <div className="mt-1 font-mono-num text-lg font-bold text-[#34d399]">
                  {hud.respect}
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStart}
                className="flex items-center gap-2 rounded-lg bg-[#d99b38] px-5 py-2.5 text-sm font-bold text-[#140e09] hover:bg-[#eab254]"
              >
                <RotateCcw className="h-4 w-4" />
                Tekrar Oyna
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="rounded-lg border border-[#c89d54]/30 bg-[#261d17] px-4 py-2.5 text-sm font-semibold text-[#f6efe4] hover:bg-[#352820]"
              >
                Ana Menü
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GENIE 4 LIVE INTERACTIVE WORLD MODAL */}
      <GenieWorldModal open={genieOpen} onClose={() => setGenieOpen(false)} />
    </div>
  );
}
