"use client";

import { useEffect } from "react";
import { Compass, Lock, X } from "lucide-react";
import {
  FRAME_SLOTS,
  GALLERY_BENCHES,
  MUSEUM_CONSTANTS,
  ROOMS,
} from "@/lib/museum/config";
import type { PlayerTelemetry, RoomId } from "@/types/museum";

interface FloorPlanModalProps {
  isOpen: boolean;
  isUnlocked: boolean;
  telemetry: PlayerTelemetry;
  onClose: () => void;
  onSelectRoom: (roomId: RoomId) => void;
  onSelectPhoto: (slotNumber: number) => void;
  onSelectExhibit: (id: string) => void;
}

// Map 40m x 54m museum + courtyard world (x: -20..20, z: -26..28) into 480x620 SVG space with padding
const SCALE = 10;
const PAD = 40;
const toSvgX = (x: number) => PAD + (x + 20) * SCALE;
const toSvgY = (z: number) => PAD + (z + 26) * SCALE;

export function FloorPlanModal({
  isOpen,
  isUnlocked,
  telemetry,
  onClose,
  onSelectRoom,
  onSelectPhoto,
  onSelectExhibit,
}: FloorPlanModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const px = toSvgX(telemetry.x);
  const py = toSvgY(telemetry.z);
  const lookDx = -Math.sin(telemetry.yaw);
  const lookDz = -Math.cos(telemetry.yaw);
  const coneTipX = px + lookDx * 26;
  const coneTipY = py + lookDz * 26;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="floor-plan-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-neutral-900/95 text-[#f5f3ef] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-[#e8e1d4]" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#b8b2a6]">
                Architectural Plan · 40m × 54m
              </p>
              <h2
                id="floor-plan-title"
                className="font-serif text-xl font-normal text-[#f5f3ef]"
              >
                Gallery Floor Plan
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close floor plan"
            className="rounded-lg p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-[1.25fr_0.9fr]">
          {/* Architectural SVG Map */}
          <div className="flex items-center justify-center rounded-xl border border-white/10 bg-[#141514] p-3">
            <svg
              viewBox="0 0 480 620"
              className="h-auto w-full max-w-[330px] select-none"
              aria-label="Interactive museum floor plan"
            >
              {/* Room Click Regions */}
              {ROOMS.map((room) => {
                const isActive = telemetry.room === room.id;
                const isLocked = !isUnlocked && room.id !== "courtyard";
                const x = toSvgX(room.bounds.minX);
                const y = toSvgY(room.bounds.minZ);
                const w = (room.bounds.maxX - room.bounds.minX) * SCALE;
                const h = (room.bounds.maxZ - room.bounds.minZ) * SCALE;
                return (
                  <g
                    key={room.id}
                    className={isLocked ? "cursor-not-allowed opacity-60" : "cursor-pointer"}
                    onClick={() => {
                      if (isLocked) return;
                      onSelectRoom(room.id);
                      onClose();
                    }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      fill={
                        isActive
                          ? "rgba(232, 225, 212, 0.1)"
                          : room.id === "courtyard"
                            ? "rgba(180, 170, 150, 0.04)"
                            : "rgba(255,255,255,0.02)"
                      }
                      stroke="rgba(255,255,255,0.06)"
                    />
                    <text
                      x={x + w / 2}
                      y={y + h / 2 - 4}
                      textAnchor="middle"
                      fill={isActive ? "#e8e1d4" : "#8b867d"}
                      fontSize="10"
                      fontFamily="Georgia, serif"
                    >
                      {room.name.split("·")[0].trim()}
                    </text>
                    <text
                      x={x + w / 2}
                      y={y + h / 2 + 10}
                      textAnchor="middle"
                      fill="#6e6a63"
                      fontSize="8.5"
                    >
                      {isLocked
                        ? "Locked (All Caps)"
                        : room.name.split("·")[1]?.trim()}
                    </text>
                  </g>
                );
              })}

              {/* Courtyard Walkway & Perimeter Outline */}
              <rect
                x={toSvgX(-10.6)}
                y={toSvgY(6.2)}
                width={52}
                height={200}
                fill="rgba(232,225,212,0.06)"
                stroke="rgba(232,225,212,0.12)"
                strokeDasharray="4 4"
              />
              <rect
                x={toSvgX(-20)}
                y={toSvgY(6)}
                width={400}
                height={220}
                fill="none"
                stroke="rgba(212,207,197,0.35)"
                strokeWidth="2"
              />

              {/* Feature Wall + Plinth */}
              <rect
                x={toSvgX(-12)}
                y={toSvgY(-2.15)}
                width={80}
                height={3}
                fill="#111"
                stroke="#6b6760"
                strokeWidth="1"
              />
              <rect
                x={toSvgX(-12.2)}
                y={toSvgY(-1.75)}
                width={84}
                height={15}
                fill="rgba(230,228,223,0.16)"
                rx="1"
              />

              {/* Benches */}
              {GALLERY_BENCHES.map((b, i) => (
                <rect
                  key={i}
                  x={toSvgX(b.x - 1.5)}
                  y={toSvgY(b.z - 0.4)}
                  width={30}
                  height={8}
                  rx="1.5"
                  fill="rgba(230,228,223,0.28)"
                />
              ))}

              {/* Outer & Partition Walls */}
              <g stroke="#d4cfc5" strokeWidth="3" strokeLinecap="square">
                <line x1={toSvgX(-16)} y1={toSvgY(-26)} x2={toSvgX(-16)} y2={toSvgY(6)} />
                <line x1={toSvgX(16)} y1={toSvgY(-26)} x2={toSvgX(16)} y2={toSvgY(6)} />
                <line x1={toSvgX(-16)} y1={toSvgY(-26)} x2={toSvgX(16)} y2={toSvgY(-26)} />
                <line x1={toSvgX(-16)} y1={toSvgY(6)} x2={toSvgX(-10.8)} y2={toSvgY(6)} />
                <line x1={toSvgX(-5.2)} y1={toSvgY(6)} x2={toSvgX(16)} y2={toSvgY(6)} />
                {/* Entrance Doors */}
                <line
                  x1={toSvgX(-10.8)}
                  y1={toSvgY(5.78)}
                  x2={toSvgX(-5.2)}
                  y2={toSvgY(5.78)}
                  stroke={isUnlocked ? "#5d9c6e" : "#8f6845"}
                  strokeWidth="4"
                  strokeDasharray={isUnlocked ? "6 4" : undefined}
                />
                {/* Horizontal z = -8 */}
                <line x1={toSvgX(-16)} y1={toSvgY(-8)} x2={toSvgX(-9)} y2={toSvgY(-8)} />
                <line x1={toSvgX(-5)} y1={toSvgY(-8)} x2={toSvgX(5)} y2={toSvgY(-8)} />
                <line x1={toSvgX(9)} y1={toSvgY(-8)} x2={toSvgX(16)} y2={toSvgY(-8)} />
                {/* Vertical x = 0 */}
                <line x1={toSvgX(0)} y1={toSvgY(-8)} x2={toSvgX(0)} y2={toSvgY(-3)} />
                <line x1={toSvgX(0)} y1={toSvgY(1)} x2={toSvgX(0)} y2={toSvgY(6)} />
                <line x1={toSvgX(0)} y1={toSvgY(-26)} x2={toSvgX(0)} y2={toSvgY(-17)} />
                <line x1={toSvgX(0)} y1={toSvgY(-13)} x2={toSvgX(0)} y2={toSvgY(-8)} />
              </g>

              {/* Placard Pedestal */}
              <g
                className={isUnlocked ? "cursor-pointer" : "cursor-not-allowed opacity-50"}
                onClick={() => {
                  if (!isUnlocked) return;
                  onSelectExhibit("words-placard");
                  onClose();
                }}
              >
                <rect
                  x={toSvgX(MUSEUM_CONSTANTS.PLACARD_POS.x) - 6}
                  y={toSvgY(MUSEUM_CONSTANTS.PLACARD_POS.z) - 6}
                  width={12}
                  height={12}
                  rx="2"
                  fill="#e8e1d4"
                />
                <title>Curator&apos;s Placard</title>
              </g>

              {/* Words Wall */}
              <g
                className={isUnlocked ? "cursor-pointer" : "cursor-not-allowed opacity-50"}
                onClick={() => {
                  if (!isUnlocked) return;
                  onSelectExhibit("words-wall");
                  onClose();
                }}
              >
                <rect
                  x={toSvgX(-8) - 32}
                  y={toSvgY(-25.8)}
                  width={64}
                  height={6}
                  rx="1"
                  fill="#a7b8c9"
                />
                <title>Words Wall</title>
              </g>

              {/* Cinema Film Screen */}
              <g
                className={isUnlocked ? "cursor-pointer" : "cursor-not-allowed opacity-50"}
                onClick={() => {
                  if (!isUnlocked) return;
                  onSelectExhibit("cinema-film");
                  onClose();
                }}
              >
                <rect
                  x={toSvgX(8) - 36}
                  y={toSvgY(-25.8)}
                  width={72}
                  height={6}
                  rx="1"
                  fill="#d49b6a"
                />
                <title>Screening Room Film</title>
              </g>

              {/* 13 Photo Frame Pins */}
              {FRAME_SLOTS.map((slot) => {
                const offsetX =
                  slot.face === "+x" ? 8 : slot.face === "-x" ? -8 : 0;
                const offsetY =
                  slot.face === "+z" ? 8 : slot.face === "-z" ? -8 : 0;
                const fx = toSvgX(slot.cx) + offsetX;
                const fy = toSvgY(slot.cz) + offsetY;
                return (
                  <g
                    key={slot.id}
                    className={isUnlocked ? "cursor-pointer" : "cursor-not-allowed opacity-45"}
                    onClick={() => {
                      if (!isUnlocked) return;
                      onSelectPhoto(slot.slotNumber);
                      onClose();
                    }}
                  >
                    <circle
                      cx={fx}
                      cy={fy}
                      r={7.5}
                      fill="#232220"
                      stroke="#e8e1d4"
                      strokeWidth="1.2"
                    />
                    <text
                      x={fx}
                      y={fy + 3}
                      textAnchor="middle"
                      fill="#e8e1d4"
                      fontSize="7.5"
                      fontWeight="600"
                    >
                      {slot.slotNumber}
                    </text>
                    <title>
                      Photo {slot.slotNumber}: {slot.title}
                    </title>
                  </g>
                );
              })}

              {/* Visitor Live Position + View Direction */}
              <line
                x1={px}
                y1={py}
                x2={coneTipX}
                y2={coneTipY}
                stroke="#f5c97b"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.75"
              />
              <circle
                cx={px}
                cy={py}
                r={5.5}
                fill="#f5c97b"
                stroke="#111"
                strokeWidth="1.5"
              />
            </svg>
          </div>

          {/* Quick Jump Directory */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wider text-neutral-400">
                Jump to Gallery Wing
              </p>
              <div className="space-y-2">
                {ROOMS.map((room) => {
                  const active = telemetry.room === room.id;
                  const isLocked = !isUnlocked && room.id !== "courtyard";
                  return (
                    <button
                      key={room.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => {
                        if (isLocked) return;
                        onSelectRoom(room.id);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${isLocked
                          ? "cursor-not-allowed border-white/5 bg-black/20 text-neutral-500 opacity-60"
                          : active
                            ? "border-[#e8e1d4]/60 bg-[#e8e1d4]/15 text-[#f5f3ef]"
                            : "border-white/10 bg-black/30 text-neutral-300 hover:border-white/25 hover:bg-white/5"
                        }`}
                    >
                      <div>
                        <p className="text-sm font-medium">{room.name}</p>
                        <p className="text-[11px] text-neutral-400">
                          {room.subtitle}
                        </p>
                      </div>
                      {active ? (
                        <span className="rounded-full bg-[#e8e1d4] px-2 py-0.5 text-[10px] font-medium text-[#111]">
                          Here
                        </span>
                      ) : isLocked ? (
                        <Lock className="h-3.5 w-3.5 text-neutral-500" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 border-t border-white/10 pt-3">
              <p className="text-xs uppercase tracking-wider text-neutral-400">
                Key Exhibits
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    if (!isUnlocked) return;
                    onSelectExhibit("words-placard");
                    onClose();
                  }}
                  className="rounded-lg border border-white/10 bg-black/35 px-2.5 py-2 text-xs text-neutral-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Placard
                </button>
                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    if (!isUnlocked) return;
                    onSelectExhibit("words-wall");
                    onClose();
                  }}
                  className="rounded-lg border border-white/10 bg-black/35 px-2.5 py-2 text-xs text-neutral-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Words Wall
                </button>
                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    if (!isUnlocked) return;
                    onSelectExhibit("cinema-film");
                    onClose();
                  }}
                  className="rounded-lg border border-white/10 bg-black/35 px-2.5 py-2 text-xs text-neutral-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Film Screen
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
