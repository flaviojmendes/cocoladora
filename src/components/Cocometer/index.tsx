import React, { useEffect, useMemo, useRef, useState } from "react";
import { Location } from "../../entities/Location";
import { FaCoffee, FaCoins, FaHistory, FaChartBar } from "react-icons/fa";
import { AudioService } from "../../utils/audio";
import { Tilt3D } from "../MotionPrimitives";
import { useScrollScrub } from "../ScrollJourney";
import { CoinFountain, CoinFountainHandle } from "../CoinFountain";
import { getLocale, translate } from "../../languages/translator";

type CocometerProps = {
  locations: Location[];
  title: string;
};

type CurrencyCode = "BRL" | "USD" | "EUR";

function parseCurrencyString(val: string | number | undefined): number {
  if (typeof val === "number") return val;
  if (!val || typeof val !== "string") return 0;

  if (val.includes(",") && !val.includes(".")) {
    const cleaned = val.replace(/[^\d,-]/g, "").replace(",", ".");
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }
  if (val.includes(",") && val.includes(".")) {
    const lastComma = val.lastIndexOf(",");
    const lastDot = val.lastIndexOf(".");
    if (lastComma > lastDot) {
      const cleaned = val.replace(/\./g, "").replace(",", ".");
      const num = parseFloat(cleaned.replace(/[^\d.-]/g, ""));
      return isNaN(num) ? 0 : num;
    } else {
      const cleaned = val.replace(/,/g, "");
      const num = parseFloat(cleaned.replace(/[^\d.-]/g, ""));
      return isNaN(num) ? 0 : num;
    }
  }
  const cleaned = val.replace(/[^\d.-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

function SplitFlapDisplay({
  value,
  symbol,
  locale,
  inView,
}: {
  value: number;
  symbol: string;
  locale: string;
  inView: boolean;
}) {
  const [displayVal, setDisplayVal] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    if (!inView) return;
    const from = currentRef.current;
    const to = value;
    if (Math.abs(to - from) < 0.005) {
      setDisplayVal(to);
      return;
    }

    const duration = 1150;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      const next = from + (to - from) * eased;
      currentRef.current = next;
      setDisplayVal(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = to;
        setDisplayVal(to);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value, inView]);

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(displayVal);

  const chars = formatted.split("");

  return (
    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1">
      <span className="font-typewriter text-xl sm:text-2xl font-bold text-primary mr-1.5 select-none">
        {symbol}
      </span>
      {chars.map((ch, idx) => {
        const isSep = ch === "." || ch === ",";
        if (isSep) {
          return (
            <span
              key={`sep-${idx}`}
              className="font-typewriter text-2xl sm:text-3xl font-bold text-ink/55 px-0.5 self-end pb-1"
            >
              {ch}
            </span>
          );
        }
        const isDecimal = idx >= chars.length - 2;
        return (
          <span
            key={`d-${idx}`}
            className={`split-flap-cell ${
              isDecimal ? "split-flap-cell--accent" : ""
            }`}
          >
            <span className="relative z-10 tabular-nums">{ch}</span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * NASA-Prospect-inspired Multi-Layer Illustrated Parallax Diorama
 * ("A Montanha de Ouro do Trono").
 * Every layer glides at its own depth velocity scrubbed 1:1 with scroll,
 * paired with subtle pointer depth shift and a self-drawing golden arc.
 */
function GoldMountainDiorama({
  activeSymbol,
  pulseKey,
  onTriggerRain,
}: {
  activeSymbol: string;
  pulseKey: number;
  onTriggerRain: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const sunRaysRef = useRef<HTMLDivElement>(null);
  const cloudsRef = useRef<HTMLDivElement>(null);
  const farRangeRef = useRef<HTMLDivElement>(null);
  const midRangeRef = useRef<HTMLDivElement>(null);
  const frontDuneRef = useRef<HTMLDivElement>(null);
  const arcPathRef = useRef<SVGPathElement>(null);
  const mascotRef = useRef<HTMLDivElement>(null);
  const coinsLayerRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLSpanElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const scrollProgRef = useRef(0.5);

  const applyTransforms = (p: number) => {
    scrollProgRef.current = p;
    const mx = pointerRef.current.x;
    const my = pointerRef.current.y;
    const isMobile = typeof window !== "undefined" && window.innerWidth < 640;

    if (sunRaysRef.current) {
      const rot = (p - 0.5) * 48 + mx * 6;
      sunRaysRef.current.style.transform = `translate3d(${(mx * -10).toFixed(1)}px, ${(
        (p - 0.5) * -20 +
        my * -6
      ).toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg)`;
    }
    if (cloudsRef.current) {
      cloudsRef.current.style.transform = `translate3d(${(
        (p - 0.5) * -75 +
        mx * -14
      ).toFixed(1)}px, ${(my * -5).toFixed(1)}px, 0)`;
    }
    if (farRangeRef.current) {
      farRangeRef.current.style.transform = `translate3d(${(
        (p - 0.5) * 28 +
        mx * -8
      ).toFixed(1)}px, ${((1 - p) * 22).toFixed(1)}px, 0)`;
    }
    if (midRangeRef.current) {
      midRangeRef.current.style.transform = `translate3d(${(
        (p - 0.5) * -36 +
        mx * 10
      ).toFixed(1)}px, ${((1 - p) * 34).toFixed(1)}px, 0)`;
    }
    if (frontDuneRef.current) {
      frontDuneRef.current.style.transform = `translate3d(${(
        (p - 0.5) * 48 +
        mx * 16
      ).toFixed(1)}px, ${((1 - p) * 14).toFixed(1)}px, 0)`;
    }
    if (arcPathRef.current) {
      const len = 1050;
      const drawn = Math.max(0, Math.min(len, len * (1 - p * 1.25)));
      arcPathRef.current.style.strokeDashoffset = `${drawn.toFixed(1)}`;
    }
    if (mascotRef.current) {
      const travelX = isMobile ? 95 : 220;
      const x = (p - 0.5) * travelX + mx * 18;
      // Parabolic arc peaking cleanly over the central mountain summit
      const arcLift = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI) * -34;
      const y = arcLift + my * 10;
      const rot = (p - 0.5) * 18 + mx * 6;
      mascotRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
        1
      )}px, 0) rotate(${rot.toFixed(1)}deg)`;
    }
    if (coinsLayerRef.current) {
      coinsLayerRef.current.style.transform = `translate3d(${(
        (p - 0.5) * 85 +
        mx * 24
      ).toFixed(1)}px, ${((p - 0.5) * -26 + my * 14).toFixed(1)}px, 0)`;
    }
    if (meterRef.current) {
      const pct = Math.round(Math.max(0, Math.min(100, p * 100)));
      meterRef.current.textContent = `${String(pct).padStart(2, "0")}%`;
    }
  };

  useScrollScrub(stageRef, applyTransforms);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    pointerRef.current = {
      x: ((e.clientX - rect.left) / rect.width - 0.5) * 2,
      y: ((e.clientY - rect.top) / rect.height - 0.5) * 2,
    };
    applyTransforms(scrollProgRef.current);
  };

  const handleMouseLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
    applyTransforms(scrollProgRef.current);
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onTriggerRain}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTriggerRain();
        }
      }}
      aria-label={translate("cocometerDioramaAria")}
      className="relative w-full h-56 sm:h-64 md:h-72 border-b-2 border-ink bg-gradient-to-b from-[#f3e5c3] via-[#f6f0df] to-[#e7d4a8] overflow-hidden select-none cursor-pointer group"
    >
      {/* Layer 1: Editorial Sunburst Rays */}
      <div
        ref={sunRaysRef}
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] pointer-events-none opacity-40"
        style={{ willChange: "transform" }}
      >
        <svg viewBox="0 0 400 400" className="w-full h-full">
          <g fill="#E0A229">
            {Array.from({ length: 12 }).map((_, i) => (
              <polygon
                key={i}
                points="200,200 184,10 216,10"
                transform={`rotate(${i * 30} 200 200)`}
              />
            ))}
          </g>
        </svg>
      </div>

      {/* Layer 2: Sun Disc + Drifting Editorial Clouds & Stars */}
      <div
        ref={cloudsRef}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        <svg
          viewBox="0 0 1000 260"
          preserveAspectRatio="xMidYMid slice"
          className="w-[118%] -ml-[9%] h-full max-w-none"
        >
          {/* Editorial Sun */}
          <circle
            cx="500"
            cy="96"
            r="46"
            fill="#E0A229"
            stroke="#1E1814"
            strokeWidth="2.5"
          />
          <circle
            cx="500"
            cy="96"
            r="34"
            fill="none"
            stroke="#1E1814"
            strokeWidth="1.5"
            strokeDasharray="4 5"
          />

          {/* Crisp ink clouds */}
          <g fill="#FFFDF7" stroke="#1E1814" strokeWidth="2.2">
            <path d="M120 92 h88 a16 16 0 0 0 0-32 a26 26 0 0 0-50-7 a18 18 0 0 0-38 39 Z" />
            <path d="M770 84 h96 a16 16 0 0 0 0-32 a26 26 0 0 0-52-6 a18 18 0 0 0-44 38 Z" />
            <path d="M295 56 h56 a11 11 0 0 0 0-22 a16 16 0 0 0-32-3 a12 12 0 0 0-24 25 Z" />
          </g>

          {/* Four-point print stars */}
          <g fill="#1E1814">
            <path d="M250 112 l3 8 l8 3 l-8 3 l-3 8 l-3-8 l-8-3 l8-3 Z" />
            <path d="M712 46 l2.5 6.5 l6.5 2.5 l-6.5 2.5 l-2.5 6.5 l-2.5-6.5 l-6.5-2.5 l6.5-2.5 Z" />
            <path d="M624 114 l2 5 l5 2 l-5 2 l-2 5 l-2-5 l-5-2 l5-2 Z" />
          </g>
        </svg>
      </div>

      {/* Layer 3: Distant Sand/Ochre Mountain Range */}
      <div
        ref={farRangeRef}
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-40 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        <svg
          viewBox="0 0 1000 170"
          preserveAspectRatio="none"
          className="w-[112%] -ml-[6%] h-full max-w-none"
        >
          <path
            d="M0 170 L0 112 L130 56 L245 104 L390 36 L520 92 L665 28 L805 94 L920 48 L1000 84 L1000 170 Z"
            fill="#DFCCA2"
            stroke="#1E1814"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Hatching shading on distant peaks */}
          <path
            d="M390 36 L430 108 L390 108 Z M665 28 L715 112 L665 112 Z"
            fill="#1E1814"
            opacity="0.08"
          />
        </svg>
      </div>

      {/* Layer 4: Midground Golden Coin Mountains + Stacked Treasury */}
      <div
        ref={midRangeRef}
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-32 sm:h-36 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        <svg
          viewBox="0 0 1000 150"
          preserveAspectRatio="none"
          className="w-[114%] -ml-[7%] h-full max-w-none"
        >
          {/* Central golden summit */}
          <path
            d="M0 150 L0 104 Q 130 58 260 98 T 510 38 T 760 94 T 1000 72 L1000 150 Z"
            fill="#E0A229"
            stroke="#1E1814"
            strokeWidth="2.5"
          />
          {/* Stylized stacked coin towers embedded in the mountain */}
          <g fill="#F6F0DF" stroke="#1E1814" strokeWidth="2">
            <rect x="198" y="88" width="38" height="10" rx="3" />
            <rect x="198" y="78" width="38" height="10" rx="3" />
            <rect x="198" y="68" width="38" height="10" rx="3" />

            <rect x="752" y="92" width="42" height="10" rx="3" />
            <rect x="752" y="82" width="42" height="10" rx="3" />
            <rect x="752" y="72" width="42" height="10" rx="3" />
            <rect x="752" y="62" width="42" height="10" rx="3" />
          </g>
        </svg>
      </div>

      {/* Layer 5: Self-Drawing Golden Orbital Trajectory Scrubbed by Scroll */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1000 260"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <path
          d="M-20 205 C 210 55, 360 28, 500 56 C 640 84, 780 188, 1020 74"
          fill="none"
          stroke="#1E1814"
          strokeWidth="2"
          strokeDasharray="6 8"
          opacity="0.24"
        />
        <path
          ref={arcPathRef}
          d="M-20 205 C 210 55, 360 28, 500 56 C 640 84, 780 188, 1020 74"
          fill="none"
          stroke="#8A4519"
          strokeWidth="4"
          strokeDasharray="1050"
          strokeDashoffset="1050"
          strokeLinecap="round"
        />
      </svg>

      {/* Layer 6: Foreground Burnt-Sienna Ridge */}
      <div
        ref={frontDuneRef}
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-1 h-16 sm:h-20 pointer-events-none"
        style={{ willChange: "transform" }}
      >
        <svg
          viewBox="0 0 1000 84"
          preserveAspectRatio="none"
          className="w-[116%] -ml-[8%] h-full max-w-none"
        >
          <path
            d="M0 84 L0 44 Q 180 12 360 48 T 700 34 T 1000 46 L1000 84 Z"
            fill="#8A4519"
            stroke="#1E1814"
            strokeWidth="2.5"
          />
        </svg>
      </div>

      {/* Layer 7: Fast-Parallax Illustrated Coins */}
      <div
        ref={coinsLayerRef}
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none flex items-center justify-around px-6 sm:px-14"
        style={{ willChange: "transform" }}
      >
        <span className="w-9 h-9 rounded-full bg-gold border-2 border-ink shadow-[3px_3px_0_#1E1814] flex items-center justify-center font-typewriter text-xs font-bold -mt-20 -rotate-12">
          R$
        </span>
        <span className="w-8 h-8 rounded-full bg-background border-2 border-ink shadow-[2px_2px_0_#1E1814] flex items-center justify-center font-typewriter text-xs font-bold mt-10 rotate-12">
          $
        </span>
        <span className="hidden sm:flex w-10 h-10 rounded-full bg-gold border-2 border-ink shadow-[3px_3px_0_#1E1814] items-center justify-center font-typewriter text-sm font-bold -mt-16 rotate-6">
          {activeSymbol}
        </span>
        <span className="w-8 h-8 rounded-full bg-background border-2 border-ink shadow-[2px_2px_0_#1E1814] flex items-center justify-center font-typewriter text-xs font-bold mt-6 -rotate-6">
          €
        </span>
      </div>

      {/* Layer 8: Hero Mascot Caco Gliding Along the Golden Trajectory */}
      <div className="relative z-10 h-full w-full flex items-center justify-center pointer-events-none">
        <div
          ref={mascotRef}
          className="flex flex-col items-center"
          style={{ willChange: "transform" }}
        >
          <div
            key={pulseKey}
            className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-background border-2 border-ink shadow-[5px_5px_0_#1E1814] flex items-center justify-center transition-transform duration-200 group-hover:scale-105 animate-fade-in"
          >
            <img
              src="/caco.webp"
              alt=""
              className="w-14 h-14 sm:w-16 sm:h-16 object-contain"
            />
            <span className="absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full bg-gold border-2 border-ink shadow-[2px_2px_0_#1E1814] flex items-center justify-center font-typewriter text-[11px] font-bold text-ink">
              {activeSymbol}
            </span>
          </div>
        </div>
      </div>

      {/* Editorial Corner Telemetry Stamps (NASA-Prospect style HUD framing) */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 bg-ink text-paper border-2 border-ink rounded-lg px-2.5 py-1 font-typewriter text-[10px] font-bold uppercase tracking-[0.14em] shadow-[2px_2px_0_#E0A229]">
          <span className="w-1.5 h-1.5 rounded-full bg-gold" />
          {translate("cocometerDioramaTag")}
        </span>
      </div>

      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 pointer-events-none">
        <span className="inline-flex items-center gap-1.5 bg-background/95 text-ink border-2 border-ink rounded-lg px-2.5 py-1 font-typewriter text-[10px] font-bold uppercase tracking-wider shadow-[2px_2px_0_#1E1814]">
          <span className="text-secondary-light hidden sm:inline">
            {translate("cocometerOrbit")}
          </span>
          <span ref={meterRef} className="tabular-nums text-primary">
            50%
          </span>
        </span>
      </div>

      <div className="absolute bottom-2.5 right-3 sm:right-4 z-20 pointer-events-none">
        <span className="inline-block bg-background/95 text-ink border-2 border-ink rounded-md px-2 py-0.5 font-typewriter text-[10px] font-bold">
          {translate("cocometerClickRain")}
        </span>
      </div>
    </div>
  );
}

export function Cocometer({ locations, title }: CocometerProps) {
  const [activeCur, setActiveCur] = useState<CurrencyCode>("BRL");
  const [inView, setInView] = useState(false);
  const [rainClicks, setRainClicks] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const fountainRef = useRef<CoinFountainHandle>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const stats = useMemo(() => {
    let brl = 0;
    let usd = 0;
    let eur = 0;
    let brlCount = 0;

    locations.forEach((loc) => {
      const valStr =
        typeof loc.totalearned === "string"
          ? loc.totalearned
          : String(loc.totalearned || "");
      const num = parseCurrencyString(loc.totalearned);
      if (num > 0) {
        if (valStr.includes("€")) {
          eur += num;
        } else if (valStr.includes("$") && !valStr.includes("R$")) {
          usd += num;
        } else {
          brl += num;
          brlCount += 1;
        }
      }
    });

    const avgBrl = brlCount > 0 ? brl / brlCount : 0;
    const totalCoffees = Math.floor(brl / 7 + usd / 4 + eur / 3.5);

    return { BRL: brl, USD: usd, EUR: eur, avgBrl, totalCoffees };
  }, [locations]);

  const currencyMeta: Record<
    CurrencyCode,
    { symbol: string; label: string; locale: string }
  > = {
    BRL: { symbol: "R$", label: translate("currencyReal"), locale: "pt-BR" },
    USD: { symbol: "$", label: translate("currencyUsd"), locale: "en-US" },
    EUR: { symbol: "€", label: translate("currencyEuro"), locale: "de-DE" },
  };

  const fmtShort = (amount: number, code: CurrencyCode) =>
    new Intl.NumberFormat(code === "BRL" ? "pt-BR" : "en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(amount);

  const triggerCoinRain = () => {
    AudioService.playCoin();
    fountainRef.current?.launch();
    setRainClicks((c) => c + 1);
  };

  return (
    <section ref={sectionRef} className="w-full max-w-5xl mx-auto px-4 sm:px-6">
      <CoinFountain ref={fountainRef} />

      <div className="print-sheet text-ink overflow-hidden">
        {/* Top: Full-Bleed NASA-Prospect-Style Multi-Layer Parallax Diorama */}
        <GoldMountainDiorama
          activeSymbol={currencyMeta[activeCur].symbol}
          pulseKey={rainClicks}
          onTriggerRain={triggerCoinRain}
        />

        {/* Bottom: Split-Flap Mechanical Counter & Real Community Stats */}
        <div className="p-5 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b-2 border-ink/10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl text-ink font-bold leading-tight">
                {title}
              </h2>
              <p className="text-sm text-secondary-light mt-1">
                {translate("cocometerSubtitle")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex bg-paper p-1 rounded-xl border-2 border-ink gap-1">
                {(["BRL", "USD", "EUR"] as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      AudioService.playPop();
                      setActiveCur(code);
                    }}
                    className={`h-8 px-3 rounded-lg font-typewriter text-xs font-bold transition-colors ${
                      activeCur === code
                        ? "bg-ink text-paper"
                        : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={triggerCoinRain}
                className="press-btn h-10 px-4 rounded-xl bg-gold text-ink text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2"
              >
                <FaCoins size={13} />
                <span>
                  {translate("cocometerRainBtn")}
                  {rainClicks > 0 ? ` (${rainClicks})` : ""}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Mechanical Split-Flap Display */}
            <div className="lg:col-span-7 min-w-0">
              <Tilt3D maxDeg={3.5} className="h-full">
                <div className="h-full bg-paper rounded-2xl border-2 border-ink shadow-[4px_4px_0_#1E1814] p-5 sm:p-6 flex flex-col justify-between overflow-hidden">
                  <div>
                    <span className="block font-typewriter text-[11px] uppercase tracking-wider text-secondary-light font-bold mb-3 text-center sm:text-left">
                      {translate("cocometerVaultLabel")} · {currencyMeta[activeCur].label} ({activeCur})
                    </span>

                    <SplitFlapDisplay
                      value={stats[activeCur]}
                      symbol={currencyMeta[activeCur].symbol}
                      locale={currencyMeta[activeCur].locale}
                      inView={inView}
                    />
                  </div>

                  <div className="mt-5 pt-3.5 border-t border-dashed border-ink/25 flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-1.5 text-xs font-typewriter text-secondary-light">
                    {(["BRL", "USD", "EUR"] as CurrencyCode[])
                      .filter((c) => c !== activeCur)
                      .map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            AudioService.playPop();
                            setActiveCur(code);
                          }}
                          className="hover:text-ink transition-colors tabular-nums"
                        >
                          <span className="font-bold text-ink">{code}:</span>{" "}
                          {fmtShort(stats[code], code)}
                        </button>
                      ))}
                  </div>
                </div>
              </Tilt3D>
            </div>

            {/* 3 Real Community Stat Tiles */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              <div className="bg-paper rounded-xl border-2 border-ink p-3.5 shadow-[2px_2px_0_#1E1814] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-secondary-light font-bold">
                  <FaHistory className="text-primary shrink-0" size={12} />
                  <span>{translate("cocometerGlobalSessions")}</span>
                </div>
                <span className="font-typewriter text-lg font-bold text-ink tabular-nums">
                  {locations.length.toLocaleString(getLocale())}
                </span>
              </div>

              <div className="bg-paper rounded-xl border-2 border-ink p-3.5 shadow-[2px_2px_0_#1E1814] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-secondary-light font-bold">
                  <FaChartBar className="text-primary shrink-0" size={12} />
                  <span>{translate("cocometerAvgSession")}</span>
                </div>
                <span className="font-typewriter text-lg font-bold text-ink tabular-nums">
                  {fmtShort(stats.avgBrl, "BRL")}
                </span>
              </div>

              <div className="bg-gold/30 rounded-xl border-2 border-ink p-3.5 shadow-[2px_2px_0_#1E1814] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-ink font-bold">
                  <FaCoffee className="text-primary shrink-0" size={12} />
                  <span>{translate("cocometerCoffeesPaid")}</span>
                </div>
                <span className="font-typewriter text-lg font-bold text-ink tabular-nums">
                  {stats.totalCoffees.toLocaleString(getLocale())}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
