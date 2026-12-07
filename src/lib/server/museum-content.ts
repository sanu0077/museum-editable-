import fs from "node:fs";
import path from "node:path";
import { DEFAULT_WORDS } from "@/lib/museum/config";
import type { WordsContent } from "@/types/museum";

export interface MuseumContentData {
  words: WordsContent;
  captions: Record<string, string>;
}

const CONTENT_FILE_PATH = path.join(
  process.cwd(),
  "public",
  "assets",
  "museum-content.json"
);

export function readMuseumContent(): MuseumContentData {
  try {
    if (!fs.existsSync(CONTENT_FILE_PATH)) {
      return { words: DEFAULT_WORDS, captions: {} };
    }
    const raw = fs.readFileSync(CONTENT_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<MuseumContentData>;
    const words: WordsContent = {
      eyebrow:
        typeof parsed.words?.eyebrow === "string"
          ? parsed.words.eyebrow
          : DEFAULT_WORDS.eyebrow,
      title:
        typeof parsed.words?.title === "string"
          ? parsed.words.title
          : DEFAULT_WORDS.title,
      message:
        typeof parsed.words?.message === "string"
          ? parsed.words.message
          : DEFAULT_WORDS.message,
      signature:
        typeof parsed.words?.signature === "string"
          ? parsed.words.signature
          : DEFAULT_WORDS.signature,
    };

    const captions: Record<string, string> = {};
    if (parsed.captions && typeof parsed.captions === "object") {
      for (const [slotId, text] of Object.entries(parsed.captions)) {
        if (typeof text === "string" && text.trim().length > 0) {
          captions[slotId] = text;
        }
      }
    }

    return { words, captions };
  } catch {
    return { words: DEFAULT_WORDS, captions: {} };
  }
}

export function writeMuseumContent(patch: {
  words?: Partial<WordsContent>;
  captions?: Record<string, string>;
}): MuseumContentData {
  const current = readMuseumContent();

  const nextWords: WordsContent = patch.words
    ? {
        eyebrow:
          typeof patch.words.eyebrow === "string"
            ? patch.words.eyebrow
            : current.words.eyebrow,
        title:
          typeof patch.words.title === "string"
            ? patch.words.title
            : current.words.title,
        message:
          typeof patch.words.message === "string"
            ? patch.words.message
            : current.words.message,
        signature:
          typeof patch.words.signature === "string"
            ? patch.words.signature
            : current.words.signature,
      }
    : current.words;

  const nextCaptions: Record<string, string> = { ...current.captions };
  if (patch.captions && typeof patch.captions === "object") {
    for (const [slotId, text] of Object.entries(patch.captions)) {
      if (typeof text === "string" && text.trim().length > 0) {
        nextCaptions[slotId] = text;
      } else {
        delete nextCaptions[slotId];
      }
    }
  }

  const next: MuseumContentData = {
    words: nextWords,
    captions: nextCaptions,
  };

  fs.mkdirSync(path.dirname(CONTENT_FILE_PATH), { recursive: true });
  fs.writeFileSync(CONTENT_FILE_PATH, JSON.stringify(next, null, 2), "utf8");

  return next;
}
