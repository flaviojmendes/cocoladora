import { useEffect, useState } from "react";
import { Location } from "../../entities/Location";
import Odometer from "react-odometerjs";
import "odometer/themes/odometer-theme-car.css";
import { FaCoins, FaHistory } from "react-icons/fa";
import { SpotlightSurface } from "../MotionPrimitives";

type CocometerProps = {
  locations: Location[];
  title: string;
};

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

export function Cocometer({ locations, title }: CocometerProps) {
  const [totalEarnings, setTotalEarnings] = useState<{
    BRL: number;
    USD: number;
    EUR: number;
  }>({
    BRL: 0,
    USD: 0,
    EUR: 0,
  });

  useEffect(() => {
    const totals = locations.reduce(
      (acc, loc) => {
        const valStr =
          typeof loc.totalearned === "string"
            ? loc.totalearned
            : String(loc.totalearned || "");
        const num = parseCurrencyString(loc.totalearned);
        if (num > 0) {
          if (valStr.includes("€")) {
            acc.EUR += num;
          } else if (valStr.includes("$") && !valStr.includes("R$")) {
            acc.USD += num;
          } else {
            acc.BRL += num;
          }
        }
        return acc;
      },
      { BRL: 0, USD: 0, EUR: 0 }
    );

    setTotalEarnings(totals);
  }, [locations]);

  const chambers = [
    {
      code: "BRL",
      label: "Real Brasileiro",
      symbol: "R$",
      value: Number(totalEarnings.BRL.toFixed(2)),
    },
    {
      code: "USD",
      label: "US Dollar",
      symbol: "$",
      value: Number(totalEarnings.USD.toFixed(2)),
    },
    {
      code: "EUR",
      label: "Euro",
      symbol: "€",
      value: Number(totalEarnings.EUR.toFixed(2)),
    },
  ];

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6">
      <div className="bezel-outer">
        <SpotlightSurface className="bezel-dark-inner text-background p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col items-center text-center mb-8">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-[10px] font-typewriter uppercase tracking-[0.2em] text-gold-soft font-bold mb-3">
              <FaCoins size={11} />
              <span>CONTADOR GLOBAL AO VIVO</span>
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-background font-bold tracking-tight">
              {title}
            </h2>
            <p className="text-sm sm:text-base text-background/65 mt-2 max-w-lg">
              Total acumulado meditando no trono pela comunidade mundial
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {chambers.map((item) => (
              <div
                key={item.code}
                className="rounded-2xl bg-background/[0.04] border border-background/10 p-5 flex flex-col items-center justify-center text-center min-w-0 overflow-hidden"
              >
                <span className="text-[11px] font-typewriter uppercase tracking-[0.18em] text-background/55 font-semibold">
                  {item.label} • {item.code}
                </span>
                <div className="cocometer-odometer font-typewriter text-2xl sm:text-3xl font-bold text-gold-soft mt-2.5 flex items-center justify-center gap-1.5 max-w-full overflow-hidden">
                  <span className="text-gold-soft/80 text-xl shrink-0">
                    {item.symbol}
                  </span>
                  <Odometer value={item.value} format="(.ddd),dd" />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-7 pt-5 border-t border-background/10 flex items-center justify-center gap-2.5 text-background/70 text-xs sm:text-sm font-medium">
            <FaHistory className="text-gold-soft shrink-0" />
            <span className="tabular-nums">
              {locations.length.toLocaleString("pt-BR")} pausas remuneradas
              contabilizadas globalmente
            </span>
          </div>
        </SpotlightSurface>
      </div>
    </section>
  );
}
