"use client";

import { useEffect, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import { DEFAULT_WORDS } from "@/lib/museum/config";
import type { WordsContent } from "@/types/museum";

interface WordsEditorModalProps {
  isOpen: boolean;
  initialWords: WordsContent;
  onClose: () => void;
  onSave: (words: WordsContent) => void;
}

export function WordsEditorModal({
  isOpen,
  initialWords,
  onClose,
  onSave,
}: WordsEditorModalProps) {
  const [eyebrow, setEyebrow] = useState(initialWords.eyebrow);
  const [title, setTitle] = useState(initialWords.title);
  const [message, setMessage] = useState(initialWords.message);
  const [signature, setSignature] = useState(initialWords.signature);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      eyebrow: eyebrow.trim().slice(0, 42) || DEFAULT_WORDS.eyebrow,
      title: title.trim().slice(0, 40) || DEFAULT_WORDS.title,
      message: message.trim().slice(0, 220) || DEFAULT_WORDS.message,
      signature: signature.trim().slice(0, 40),
    });
    onClose();
  };

  const handleReset = () => {
    setEyebrow(DEFAULT_WORDS.eyebrow);
    setTitle(DEFAULT_WORDS.title);
    setMessage(DEFAULT_WORDS.message);
    setSignature(DEFAULT_WORDS.signature);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="words-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-neutral-900/95 text-[#f5f3ef] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#b8b2a6]">
              Gallery III &amp; Main Hall Placard
            </p>
            <h2
              id="words-modal-title"
              className="mt-0.5 font-serif text-xl font-normal text-[#f5f3ef]"
            >
              Curate Museum Words
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close words editor"
            className="rounded-lg p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-6 p-6 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="words-eyebrow"
                className="mb-1.5 block text-xs uppercase tracking-wider text-neutral-400"
              >
                Inscription Header
              </label>
              <input
                id="words-eyebrow"
                type="text"
                maxLength={42}
                value={eyebrow}
                onChange={(e) => setEyebrow(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-[#f5f3ef] outline-none transition focus:border-[#e8e1d4]/60"
              />
            </div>

            <div>
              <label
                htmlFor="words-title"
                className="mb-1.5 block text-xs uppercase tracking-wider text-neutral-400"
              >
                Title
              </label>
              <input
                id="words-title"
                type="text"
                maxLength={40}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-[#f5f3ef] outline-none transition focus:border-[#e8e1d4]/60"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="words-message"
                  className="text-xs uppercase tracking-wider text-neutral-400"
                >
                  Your Words
                </label>
                <span className="text-[11px] text-neutral-400">
                  {message.length}/220
                </span>
              </div>
              <textarea
                id="words-message"
                rows={4}
                maxLength={220}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full resize-none rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm leading-relaxed text-[#f5f3ef] outline-none transition focus:border-[#e8e1d4]/60"
              />
            </div>

            <div>
              <label
                htmlFor="words-signature"
                className="mb-1.5 block text-xs uppercase tracking-wider text-neutral-400"
              >
                Signed By
              </label>
              <input
                id="words-signature"
                type="text"
                maxLength={40}
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-sm text-[#f5f3ef] outline-none transition focus:border-[#e8e1d4]/60"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div>
              <p className="mb-2 text-xs uppercase tracking-wider text-neutral-400">
                Live Wall &amp; Placard Preview
              </p>
              <div className="flex min-h-[250px] flex-col items-center justify-between rounded-xl border border-white/10 bg-[#0d0e0e] px-6 py-6 text-center shadow-inner">
                <p className="font-serif text-[10px] uppercase tracking-[0.26em] text-[#8a8a86]">
                  {eyebrow || DEFAULT_WORDS.eyebrow}
                </p>
                <div className="my-auto py-3">
                  <h3 className="font-serif text-2xl font-normal text-[#ebe7de]">
                    {title || DEFAULT_WORDS.title}
                  </h3>
                  <div className="mx-auto my-3 h-px w-24 bg-[#2a2c2b]" />
                  <p className="whitespace-pre-line font-serif text-sm leading-relaxed text-[#bdb9b0]">
                    {message || DEFAULT_WORDS.message}
                  </p>
                </div>
                <p className="font-serif text-sm italic text-[#8f8b83]">
                  {signature}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-xs text-neutral-300 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Default
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-white/15 px-4 py-2 text-sm text-neutral-200 transition hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#e8e1d4] px-4 py-2 text-sm font-medium text-[#111] transition hover:bg-[#f5f0e6]"
                >
                  Save to Gallery
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
