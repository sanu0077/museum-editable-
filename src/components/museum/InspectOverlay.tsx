"use client";

import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Film,
  ImagePlus,
  MessageSquareText,
  Pause,
  PenLine,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ROOM_MAP } from "@/lib/museum/config";
import type { FilmState, InteractiveItem } from "@/types/museum";

interface InspectOverlayProps {
  viewingItem: InteractiveItem | null;
  filmState: FilmState;
  currentCaption?: string;
  onClose: () => void;
  onPrevPhoto: () => void;
  onNextPhoto: () => void;
  onReplaceCurrentPhoto: (slotNumber: number) => void;
  onUpdateCaption?: (slotNumber: number, caption: string) => void;
  onOpenWordsEditor: () => void;
  onToggleFilmPlay: () => void;
  onToggleFilmMute: () => void;
  onPickFilm: () => void;
}

export function InspectOverlay({
  viewingItem,
  filmState,
  currentCaption = "",
  onClose,
  onPrevPhoto,
  onNextPhoto,
  onReplaceCurrentPhoto,
  onUpdateCaption,
  onOpenWordsEditor,
  onToggleFilmPlay,
  onToggleFilmMute,
  onPickFilm,
}: InspectOverlayProps) {
  const [isCaptionOpen, setIsCaptionOpen] = useState(false);

  if (!viewingItem) return null;

  const room = ROOM_MAP[viewingItem.room];

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex flex-col justify-between p-4 pt-[calc(env(safe-area-inset-top,0px)+14px)] pb-[calc(env(safe-area-inset-bottom,0px)+18px)]">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="w-24" aria-hidden="true" />

        <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/20 bg-neutral-900/75 px-4 py-1.5 text-sm text-[#f5f3ef] shadow-lg backdrop-blur-md">
          {viewingItem.kind === "photo" && viewingItem.slotNumber ? (
            <>
              <span className="font-medium text-[#e8e1d4]">
                Photo {String(viewingItem.slotNumber).padStart(2, "0")} / 13
              </span>
              <span className="text-white/35">·</span>
              <span className="hidden text-neutral-300 sm:inline">
                {viewingItem.title}
              </span>
              <span className="hidden text-white/35 md:inline">·</span>
              <span className="hidden text-xs text-neutral-400 md:inline">
                {room.name}
              </span>
            </>
          ) : (
            <>
              <span className="font-medium text-[#e8e1d4]">
                {viewingItem.title}
              </span>
              <span className="text-white/35">·</span>
              <span className="text-xs text-neutral-300">{room.name}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-neutral-900/75 px-3.5 py-1.5 text-sm text-[#f5f3ef] shadow-lg backdrop-blur-md transition hover:bg-neutral-800"
        >
          <X className="h-4 w-4" />
          <span>Close</span>
        </button>
      </div>

      {/* Bottom Contextual Controls */}
        <div className="flex flex-col items-center gap-2">
          {viewingItem.kind === "photo" &&
            viewingItem.slotNumber &&
            isCaptionOpen &&
            onUpdateCaption && (
              <div className="pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-2xl border border-white/20 bg-neutral-900/90 px-3 py-2 shadow-xl backdrop-blur-md">
                <input
                  type="text"
                  maxLength={80}
                  autoFocus
                  value={currentCaption}
                  onChange={(e) =>
                    onUpdateCaption(viewingItem.slotNumber!, e.target.value)
                  }
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter" || e.key === "Escape") {
                      setIsCaptionOpen(false);
                    }
                  }}
                  placeholder="Optional caption under photo..."
                  aria-label="Photo caption"
                  className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-[#f5f3ef] outline-none placeholder:text-neutral-500 focus:border-[#e8e1d4]/60"
                />
                <button
                  type="button"
                  onClick={() => setIsCaptionOpen(false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#e8e1d4] px-2.5 py-1.5 text-xs font-medium text-[#111] transition hover:bg-[#f4efe6]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Done</span>
                </button>
              </div>
            )}

          {viewingItem.kind === "photo" && viewingItem.slotNumber && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/20 bg-neutral-900/75 p-1.5 shadow-lg backdrop-blur-md">
              <button
                type="button"
                onClick={onPrevPhoto}
                aria-label="Previous photo"
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-neutral-200 transition hover:bg-white/15"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>
              <button
                type="button"
                onClick={() => onReplaceCurrentPhoto(viewingItem.slotNumber!)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#e8e1d4] px-3.5 py-1.5 text-xs font-medium text-[#111] transition hover:bg-[#f4efe6]"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                <span>Replace Photo</span>
              </button>
              {onUpdateCaption && (
                <button
                  type="button"
                  onClick={() => setIsCaptionOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${isCaptionOpen || currentCaption.trim()
                      ? "bg-white/15 text-[#e8e1d4]"
                      : "text-neutral-200 hover:bg-white/15"
                    }`}
                >
                  <MessageSquareText className="h-3.5 w-3.5" />
                  <span>Caption</span>
                </button>
              )}
              <button
                type="button"
                onClick={onNextPhoto}
                aria-label="Next photo"
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-neutral-200 transition hover:bg-white/15"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {(viewingItem.kind === "words" || viewingItem.kind === "placard") && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/20 bg-neutral-900/75 p-1.5 shadow-lg backdrop-blur-md">
              <button
                type="button"
                onClick={onOpenWordsEditor}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#e8e1d4] px-4 py-1.5 text-xs font-medium text-[#111] transition hover:bg-[#f4efe6]"
              >
                <PenLine className="h-3.5 w-3.5" />
                <span>Edit Words</span>
              </button>
            </div>
          )}

          {viewingItem.kind === "film" && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/20 bg-neutral-900/75 p-1.5 shadow-lg backdrop-blur-md">
              {filmState.hasCustomVideo && (
                <>
                  <button
                    type="button"
                    onClick={onToggleFilmPlay}
                    aria-label={filmState.isPlaying ? "Pause film" : "Play film"}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-neutral-100 transition hover:bg-white/15"
                  >
                    {filmState.isPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>{filmState.isPlaying ? "Pause" : "Play"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleFilmMute}
                    aria-label={filmState.isMuted ? "Unmute film" : "Mute film"}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-neutral-100 transition hover:bg-white/15"
                  >
                    {filmState.isMuted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                    <span>{filmState.isMuted ? "Unmute" : "Mute"}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onPickFilm}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#e8e1d4] px-3.5 py-1.5 text-xs font-medium text-[#111] transition hover:bg-[#f4efe6]"
              >
                <Film className="h-3.5 w-3.5" />
                <span>
                  {filmState.hasCustomVideo ? "Change Film" : "Upload Film"}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
      );
}
