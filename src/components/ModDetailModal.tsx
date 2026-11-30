"use client";

import { useEffect } from "react";
import { AnimatePresence, m } from "framer-motion";
import {
  ModDetailContent,
  type ModDetailTarget,
} from "@/components/ModDetailContent";

interface ModDetailModalProps {
  target: ModDetailTarget | null;
  nowMs: number | null;
  onClose: () => void;
  onDownloadIncremented: (
    modId: string,
    newModDownloads?: number,
    newTotalDownloads?: number
  ) => void;
}

export function ModDetailModal({
  target,
  nowMs,
  onClose,
  onDownloadIncremented,
}: ModDetailModalProps) {
  useEffect(() => {
    if (!target) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [target, onClose]);

  return (
    <AnimatePresence>
      {target ? (
        <m.div
          key="mod-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={onClose}
        >
          <m.div
            role="dialog"
            aria-modal="true"
            aria-label={`${target.mod.title} details`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-t-3xl border border-white/15 bg-gradient-to-b from-[#111626] to-[#090B13] shadow-[0_24px_80px_-16px_rgba(0,0,0,0.95)] sm:rounded-3xl"
          >
            <ModDetailContent
              target={target}
              nowMs={nowMs}
              onClose={onClose}
              onDownloadIncremented={onDownloadIncremented}
            />
          </m.div>
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
