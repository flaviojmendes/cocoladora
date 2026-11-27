import React, { useEffect } from "react";
import { FaTimes } from "react-icons/fa";
import { WallPlaque } from "../RestroomHardware";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  maxWidth?: string;
}

export function Modal({
  isOpen,
  onClose,
  children,
  title,
  maxWidth = "max-w-xl",
}: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[9999] p-3 sm:p-6 overflow-y-auto">
      <div
        className="fixed inset-0 bg-ink/50 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidth} animate-fade-in my-auto`}
      >
        <WallPlaque className="text-ink p-6 sm:p-7 max-h-[88dvh] overflow-y-auto">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-grout mb-5">
            {title ? (
              <h3 className="font-display text-xl sm:text-2xl text-ink font-semibold leading-snug tracking-tight">
                {title}
              </h3>
            ) : (
              <div />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="tile-btn w-9 h-9 rounded-lg text-ink flex items-center justify-center shrink-0"
            >
              <FaTimes size={13} />
            </button>
          </div>
          {children}
        </WallPlaque>
      </div>
    </div>
  );
}
