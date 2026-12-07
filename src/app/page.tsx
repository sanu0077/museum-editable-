import { MuseumExperience } from "@/components/museum/MuseumExperience";
import { resolveGalleryPhotoManifest } from "@/lib/server/gallery-manifest";
import { readMuseumContent } from "@/lib/server/museum-content";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const manifest = resolveGalleryPhotoManifest();
  const { words, captions } = readMuseumContent();
  return (
    <MuseumExperience
      initialManifest={manifest}
      initialWords={words}
      initialCaptions={captions}
    />
  );
}
