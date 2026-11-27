import React, { useState } from "react";
import {
  FaChartLine,
  FaUmbrellaBeach,
  FaCoins,
  FaHourglassHalf,
  FaInfoCircle,
} from "react-icons/fa";
import { translate } from "../../languages/translator";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { SpotlightSurface } from "../MotionPrimitives";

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
    if (val >= 45) {
      AchievementService.unlock("annual_visionary");
    }
  };

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6">
      <div className="bezel-outer">
        <div className="bezel-inner text-secondary p-5 sm:p-8 lg:p-10">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between pb-5 border-b border-primary/15 mb-6 sm:mb-8 gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-typewriter uppercase tracking-[0.2em] text-primary font-bold mb-1.5">
                <FaChartLine />
                <span>THRONE ROI REPORT</span>
              </span>
              <h2 className="font-display text-2xl sm:text-4xl text-secondary font-bold leading-tight tracking-tight">
                {translate("annualProjectionsTitle")}
              </h2>
              <p className="text-sm sm:text-base text-secondary-light mt-1 max-w-2xl">
                {translate("annualProjectionsSubtitle")}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 mb-7">
            {/* Daily Minutes Slider */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-primary/15 flex flex-col justify-between shadow-sm">
              <div className="flex justify-between items-baseline gap-2 mb-3">
                <label className="text-xs sm:text-sm font-bold text-secondary">
                  {translate("dailyThroneTime")}
                </label>
                <span className="font-typewriter text-lg font-bold text-primary tabular-nums shrink-0">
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
              <div className="flex justify-between text-[11px] font-medium text-secondary-light mt-2.5">
                <span>5 min</span>
                <span>45 min</span>
                <span>90 min</span>
              </div>
            </div>

            {/* Days Per Week */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-primary/15 flex flex-col justify-between shadow-sm">
              <label className="text-xs sm:text-sm font-bold text-secondary mb-3">
                {translate("daysWorkedPerWeek")}
              </label>
              <div className="grid grid-cols-4 rounded-xl overflow-hidden border border-primary/20 bg-background-dark/50 p-1 gap-1">
                {[3, 4, 5, 6].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      setDaysPerWeek(days);
                      AudioService.playPop();
                    }}
                    className={`min-h-[38px] text-xs sm:text-sm font-typewriter font-bold rounded-lg transition-all duration-200 ${
                      daysPerWeek === days
                        ? "bg-primary text-background shadow-sm"
                        : "text-secondary hover:bg-white"
                    }`}
                  >
                    {days}d
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-typewriter text-secondary-light mt-2.5 tabular-nums">
                {totalAnnualDays} dias úteis / ano
              </span>
            </div>

            {/* Monthly Salary Input */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-primary/15 flex flex-col justify-between shadow-sm">
              <label className="text-xs sm:text-sm font-bold text-secondary mb-3">
                {translate("approxSalaryMonth")}
              </label>
              <div className="flex rounded-xl border-2 border-primary/20 focus-within:border-primary overflow-hidden bg-[#fffdf8] transition-colors">
                <select
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value);
                    AudioService.playPop();
                  }}
                  aria-label="Currency"
                  className="bg-background-dark/80 font-typewriter font-bold text-primary-dark px-2.5 text-sm border-r border-primary/20 focus:outline-none cursor-pointer shrink-0"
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
                  className="min-w-0 w-full py-2 px-3 text-base font-typewriter font-semibold text-secondary bg-transparent focus:outline-none tabular-nums"
                />
              </div>
              <span className="text-[11px] font-typewriter text-secondary-light mt-2.5">
                Base 160h / mês
              </span>
            </div>
          </div>

          {/* Asymmetrical Bento Metric Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Hero Featured Metric: Annual Cash (Espresso Dark Contrast) */}
            <SpotlightSurface className="lg:col-span-6 rounded-2xl bg-espresso-soft text-background p-6 sm:p-7 border border-primary/30 shadow-lg flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 mb-4">
                <span className="text-xs font-typewriter uppercase tracking-[0.16em] text-gold-soft font-semibold">
                  {translate("annualTotalCash")}
                </span>
                <span className="w-10 h-10 rounded-2xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold-soft shrink-0">
                  <FaCoins size={18} />
                </span>
              </div>

              <div className="font-display text-4xl sm:text-5xl text-background font-bold tracking-tight tabular-nums break-words">
                {formatCurrency(annualEarnings)}
              </div>

              <p className="text-xs sm:text-sm text-background/65 mt-3 leading-relaxed">
                Faturamento anual 100% patrocinado pelo expediente corporativo.
              </p>
            </SpotlightSurface>

            {/* Metric 2: Annual Hours */}
            <div className="lg:col-span-3 rounded-2xl bg-background-dark/80 p-5 sm:p-6 border border-primary/15 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-primary-dark">
                  {translate("annualTotalHours")}
                </span>
                <span className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <FaHourglassHalf size={15} />
                </span>
              </div>
              <div className="font-display text-3xl sm:text-4xl text-secondary font-bold tabular-nums">
                {Math.round(totalAnnualHours)}h
              </div>
              <span className="text-xs text-secondary-light mt-2 leading-snug">
                Investidas em reflexão profunda
              </span>
            </div>

            {/* Metric 3: Vacation Days Equivalent */}
            <div className="lg:col-span-3 rounded-2xl bg-background-dark/80 p-5 sm:p-6 border border-primary/15 flex flex-col justify-between min-w-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold text-primary-dark">
                  {translate("annualVacationEquiv")}
                </span>
                <span className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <FaUmbrellaBeach size={15} />
                </span>
              </div>
              <div className="font-display text-3xl sm:text-4xl text-secondary font-bold tabular-nums">
                {equivalentWorkDays}{" "}
                <span className="text-xl font-semibold text-primary">
                  {translate("days")}
                </span>
              </div>
              <span className="text-xs text-secondary-light mt-2 leading-snug">
                Em dias úteis de “férias no trono”
              </span>
            </div>
          </div>

          {/* Insight Callout */}
          <div className="mt-6 p-4 sm:p-5 rounded-2xl bg-white border border-primary/15 flex items-start gap-3.5 text-secondary">
            <span className="w-8 h-8 rounded-full bg-gold/15 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <FaInfoCircle size={15} />
            </span>
            <div className="text-xs sm:text-sm leading-relaxed">
              <strong className="text-secondary font-bold block mb-0.5">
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
