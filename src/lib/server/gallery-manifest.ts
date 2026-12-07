import fs from "node:fs";
import path from "node:path";
import { FRAME_SLOTS, PHOTO_EXTENSIONS } from "@/lib/museum/config";
import type { PhotoManifestEntry } from "@/types/museum";

/**
 * Scans `public/assets/photos` on the server and resolves each slot (`photo-01`..`photo-13`)
 * using the configured extension priority (`jpg`, `jpeg`, `png`, `webp`, `svg`).
 * Returning exact existing paths eliminates 404 network errors on the client.
 */
export function resolveGalleryPhotoManifest(): PhotoManifestEntry[] {
  const photosDir = path.join(process.cwd(), "public", "assets", "photos");
  let existingFiles: Set<string>;

  try {
    const entries = fs.readdirSync(photosDir);
    existingFiles = new Set(entries.map((entry) => entry.toLowerCase()));
  } catch {
    existingFiles = new Set();
  }

  return FRAME_SLOTS.map((slot) => {
    for (const ext of PHOTO_EXTENSIONS) {
      const candidate = `${slot.id}.${ext}`.toLowerCase();
      if (existingFiles.has(candidate)) {
        return {
          slotId: slot.id,
          slotNumber: slot.slotNumber,
          title: slot.title,
          room: slot.room,
          url: `/assets/photos/${slot.id}.${ext}`,
          extension: ext,
          source: "disk",
        };
      }
    }

    return {
      slotId: slot.id,
      slotNumber: slot.slotNumber,
      title: slot.title,
      room: slot.room,
      url: null,
      extension: null,
      source: "procedural",
    };
  });
}
