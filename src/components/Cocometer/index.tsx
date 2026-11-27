import { useEffect, useState } from "react";
import { Location } from "../../entities/Location";
import Odometer from "react-odometerjs";
import "odometer/themes/odometer-theme-car.css";
import { FaHistory } from "react-icons/fa";
import { WallPlaque } from "../RestroomHardware";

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
  }>({ BRL: 0, USD: 0, EUR: 0 });

  useEffect(() => {
    const totals = locations.reduce(
      (acc, loc) => {
        const valStr =
          typeof loc.totalearned === "string"
            ? loc.totalearned
            : String(loc.totalearned || "");
        const num = parseCurrencyString(loc.totalearned);
        if (num > 0) {
          if (valStr.includes("€")) acc.EUR += num;
          else if (valStr.includes("$") && !valStr.includes("R$")) acc.USD += num;
          else acc.BRL += num;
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
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6">
      <WallPlaque className="text-ink p-6 sm:p-8">
        <div className="text-center mb-6">
          <h2 className="font-display text-2xl sm:text-3xl text-ink font-semibold tracking-tight">
            {title}
          </h2>
          <p className="text-sm text-secondary-light mt-1">
            Total acumulado meditando no trono pela comunidade mundial
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {chambers.map((item) => (
            <div
              key={item.code}
              className="rounded-xl bg-wall border border-grout p-5 flex flex-col items-center justify-center text-center min-w-0 overflow-hidden"
            >
              <span className="text-[11px] font-typewriter uppercase tracking-wider text-secondary-light font-semibold">
                {item.label} ({item.code})
              </span>
              <div className="cocometer-odometer font-typewriter text-2xl sm:text-3xl font-semibold text-ink mt-2.5 flex items-center justify-center gap-1.5 max-w-full overflow-hidden">
                <span className="text-primary text-xl shrink-0">
                  {item.symbol}
                </span>
                <Odometer value={item.value} format="(.ddd),dd" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-4 border-t border-grout flex items-center justify-center gap-2 text-secondary-light text-xs sm:text-sm font-medium">
          <FaHistory className="text-primary shrink-0" />
          <span className="tabular-nums">
            {locations.length.toLocaleString("pt-BR")} pausas remuneradas
            contabilizadas globalmente
          </span>
        </div>
      </WallPlaque>
    </section>
  );
}
