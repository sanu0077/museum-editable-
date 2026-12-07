"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Compass,
  Film,
  Images,
  KeyRound,
  Maximize2,
  Minimize2,
  PenLine,
  Save,
  SunMedium,
  Upload,
} from "lucide-react";
import { EntryGateModal } from "@/components/museum/EntryGateModal";
import { FloorPlanModal } from "@/components/museum/FloorPlanModal";
import { InspectOverlay } from "@/components/museum/InspectOverlay";
import { PhotoStudioDrawer } from "@/components/museum/PhotoStudioDrawer";
import { TouchJoystick } from "@/components/museum/TouchJoystick";
import { WordsEditorModal } from "@/components/museum/WordsEditorModal";
import { DEFAULT_WORDS, MUSEUM_CONSTANTS, ROOM_MAP } from "@/lib/museum/config";
import {
  createMuseumEngine,
  type MuseumEngineHandle,
} from "@/lib/museum/engine";
import {
  deletePersistedFilm,
  deletePersistedPhoto,
  loadPersistedCaptions,
  loadPersistedFilm,
  loadPersistedPhotos,
  loadPersistedWords,
  resetAllPersistedGallery,
  savePersistedCaption,
  savePersistedFilm,
  savePersistedPhoto,
  savePersistedWords,
} from "@/lib/museum/storage";
import type {
  FilmState,
  InteractiveItem,
  LightingMood,
  PhotoManifestEntry,
  PhotoSlotState,
  PlayerTelemetry,
  RoomId,
  WordsContent,
} from "@/types/museum";

const LIGHTING_MOODS: { id: LightingMood; label: string }[] = [
  { id: "warm", label: "Warm" },
  { id: "noir", label: "Noir" },
  { id: "golden", label: "Golden" },
];

const UNLOCK_STORAGE_KEY = "our-museum:unlocked";

interface MuseumExperienceProps {
  initialManifest: PhotoManifestEntry[];
  initialWords?: WordsContent;
  initialCaptions?: Record<string, string>;
}

function buildInitialPhotoSlots(
  manifest: PhotoManifestEntry[],
  captions: Record<string, string> = {}
): PhotoSlotState[] {
  return manifest.map((entry) => ({
    slotId: entry.slotId,
    slotNumber: entry.slotNumber,
    title: entry.title,
    room: entry.room,
    activeUrl: entry.url,
    source: entry.source,
    ...(captions[entry.slotId] ? { caption: captions[entry.slotId] } : {}),
  }));
}

