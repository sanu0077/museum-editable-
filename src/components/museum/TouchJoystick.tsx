"use client";

import { useRef, useState } from "react";

interface TouchJoystickProps {
  onVectorChange: (mx: number, my: number) => void;
}

export function TouchJoystick({ onVectorChange }: TouchJoystickProps) {
  const activeTouchId = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const maxRadius = 40;

  return (
    <div
      aria-label="Movement joystick"
      className="fixed left-5 bottom-[calc(env(safe-area-inset-bottom,0px)+32px)] z-20 h-28 w-28 rounded-full border border-white/30 bg-neutral-900/35 backdrop-blur-md touch-none select-none md:hidden"
      onTouchStart={(e) => {
        e.stopPropagation();
        if (activeTouchId.current !== null) return;
        const touch = e.changedTouches[0];
        if (!touch) return;
        activeTouchId.current = touch.identifier;
        const rect = e.currentTarget.getBoundingClientRect();
        originRef.current = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }}
      onTouchMove={(e) => {
        e.stopPropagation();
        for (const touch of Array.from(e.changedTouches)) {
          if (touch.identifier === activeTouchId.current) {
            const dx = Math.max(
              -maxRadius,
              Math.min(maxRadius, touch.clientX - originRef.current.x)
            );
            const dy = Math.max(
              -maxRadius,
              Math.min(maxRadius, touch.clientY - originRef.current.y)
            );
            setKnobOffset({ x: dx * 0.65, y: dy * 0.65 });
            onVectorChange(dx / maxRadius, dy / maxRadius);
          }
        }
      }}
      onTouchEnd={(e) => {
        for (const touch of Array.from(e.changedTouches)) {
          if (touch.identifier === activeTouchId.current) {
            activeTouchId.current = null;
            setKnobOffset({ x: 0, y: 0 });
            onVectorChange(0, 0);
          }
        }
      }}
      onTouchCancel={() => {
        activeTouchId.current = null;
        setKnobOffset({ x: 0, y: 0 });
        onVectorChange(0, 0);
      }}
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/35 shadow-sm transition-transform duration-75"
        style={{
          transform: `translate(calc(-50% + ${knobOffset.x}px), calc(-50% + ${knobOffset.y}px))`,
        }}
      />
    </div>
  );
}
