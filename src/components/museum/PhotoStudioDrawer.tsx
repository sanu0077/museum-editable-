"use client";

import { useEffect, useRef, useState } from "react";
import {
  Eye,
  Film,
  ImagePlus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { FRAME_SLOTS, ROOM_MAP } from "@/lib/museum/config";
import type { FilmState, PhotoSlotState } from "@/types/museum";

interface PhotoStudioDrawerProps {
  isOpen: boolean;
  photos: PhotoSlotState[];
  filmState: FilmState;
  onClose: () => void;
  onBatchUploadPhotos: (files: FileList) => void;
  onReplaceSinglePhoto: (slotId: string, file: File) => void;
  onUpdateCaption: (slotId: string, caption: string) => void;
  onRestorePhotoDefault: (slotId: string) => void;
  onInspectPhoto: (slotNumber: number) => void;
  onUploadFilm: (file: File) => void;
  onClearFilm: () => void;
  onSaveAllToProject: () => void;
  onResetAll: () => void;
}

export function PhotoStudioDrawer({
  isOpen,
  photos,
  filmState,
  onClose,
  onBatchUploadPhotos,
  onReplaceSinglePhoto,
  onUpdateCaption,
  onRestorePhotoDefault,
  onInspectPhoto,
  onUploadFilm,
  onClearFilm,
  onSaveAllToProject,
  onResetAll,
}: PhotoStudioDrawerProps) {
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const singleInputRef = useRef<HTMLInputElement | null>(null);
  const filmInputRef = useRef<HTMLInputElement | null>(null);
  const pendingSlotIdRef = useRef<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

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

  const customCount = photos.filter((p) => p.source === "custom").length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-white/15 bg-neutral-900/95 text-[#f5f3ef] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#b8b2a6]">
              Exhibition Manager · {customCount} Custom
            </p>
            <h2
              id="studio-drawer-title"
              className="mt-0.5 font-serif text-xl font-normal text-[#f5f3ef]"
            >
              Gallery Studio (13 Frames)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery studio"
            className="rounded-lg p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Hidden Inputs */}
        <input
          ref={batchInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onBatchUploadPhotos(e.target.files);
              e.target.value = "";
            }
          }}
        />
        <input
          ref={singleInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            const slotId = pendingSlotIdRef.current;
            if (file && slotId) {
              onReplaceSinglePhoto(slotId, file);
            }
            pendingSlotIdRef.current = null;
            e.target.value = "";
          }}
        />
        <input
          ref={filmInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onUploadFilm(file);
            }
            e.target.value = "";
          }}
        />

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-6 py-3">
          <button
            type="button"
            onClick={() => batchInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#e8e1d4] px-3.5 py-2 text-xs font-medium text-[#111] transition hover:bg-[#f4efe6]"
          >
            <Upload className="h-3.5 w-3.5" />
            Batch Upload Photos (Up to 13)
          </button>

          <button
            type="button"
            onClick={() => filmInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-[#f5f3ef] transition hover:bg-white/10"
          >
            <Film className="h-3.5 w-3.5" />
            {filmState.hasCustomVideo ? "Change Film" : "Upload Film"}
          </button>

          <button
            type="button"
            onClick={onSaveAllToProject}
            title="Persist all custom uploaded photos into public/assets/photos/"
            className="inline-flex items-center gap-2 rounded-lg border border-[#e8e1d4]/30 bg-[#e8e1d4]/10 px-3 py-2 text-xs font-medium text-[#e8e1d4] transition hover:bg-[#e8e1d4]/20"
          >
            <Save className="h-3.5 w-3.5" />
            Save All to Project
          </button>
        </div>

        {/* Film Status Strip */}
        {filmState.hasCustomVideo && (
          <div className="flex items-center justify-between border-b border-white/10 bg-amber-500/10 px-6 py-2.5 text-xs">
            <div className="flex items-center gap-2 truncate">
              <Film className="h-3.5 w-3.5 shrink-0 text-[#e8e1d4]" />
              <span className="truncate text-neutral-200">
                Active film: {filmState.fileName || "Custom video"}
              </span>
            </div>
            <button
              type="button"
              onClick={onClearFilm}
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-neutral-300 transition hover:bg-white/10 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Revert
            </button>
          </div>
        )}

        {/* Frame Grid */}
        <div className="flex-1 space-y-3 overflow-y-auto px-6 py-4">
          {photos.map((slot) => {
            const config = FRAME_SLOTS.find((f) => f.id === slot.slotId);
            const room = ROOM_MAP[slot.room];
            return (
              <div
                key={slot.slotId}
                className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/35 p-3 transition hover:border-white/20"
              >
                <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-neutral-800">
                  {slot.activeUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={slot.activeUrl}
                      alt={slot.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[11px] text-neutral-400">
                      Art {slot.slotNumber}
                    </div>
                  )}
                  <span className="absolute left-1 top-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-[#e8e1d4]">
                    {String(slot.slotNumber).padStart(2, "0")}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-sm font-medium text-[#f5f3ef]">
                      {slot.title}
                    </h3>
                    {slot.source === "custom" && (
                      <span className="rounded-full bg-[#e8e1d4]/15 px-2 py-0.5 text-[10px] text-[#e8e1d4]">
                        Custom
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-neutral-400">
                    {room.name}
                    {config ? ` · ${config.width}m × ${config.height}m` : ""}
                  </p>
                  {slot.fileName && (
                    <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                      {slot.fileName}
                    </p>
                  )}
                  <input
                    type="text"
                    maxLength={80}
                    value={slot.caption ?? ""}
                    onChange={(e) => onUpdateCaption(slot.slotId, e.target.value)}
                    placeholder="Optional caption under photo..."
                    aria-label={`Caption for ${slot.title}`}
                    className="mt-1.5 w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1 text-xs text-[#f5f3ef] outline-none transition placeholder:text-neutral-500 focus:border-[#e8e1d4]/50"
                  />
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    title="Walk to and inspect photo"
                    onClick={() => {
                      onClose();
                      onInspectPhoto(slot.slotNumber);
                    }}
                    className="rounded-lg border border-white/10 p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Replace this frame"
                    onClick={() => {
                      pendingSlotIdRef.current = slot.slotId;
                      singleInputRef.current?.click();
                    }}
                    className="rounded-lg border border-white/10 p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <ImagePlus className="h-4 w-4" />
                  </button>
                  {slot.source === "custom" && (
                    <button
                      type="button"
                      title="Restore slot default"
                      onClick={() => onRestorePhotoDefault(slot.slotId)}
                      className="rounded-lg border border-white/10 p-2 text-neutral-300 transition hover:bg-white/10 hover:text-amber-200"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 px-6 py-3.5 text-xs text-neutral-400">
          <span>
            Custom uploads persist locally in this browser.
          </span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="rounded-lg px-2.5 py-1.5 text-neutral-300 transition hover:bg-white/10 hover:text-red-300"
            >
              Reset All
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded px-2 py-1 text-neutral-300 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="rounded bg-red-500/80 px-2.5 py-1 font-medium text-white hover:bg-red-500"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
