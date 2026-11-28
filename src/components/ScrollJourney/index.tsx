import React, { useEffect, useRef, useState } from "react";
import { AudioService } from "../../utils/audio";
import { getLocale, translate } from "../../languages/translator";

/**
 * Shared scroll-scrub helper hook: maps an element's viewport travel
 * to a smooth 0..1 progress value interpolated via lerp at 60fps (GPU-only).
 */
export function useScrollScrub(
  ref: React.RefObject<HTMLElement>,
  onProgress: (progress: number) => void
) {
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      onProgressRef.current(0.5);
      return;
    }

    let current = 0;
    let target = 0;
    let rafId = 0;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      // 0 when element top enters bottom of viewport, 1 when bottom leaves top
      const raw = (vh - rect.top) / (vh + rect.height);
      target = Math.max(0, Math.min(1, raw));
    };

    const loop = () => {
      current += (target - current) * 0.12;
      if (Math.abs(target - current) < 0.0004) {
        current = target;
      }
      onProgressRef.current(current);
      if (Math.abs(target - current) >= 0.0004) {
        rafId = window.requestAnimationFrame(loop);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      measure();
      if (!rafId) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    measure();
    current = target;
    onProgressRef.current(current);

    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
    };
  }, [ref]);
}

export interface JourneyChapter {
  id: string;
  num: string;
  label: string;
}

/**
 * NASA-Prospect-inspired vertical scrollytelling mission rail on desktop right margin.
 * Continuously scrubs progress line and highlights the active chapter.
 */
