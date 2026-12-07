import { NextResponse } from "next/server";
import { resolveGalleryPhotoManifest } from "@/lib/server/gallery-manifest";

export const dynamic = "force-dynamic";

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
