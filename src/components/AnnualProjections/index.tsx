import React, { useState } from "react";
import {
  FaUmbrellaBeach,
  FaCoins,
  FaHourglassHalf,
  FaInfoCircle,
} from "react-icons/fa";
import { translate } from "../../languages/translator";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";

export function AnnualProjections() {
  const [dailyMinutes, setDailyMinutes] = useState<number>(20);
  const [daysPerWeek, setDaysPerWeek] = useState<number>(5);
  const [monthlySalary, setMonthlySalary] = useState<number>(5000);
  const [currency, setCurrency] = useState<string>("BRL");

  const workingWeeksPerYear = 48;
  const totalAnnualDays = daysPerWeek * workingWeeksPerYear;
  const totalAnnualMinutes = dailyMinutes * totalAnnualDays;
  const totalAnnualHours = totalAnnualMinutes / 60;

  const hourlyRate = monthlySalary / 160;
  const annualEarnings = totalAnnualHours * hourlyRate;
  const equivalentWorkDays = (totalAnnualHours / 8).toFixed(1);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat(currency === "BRL" ? "pt-BR" : "en-US", {
      style: "currency",
      currency: currency,
    }).format(val);
  };

  const handleSliderChange = (val: number) => {
    setDailyMinutes(val);
    AudioService.playPop();
    if (val >= 45) AchievementService.unlock("annual_visionary");
  };

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4">
      {/* Classic Public Restroom Wall Inspection Clipboard ("Controle de Inspeção / Faturamento") */}
      <div className="relative bg-[#7d5836] p-2.5 sm:p-3.5 rounded-2xl border-2 border-[#2c1e12] shadow-[0_14px_26px_-10px_rgba(24,26,24,0.32)]">
        {/* Top Metal Clipboard Clip */}
        <div
          aria-hidden="true"
          className="clipboard-clip w-32 sm:w-40 h-7 rounded-t-xl rounded-b-md mx-auto -mt-6 mb-2 flex items-center justify-center relative z-10"
        >
          <div className="w-10 h-2 rounded-full bg-[#353735]/35" />
        </div>

        {/* Pinned Paper Inspection Sheet */}
        <div className="bg-[#fdfcf7] border border-ink/25 rounded-lg p-4 sm:p-7 text-ink shadow-inner">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-4 border-b-2 border-ink/15 mb-6 gap-2">
            <div>
              <span className="font-typewriter text-[10px] font-bold uppercase tracking-widest text-tile-teal block mb-0.5">
                PLANILHA DE CONTROLE ANUAL · CABINE 01
              </span>
              <h2 className="font-display text-2xl sm:text-3xl text-ink font-bold leading-tight">
                {translate("annualProjectionsTitle")}
              </h2>
              <p className="text-sm text-secondary-light mt-1">
                {translate("annualProjectionsSubtitle")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-paper p-4 rounded-lg border border-ink/25 flex flex-col justify-between">
              <div className="flex justify-between items-baseline gap-2 mb-3">
                <label className="text-xs sm:text-sm font-bold text-ink">
                  {translate("dailyThroneTime")}
                </label>
                <span className="font-typewriter text-base font-bold text-tile-teal tabular-nums shrink-0">
                  {dailyMinutes} min
                </span>
              </div>
              <input
                type="range"
                min="5"
                max="90"
                step="5"
                value={dailyMinutes}
                onChange={(e) =>
                  handleSliderChange(parseInt(e.target.value, 10))
                }
                className="throne-slider"
              />
              <div className="flex justify-between text-[11px] font-typewriter text-secondary-light mt-2">
                <span>5m</span>
                <span>45m</span>
                <span>90m</span>
              </div>
            </div>

            <div className="bg-paper p-4 rounded-lg border border-ink/25 flex flex-col justify-between">
              <label className="text-xs sm:text-sm font-bold text-ink mb-2.5">
                {translate("daysWorkedPerWeek")}
              </label>
              <div className="grid grid-cols-4 rounded-md overflow-hidden border border-ink/30 bg-white">
                {[3, 4, 5, 6].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      setDaysPerWeek(days);
                      AudioService.playPop();
                    }}
                    className={`min-h-[38px] text-xs sm:text-sm font-typewriter font-bold transition-colors ${
                      daysPerWeek === days
                        ? "bg-tile-teal text-background"
                        : "text-ink hover:bg-paper"
                    }`}
                  >
                    {days}d
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-typewriter text-secondary-light mt-2 tabular-nums">
                {totalAnnualDays} dias úteis / ano
              </span>
            </div>

            <div className="bg-paper p-4 rounded-lg border border-ink/25 flex flex-col justify-between">
              <label className="text-xs sm:text-sm font-bold text-ink mb-2.5">
                {translate("approxSalaryMonth")}
              </label>
              <div className="flex rounded-md border border-ink/30 overflow-hidden bg-white">
                <select
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    AudioService.playPop();
                  }}
                  aria-label="Currency"
                  className="bg-background-dark font-typewriter font-bold text-ink px-2.5 text-sm border-r border-ink/30 focus:outline-none cursor-pointer shrink-0"
                >
                  <option value="BRL">R$</option>
                  <option value="USD">$</option>
                  <option value="EUR">€</option>
                </select>
                <input
                  type="number"
                  min="500"
                  step="500"
                  value={monthlySalary}
                  onChange={(e) =>
                    setMonthlySalary(
                      Math.max(1, parseInt(e.target.value, 10) || 0)
                    )
                  }
                  className="min-w-0 w-full py-2 px-3 text-base font-typewriter font-bold text-ink bg-transparent focus:outline-none tabular-nums"
                />
              </div>
              <span className="text-[11px] font-typewriter text-secondary-light mt-2">
                Base 160h / mês
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-6 rounded-lg bg-tile-teal text-background p-5 sm:p-6 border-2 border-tile-teal-dark flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-typewriter uppercase tracking-wider text-gold-soft font-bold">
                  {translate("annualTotalCash")}
                </span>
                <FaCoins className="text-gold-soft" size={18} />
              </div>

              <div className="font-display text-4xl sm:text-5xl text-background font-bold tracking-tight tabular-nums break-words">
                {formatCurrency(annualEarnings)}
              </div>

              <p className="text-xs sm:text-sm text-background/80 mt-2.5">
                Faturamento anual 100% patrocinado pelo expediente corporativo.
              </p>
            </div>

            <div className="lg:col-span-3 rounded-lg bg-paper p-5 border border-ink/25 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-secondary-light">
                  {translate("annualTotalHours")}
                </span>
                <FaHourglassHalf className="text-tile-teal" size={15} />
              </div>
              <div className="font-display text-3xl sm:text-4xl text-ink font-bold tabular-nums">
                {Math.round(totalAnnualHours)}h
              </div>
              <span className="text-xs text-secondary-light mt-2">
                Em reflexão profunda no ano
              </span>
            </div>

            <div className="lg:col-span-3 rounded-lg bg-paper p-5 border border-ink/25 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-bold text-secondary-light">
                  {translate("annualVacationEquiv")}
                </span>
                <FaUmbrellaBeach className="text-primary" size={16} />
              </div>
              <div className="font-display text-3xl sm:text-4xl text-ink font-bold tabular-nums">
                {equivalentWorkDays}{" "}
                <span className="text-xl font-bold text-primary">
                  {translate("days")}
                </span>
              </div>
              <span className="text-xs text-secondary-light mt-2">
                Dias úteis de “férias no trono”
              </span>
            </div>
          </div>

          <div className="mt-5 p-4 rounded-lg bg-paper border border-ink/15 flex items-start gap-3 text-ink">
            <FaInfoCircle className="text-tile-teal shrink-0 mt-0.5" size={16} />
            <div className="text-xs sm:text-sm leading-relaxed">
              <strong className="font-bold mr-1.5">
                {translate("didYouKnowTitle")}
              </strong>
              <span className="text-secondary-light">
                {translate("didYouKnowText")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
