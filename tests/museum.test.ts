import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  FRAME_SLOTS,
  getRoomAtPosition,
  MUSEUM_CONSTANTS,
  ROOM_MAP,
  ROOMS,
  validateEntryName,
} from "@/lib/museum/config";
import {
  computeAspectFitScale,
  computeInspectCameraPosition,
  findNearestInteractiveItem,
  resolvePlayerCollision,
  shortestAngleDelta,
} from "@/lib/museum/physics";
import { resolveGalleryPhotoManifest } from "@/lib/server/gallery-manifest";
import type { ColliderBox, InteractiveItem } from "@/types/museum";

describe("museum configuration & room layout", () => {
  it("defines exactly 13 unique frame slots photo-01 through photo-13", () => {
    expect(FRAME_SLOTS).toHaveLength(13);
    const ids = FRAME_SLOTS.map((f) => f.id);
    expect(new Set(ids).size).toBe(13);
    expect(ids[0]).toBe("photo-01");
    expect(ids[12]).toBe("photo-13");
  });

  it("maps coordinates accurately to courtyard and all four gallery wings", () => {
    expect(ROOMS).toHaveLength(5);
    expect(ROOM_MAP.courtyard.bounds).toEqual({
      minX: -20,
      maxX: 20,
      minZ: 6,
      maxZ: 28,
    });
    expect(getRoomAtPosition(-8, 16)).toBe("courtyard");
    expect(getRoomAtPosition(-8, 3.4)).toBe("main-hall");
    expect(getRoomAtPosition(8, -1)).toBe("east-wing");
    expect(getRoomAtPosition(-8, -17)).toBe("words-sanctuary");
    expect(getRoomAtPosition(8, -17)).toBe("screening-room");
    // Outside bounds falls back cleanly
    expect(getRoomAtPosition(100, 100)).toBe("main-hall");
  });

  it("validates entry gate name accepting ONLY exact FORING in all caps", () => {
    expect(validateEntryName("FORING")).toEqual({ valid: true });

    const mixedCase = validateEntryName("Foring");
    expect(mixedCase.valid).toBe(false);
    expect(mixedCase.reason).toBe("not_uppercase");
    expect(mixedCase.message).toBeTruthy();

    const lowerCase = validateEntryName("foring");
    expect(lowerCase.valid).toBe(false);
    expect(lowerCase.reason).toBe("not_uppercase");
    expect(lowerCase.message).toBeTruthy();

    const trailingSpace = validateEntryName("FORING ");
    expect(trailingSpace.valid).toBe(false);
    expect(trailingSpace.reason).toBe("wrong_name");
    expect(trailingSpace.message).toBeTruthy();

    const emptyName = validateEntryName("   ");
    expect(emptyName.valid).toBe(false);
    expect(emptyName.reason).toBe("empty");
    expect(emptyName.message).toBeTruthy();

    const otherName = validateEntryName("EMILY");
    expect(otherName.valid).toBe(false);
    expect(otherName.reason).toBe("wrong_name");
    expect(otherName.message).toBeTruthy();
  });
});

describe("museum collision and interaction physics", () => {
  it("pushes player out of wall AABB along shortest contact normal", () => {
    const wallBox: ColliderBox = { minX: -1, minZ: -2.15, maxX: 1, maxZ: -1.85 };
    const pos = { x: 0, z: -1.7 };
    resolvePlayerCollision(pos, MUSEUM_CONSTANTS.PLAYER_RADIUS, [wallBox]);
    expect(pos.z).toBeCloseTo(-1.85 + MUSEUM_CONSTANTS.PLAYER_RADIUS, 5);
    expect(pos.x).toBe(0);
  });

  it("handles deep center penetration without NaN", () => {
    const box: ColliderBox = { minX: -1, minZ: -1, maxX: 1, maxZ: 1 };
    const pos = { x: 0, z: 0 };
    resolvePlayerCollision(pos, 0.38, [box]);
    expect(Number.isFinite(pos.x)).toBe(true);
    expect(Number.isFinite(pos.z)).toBe(true);
    expect(pos.x).toBeCloseTo(0.38, 5);
  });

  it("selects only exhibits facing the visitor within reach", () => {
    const items: InteractiveItem[] = [
      {
        id: "photo-01",
        kind: "photo",
        slotNumber: 1,
        title: "Centerpiece",
        room: "main-hall",
        center: { x: -8, y: 1.75, z: -1.845 },
        normal: { x: 0, y: 0, z: 1 },
        width: 2.0,
        height: 2.5,
        reach: 3.2,
        label: "View the photo",
      },
    ];

    // Standing in front (+z side) within reach
    expect(findNearestInteractiveItem({ x: -8, z: 0.2 }, items)?.id).toBe(
      "photo-01"
    );

    // Standing behind wall (-z side) within distance must NOT trigger
    expect(findNearestInteractiveItem({ x: -8, z: -2.5 }, items)).toBeNull();

    // Standing too far away must NOT trigger
    expect(findNearestInteractiveItem({ x: -8, z: 3.4 }, items)).toBeNull();
  });

  it("computes aspect-fit dimensions without distortion", () => {
    const fitLandscapeInPortrait = computeAspectFitScale(1600, 900, 1.1, 1.4);
    expect(fitLandscapeInPortrait.width).toBeCloseTo(1.1, 5);
    expect(
      fitLandscapeInPortrait.width / fitLandscapeInPortrait.height
    ).toBeCloseTo(1600 / 900, 5);

    const fitPortraitInLandscape = computeAspectFitScale(900, 1600, 1.4, 1.0);
    expect(fitPortraitInLandscape.height).toBeCloseTo(1.0, 5);
    expect(
      fitPortraitInLandscape.width / fitPortraitInLandscape.height
    ).toBeCloseTo(900 / 1600, 5);
  });

  it("computes inspect camera position along exhibit outward normal", () => {
    const camPos = computeInspectCameraPosition(
      {
        center: { x: -8, y: 1.75, z: -1.845 },
        normal: { x: 0, y: 0, z: 1 },
        width: 2.0,
        height: 2.5,
      },
      58,
      16 / 9
    );
    expect(camPos.x).toBe(-8);
    expect(camPos.y).toBe(1.75);
    expect(camPos.z).toBeGreaterThan(0.5);
  });

  it("wraps shortest angle delta across +-PI", () => {
    const delta = shortestAngleDelta(-Math.PI + 0.1, Math.PI - 0.1);
    expect(delta).toBeCloseTo(0.2, 5);
  });
});

describe("server photo manifest resolver", () => {
  it("resolves existing public/assets/photos with raster priority over svg", () => {
    const manifest = resolveGalleryPhotoManifest();
    expect(manifest).toHaveLength(13);

    const photosDir = path.join(process.cwd(), "public", "assets", "photos");
    for (const entry of manifest) {
      expect(entry.url).not.toBeNull();
      const diskPath = path.join(
        process.cwd(),
        "public",
        entry.url!.replace(/^\//, "")
      );
      expect(fs.existsSync(diskPath)).toBe(true);

      const hasRaster = ["jpg", "jpeg", "png", "webp"].some((ext) =>
        fs.existsSync(path.join(photosDir, `${entry.slotId}.${ext}`))
      );
      if (hasRaster) {
        expect(entry.extension).not.toBe("svg");
      }
    }
  });
});
