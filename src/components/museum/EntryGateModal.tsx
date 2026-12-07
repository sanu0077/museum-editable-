"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, KeyRound, Lock, X } from "lucide-react";
import { validateEntryName } from "@/lib/museum/config";

interface EntryGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlock: (visitorName: "FORING") => void;
}

export function EntryGateModal({
  isOpen,
  onClose,
  onUnlock,
}: EntryGateModalProps) {
  const [nameInput, setNameInput] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateEntryName(nameInput);
    if (!result.valid) {
      setErrorMessage(
        result.message ??
          "All capital letters required — please enter the password in ALL CAPS."
      );
      return;
    }

    setErrorMessage(null);
    onUnlock("FORING");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-gate-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/20 bg-[rgba(24,23,22,0.88)] text-[#f5f3ef] shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#e8e1d4]/25 bg-[#e8e1d4]/10 text-[#e8e1d4]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#b8b2a6]">
                Courtyard Entrance · Private Wing
              </p>
              <h2
                id="entry-gate-title"
                className="font-serif text-xl font-normal text-[#f5f3ef]"
              >
                Enter Our Museum
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close entrance gate dialog"
            className="rounded-lg p-2 text-neutral-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="rounded-xl border border-[#e8e1d4]/20 bg-[#e8e1d4]/8 px-4 py-3 text-xs leading-relaxed text-[#e8e1d4]">
            <div className="flex items-start gap-2.5">
              <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#f5c97b]" />
              <p>
                Hint: Enter the password in{" "}
                <span className="font-semibold tracking-wider text-white">
                  ALL CAPITAL LETTERS
                </span>{" "}
                to unlock the museum doors.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="entry-gate-name"
              className="mb-1.5 block text-xs uppercase tracking-wider text-neutral-400"
            >
              Visitor Passphrase
            </label>
            <input
              ref={inputRef}
              id="entry-gate-name"
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="ENTER PASSWORD"
              autoComplete="off"
              spellCheck={false}
              className={`w-full rounded-xl border bg-black/45 px-3.5 py-2.5 text-sm tracking-wide text-[#f5f3ef] outline-none transition placeholder:text-neutral-500 ${
                errorMessage
                  ? "border-amber-400/70 focus:border-amber-300"
                  : "border-white/15 focus:border-[#e8e1d4]/60"
              }`}
            />
            {errorMessage && (
              <p
                role="alert"
                className="mt-2 text-xs font-medium text-amber-300"
              >
                {errorMessage}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 px-4 py-2 text-xs text-neutral-300 transition hover:bg-white/10 hover:text-white"
            >
              Stay Outside
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#e8e1d4] px-4 py-2 text-xs font-medium text-[#161513] transition hover:bg-[#f5f3ef]"
            >
              <span>Unlock Doors</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