export function MuseumExperience({
  initialManifest,
  initialWords = DEFAULT_WORDS,
  initialCaptions = {},
}: MuseumExperienceProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MuseumEngineHandle | null>(null);
  const batchPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const singleSlotInputRef = useRef<HTMLInputElement | null>(null);
  const filmInputRef = useRef<HTMLInputElement | null>(null);
  const pendingReplaceSlotRef = useRef<string | null>(null);
  const createdObjectUrlsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);
  const gateDismissedRef = useRef(false);

  const [photoSlots, setPhotoSlots] = useState<PhotoSlotState[]>(() =>
    buildInitialPhotoSlots(initialManifest, initialCaptions)
  );
  const [words, setWords] = useState<WordsContent>(initialWords);
  const [filmState, setFilmState] = useState<FilmState>({
    hasCustomVideo: false,
    fileName: null,
    isPlaying: false,
    isMuted: true,
  });

  const [telemetry, setTelemetry] = useState<PlayerTelemetry>({
    x: MUSEUM_CONSTANTS.SPAWN_POS.x,
    z: MUSEUM_CONSTANTS.SPAWN_POS.z,
    yaw: MUSEUM_CONSTANTS.SPAWN_POS.yaw,
    room: "courtyard",
  });
  const [nearestItem, setNearestItem] = useState<InteractiveItem | null>(null);
  const [viewingItem, setViewingItem] = useState<InteractiveItem | null>(null);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [visitorName, setVisitorName] = useState<string | null>(null);
  const [lightingMood, setLightingMood] = useState<LightingMood>("warm");
  const [isEntryGateOpen, setIsEntryGateOpen] = useState(false);
  const [isWordsModalOpen, setIsWordsModalOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [isFloorPlanOpen, setIsFloorPlanOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  const trackObjectUrl = useCallback((url: string) => {
    createdObjectUrlsRef.current.add(url);
    return url;
  }, []);

  const uploadPhotoToProject = useCallback(
    async (slotId: string, blob: Blob, fileName?: string): Promise<boolean> => {
      try {
        const formData = new FormData();
        formData.append("slotId", slotId);
        const file =
          blob instanceof File
            ? blob
            : new File([blob], fileName || `${slotId}.jpg`, {
                type: blob.type || "image/jpeg",
              });
        formData.append("file", file);
        const res = await fetch("/api/photos", {
          method: "POST",
          body: formData,
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    []
  );

  const saveContentToProject = useCallback(
    async (payload: {
      words?: WordsContent;
      captions?: Record<string, string>;
    }): Promise<boolean> => {
      try {
        const res = await fetch("/api/content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        return res.ok;
      } catch {
        return false;
      }
    },
    []
  );

  // Initialize Three.js Museum Engine and hydrate saved IndexedDB customizations
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;

    const engine = createMuseumEngine({
      container,
      initialManifest,
      initialWords,
      onTelemetry: (next) => setTelemetry(next),
      onNearestItemChange: (item) => {
        setNearestItem(item);
        if (item?.id === "museum-entrance-gate") {
          if (!gateDismissedRef.current) {
            setIsEntryGateOpen(true);
          }
        } else {
          gateDismissedRef.current = false;
        }
      },
      onViewingChange: (item) => setViewingItem(item),
      onFilmStateChange: (playing, muted) =>
        setFilmState((prev) => ({
          ...prev,
          isPlaying: playing,
          isMuted: muted,
        })),
      onGatePrompt: () => setIsEntryGateOpen(true),
    });

    engineRef.current = engine;

    for (const [slotId, caption] of Object.entries(initialCaptions)) {
      engine.setFrameCaption(slotId, caption);
    }

    const wasUnlocked =
      window.localStorage.getItem(UNLOCK_STORAGE_KEY) === "true";
    if (wasUnlocked) {
      engine.unlockMuseum();
    }

    // Hydrate persisted words, custom photos, captions, and custom film
    void (async () => {
      const [savedWords, savedPhotos, savedCaptions, savedFilm] =
        await Promise.all([
          loadPersistedWords(),
          loadPersistedPhotos(),
          loadPersistedCaptions(),
          loadPersistedFilm(),
        ]);
      if (cancelled) return;

      if (wasUnlocked) {
        setIsUnlocked(true);
        setVisitorName("FORING");
      }

      const hasLocalWords =
        savedWords.eyebrow !== DEFAULT_WORDS.eyebrow ||
        savedWords.title !== DEFAULT_WORDS.title ||
        savedWords.message !== DEFAULT_WORDS.message ||
        savedWords.signature !== DEFAULT_WORDS.signature;

      if (hasLocalWords) {
        setWords(savedWords);
        engine.updateWords(savedWords);
      }

      const mergedCaptions = { ...initialCaptions, ...savedCaptions };
      for (const [slotId, caption] of Object.entries(mergedCaptions)) {
        engine.setFrameCaption(slotId, caption);
      }

      if (savedPhotos.size > 0 || Object.keys(mergedCaptions).length > 0) {
        const slotUrlMap = new Map<string, { url: string; fileName: string }>();
        for (const [slotId, record] of savedPhotos.entries()) {
          const objectUrl = trackObjectUrl(URL.createObjectURL(record.blob));
          slotUrlMap.set(slotId, { url: objectUrl, fileName: record.fileName });
          engine.setFrameImage(slotId, objectUrl);
        }

        setPhotoSlots((prev) =>
          prev.map((slot) => {
            const custom = slotUrlMap.get(slot.slotId);
            const caption = mergedCaptions[slot.slotId];
            return {
              ...slot,
              ...(custom
                ? {
                    activeUrl: custom.url,
                    source: "custom" as const,
                    fileName: custom.fileName,
                  }
                : {}),
              ...(caption !== undefined ? { caption } : {}),
            };
          })
        );
      }

      if (savedFilm) {
        const filmUrl = trackObjectUrl(URL.createObjectURL(savedFilm.blob));
        engine.setVideoSource(filmUrl);
        setFilmState({
          hasCustomVideo: true,
          fileName: savedFilm.fileName,
          isPlaying: true,
          isMuted: true,
        });
      }
    })();

    const createdUrls = createdObjectUrlsRef.current;

    return () => {
      cancelled = true;
      engine.dispose();
      engineRef.current = null;
      for (const url of createdUrls) {
        URL.revokeObjectURL(url);
      }
      createdUrls.clear();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [initialCaptions, initialManifest, initialWords, trackObjectUrl]);

  // Pause 3D walking/keyboard while any modal or drawer is open
  useEffect(() => {
    const anyModalOpen =
      isEntryGateOpen || isWordsModalOpen || isStudioOpen || isFloorPlanOpen;
    engineRef.current?.setInputBlocked(anyModalOpen);
  }, [isEntryGateOpen, isWordsModalOpen, isStudioOpen, isFloorPlanOpen]);

  // Global hotkeys (M for Floor Plan, F for Fullscreen)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isEditable || isEntryGateOpen || isWordsModalOpen || isStudioOpen)
        return;

      if (e.code === "KeyM") {
        e.preventDefault();
        setIsFloorPlanOpen((prev) => !prev);
      }
    };

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
    };
  }, [isEntryGateOpen, isWordsModalOpen, isStudioOpen]);

  const handleBatchUploadPhotos = useCallback(
    async (files: FileList) => {
      const list = Array.from(files).slice(0, initialManifest.length);
      if (list.length === 0) return;

      const updates = new Map<string, { url: string; fileName: string }>();

      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        const slot = initialManifest[i];
        if (!slot) continue;
        const objectUrl = trackObjectUrl(URL.createObjectURL(file));
        updates.set(slot.slotId, { url: objectUrl, fileName: file.name });
        engineRef.current?.setFrameImage(slot.slotId, objectUrl);
        void savePersistedPhoto(slot.slotId, file, file.name);
        void uploadPhotoToProject(slot.slotId, file, file.name);
      }

      setPhotoSlots((prev) =>
        prev.map((slot) => {
          const updated = updates.get(slot.slotId);
          if (!updated) return slot;
          return {
            ...slot,
            activeUrl: updated.url,
            source: "custom",
            fileName: updated.fileName,
          };
        })
      );

      showToast(
        `Updated ${list.length} gallery frame${list.length > 1 ? "s" : ""}`
      );
    },
    [initialManifest, showToast, trackObjectUrl, uploadPhotoToProject]
  );

  const handleReplaceSinglePhoto = useCallback(
    async (slotId: string, file: File) => {
      const objectUrl = trackObjectUrl(URL.createObjectURL(file));
      engineRef.current?.setFrameImage(slotId, objectUrl);
      await savePersistedPhoto(slotId, file, file.name);
      void uploadPhotoToProject(slotId, file, file.name);

      setPhotoSlots((prev) =>
        prev.map((slot) =>
          slot.slotId === slotId
            ? {
              ...slot,
              activeUrl: objectUrl,
              source: "custom",
              fileName: file.name,
            }
            : slot
        )
      );
      showToast(`Updated ${slotId.replace("-", " ").toUpperCase()}`);
    },
    [showToast, trackObjectUrl, uploadPhotoToProject]
  );

  const handleRestorePhotoDefault = useCallback(
    async (slotId: string) => {
      const original = initialManifest.find((m) => m.slotId === slotId);
      await deletePersistedPhoto(slotId);
      engineRef.current?.setFrameImage(slotId, original?.url ?? null);

      setPhotoSlots((prev) =>
        prev.map((slot) =>
          slot.slotId === slotId
            ? {
              ...slot,
              activeUrl: original?.url ?? null,
              source: original?.source ?? "procedural",
              fileName: undefined,
            }
            : slot
        )
      );
      showToast(`Restored ${slotId.replace("-", " ").toUpperCase()} default`);
    },
    [initialManifest, showToast]
  );

  const handleUploadFilm = useCallback(
    async (file: File) => {
      const objectUrl = trackObjectUrl(URL.createObjectURL(file));
      engineRef.current?.setVideoSource(objectUrl);
      setFilmState({
        hasCustomVideo: true,
        fileName: file.name,
        isPlaying: true,
        isMuted: true,
      });
      const persisted = await savePersistedFilm(file, file.name);
      showToast(
        persisted
          ? "Film loaded & saved locally"
          : "Film loaded for this session (file too large to persist)"
      );
    },
    [showToast, trackObjectUrl]
  );

  const handleClearFilm = useCallback(async () => {
    await deletePersistedFilm();
    engineRef.current?.clearVideoSource();
    setFilmState({
      hasCustomVideo: false,
      fileName: null,
      isPlaying: false,
      isMuted: true,
    });
    showToast("Reverted to ambient exhibition reel");
  }, [showToast]);

  const handleSaveWords = useCallback(
    async (nextWords: WordsContent) => {
      setWords(nextWords);
      engineRef.current?.updateWords(nextWords);
      await savePersistedWords(nextWords);
      void saveContentToProject({ words: nextWords });
      showToast("Gallery wall & placard updated");
    },
    [saveContentToProject, showToast]
  );

  const handleUpdateCaption = useCallback(
    (slotId: string, caption: string) => {
      engineRef.current?.setFrameCaption(slotId, caption);
      setPhotoSlots((prev) =>
        prev.map((slot) =>
          slot.slotId === slotId ? { ...slot, caption } : slot
        )
      );
      void savePersistedCaption(slotId, caption);
      void saveContentToProject({ captions: { [slotId]: caption } });
    },
    [saveContentToProject]
  );

  const handleSaveAllToProject = useCallback(async () => {
    const savedPhotos = await loadPersistedPhotos();
    let savedCount = 0;
    for (const [slotId, record] of savedPhotos.entries()) {
      const ok = await uploadPhotoToProject(
        slotId,
        record.blob,
        record.fileName
      );
      if (ok) savedCount += 1;
    }

    const captionsMap: Record<string, string> = {};
    for (const slot of photoSlots) {
      captionsMap[slot.slotId] = slot.caption ?? "";
    }
    const contentSaved = await saveContentToProject({
      words,
      captions: captionsMap,
    });

    if (savedCount > 0 && contentSaved) {
      showToast(
        `Saved ${savedCount} photo${savedCount === 1 ? "" : "s"} & gallery text to project`
      );
    } else if (savedCount > 0) {
      showToast(
        `Saved ${savedCount} uploaded photo${savedCount === 1 ? "" : "s"} to project`
      );
    } else if (contentSaved) {
      showToast("Saved gallery words & captions to project");
    } else {
      showToast("Could not write files to project filesystem");
    }
  }, [photoSlots, saveContentToProject, showToast, uploadPhotoToProject, words]);

  const handleResetAll = useCallback(async () => {
    await resetAllPersistedGallery();
    setWords(DEFAULT_WORDS);
    engineRef.current?.updateWords(DEFAULT_WORDS);
    engineRef.current?.clearVideoSource();
    setFilmState({
      hasCustomVideo: false,
      fileName: null,
      isPlaying: false,
      isMuted: true,
    });

    for (const entry of initialManifest) {
      engineRef.current?.setFrameImage(entry.slotId, entry.url);
      engineRef.current?.setFrameCaption(entry.slotId, "");
    }
    setPhotoSlots(buildInitialPhotoSlots(initialManifest));
    showToast("Restored all gallery defaults");
  }, [initialManifest, showToast]);

  const handleToggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => { });
    } else {
      void document.documentElement.requestFullscreen?.().catch(() => { });
    }
  }, []);

  const handleUnlockMuseum = useCallback(
    (name: "FORING") => {
      setIsUnlocked(true);
      setVisitorName(name);
      setIsEntryGateOpen(false);
      gateDismissedRef.current = false;
      window.localStorage.setItem(UNLOCK_STORAGE_KEY, "true");
      engineRef.current?.unlockMuseum();
      showToast(`Welcome, ${name} — museum doors unlocked`);
    },
    [showToast]
  );

  const handleSelectLightingMood = useCallback((mood: LightingMood) => {
    setLightingMood(mood);
    engineRef.current?.setLightingMood(mood);
  }, []);

  const currentRoom = ROOM_MAP[telemetry.room];

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#aaa7a0] text-[#f5f3ef] select-none">
      {/* Three.js Canvas Mount */}
      <div
        ref={mountRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Hidden File Inputs */}
      <input
        ref={batchPhotoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleBatchUploadPhotos(e.target.files);
            e.target.value = "";
          }
        }}
      />
      <input
        ref={singleSlotInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          const slotId = pendingReplaceSlotRef.current;
          if (file && slotId) {
            void handleReplaceSinglePhoto(slotId, file);
          }
          pendingReplaceSlotRef.current = null;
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
            void handleUploadFilm(file);
          }
          e.target.value = "";
        }}
      />

      {/* Normal Gallery HUD (hidden while closely inspecting an exhibit) */}
      {!viewingItem && (
        <>
          {/* Top-Left Brand + Room Pill */}
          <div className="fixed left-3 top-[calc(env(safe-area-inset-top,0px)+12px)] z-20 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/20 bg-[rgba(40,39,37,0.52)] px-3.5 py-2 shadow-lg backdrop-blur-md">
              <span className="font-serif text-sm tracking-wide text-[#f5f3ef]">
                Our Museum
              </span>
              <span className="hidden h-3.5 w-px bg-white/20 sm:inline-block" />
              <span className="hidden text-xs text-[#e8e1d4]/90 sm:inline">
                {currentRoom.name}
              </span>
              {isUnlocked && visitorName && (
                <>
                  <span className="hidden h-3.5 w-px bg-white/20 md:inline-block" />
                  <span className="rounded-full border border-[#e8e1d4]/30 bg-[#e8e1d4]/15 px-2 py-0.5 text-[11px] font-medium tracking-wide text-[#e8e1d4]">
                    Guest: {visitorName}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFloorPlanOpen(true)}
              aria-label="Open gallery floor plan"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/20 bg-[rgba(40,39,37,0.52)] px-3 py-2 text-xs text-[#f5f3ef] shadow-lg backdrop-blur-md transition hover:bg-white/20"
            >
              <Compass className="h-3.5 w-3.5 text-[#e8e1d4]" />
              <span className="hidden sm:inline">Map</span>
            </button>

            {!isUnlocked ? (
              <button
                type="button"
                onClick={() => setIsEntryGateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-[#e8e1d4]/45 bg-[#e8e1d4] px-3.5 py-2 text-xs font-medium text-[#161513] shadow-lg transition hover:bg-[#f5f3ef]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Enter Museum</span>
              </button>
            ) : (
              <div
                role="group"
                aria-label="Gallery lighting mood"
                className="hidden items-center gap-1 rounded-2xl border border-white/20 bg-[rgba(40,39,37,0.52)] p-1 shadow-lg backdrop-blur-md lg:inline-flex"
              >
                <SunMedium className="ml-1.5 mr-0.5 h-3.5 w-3.5 text-[#e8e1d4]/80" />
                {LIGHTING_MOODS.map((mood) => {
                  const active = lightingMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => handleSelectLightingMood(mood.id)}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-medium transition ${active
                          ? "bg-[#e8e1d4] text-[#161513]"
                          : "text-neutral-300 hover:bg-white/10 hover:text-white"
                        }`}
                    >
                      {mood.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Top-Right Curatorial Bar */}
          <nav
            aria-label="Gallery curation controls"
            className="fixed right-3 top-[calc(env(safe-area-inset-top,0px)+12px)] z-20 flex items-center gap-1 rounded-2xl border border-white/22 bg-[rgba(40,39,37,0.52)] p-1.5 shadow-lg backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => batchPhotoInputRef.current?.click()}
              title="Quick upload up to 13 photos"
              className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs sm:text-sm text-[#f5f3ef] transition hover:border-white/15 hover:bg-white/15"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Photos</span>
            </button>

            <button
              type="button"
              onClick={() => setIsStudioOpen(true)}
              title="Manage all 13 framed slots"
              className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs sm:text-sm text-[#f5f3ef] transition hover:border-white/15 hover:bg-white/15"
            >
              <Images className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Studio</span>
            </button>

            <button
              type="button"
              onClick={() => filmInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs sm:text-sm text-[#f5f3ef] transition hover:border-white/15 hover:bg-white/15"
            >
              <Film className="h-3.5 w-3.5" />
              <span>Film</span>
            </button>

            <button
              type="button"
              onClick={() => setIsWordsModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs sm:text-sm text-[#f5f3ef] transition hover:border-white/15 hover:bg-white/15"
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>Words</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveAllToProject()}
              title="Save uploaded photos to project"
              className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs sm:text-sm text-[#e8e1d4] transition hover:border-white/15 hover:bg-white/15"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? "Exit full screen" : "Full screen"}
              className="inline-flex items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs sm:text-sm text-[#f5f3ef] transition hover:border-white/15 hover:bg-white/15"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">
                {isFullscreen ? "Exit" : "Full screen"}
              </span>
            </button>
          </nav>

          {/* Desktop Controls Hint */}
          <div className="pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom,0px)+14px)] left-3.5 z-20 hidden rounded-full border border-white/18 bg-[rgba(40,39,37,0.48)] px-3.5 py-1.5 text-[13px] tracking-[0.01em] text-[#f5f3ef]/90 backdrop-blur-md md:block">
            Move: W A S D · Look: drag · View closely: E · Map: M
          </div>

          {/* Mobile Touch Joystick */}
          <TouchJoystick
            onVectorChange={(mx, my) =>
              engineRef.current?.setJoystickVector(mx, my)
            }
          />

          {/* Interactive Proximity Prompt */}
          {nearestItem && (
            <button
              type="button"
              onClick={() => engineRef.current?.openInspect(nearestItem)}
              className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+70px)] left-1/2 z-20 -translate-x-1/2 rounded-full border border-white/25 bg-[rgba(22,22,21,0.76)] px-4 py-2 text-sm text-[#f5f3ef] shadow-xl backdrop-blur-md transition hover:scale-[1.02] hover:bg-[rgba(22,22,21,0.9)]"
            >
              <span>{nearestItem.label}</span>
              <kbd className="ml-2 inline-block rounded border border-white/50 px-1.5 py-0.5 text-xs font-normal text-[#e8e1d4]">
                E
              </kbd>
            </button>
          )}
        </>
      )}

      {/* Inspect Mode Overlay */}
      <InspectOverlay
        key={viewingItem?.id ?? "none"}
        viewingItem={viewingItem}
        filmState={filmState}
        currentCaption={
          viewingItem?.slotNumber
            ? (photoSlots.find((s) => s.slotNumber === viewingItem.slotNumber)
                ?.caption ?? "")
            : ""
        }
        onClose={() => engineRef.current?.closeInspect()}
        onPrevPhoto={() => {
          if (viewingItem?.slotNumber) {
            const prev =
              viewingItem.slotNumber <= 1 ? 13 : viewingItem.slotNumber - 1;
            engineRef.current?.inspectPhotoBySlot(prev);
          }
        }}
        onNextPhoto={() => {
          if (viewingItem?.slotNumber) {
            const next =
              viewingItem.slotNumber >= 13 ? 1 : viewingItem.slotNumber + 1;
            engineRef.current?.inspectPhotoBySlot(next);
          }
        }}
        onReplaceCurrentPhoto={(slotNumber) => {
          pendingReplaceSlotRef.current = `photo-${String(slotNumber).padStart(2, "0")}`;
          singleSlotInputRef.current?.click();
        }}
        onUpdateCaption={(slotNumber, caption) => {
          const slotId = `photo-${String(slotNumber).padStart(2, "0")}`;
          handleUpdateCaption(slotId, caption);
        }}
        onOpenWordsEditor={() => setIsWordsModalOpen(true)}
        onToggleFilmPlay={() => {
          const playing = engineRef.current?.toggleVideoPlay() ?? false;
          setFilmState((prev) => ({ ...prev, isPlaying: playing }));
        }}
        onToggleFilmMute={() => {
          const muted = engineRef.current?.toggleVideoMute() ?? true;
          setFilmState((prev) => ({ ...prev, isMuted: muted }));
        }}
        onPickFilm={() => filmInputRef.current?.click()}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed bottom-6 right-5 z-50 rounded-xl border border-white/20 bg-neutral-900/85 px-4 py-2.5 text-xs text-[#e8e1d4] shadow-xl backdrop-blur-md"
        >
          {toastMessage}
        </div>
      )}

      {/* Entry Gate Modal */}
      {isEntryGateOpen && (
        <EntryGateModal
          isOpen={isEntryGateOpen}
          onClose={() => {
            gateDismissedRef.current = true;
            setIsEntryGateOpen(false);
          }}
          onUnlock={handleUnlockMuseum}
        />
      )}

      {/* Words Editor Modal */}
      {isWordsModalOpen && (
        <WordsEditorModal
          isOpen={isWordsModalOpen}
          initialWords={words}
          onClose={() => setIsWordsModalOpen(false)}
          onSave={(nextWords) => void handleSaveWords(nextWords)}
        />
      )}

      {/* 13-Slot Gallery Studio Drawer */}
      {isStudioOpen && (
        <PhotoStudioDrawer
          isOpen={isStudioOpen}
          photos={photoSlots}
          filmState={filmState}
          onClose={() => setIsStudioOpen(false)}
          onBatchUploadPhotos={(files) => void handleBatchUploadPhotos(files)}
          onReplaceSinglePhoto={(slotId, file) =>
            void handleReplaceSinglePhoto(slotId, file)
          }
          onUpdateCaption={handleUpdateCaption}
          onRestorePhotoDefault={(slotId) =>
            void handleRestorePhotoDefault(slotId)
          }
          onInspectPhoto={(slotNumber) =>
            engineRef.current?.inspectPhotoBySlot(slotNumber)
          }
          onUploadFilm={(file) => void handleUploadFilm(file)}
          onClearFilm={() => void handleClearFilm()}
          onSaveAllToProject={() => void handleSaveAllToProject()}
          onResetAll={() => void handleResetAll()}
        />
      )}

      {/* Interactive Architectural Floor Plan */}
      {isFloorPlanOpen && (
        <FloorPlanModal
          isOpen={isFloorPlanOpen}
          isUnlocked={isUnlocked}
          telemetry={telemetry}
          onClose={() => setIsFloorPlanOpen(false)}
          onSelectRoom={(roomId: RoomId) =>
            engineRef.current?.teleportToRoom(roomId)
          }
          onSelectPhoto={(slotNumber) =>
            engineRef.current?.inspectPhotoBySlot(slotNumber)
          }
          onSelectExhibit={(id) => engineRef.current?.inspectExhibitById(id)}
        />
      )}
    </div>
  );
}
