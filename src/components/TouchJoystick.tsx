import { useRef, useState } from 'react';

interface TouchJoystickProps {
  onMove: (dx: number, dz: number) => void;
  onSprint: (active: boolean) => void;
  onJump: () => void;
  onInteract: () => void;
  hasInteractPrompt: boolean;
}

export function TouchJoystick({
  onMove,
  onSprint,
  onJump,
  onInteract,
  hasInteractPrompt,
}: TouchJoystickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const maxRadius = 38;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnobOffset({ x: dx, y: dy });
    // Up on screen (negative dy) corresponds to forward (+Z)
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const resetStick = () => {
    setDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex items-end justify-between px-4 sm:px-6">
      {/* Left Virtual Thumbstick */}
      <div
        ref={padRef}
        role="group"
        aria-label="Hareket Kumandası"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative flex h-24 w-24 touch-none items-center justify-center rounded-full border border-[#d4a348]/40 bg-[#18120e]/70 shadow-lg"
      >
        <div
          className="h-10 w-10 rounded-full border border-[#f5d284]/70 bg-[#c88a2e]/85 shadow-md transition-transform duration-75"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Touch Action Buttons (>= 44px touch targets) */}
      <div className="pointer-events-auto flex items-center gap-2.5">
        {hasInteractPrompt && (
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteract();
            }}
            className="flex h-12 min-w-[84px] items-center justify-center rounded-lg border border-[#f5d284]/70 bg-[#d99b38] px-3.5 text-xs font-bold text-[#140e09] shadow-lg active:scale-95"
          >
            Etkileşim
          </button>
        )}
        <button
          type="button"
          onPointerDown={() => onSprint(true)}
          onPointerUp={() => onSprint(false)}
          onPointerLeave={() => onSprint(false)}
          onPointerCancel={() => onSprint(false)}
          className="flex h-12 min-w-[60px] items-center justify-center rounded-lg border border-[#c89d54]/45 bg-[#1a130f]/80 px-3 text-xs font-semibold text-[#f3d498] shadow-md active:scale-95"
        >
          Koş
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onJump();
          }}
          className="flex h-12 min-w-[64px] items-center justify-center rounded-lg border border-[#c89d54]/45 bg-[#1a130f]/80 px-3 text-xs font-semibold text-[#f3d498] shadow-md active:scale-95"
        >
          Zıpla
        </button>
      </div>
    </div>
  );
}
