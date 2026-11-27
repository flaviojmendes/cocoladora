import React, { useEffect, useMemo, useRef, useState } from "react";
import { Location } from "../../entities/Location";
import { FaCoffee, FaCoins, FaHistory, FaChartBar } from "react-icons/fa";
import { WallPlaque } from "../RestroomHardware";
import { Cocometer3DHandle, CocometerWebGL3D } from "./CocometerWebGL3D";
import { AudioService } from "../../utils/audio";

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

    const duration = 1100;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Cubic-bezier-like spring ease-out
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
      <span className="font-typewriter text-lg sm:text-2xl font-bold text-brass mr-1.5 select-none">
        {symbol}
      </span>
      {chars.map((ch, idx) => {
        const isSep = ch === "." || ch === ",";
        if (isSep) {
          return (
            <span
              key={`sep-${idx}`}
              className="font-typewriter text-2xl sm:text-3xl font-bold text-ink/50 px-0.5 self-end pb-1"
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

export function Cocometer({ locations, title }: CocometerProps) {
  const [activeCur, setActiveCur] = useState<CurrencyCode>("BRL");
  const [inView, setInView] = useState(false);
  const [extraClicks, setExtraClicks] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<Cocometer3DHandle>(null);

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
    BRL: { symbol: "R$", label: "Real", locale: "pt-BR" },
    USD: { symbol: "$", label: "USD", locale: "en-US" },
    EUR: { symbol: "€", label: "Euro", locale: "de-DE" },
  };

  const fmtShort = (amount: number, code: CurrencyCode) =>
    new Intl.NumberFormat(code === "BRL" ? "pt-BR" : "en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(amount);

  return (
    <section ref={sectionRef} className="w-full max-w-5xl mx-auto px-4 sm:px-6">
      <WallPlaque className="text-ink p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          {/* Left: Interactive 3D WebGL Vault Sculpture */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            <CocometerWebGL3D
              ref={sceneRef}
              className="w-full h-[260px] sm:h-[310px] lg:h-[340px]"
            />

            <button
              type="button"
              onClick={() => {
                sceneRef.current?.burstCoins();
                setExtraClicks((c) => c + 1);
              }}
              className="tile-btn h-10 w-full rounded-xl text-xs font-semibold text-ink flex items-center justify-center gap-2"
            >
              <FaCoins className="text-brass" size={13} />
              <span>
                Jogar moedas no cofre 3D
                {extraClicks > 0 ? ` (${extraClicks})` : ""}
              </span>
            </button>
          </div>

          {/* Right: 3D Mechanical Split-Flap Counter & Live Community Metrics */}
          <div className="lg:col-span-7 flex flex-col gap-5 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-grout">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-ink font-semibold leading-tight tracking-tight">
                  {title}
                </h2>
                <p className="text-sm text-secondary-light mt-1">
                  Total acumulado no trono pela comunidade mundial
                </p>
              </div>

              {/* Currency Switcher */}
              <div className="inline-flex bg-wall p-1 rounded-xl border border-grout gap-1 self-start sm:self-auto shrink-0">
                {(["BRL", "USD", "EUR"] as CurrencyCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => {
                      AudioService.playPop();
                      setActiveCur(code);
                      sceneRef.current?.burstCoins();
                    }}
                    className={`h-8 px-3 rounded-lg font-typewriter text-xs font-semibold transition-all ${
                      activeCur === code
                        ? "bg-primary text-white shadow-sm"
                        : "text-secondary-light hover:text-ink"
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Hero Split-Flap Mechanical Display */}
            <div className="bg-wall rounded-2xl border border-grout p-5 sm:p-6 overflow-hidden">
              <span className="block font-typewriter text-[11px] uppercase tracking-wider text-secondary-light font-semibold mb-3 text-center sm:text-left">
                Cofre acumulado · {currencyMeta[activeCur].label} ({activeCur})
              </span>

              <SplitFlapDisplay
                value={stats[activeCur]}
                symbol={currencyMeta[activeCur].symbol}
                locale={currencyMeta[activeCur].locale}
                inView={inView}
              />

              {/* Secondary Currencies Inline Summary */}
              <div className="mt-4 pt-3.5 border-t border-grout flex flex-wrap items-center justify-center sm:justify-start gap-x-5 gap-y-1.5 text-xs font-typewriter text-secondary-light">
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
                      <span className="font-semibold text-ink">{code}:</span>{" "}
                      {fmtShort(stats[code], code)}
                    </button>
                  ))}
              </div>
            </div>

            {/* 3 Real Community Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-wall rounded-xl border border-grout p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-secondary-light font-medium mb-1">
                  <FaHistory className="text-primary" size={11} />
                  <span>Pausas globais</span>
                </div>
                <span className="font-typewriter text-lg font-bold text-ink tabular-nums">
                  {locations.length.toLocaleString("pt-BR")}
                </span>
              </div>

              <div className="bg-wall rounded-xl border border-grout p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-secondary-light font-medium mb-1">
                  <FaChartBar className="text-primary" size={11} />
                  <span>Média por pausa</span>
                </div>
                <span className="font-typewriter text-lg font-bold text-ink tabular-nums">
                  {fmtShort(stats.avgBrl, "BRL")}
                </span>
              </div>

              <div className="bg-wall rounded-xl border border-grout p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-secondary-light font-medium mb-1">
                  <FaCoffee className="text-terracotta" size={11} />
                  <span>Cafés pagos</span>
                </div>
                <span className="font-typewriter text-lg font-bold text-ink tabular-nums">
                  {stats.totalCoffees.toLocaleString("pt-BR")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </WallPlaque>
    </section>
  );
}
