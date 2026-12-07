import { DEFAULT_WORDS } from "@/lib/museum/config";
import type { WordsContent } from "@/types/museum";

const DB_NAME = "our-museum-curated-v1";
const DB_VERSION = 1;
const STORE_PHOTOS = "photos";
const STORE_META = "meta";
const STORE_FILM = "film";
const WORDS_KEY = "words";
const CAPTIONS_KEY = "captions";
const FILM_KEY = "active-film";
const MAX_PERSISTED_FILM_BYTES = 45 * 1024 * 1024;

export interface StoredPhotoRecord {
  slotId: string;
  blob: Blob;
  fileName: string;
  updatedAt: number;
}

export interface StoredFilmRecord {
  blob: Blob;
  fileName: string;
  updatedAt: number;
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_PHOTOS)) {
          db.createObjectStore(STORE_PHOTOS, { keyPath: "slotId" });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
        if (!db.objectStoreNames.contains(STORE_FILM)) {
          db.createObjectStore(STORE_FILM);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadPersistedWords(): Promise<WordsContent> {
  const db = await openDatabase();
  if (db) {
    try {
      const value = await new Promise<WordsContent | null>((resolve) => {
        const tx = db.transaction(STORE_META, "readonly");
        const req = tx.objectStore(STORE_META).get(WORDS_KEY);
        req.onsuccess = () => resolve((req.result as WordsContent | undefined) ?? null);
        req.onerror = () => resolve(null);
      });
      if (value && typeof value.title === "string") {
        return value;
      }
    } catch {
      // Fall through to localStorage fallback
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem("our-museum:words");
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<WordsContent>;
        return {
          eyebrow: parsed.eyebrow ?? DEFAULT_WORDS.eyebrow,
          title: parsed.title ?? DEFAULT_WORDS.title,
          message: parsed.message ?? DEFAULT_WORDS.message,
          signature: parsed.signature ?? DEFAULT_WORDS.signature,
        };
      }
    } catch {
      // Ignore storage access errors
    }
  }

  return DEFAULT_WORDS;
}

export async function savePersistedWords(words: WordsContent): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("our-museum:words", JSON.stringify(words));
    } catch {
      // Ignore quota errors
    }
  }

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_META, "readwrite");
      tx.objectStore(STORE_META).put(words, WORDS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadPersistedPhotos(): Promise<Map<string, StoredPhotoRecord>> {
  const result = new Map<string, StoredPhotoRecord>();
  const db = await openDatabase();
  if (!db) return result;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, "readonly");
      const req = tx.objectStore(STORE_PHOTOS).getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredPhotoRecord[] | undefined) ?? [];
        for (const rec of records) {
          if (rec?.slotId && rec.blob) {
            result.set(rec.slotId, rec);
          }
        }
        resolve(result);
      };
      req.onerror = () => resolve(result);
    } catch {
      resolve(result);
    }
  });
}

export async function savePersistedPhoto(
  slotId: string,
  blob: Blob,
  fileName: string
): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  const record: StoredPhotoRecord = {
    slotId,
    blob,
    fileName,
    updatedAt: Date.now(),
  };

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, "readwrite");
      tx.objectStore(STORE_PHOTOS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deletePersistedPhoto(slotId: string): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_PHOTOS, "readwrite");
      tx.objectStore(STORE_PHOTOS).delete(slotId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadPersistedFilm(): Promise<StoredFilmRecord | null> {
  const db = await openDatabase();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_FILM, "readonly");
      const req = tx.objectStore(STORE_FILM).get(FILM_KEY);
      req.onsuccess = () => resolve((req.result as StoredFilmRecord | undefined) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function savePersistedFilm(blob: Blob, fileName: string): Promise<boolean> {
  if (blob.size > MAX_PERSISTED_FILM_BYTES) {
    return false;
  }

  const db = await openDatabase();
  if (!db) return false;

  const record: StoredFilmRecord = {
    blob,
    fileName,
    updatedAt: Date.now(),
  };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_FILM, "readwrite");
      tx.objectStore(STORE_FILM).put(record, FILM_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function deletePersistedFilm(): Promise<void> {
  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_FILM, "readwrite");
      tx.objectStore(STORE_FILM).delete(FILM_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadPersistedCaptions(): Promise<Record<string, string>> {
  const db = await openDatabase();
  if (db) {
    try {
      const value = await new Promise<Record<string, string> | null>((resolve) => {
        const tx = db.transaction(STORE_META, "readonly");
        const req = tx.objectStore(STORE_META).get(CAPTIONS_KEY);
        req.onsuccess = () =>
          resolve((req.result as Record<string, string> | undefined) ?? null);
        req.onerror = () => resolve(null);
      });
      if (value && typeof value === "object") {
        return value;
      }
    } catch {
      // Fall through to localStorage fallback
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem("our-museum:captions");
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === "object") {
          return parsed;
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }

  return {};
}

export async function savePersistedCaption(
  slotId: string,
  caption: string
): Promise<void> {
  const current = await loadPersistedCaptions();
  const trimmed = caption.trim();
  if (trimmed) {
    current[slotId] = caption;
  } else {
    delete current[slotId];
  }

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem("our-museum:captions", JSON.stringify(current));
    } catch {
      // Ignore quota errors
    }
  }

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_META, "readwrite");
      tx.objectStore(STORE_META).put(current, CAPTIONS_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function resetAllPersistedGallery(): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem("our-museum:words");
      window.localStorage.removeItem("our-museum:captions");
    } catch {
      // Ignore
    }
  }

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction([STORE_PHOTOS, STORE_META, STORE_FILM], "readwrite");
      tx.objectStore(STORE_PHOTOS).clear();
      tx.objectStore(STORE_META).clear();
      tx.objectStore(STORE_FILM).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}
