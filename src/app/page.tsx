import { MuseumExperience } from "@/components/museum/MuseumExperience";
import { resolveGalleryPhotoManifest } from "@/lib/server/gallery-manifest";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const manifest = resolveGalleryPhotoManifest();
  return <MuseumExperience initialManifest={manifest} />;
}
