import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { resolveGalleryPhotoManifest } from "@/lib/server/gallery-manifest";

export const dynamic = "force-dynamic";

const SLOT_ID_PATTERN = /^photo-(0[1-9]|1[0-3])$/;
const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;
type AllowedExt = (typeof ALLOWED_EXTENSIONS)[number];

function resolveExtension(file: File): AllowedExt {
  const mime = file.type.toLowerCase();
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/jpeg" || mime === "image/jpg") return "jpg";

  const nameExt = file.name.split(".").pop()?.toLowerCase() ?? "";
  if ((ALLOWED_EXTENSIONS as readonly string[]).includes(nameExt)) {
    return nameExt as AllowedExt;
  }
  return "jpg";
}

export async function GET() {
  const photos = resolveGalleryPhotoManifest();
  return NextResponse.json(
    {
      count: photos.length,
      photos,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const slotId = formData.get("slotId");
    const file = formData.get("file");

    if (typeof slotId !== "string" || !SLOT_ID_PATTERN.test(slotId)) {
      return NextResponse.json(
        { ok: false, error: "Invalid slotId. Expected photo-01 through photo-13." },
        { status: 400 }
      );
    }

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { ok: false, error: "Missing or empty image file." },
        { status: 400 }
      );
    }

    const ext = resolveExtension(file);
    const photosDir = path.join(process.cwd(), "public", "assets", "photos");
    fs.mkdirSync(photosDir, { recursive: true });

    // Remove older files for the same slot with a different extension
    for (const candidateExt of ALLOWED_EXTENSIONS) {
      if (candidateExt === ext) continue;
      const stalePath = path.join(photosDir, `${slotId}.${candidateExt}`);
      if (fs.existsSync(stalePath)) {
        fs.unlinkSync(stalePath);
      }
    }

    const targetPath = path.join(photosDir, `${slotId}.${ext}`);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(targetPath, buffer);

    return NextResponse.json({
      ok: true,
      slotId,
      url: `/assets/photos/${slotId}.${ext}`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to save photo to project." },
      { status: 500 }
    );
  }
}
