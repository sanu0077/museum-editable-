import { NextResponse } from "next/server";
import {
  readMuseumContent,
  writeMuseumContent,
} from "@/lib/server/museum-content";
import type { WordsContent } from "@/types/museum";

export const dynamic = "force-dynamic";

export async function GET() {
  const content = readMuseumContent();
  return NextResponse.json(content, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      words?: Partial<WordsContent>;
      captions?: Record<string, string>;
    };

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const saved = writeMuseumContent({
      words: body.words,
      captions: body.captions,
    });

    return NextResponse.json({
      ok: true,
      ...saved,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Failed to save museum content." },
      { status: 500 }
    );
  }
}