export function ScrollJourneyRail({
  chapters,
}: {
  chapters: JourneyChapter[];
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const scrollTop = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const pct = Math.max(0, Math.min(1, scrollTop / maxScroll));
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${pct})`;
      }

      const mid = window.innerHeight * 0.42;
      let currentActive = 0;
      chapters.forEach((ch, idx) => {
        const el = document.getElementById(ch.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= mid) currentActive = idx;
        }
      });
      setActiveIdx(currentActive);
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [chapters]);

  return (
    <aside
      aria-label={translate("ariaChapters")}
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-3 pointer-events-auto"
    >
      <div className="relative bg-background/95 border-2 border-ink rounded-2xl px-2.5 py-3 shadow-[3px_3px_0_#1E1814] flex flex-col gap-3">
        {/* Continuous scrubbed track line */}
        <div
          aria-hidden="true"
          className="absolute right-[19px] top-5 bottom-5 w-[2px] bg-ink/15 rounded-full overflow-hidden"
        >
          <div
            ref={fillRef}
            className="w-full h-full bg-primary origin-top"
            style={{ transform: "scaleY(0)", willChange: "transform" }}
          />
        </div>

        {chapters.map((ch, idx) => {
          const active = idx === activeIdx;
          const passed = idx <= activeIdx;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              onClick={() => AudioService.playPop()}
              className="group relative flex items-center justify-end gap-2.5 py-0.5"
            >
              <span
                className={`font-typewriter text-[10px] font-bold uppercase tracking-wider transition-all duration-200 ${
                  active
                    ? "text-ink opacity-100 translate-x-0"
                    : "text-secondary-light opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0"
                }`}
              >
                {ch.num} {ch.label}
              </span>
              <span
                className={`relative z-10 w-3.5 h-3.5 rounded-full border-2 border-ink transition-all duration-300 ${
                  active
                    ? "bg-gold scale-125 shadow-[1.5px_1.5px_0_#1E1814]"
                    : passed
                    ? "bg-primary"
                    : "bg-paper group-hover:bg-gold/60"
                }`}
              />
            </a>
          );
        })}
      </div>
    </aside>
  );
}

/**
 * NASA-Prospect-inspired Full-Width Scrubbed Narrative Bridge Scene.
 * Multi-layer illustrated Neo-Brutalist SVG panorama that glides, draws paths,
 * and moves Mascots directly in response to scroll wheel progression.
 */
export function ScrollJourneyScene({
  variant,
  sessionsCount,
  placesCount,
}: {
  variant: "flight" | "expedition";
  sessionsCount: number;
  placesCount: number;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const cloudsRef = useRef<HTMLDivElement>(null);
  const skylineRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const coinsRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);

  useScrollScrub(stageRef, (p) => {
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
    const travelX = isMobile ? 150 : 340;

    if (cloudsRef.current) {
      cloudsRef.current.style.transform = `translate3d(${(p - 0.5) * -90}px, 0, 0)`;
    }
    if (skylineRef.current) {
      skylineRef.current.style.transform = `translate3d(${(p - 0.5) * 45}px, ${(1 - p) * 18}px, 0)`;
    }
    if (pathRef.current) {
      const len = 1200;
      const drawn = Math.max(0, Math.min(len, len * (1 - p * 1.15)));
      pathRef.current.style.strokeDashoffset = `${drawn}`;
    }
    if (heroRef.current) {
      const dir = variant === "flight" ? 1 : -1;
      const x = (p - 0.5) * travelX * dir;
      const y = Math.sin(p * Math.PI * 2) * -14;
      const rot = (p - 0.5) * 14 * dir;
      heroRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
    }
    if (coinsRef.current) {
      coinsRef.current.style.transform = `translate3d(${(p - 0.5) * 120}px, ${(p - 0.5) * -28}px, 0)`;
    }
    if (badgeRef.current) {
      const sc = 0.92 + Math.sin(p * Math.PI) * 0.1;
      badgeRef.current.style.transform = `scale(${sc.toFixed(3)})`;
    }
  });

  const isFlight = variant === "flight";

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="relative w-full h-44 sm:h-52 border-y-2 border-ink bg-gradient-to-b from-[#efe5cb] via-[#f6f0df] to-[#e7d8b5] overflow-hidden select-none"
    >
      {/* Layer 1: Slow drifting clouds & sun */}
      <div
        ref={cloudsRef}
        className="absolute inset-0 pointer-events-none flex items-center justify-around opacity-80"
        style={{ willChange: "transform" }}
      >
        <svg viewBox="0 0 1200 200" className="w-[125%] h-full max-w-none">
          <circle
            cx={isFlight ? 190 : 980}
            cy="56"
            r="34"
            fill="#E0A229"
            stroke="#1E1814"
            strokeWidth="2.5"
          />
          {/* Stylized comic clouds */}
          <g fill="#FFFDF7" stroke="#1E1814" strokeWidth="2">
            <path d="M260 72 h76 a16 16 0 0 0 0-32 a24 24 0 0 0-46-6 a18 18 0 0 0-30 38 Z" />
            <path d="M620 58 h92 a16 16 0 0 0 0-32 a26 26 0 0 0-50-6 a18 18 0 0 0-42 38 Z" />
            <path d="M880 86 h70 a14 14 0 0 0 0-28 a20 20 0 0 0-38-4 a16 16 0 0 0-32 32 Z" />
          </g>
        </svg>
      </div>

      {/* Layer 2: Midground stylized corporate office skyline / hills */}
      <div
        ref={skylineRef}
        className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        <svg
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <path
            d="M0 120 L0 74 L48 74 L48 44 L96 44 L96 80 L160 80 L160 32 L222 32 L222 68 L280 68 L280 54 L340 54 L340 86 L430 86 L430 38 L502 38 L502 72 L580 72 L580 48 L646 48 L646 82 L730 82 L730 28 L802 28 L802 70 L875 70 L875 50 L945 50 L945 78 L1035 78 L1035 36 L1108 36 L1108 72 L1200 72 L1200 120 Z"
            fill="#E3D6B5"
            stroke="#1E1814"
            strokeWidth="2"
          />
          {/* Tiny glowing office windows */}
          <g fill="#FFFDF7" opacity="0.85">
            <rect x="174" y="46" width="10" height="10" />
            <rect x="194" y="46" width="10" height="10" />
            <rect x="174" y="64" width="10" height="10" />
            <rect x="446" y="52" width="10" height="10" />
            <rect x="468" y="52" width="10" height="10" />
            <rect x="746" y="42" width="10" height="10" />
            <rect x="768" y="42" width="10" height="10" />
            <rect x="746" y="60" width="10" height="10" />
            <rect x="1050" y="50" width="10" height="10" />
            <rect x="1072" y="50" width="10" height="10" />
          </g>
        </svg>
      </div>

      {/* Layer 3: Self-drawing SVG golden trajectory curve scrubbed by scroll! */}
      <svg
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <path
          ref={pathRef}
          d={
            isFlight
              ? "M-20 155 C 240 40, 420 175, 620 95 C 820 18, 980 155, 1220 55"
              : "M1220 150 C 960 45, 760 170, 560 92 C 360 22, 180 148, -20 62"
          }
          fill="none"
          stroke="#8A4519"
          strokeWidth="4"
          strokeDasharray="1200"
          strokeDashoffset="1200"
          strokeLinecap="round"
        />
      </svg>

      {/* Layer 4: Fast drifting golden coins */}
      <div
        ref={coinsRef}
        className="absolute inset-0 pointer-events-none flex items-center justify-around px-8"
        style={{ willChange: "transform" }}
      >
        <span className="w-7 h-7 rounded-full bg-gold border-2 border-ink shadow-[2px_2px_0_#1E1814] flex items-center justify-center font-typewriter text-xs font-bold -mt-14">
          $
        </span>
        <span className="w-6 h-6 rounded-full bg-gold border-2 border-ink shadow-[2px_2px_0_#1E1814] flex items-center justify-center font-typewriter text-[10px] font-bold mt-12">
          R$
        </span>
        <span className="hidden sm:flex w-7 h-7 rounded-full bg-gold border-2 border-ink shadow-[2px_2px_0_#1E1814] items-center justify-center font-typewriter text-xs font-bold -mt-10">
          €
        </span>
      </div>

      {/* Layer 5: Hero Mascot gliding along the trajectory + Chapter Stamp */}
      <div className="relative z-10 h-full max-w-5xl mx-auto px-4 flex items-center justify-center">
        <div
          ref={heroRef}
          className="flex items-center gap-3"
          style={{ willChange: "transform" }}
        >
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-background border-2 border-ink shadow-[4px_4px_0_#1E1814] flex items-center justify-center">
            <img
              src={isFlight ? "/caco.webp" : "/sam.webp"}
              alt=""
              className="w-12 h-12 sm:w-14 sm:h-14 object-contain"
            />
          </div>
          <div
            ref={badgeRef}
            className="bg-ink text-paper border-2 border-ink rounded-xl px-3.5 py-2 shadow-[4px_4px_0_#E0A229]"
          >
            <span className="font-typewriter text-[10px] uppercase tracking-[0.16em] text-gold-soft block font-bold">
              {isFlight
                ? translate("sceneFlightEyebrow")
                : translate("sceneExpeditionEyebrow")}
            </span>
            <span className="font-display text-sm sm:text-base font-bold block leading-tight mt-0.5">
              {isFlight
                ? `${sessionsCount.toLocaleString(getLocale())} ${translate("sceneFlightText")}`
                : `${placesCount.toLocaleString(getLocale())} ${translate("sceneExpeditionText")}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
