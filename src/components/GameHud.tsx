import { Pause, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot, SHOPS, WORLD_BOUNDS } from '../game/worldLogic';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onTriggerInteract: () => void;
}

export function GameHud({
  hud,
  muted,
  onToggleMute,
  onPause,
  onTriggerInteract,
}: GameHudProps) {
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const stamPct = Math.max(
    0,
    Math.min(100, (hud.stamina / hud.maxStamina) * 100),
  );

  // Minimap coordinate projection (Z: -96..96 => top..bottom, X: -18..18 => right..left because camera looks +Z)
  const mapProject = (wx: number, wz: number) => {
    const nx = (1 - (wx - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * 100;
    const ny = ((wz - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * 100;
    return {
      left: `${Math.max(6, Math.min(94, nx))}%`,
      top: `${Math.max(6, Math.min(94, ny))}%`,
    };
  };

  const playerPin = mapProject(hud.playerX, hud.playerZ);
  const tramPin = mapProject(0, hud.tramZ);
  const markerPin =
    hud.activeMarkerX !== null && hud.activeMarkerZ !== null
      ? mapProject(hud.activeMarkerX, hud.activeMarkerZ)
      : null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Wrapper: Corner Clusters + Compact Mobile Mission Line */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left: Vitals, Lira & Wanted Stars */}
          <div className="w-40 rounded-lg border border-[#c89d54]/35 bg-[#15100c]/82 px-3 py-2 shadow-lg sm:w-52 sm:py-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-[#cbbba6]">
                CAN
              </span>
              <span className="font-mono-num text-xs font-bold text-[#f6efe4]">
                {hud.hp}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-sm bg-[#2b211a]">
              <div
                className="h-full bg-[#dc2626] transition-[width] duration-150"
                style={{ width: `${hpPct}%` }}
              />
            </div>

            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-[10px] font-semibold tracking-wider text-[#cbbba6]">
                ENERJİ
              </span>
              <span className="font-mono-num text-xs font-bold text-[#f6efe4]">
                {hud.stamina}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-[#2b211a]">
              <div
                className="h-full bg-[#e5a93c] transition-[width] duration-100"
                style={{ width: `${stamPct}%` }}
              />
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-[#c89d54]/15 pt-1.5 text-xs">
              <span className="font-mono-num font-bold text-[#fbbf24]">
                {hud.cash} ₺
              </span>
              <span className="text-[#cbbba6]">·</span>
              <span className="font-mono-num font-semibold text-[#e6d5bc]">
                {hud.respect} Sayg.
              </span>
            </div>

            {hud.wantedStars > 0 && (
              <div className="mt-1 flex items-center gap-1 text-xs font-bold text-[#f87171]">
                <span>Aranma:</span>
                <span>{'★'.repeat(hud.wantedStars)}</span>
              </div>
            )}
          </div>

          {/* Top-Center: Active Mission Strip (desktop/tablet) */}
          <div className="hidden max-w-md rounded-lg border border-[#c89d54]/35 bg-[#15100c]/82 px-4 py-2 text-center shadow-lg md:block">
            <div className="text-[11px] font-semibold text-[#e5b357]">
              Görev {Math.min(hud.completedMissions + 1, hud.totalMissions)}/
              {hud.totalMissions} · {hud.missionTitle}
            </div>
            <div className="mt-0.5 text-xs text-[#f2e8da]">
              {hud.missionObjective}
            </div>
          </div>

          {/* Top-Right: Corner Minimap + Mute/Pause Buttons */}
          <div className="flex items-start gap-2">
            <div
              aria-label="İstiklal Haritası"
              className="relative h-24 w-20 overflow-hidden rounded-lg border border-[#c89d54]/40 bg-[#1a130e]/85 shadow-lg sm:h-28 sm:w-24"
            >
              <div className="absolute inset-y-1 left-1/2 w-px -translate-x-1/2 bg-[#786a59]/60" />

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
                className="absolute h-2.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-xs bg-[#dc2626]"
                style={tramPin}
              />

              {markerPin && (
                <div
                  className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#140e09] bg-[#fbbf24]"
                  style={markerPin}
                />
              )}

              <div
                className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#38bdf8]"
                style={playerPin}
              />
            </div>

            <div className="pointer-events-auto flex flex-col gap-2">
              <button
                type="button"
                tabIndex={-1}
                aria-label={muted ? 'Sesi Aç' : 'Sesi Kapat'}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMute();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#c89d54]/40 bg-[#15100c]/85 text-[#f3d498] hover:bg-[#2a2018]"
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
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#c89d54]/40 bg-[#15100c]/85 text-[#f3d498] hover:bg-[#2a2018]"
              >
                <Pause className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Compact Mission Line tucked cleanly under top clusters */}
        <div className="mx-auto w-full max-w-sm rounded-md border border-[#c89d54]/25 bg-[#15100c]/80 px-3 py-1 text-center text-[11px] text-[#f3d498] md:hidden">
          {hud.missionTitle} · {hud.missionObjective}
        </div>
      </div>

      {/* Bottom Interactive Prompts & Toasts (kept well above touch joystick) */}
      <div className="mb-24 flex flex-col items-center gap-2 sm:mb-16">
        {hud.toastMessage && (
          <div className="rounded-lg border border-[#c89d54]/40 bg-[#16100c]/90 px-4 py-1.5 text-center text-xs font-medium text-[#f6efe4] shadow-lg">
            {hud.toastMessage}
          </div>
        )}
        {hud.activePrompt && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerInteract();
            }}
            className="pointer-events-auto rounded-lg border border-[#f5d284]/60 bg-[#d99b38] px-4 py-2 text-xs font-bold text-[#140e09] shadow-lg hover:bg-[#eab254]"
          >
            {hud.activePrompt.label}
          </button>
        )}
      </div>
    </div>
  );
}
