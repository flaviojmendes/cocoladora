import React from "react";
import { AudioService } from "../../utils/audio";

interface WallPlaqueProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Architectural glazed porcelain wall fixture with subtle 6px recessed brass corner pins.
 */
export function WallPlaque({ children, className = "" }: WallPlaqueProps) {
  return (
    <div className={`porcelain-fixture ${className}`}>
      <span
        aria-hidden="true"
        className="brass-pin absolute top-3 left-3 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="brass-pin absolute top-3 right-3 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="brass-pin absolute bottom-3 left-3 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="brass-pin absolute bottom-3 right-3 pointer-events-none"
      />
      {children}
    </div>
  );
}

interface StallLockIndicatorProps {
  occupied: boolean;
  onToggle?: () => void;
}

/**
 * Pixel-perfect sliding mechanical LIVRE / OCUPADO restroom stall lock.
 */
export function StallLockIndicator({
  occupied,
  onToggle,
}: StallLockIndicatorProps) {
  return (
    <button
      type="button"
      onClick={() => {
        AudioService.playPop();
        onToggle?.();
      }}
      title={occupied ? "Cabine ocupada" : "Cabine livre"}
      className="inline-flex items-center gap-2 h-9 pl-1.5 pr-3 rounded-full bg-white border border-grout shadow-sm hover:border-[#c8c1b1] transition-colors active:scale-[0.98]"
    >
      <span
        className={`relative w-7 h-4 rounded-full transition-colors duration-300 ease-agency flex items-center px-0.5 ${
          occupied ? "bg-occupied" : "bg-vacant"
        }`}
      >
        <span
          className={`w-3 h-3 rounded-full bg-white shadow-sm transition-transform duration-300 ease-agency ${
            occupied ? "translate-x-3" : "translate-x-0"
          }`}
        />
      </span>
      <span
        className={`font-typewriter text-[10px] font-bold tracking-[0.12em] uppercase leading-none ${
          occupied ? "text-occupied" : "text-vacant"
        }`}
      >
        {occupied ? "OCUPADO" : "LIVRE"}
      </span>
    </button>
  );
}

/**
 * Razor-sharp vector SVG serrated tear-off edge for the dispenser paper certificate.
 */
export function PaperTearEdge({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 360 10"
      preserveAspectRatio="none"
      className={`block w-full h-2.5 ${className}`}
    >
      <path
        d="M0 0 L360 0 L360 2 L352.5 9 L345 2 L337.5 9 L330 2 L322.5 9 L315 2 L307.5 9 L300 2 L292.5 9 L285 2 L277.5 9 L270 2 L262.5 9 L255 2 L247.5 9 L240 2 L232.5 9 L225 2 L217.5 9 L210 2 L202.5 9 L195 2 L187.5 9 L180 2 L172.5 9 L165 2 L157.5 9 L150 2 L142.5 9 L135 2 L127.5 9 L120 2 L112.5 9 L105 2 L97.5 9 L90 2 L82.5 9 L75 2 L67.5 9 L60 2 L52.5 9 L45 2 L37.5 9 L30 2 L22.5 9 L15 2 L7.5 9 L0 2 Z"
        fill="#FFFFFF"
      />
      <path
        d="M0 2 L7.5 9 L15 2 L22.5 9 L30 2 L37.5 9 L45 2 L52.5 9 L60 2 L67.5 9 L75 2 L82.5 9 L90 2 L97.5 9 L105 2 L112.5 9 L120 2 L127.5 9 L135 2 L142.5 9 L150 2 L157.5 9 L165 2 L172.5 9 L180 2 L187.5 9 L195 2 L202.5 9 L210 2 L217.5 9 L225 2 L232.5 9 L240 2 L247.5 9 L255 2 L262.5 9 L270 2 L277.5 9 L285 2 L292.5 9 L300 2 L307.5 9 L315 2 L322.5 9 L330 2 L337.5 9 L345 2 L352.5 9 L360 2"
        fill="none"
        stroke="#DFD9CC"
        strokeWidth="1"
      />
    </svg>
  );
}

/**
 * Minimalist architectural brass binder clasp for the inspection ledger.
 */
export function BrassBinderClasp() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto -mt-5 mb-3 w-28 h-6 rounded-t-xl rounded-b-md bg-gradient-to-b from-[#dfc38a] via-[#bc954b] to-[#9c7834] border border-[#7d5e24] shadow-sm flex items-center justify-center"
    >
      <div className="w-8 h-1.5 rounded-full bg-white/40" />
    </div>
  );
}
