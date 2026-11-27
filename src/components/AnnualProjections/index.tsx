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
import { BrassBinderClasp, WallPlaque } from "../RestroomHardware";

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
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-3">
      <WallPlaque className="text-ink p-6 sm:p-8">
        <BrassBinderClasp />

        <div className="pb-5 border-b border-grout mb-6">
          <h2 className="font-display text-2xl sm:text-3xl text-ink font-semibold leading-tight tracking-tight">
            {translate("annualProjectionsTitle")}
          </h2>
          <p className="text-sm text-secondary-light mt-1">
            {translate("annualProjectionsSubtitle")}
          </p>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-wall p-4 rounded-xl border border-grout flex flex-col justify-between">
            <div className="flex justify-between items-baseline gap-2 mb-3">
              <label className="text-xs sm:text-sm font-semibold text-ink">
                {translate("dailyThroneTime")}
              </label>
              <span className="font-typewriter text-sm font-bold text-primary tabular-nums shrink-0">
                {dailyMinutes} min
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="90"
              step="5"
              value={dailyMinutes}
              onChange={(e) => handleSliderChange(parseInt(e.target.value, 10))}
              className="throne-slider"
            />
            <div className="flex justify-between text-[11px] font-typewriter text-secondary-light mt-2">
              <span>5m</span>
              <span>45m</span>
              <span>90m</span>
            </div>
          </div>

          <div className="bg-wall p-4 rounded-xl border border-grout flex flex-col justify-between">
            <label className="text-xs sm:text-sm font-semibold text-ink mb-2.5">
              {translate("daysWorkedPerWeek")}
            </label>
            <div className="grid grid-cols-4 rounded-lg p-0.5 bg-background-dark border border-grout">
              {[3, 4, 5, 6].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => {
                    setDaysPerWeek(days);
                    AudioService.playPop();
                  }}
                  className={`h-9 text-xs sm:text-sm font-typewriter font-semibold rounded-md transition-colors ${
                    daysPerWeek === days
                      ? "bg-white text-ink shadow-sm"
                      : "text-secondary-light hover:text-ink"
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

          <div className="bg-wall p-4 rounded-xl border border-grout flex flex-col justify-between">
            <label className="text-xs sm:text-sm font-semibold text-ink mb-2.5">
              {translate("approxSalaryMonth")}
            </label>
            <div className="flex items-center h-10 rounded-lg border border-[#CFC8B9] overflow-hidden bg-white focus-within:border-primary transition-colors">
              <select
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value);
                  AudioService.playPop();
                }}
                aria-label="Currency"
                className="h-full bg-wall font-typewriter font-semibold text-ink px-2.5 text-sm border-r border-grout focus:outline-none cursor-pointer shrink-0"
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
                className="min-w-0 w-full h-full px-3 text-sm font-typewriter font-semibold text-ink bg-transparent focus:outline-none tabular-nums"
              />
            </div>
            <span className="text-[11px] font-typewriter text-secondary-light mt-2">
              Base 160h / mês
            </span>
          </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl bg-primary text-white p-6 flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-typewriter uppercase tracking-wider text-white/75 font-semibold">
                {translate("annualTotalCash")}
              </span>
              <FaCoins className="text-brass-light" size={16} />
            </div>

            <div className="font-display text-4xl sm:text-5xl text-white font-semibold tracking-tight tabular-nums break-words">
              {formatCurrency(annualEarnings)}
            </div>

            <p className="text-xs sm:text-sm text-white/75 mt-2.5">
              Faturamento anual 100% patrocinado pelo expediente corporativo.
            </p>
          </div>

          <div className="lg:col-span-3 rounded-xl bg-wall p-5 border border-grout flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-secondary-light">
                {translate("annualTotalHours")}
              </span>
              <FaHourglassHalf className="text-primary" size={14} />
            </div>
            <div className="font-display text-3xl sm:text-4xl text-ink font-semibold tabular-nums">
              {Math.round(totalAnnualHours)}h
            </div>
            <span className="text-xs text-secondary-light mt-2">
              Em reflexão profunda no ano
            </span>
          </div>

          <div className="lg:col-span-3 rounded-xl bg-wall p-5 border border-grout flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-secondary-light">
                {translate("annualVacationEquiv")}
              </span>
              <FaUmbrellaBeach className="text-terracotta" size={15} />
            </div>
            <div className="font-display text-3xl sm:text-4xl text-ink font-semibold tabular-nums">
              {equivalentWorkDays}{" "}
              <span className="text-xl font-semibold text-terracotta">
                {translate("days")}
              </span>
            </div>
            <span className="text-xs text-secondary-light mt-2">
              Dias úteis de “férias no trono”
            </span>
          </div>
        </div>

        <div className="mt-5 p-4 rounded-xl bg-wall border border-grout flex items-start gap-3 text-ink">
          <FaInfoCircle className="text-primary shrink-0 mt-0.5" size={15} />
          <div className="text-xs sm:text-sm leading-relaxed">
            <strong className="font-semibold mr-1.5">
              {translate("didYouKnowTitle")}
            </strong>
            <span className="text-secondary-light">
              {translate("didYouKnowText")}
            </span>
          </div>
        </div>
      </WallPlaque>
    </section>
  );
}
