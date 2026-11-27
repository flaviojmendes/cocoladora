import React from "react";
import { AudioService } from "../../utils/audio";

interface WallPlaqueProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Physical enameled / porcelain plaque bolted onto the ceramic tile wall
 * with 4 slotted steel corner screws.
 */
export function WallPlaque({ children, className = "" }: WallPlaqueProps) {
  return (
    <div className={`wall-plaque ${className}`}>
      <span
        aria-hidden="true"
        className="screw-head absolute top-2.5 left-2.5 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="screw-head absolute top-2.5 right-2.5 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="screw-head absolute bottom-2.5 left-2.5 pointer-events-none"
      />
      <span
        aria-hidden="true"
        className="screw-head absolute bottom-2.5 right-2.5 pointer-events-none"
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
 * Classic public restroom mechanical LIVRE / OCUPADO slide latch.
 * Automatically switches to OCUPADO while the Live Stopwatch runs.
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
      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border-2 border-[#353735] bg-[#d6d4cc] shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)] transition-colors active:translate-y-[1px]"
    >
      <span
        className={`w-3.5 h-3.5 rounded-full border border-black/40 shadow-inner transition-colors duration-300 ${
          occupied ? "bg-occupied" : "bg-vacant"
        }`}
      />
      <span
        className={`font-typewriter text-[10px] font-bold tracking-wider uppercase ${
          occupied ? "text-occupied" : "text-vacant"
        }`}
      >
        {occupied ? "OCUPADO" : "LIVRE"}
      </span>
    </button>
  );
}
