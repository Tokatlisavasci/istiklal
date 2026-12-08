import {
  Compass,
  Heart,
  MapPin,
  MessageCircle,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { HudSnapshot, SHOPS, WORLD_BOUNDS } from '../game/worldLogic';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onTriggerInteract: () => void;
  onResetCamera: () => void;
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onPause,
  onTriggerInteract,
  onResetCamera,
}: GameHudProps) {
  const stamPct = Math.max(
    0,
    Math.min(100, (hud.stamina / hud.maxStamina) * 100),
  );

  const mapProject = (wx: number, wz: number) => {
    const nx =
      (1 - (wx - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) *
      100;
    const ny =
      ((wz - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) *
      100;
    return {
      left: `${Math.max(7, Math.min(93, nx))}%`,
      top: `${Math.max(7, Math.min(93, ny))}%`,
    };
  };

  const playerPin = mapProject(hud.playerX, hud.playerZ);
  const tramPin = mapProject(0, hud.tramZ);
  const galataPin = mapProject(2.5, WORLD_BOUNDS.maxZ);
  const markerPin =
    hud.activeMarkerX !== null && hud.activeMarkerZ !== null
      ? mapProject(hud.activeMarkerX, hud.activeMarkerZ)
      : null;
  const yawDeg = (hud.cameraYaw * 180) / Math.PI;
  const cameraRotated = Math.abs(hud.cameraYaw % (Math.PI * 2)) > 0.15;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Wrapper */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left: İstiklal Minimap + District & Lira/Respect */}
          <div className="flex items-start gap-2.5">
            <div
              aria-label="İstiklal Haritası"
              className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-[#d4a553]/45 bg-[#17110d]/88 shadow-xl sm:h-32 sm:w-24"
            >
              {/* Street Avenue Corridor + Tram Track Center */}
              <div className="absolute inset-y-3 left-1/2 w-5 -translate-x-1/2 rounded-xs bg-[#261d17]" />
              <div className="absolute inset-y-3 left-1/2 w-px -translate-x-1/2 bg-[#8c7862]/65" />

              {/* North Taksim / South Galata Indicators */}
              <div
                title="Taksim Meydanı"
                className="absolute top-[5%] left-1/2 h-1.5 w-3 -translate-x-1/2 rounded-xs bg-[#e5b357]/75"
              />
              <div
                title="Galata Kulesi"
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#fbbf24] bg-[#78532a]"
                style={galataPin}
              />

              {SHOPS.map((shop) => {
                const p = mapProject(shop.x, shop.z);
                return (
                  <div
                    key={shop.id}
                    title={shop.name}
                    className="absolute h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-xs bg-[#34d399]"
                    style={p}
                  />
                );
              })}

              <div
                title="Nostaljik Tramvay"
                className="absolute h-2.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-xs bg-[#ef4444]"
                style={tramPin}
              />

              {markerPin && (
                <div
                  title="Görev Hedefi"
                  className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#140e09] bg-[#fbbf24] shadow"
                  style={markerPin}
                />
              )}

              {/* Rotating Player + Camera View Direction */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  ...playerPin,
                  transform: `translate(-50%, -50%) rotate(${yawDeg}deg)`,
                }}
              >
                <svg
                  viewBox="0 0 18 18"
                  className="h-4 w-4 overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d="M9 10 L4 17 L14 17 Z"
                    fill="rgba(56, 189, 248, 0.45)"
                  />
                  <circle
                    cx="9"
                    cy="9"
                    r="3.2"
                    fill="#38bdf8"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>
            </div>

            <div className="rounded-xl border border-[#d4a553]/38 bg-[#140f0b]/84 px-3 py-2 shadow-xl">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f3d498]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#e5a93c]" />
                <span className="max-w-[132px] truncate sm:max-w-[175px]">
                  {hud.districtName}
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs">
                <span className="font-mono-num font-bold text-[#fbbf24]">
                  {hud.cash} ₺
                </span>
                <span className="text-[#8e7b66]">·</span>
                <span className="font-mono-num font-semibold text-[#e6d5bc]">
                  {hud.respect} Sayg.
                </span>
              </div>
              {hud.wantedStars > 0 && (
                <div className="mt-1.5 flex items-center justify-between gap-2 rounded bg-[#7f1d1d]/50 px-2 py-0.5 text-[11px] font-bold text-[#fca5a5]">
                  <span>ARANMA</span>
                  <span className="tracking-widest">
                    {'★'.repeat(hud.wantedStars)}
                  </span>
                </div>
              )}
              {hud.speedBoostActive && (
                <div className="mt-1 text-[10px] font-bold text-[#34d399]">
                  HIZ DESTEĞİ AKTİF
                </div>
              )}
            </div>
          </div>

          {/* Top-Center: Active Mission Strip (desktop/tablet) */}
          <div className="hidden max-w-md rounded-xl border border-[#d4a553]/40 bg-[#140f0b]/86 px-4 py-2.5 text-center shadow-xl md:block">
            <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-[#e5b357]">
              <span>
                Görev {Math.min(hud.completedMissions + 1, hud.totalMissions)}/
                {hud.totalMissions}
              </span>
              <span className="text-[#8b7a66]">·</span>
              <span>{hud.missionTitle}</span>
            </div>
            <div className="mt-0.5 text-xs leading-snug text-[#f2e8da]">
              {hud.missionObjective}
            </div>
            <div className="mt-1.5 flex items-center justify-center gap-1.5">
              {Array.from({ length: hud.totalMissions }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1 w-6 rounded-full ${
                    idx < hud.completedMissions
                      ? 'bg-[#34d399]'
                      : idx === hud.completedMissions
                        ? 'bg-[#fbbf24]'
                        : 'bg-[#3a2e25]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Top-Right: Mute, Pause & Camera Reset */}
          <div className="pointer-events-auto flex flex-col gap-2">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d4a553]/40 bg-[#140f0b]/88 text-[#f3d498] shadow-md hover:bg-[#2a2018]"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Duraklat"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#d4a553]/40 bg-[#140f0b]/88 text-[#f3d498] shadow-md hover:bg-[#2a2018]"
            >
              <Pause className="h-4 w-4" />
            </button>
            {cameraRotated && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Kamerayı Sıfırla"
                title="Kamerayı Sıfırla (C)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onResetCamera();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#38bdf8]/45 bg-[#140f0b]/88 text-[#38bdf8] shadow-md hover:bg-[#1e262e]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Mobile Compact Mission Line */}
        <div className="mx-auto w-full max-w-sm rounded-lg border border-[#d4a553]/30 bg-[#140f0b]/82 px-3 py-1 text-center text-[11px] text-[#f3d498] md:hidden">
          {hud.missionTitle} · {hud.missionObjective}
        </div>

        {hud.toastMessage && (
          <div className="mx-auto w-fit max-w-[90vw] rounded-xl border border-[#d4a553]/45 bg-[#16100c]/92 px-4 py-1.5 text-center text-xs font-medium text-[#f6efe4] shadow-xl">
            {hud.toastMessage}
          </div>
        )}
      </div>

      {/* Bottom Area: NPC Chatter, Interact Prompt + Heart HP & Energy Dock */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {hud.npcSpeech && (
          <div className="ml-20 flex max-w-md items-center gap-2 rounded-xl border border-[#e5b357]/45 bg-[#19120d]/92 px-3.5 py-1.5 text-xs text-[#f6efe4] shadow-xl sm:ml-0">
            <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" />
            <span>
              <strong className="text-[#f3d498]">{hud.npcSpeech.speaker}:</strong>{' '}
              “{hud.npcSpeech.text}”
            </span>
          </div>
        )}

        {hud.activePrompt && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerInteract();
            }}
            className="pointer-events-auto ml-20 flex items-center gap-2 rounded-xl border border-[#f5d284]/70 bg-[#d99b38] px-4 py-2 text-xs font-bold text-[#140e09] shadow-xl hover:bg-[#eab254] sm:ml-0"
          >
            <Compass className="h-3.5 w-3.5" />
            {hud.activePrompt.label}
          </button>
        )}

        {/* Bottom-Center Vitals: Red Heart + Numeric HP & Energy Right Beside It */}
        <div
          aria-label="Can ve Enerji"
          className="ml-20 flex items-center gap-3 rounded-xl border border-[#d4a553]/45 bg-[#140f0b]/88 px-4 py-2 shadow-xl sm:ml-0"
        >
          <div className="flex items-center gap-1.5">
            <Heart
              className="h-5 w-5 text-[#ef4444]"
              fill="#ef4444"
              aria-hidden="true"
            />
            <span className="font-mono-num text-base font-bold text-[#f8f1e7]">
              {hud.hp}
            </span>
          </div>

          <span className="h-4 w-px bg-[#d4a553]/30" aria-hidden="true" />

          <div className="flex items-center gap-2">
            <Zap
              className="h-4 w-4 text-[#f59e0b]"
              fill="#f59e0b"
              aria-hidden="true"
            />
            <div className="h-2 w-16 overflow-hidden rounded-full bg-[#2a2019] sm:w-20">
              <div
                className="h-full bg-gradient-to-r from-[#d97706] to-[#fbbf24] transition-[width] duration-100"
                style={{ width: `${stamPct}%` }}
              />
            </div>
            <span className="font-mono-num text-sm font-bold text-[#f3d498]">
              {hud.stamina}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
