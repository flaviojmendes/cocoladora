import React, { useEffect } from "react";
import { FaTimes } from "react-icons/fa";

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
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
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
      {/* Warm Espresso Backdrop */}
      <div
        className="fixed inset-0 bg-[#120e0c]/75 backdrop-blur-md transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Double-Bezel Modal Container */}
      <div
        role="dialog"
        aria-modal="true"
        className={`relative w-full ${maxWidth} bezel-outer animate-fade-in my-auto`}
      >
        <div className="bezel-inner text-secondary p-5 sm:p-7 max-h-[88dvh] overflow-y-auto">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-primary/15 mb-5">
            {title ? (
              <h3 className="font-display text-xl sm:text-2xl text-secondary font-bold leading-snug">
                {title}
              </h3>
            ) : (
              <div />
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-9 h-9 rounded-full bg-background-dark hover:bg-primary text-primary-dark hover:text-background flex items-center justify-center shrink-0 transition-colors duration-200"
            >
              <FaTimes size={15} />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
