"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { PREFERENCE_TRACKS, UserPreference } from "@/lib/hirebinge-data";

interface PreferencePopupProps {
  isOpen: boolean;
  onClose?: () => void;
  allowDismiss?: boolean;
  currentTrack?: UserPreference;
}

export function PreferencePopup({
  isOpen,
  onClose,
  allowDismiss = true,
  currentTrack,
}: PreferencePopupProps) {
  const router = useRouter();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && allowDismiss && onClose) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, allowDismiss, onClose]);

  if (!isOpen) return null;

  const handleSelect = (trackId: UserPreference, route: string) => {
    try {
      window.localStorage.setItem("hirebinge_preference", trackId);
    } catch {
      // Ignore storage errors in restricted contexts
    }
    if (onClose) onClose();
    router.push(route);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preference-modal-title"
      onClick={() => {
        if (allowDismiss && onClose) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[340px] rounded-[18px] border-2 border-black bg-white p-5 shadow-[0_16px_40px_rgba(0,0,0,0.25)]"
      >
        {/* Header: Title + 3 dots + Close */}
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b-[1.5px] border-black">
          <div className="flex items-center gap-2.5">
            <h2
              id="preference-modal-title"
              className="text-lg font-bold tracking-[-0.01em] text-black"
            >
              Select your role
            </h2>
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-black" />
              <span className="h-1.5 w-1.5 rounded-full bg-black" />
              <span className="h-1.5 w-1.5 rounded-full bg-black" />
            </span>
          </div>

          {allowDismiss && onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-black text-black transition-colors hover:bg-black hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {/* Three minimal role options with radio dots */}
        <div className="mt-4 space-y-2.5">
          {PREFERENCE_TRACKS.map((track) => {
            const isCurrent = currentTrack === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => handleSelect(track.id, track.route)}
                className={`group flex w-full items-center justify-between rounded-[12px] border-[1.5px] border-black px-4 py-3 text-left transition-all hover:bg-black hover:text-white focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-1 ${
                  isCurrent ? "bg-black text-white" : "bg-white text-black"
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full border-[1.75px] transition-colors ${
                      isCurrent
                        ? "border-white bg-white"
                        : "border-black group-hover:border-white"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full transition-colors ${
                        isCurrent
                          ? "bg-black"
                          : "bg-transparent group-hover:bg-white"
                      }`}
                    />
                  </span>
                  <span className="text-sm font-bold">{track.label}</span>
                </span>
                <span className="text-xs" aria-hidden="true">
                  ▶
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
