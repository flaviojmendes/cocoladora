import html2canvas from "html2canvas";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactGA from "react-ga4";

import {
  FaCog,
  FaDownload,
  FaGamepad,
  FaHistory,
  FaMoneyBillWave,
  FaPlay,
  FaPoop,
  FaShareAlt,
  FaStop,
  FaTrash,
  FaCoffee,
  FaPizzaSlice,
  FaVolumeUp,
  FaExclamationTriangle,
  FaKeyboard,
  FaWater,
  FaFileAlt,
  FaUserSecret,
} from "react-icons/fa";

import { Location } from "../../entities/Location";
import { ComponentType } from "../../entities/ComponentType";
import { translate } from "../../languages/translator";
import { SalaryConfig } from "../../entities/SalaryConfig";
import { StorageService } from "../../services/storage";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { WallPlaque } from "../RestroomHardware";

export interface LiveTimerHudState {
  running: boolean;
  seconds: number;
  formattedTime: string;
  formattedEarned: string;
}

interface CalculatorProps {
  selectedComponent: ComponentType | null;
  setSelectedComponent: (component: ComponentType | null) => void;
  locations?: Location[];
  onLocationsUpdated?: (locations: Location[]) => void;
  onLiveStateChange?: (hud: LiveTimerHudState | null) => void;
  stopLiveTimerRef?: React.MutableRefObject<(() => void) | null>;
}

interface BurstPiece {
  id: number;
  emoji: string;
  tx: string;
  ty: string;
  rot: string;
}

function getThroneRank(minutes: number): { badge: string; title: string } {
  if (minutes >= 35) return { badge: "🦵", title: "Lenda da Dormência" };
  if (minutes >= 25) return { badge: "👑", title: "Magnata do Trono" };
  if (minutes >= 15) return { badge: "🧘", title: "Filósofo da Porcelana" };
  if (minutes >= 8) return { badge: "💼", title: "Executivo do Azulejo" };
  return { badge: "⚡", title: "Sniper Express" };
}

export function Calculator({
  selectedComponent,
  locations: propLocations,
  onLocationsUpdated,
  onLiveStateChange,
  stopLiveTimerRef,
}: CalculatorProps) {
  const [salary, setSalary] = useState<string>("5000");
  const [currency, setCurrency] = useState<string>("BRL");
  const [hourStarted, setHourStarted] = useState<string>("14:00");
  const [hourEnded, setHourEnded] = useState<string>("14:20");
  const [activePreset, setActivePreset] = useState<number | null>(20);
  const [salaryConfig, setSalaryConfig] = useState<SalaryConfig>(() =>
    StorageService.getSalaryConfig()
  );
  const [isSalaryConfigOpen, setIsSalaryConfigOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [totalEarned, setTotalEarned] = useState<string>("");
  const [earnedNumeric, setEarnedNumeric] = useState<number>(0);
  const [sessionMinutes, setSessionMinutes] = useState<number>(20);
  const [locations, setLocations] = useState<Location[]>(propLocations || []);
  const [showStealthBoard, setShowStealthBoard] = useState(false);
  const [burstPieces, setBurstPieces] = useState<BurstPiece[]>([]);

  useEffect(() => {
    if (propLocations) setLocations(propLocations);
  }, [propLocations]);

  const [isLiveMode, setIsLiveMode] = useState(false);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerStartTimestamp, setTimerStartTimestamp] = useState<Date | null>(
    null
  );
  const [numbnessAlertShown, setNumbnessAlertShown] = useState(false);

  const resultRef = useRef<HTMLDivElement>(null);

  const triggerCelebrationBurst = () => {
    const emojis = ["💩", "💸", "🪙", "✨", "💰", "🧻"];
    const pieces: BurstPiece[] = Array.from({ length: 14 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.4;
      const dist = 65 + Math.random() * 75;
      return {
        id: Date.now() + i,
        emoji: emojis[i % emojis.length],
        tx: `${Math.cos(angle) * dist}px`,
        ty: `${Math.sin(angle) * dist - 20}px`,
        rot: `${Math.round((Math.random() - 0.5) * 180)}deg`,
      };
    });
    setBurstPieces(pieces);
    window.setTimeout(() => setBurstPieces([]), 1000);
  };

  const handleUpdateSalaryConfig = (newConfig: SalaryConfig) => {
    setSalaryConfig(newConfig);
    StorageService.saveSalaryConfig(newConfig);
    AudioService.playPop();
  };

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (timerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          const next = prev + 1;
          if (next === 900) {
            AudioService.playTingleWarning();
            setNumbnessAlertShown(true);
            AchievementService.unlock("tingle_survivor");
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning]);

  const getHourlyRate = useCallback((): number => {
    const s = parseFloat(salary) || 0;
    const hours = salaryConfig.hoursPerWeek || 40;
    if (salaryConfig.periodicity === "hourly") return s;
    if (salaryConfig.periodicity === "yearly") return s / (hours * 52);
    return s / (hours * 4.33);
  }, [salary, salaryConfig]);

  const formatMoney = useCallback((amount: number, cur: string) => {
    return new Intl.NumberFormat(cur === "BRL" ? "pt-BR" : "en-US", {
      style: "currency",
      currency: cur,
    }).format(amount);
  }, []);

  const calculateEarnedAmount = useCallback(
    (minutes: number) => {
      const hourlyRate = getHourlyRate();
      return Math.max(0, (minutes / 60) * hourlyRate);
    },
    [getHourlyRate]
  );

  useEffect(() => {
    if (!onLiveStateChange) return;
    if (!timerRunning) {
      onLiveStateChange(null);
      return;
    }
    const mm = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
    const ss = String(timerSeconds % 60).padStart(2, "0");
    const liveEarned = calculateEarnedAmount(timerSeconds / 60);
    onLiveStateChange({
      running: true,
      seconds: timerSeconds,
      formattedTime: `${mm}:${ss}`,
      formattedEarned: formatMoney(liveEarned, currency),
    });
  }, [
    timerRunning,
    timerSeconds,
    currency,
    calculateEarnedAmount,
    formatMoney,
    onLiveStateChange,
  ]);

  const getPurchasingPower = (earned: number, cur: string) => {
    const prices = {
      BRL: { coffee: 7, coxinha: 9 },
      USD: { coffee: 4, coxinha: 5 },
      EUR: { coffee: 3.5, coxinha: 4.5 },
    }[cur as "BRL" | "USD" | "EUR"] || { coffee: 4, coxinha: 5 };

    return {
      coffees: Math.floor(earned / prices.coffee),
      coxinhas: Math.floor(earned / prices.coxinha),
    };
  };

  const applyDurationPreset = (mins: number) => {
    AudioService.playPop();
    const now = new Date();
    const start = new Date(now.getTime() - mins * 60 * 1000);
    const fmt = (d: Date) =>
      `${String(d.getHours()).padStart(2, "0")}:${String(
        d.getMinutes()
      ).padStart(2, "0")}`;
    setHourStarted(fmt(start));
    setHourEnded(fmt(now));
    setActivePreset(mins);
  };

  const saveSessionRecord = useCallback(
    async (formattedEarnings: string, start: string, end: string) => {
      const saveWithCoords = async (lat: number, lng: number) => {
        const newRecord: Location = {
          latitude: lat,
          longitude: lng,
          city: "Meu Trono",
          totalearned: formattedEarnings,
          timestarted: start,
          timeended: end,
          day: new Date().toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          }),
        };
        const updated = await StorageService.addLocation(newRecord);
        setLocations(updated);
        onLocationsUpdated?.(updated);
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => saveWithCoords(pos.coords.latitude, pos.coords.longitude),
          () => saveWithCoords(-23.5505, -46.6333)
        );
      } else {
        saveWithCoords(-23.5505, -46.6333);
      }
    },
    [onLocationsUpdated]
  );

  const handleCalculateManual = () => {
    if (!salary || !hourStarted || !hourEnded) return;
    AudioService.playCoin();
    triggerCelebrationBurst();

    const [startH, startM] = hourStarted.split(":").map(Number);
    const [endH, endM] = hourEnded.split(":").map(Number);

    let startMinutes = startH * 60 + startM;
    let endMinutes = endH * 60 + endM;
    if (endMinutes < startMinutes) endMinutes += 24 * 60;

    const duration = Math.max(1, endMinutes - startMinutes);
    const earnedVal = calculateEarnedAmount(duration);
    const formatted = formatMoney(earnedVal, currency);

    setSessionMinutes(duration);
    setEarnedNumeric(earnedVal);
    setTotalEarned(formatted);
    setShowResult(true);

    if (duration >= 30) AchievementService.unlock("deep_meditation");
    AchievementService.unlock("first_calc");
    saveSessionRecord(formatted, hourStarted, hourEnded);
  };

  const handleStartTimer = () => {
    AudioService.playPop();
    setTimerStartTimestamp(new Date());
    setTimerSeconds(0);
    setTimerRunning(true);
    setShowResult(false);
    setNumbnessAlertShown(false);
  };

  const handleStopTimer = useCallback(() => {
    AudioService.playFlush();
    AudioService.playCoin();
    triggerCelebrationBurst();
    setTimerRunning(false);
    const now = new Date();
    const start = timerStartTimestamp || now;

    const startH = String(start.getHours()).padStart(2, "0");
    const startM = String(start.getMinutes()).padStart(2, "0");
    const endH = String(now.getHours()).padStart(2, "0");
    const endM = String(now.getMinutes()).padStart(2, "0");

    const durationMinutes = Math.max(1, Math.round(timerSeconds / 60));
    const earnedVal = calculateEarnedAmount(durationMinutes);
    const formatted = formatMoney(earnedVal, currency);

    setSessionMinutes(durationMinutes);
    setEarnedNumeric(earnedVal);
    setTotalEarned(formatted);
    setShowResult(true);

    if (durationMinutes >= 30 || timerSeconds >= 1800) {
      AchievementService.unlock("deep_meditation");
    }
    AchievementService.unlock("first_calc");
    saveSessionRecord(formatted, `${startH}:${startM}`, `${endH}:${endM}`);
  }, [
    timerStartTimestamp,
    timerSeconds,
    calculateEarnedAmount,
    formatMoney,
    currency,
    saveSessionRecord,
  ]);

  useEffect(() => {
    if (stopLiveTimerRef) stopLiveTimerRef.current = handleStopTimer;
  }, [stopLiveTimerRef, handleStopTimer]);

  const myLocations = useMemo(
    () => locations.filter((loc) => loc.mine),
    [locations]
  );

  const handleDeleteLocation = async (target: Location) => {
    if (!target.mine) return;
    AudioService.playPop();
    const updated = await StorageService.removeLocation(target.id);
    setLocations(updated);
    onLocationsUpdated?.(updated);
  };

  const handleClearHistory = async () => {
    if (window.confirm(translate("confirmClear"))) {
      AudioService.playFlush();
      const updated = await StorageService.clearLocations();
      setLocations(updated);
      onLocationsUpdated?.(updated);
    }
  };

  const downloadCertificate = () => {
    if (!resultRef.current) return;
    AudioService.playPop();
    try {
      ReactGA.event({
        category: "Download",
        action: "Download Certificate",
        label: window.location.pathname,
      });
    } catch {}

    html2canvas(resultRef.current, {
      useCORS: true,
      scale: 2,
      backgroundColor: "#FAF8F2",
    }).then((canvas) => {
      const link = document.createElement("a");
      link.download = `cocoladora-certificado-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    });
  };

  const shareCertificate = async () => {
    AudioService.playPop();
    if (navigator.share && resultRef.current) {
      try {
        const canvas = await html2canvas(resultRef.current, {
          useCORS: true,
          scale: 2,
          backgroundColor: "#FAF8F2",
        });
        canvas.toBlob(async (blob) => {
          if (blob) {
            const file = new File([blob], "meu-certificado-cocoladora.png", {
              type: "image/png",
            });
            await navigator.share({
              title: "Cocoladora - Meu Faturamento no Trono",
              text: `Faturei ${totalEarned} meditando no trono da empresa! Calcule o seu no Cocoladora.`,
              files: [file],
            });
          }
        });
      } catch (err) {
        console.error("Share error:", err);
      }
    } else {
      downloadCertificate();
    }
  };

  const isVisible = selectedComponent === ComponentType.Calculator;
  const liveEarnedNow = calculateEarnedAmount(timerSeconds / 60);
  const livePower = getPurchasingPower(liveEarnedNow, currency);
  const resultPower = getPurchasingPower(earnedNumeric, currency);
  const rank = getThroneRank(sessionMinutes);

  return (
    <div className={isVisible ? "w-full animate-fade-in" : "hidden"}>
      <WallPlaque className="text-ink p-5 sm:p-8">
        {/* Top Control Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-ink/15">
          {!showHistory ? (
            <div className="grid grid-cols-2 sm:inline-flex bg-background-dark p-1 rounded-lg border border-ink/25 gap-1">
              <button
                type="button"
                onClick={() => {
                  AudioService.playPop();
                  setIsLiveMode(false);
                }}
                className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs sm:text-sm font-bold transition-colors ${
                  !isLiveMode
                    ? "bg-tile-teal text-background shadow-sm"
                    : "text-ink/70 hover:text-ink"
                }`}
              >
                {translate("manualTime")}
              </button>
              <button
                type="button"
                onClick={() => {
                  AudioService.playPop();
                  setIsLiveMode(true);
                }}
                className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 ${
                  isLiveMode
                    ? "bg-tile-teal text-background shadow-sm"
                    : "text-ink/70 hover:text-ink"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-occupied shrink-0" />
                <span>{translate("liveTimer")}</span>
              </button>
            </div>
          ) : (
            <h2 className="font-display text-2xl font-bold text-ink">
              {translate("paycheck")}
            </h2>
          )}

          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              setShowHistory(!showHistory);
            }}
            className="chrome-btn inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-ink px-3.5 py-2 rounded-lg self-start sm:self-auto"
          >
            <FaHistory size={12} />
            <span>
              {showHistory
                ? translate("closePaycheck")
                : translate("myPaycheck")}
            </span>
            <span className="bg-tile-teal text-background text-[11px] px-1.5 py-0.5 rounded font-typewriter font-bold tabular-nums">
              {myLocations.length}
            </span>
          </button>
        </div>

        {showHistory ? (
          <div className="flex flex-col gap-4 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-secondary-light">
                {translate("paycheckNote")}
              </p>
              {myLocations.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-occupied hover:underline shrink-0"
                >
                  <FaTrash size={11} />
                  <span>{translate("clearHistory")}</span>
                </button>
              )}
            </div>

            {myLocations.length === 0 ? (
              <div className="text-center py-12 px-4 bg-paper rounded-xl border-2 border-dashed border-ink/20">
                <FaPoop className="text-primary/35 text-3xl mx-auto mb-2.5" />
                <p className="text-sm sm:text-base text-secondary-light max-w-md mx-auto">
                  {translate("noHistoryYet")}
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2.5 sm:hidden">
                  {myLocations.map((loc) => (
                    <div
                      key={String(loc.id)}
                      className="bg-white rounded-lg p-3.5 border border-ink/25 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="font-typewriter text-lg font-bold text-tile-teal block tabular-nums">
                          {loc.totalearned}
                        </span>
                        <span className="text-xs font-semibold text-ink block truncate">
                          {loc.city || "Meu Trono"}
                        </span>
                        <span className="font-typewriter text-[11px] text-secondary-light block mt-0.5 tabular-nums">
                          {loc.day || "-"} ·{" "}
                          {loc.timestarted && loc.timeended
                            ? `${loc.timestarted} – ${loc.timeended}`
                            : "-"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLocation(loc)}
                        aria-label="Delete entry"
                        className="w-9 h-9 rounded-md border border-ink/20 text-secondary-light hover:text-occupied flex items-center justify-center shrink-0"
                      >
                        <FaTrash size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="hidden sm:block overflow-x-auto bg-white rounded-lg border-2 border-ink/25">
                  <table className="w-full text-left border-collapse font-typewriter">
                    <thead>
                      <tr className="border-b-2 border-ink/20 text-ink text-xs uppercase bg-paper">
                        <th className="py-3 px-4">Data</th>
                        <th className="py-3 px-4">Horário</th>
                        <th className="py-3 px-4">Local</th>
                        <th className="py-3 px-4 text-right">Faturamento</th>
                        <th className="py-3 px-4 text-center">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/10 text-ink text-sm">
                      {myLocations.map((loc) => (
                        <tr key={String(loc.id)} className="hover:bg-paper/60">
                          <td className="py-2.5 px-4 whitespace-nowrap tabular-nums">
                            {loc.day || "-"}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap tabular-nums">
                            {loc.timestarted && loc.timeended
                              ? `${loc.timestarted} – ${loc.timeended}`
                              : "-"}
                          </td>
                          <td className="py-2.5 px-4 font-secondary">
                            <span className="truncate block max-w-xs">
                              {loc.city || "Meu Trono"}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-tile-teal whitespace-nowrap tabular-nums">
                            {loc.totalearned}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteLocation(loc)}
                              aria-label="Delete entry"
                              className="p-1.5 text-secondary-light hover:text-occupied"
                            >
                              <FaTrash size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* Left Form Column */}
            <div className="lg:col-span-7 flex flex-col gap-5 min-w-0">
              {/* Salary Field */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="salaryInput"
                    className="text-sm font-bold text-ink"
                  >
                    {salaryConfig.periodicity === "hourly"
                      ? translate("howMuchHour")
                      : salaryConfig.periodicity === "yearly"
                      ? translate("howMuchYear")
                      : translate("howMuchMonth")}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      AudioService.playPop();
                      setIsSalaryConfigOpen(!isSalaryConfigOpen);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-tile-teal hover:underline shrink-0"
                  >
                    <FaCog size={12} />
                    <span>Jornada ({salaryConfig.hoursPerWeek}h)</span>
                  </button>
                </div>

                <div className="flex items-center rounded-lg border-2 border-[#353735] overflow-hidden bg-white focus-within:ring-2 focus-within:ring-tile-teal shadow-[inset_0_1px_3px_rgba(0,0,0,0.08)]">
                  <select
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value);
                      AudioService.playPop();
                    }}
                    aria-label="Currency"
                    className="bg-background-dark font-typewriter text-sm sm:text-base font-bold text-ink py-3 px-3 border-r-2 border-[#353735] focus:outline-none cursor-pointer shrink-0"
                  >
                    <option value="BRL">R$ BRL</option>
                    <option value="USD">$ USD</option>
                    <option value="EUR">€ EUR</option>
                  </select>

                  <input
                    id="salaryInput"
                    type="number"
                    min="1"
                    max="9999999"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    placeholder="5000"
                    className="min-w-0 w-full py-3 px-4 text-lg sm:text-xl font-typewriter font-bold text-ink bg-transparent focus:outline-none tabular-nums"
                  />
                </div>

                {isSalaryConfigOpen && (
                  <div className="mt-1 p-3.5 rounded-lg bg-paper border border-ink/20 grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
                    <div>
                      <label className="block text-xs font-bold text-secondary-light mb-1.5">
                        {translate("mySalary")}
                      </label>
                      <div className="grid grid-cols-3 rounded-md overflow-hidden border border-ink/30 bg-white">
                        {(["hourly", "monthly", "yearly"] as const).map(
                          (period) => (
                            <button
                              key={period}
                              type="button"
                              onClick={() =>
                                handleUpdateSalaryConfig({
                                  ...salaryConfig,
                                  periodicity: period,
                                })
                              }
                              className={`py-1.5 px-1 text-xs font-bold transition-colors ${
                                salaryConfig.periodicity === period
                                  ? "bg-tile-teal text-background"
                                  : "text-ink hover:bg-paper"
                              }`}
                            >
                              {translate(period)}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-secondary-light mb-1.5">
                        {translate("hoursWeek")}
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="168"
                        value={salaryConfig.hoursPerWeek}
                        onChange={(e) =>
                          handleUpdateSalaryConfig({
                            ...salaryConfig,
                            hoursPerWeek: parseInt(e.target.value, 10) || 40,
                          })
                        }
                        className="w-full py-1.5 px-3 rounded-md border border-ink/30 bg-white text-sm font-typewriter font-bold text-center text-ink tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Manual Mode vs Live Stopwatch */}
              {!isLiveMode ? (
                <div className="flex flex-col gap-4">
                  {/* 1-Tap Chrome Duration Keys */}
                  <div>
                    <span className="block text-xs font-bold text-secondary-light mb-2">
                      {translate("quickDurationLabel")}
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {[5, 10, 15, 20, 30, 45].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => applyDurationPreset(mins)}
                          className={`py-2 rounded-lg font-typewriter text-xs font-bold transition-all ${
                            activePreset === mins
                              ? "bg-tile-teal text-background border-2 border-tile-teal-dark shadow-inner"
                              : "chrome-btn text-ink"
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-ink mb-1.5">
                        {translate("whatTimeStartedPoop")}
                      </label>
                      <input
                        type="time"
                        value={hourStarted}
                        onChange={(e) => {
                          setHourStarted(e.target.value);
                          setActivePreset(null);
                        }}
                        className="w-full py-2.5 px-2 sm:px-3 rounded-lg border-2 border-[#353735] bg-white font-typewriter text-sm sm:text-lg font-bold text-center text-ink focus:outline-none focus:ring-2 focus:ring-tile-teal tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-ink mb-1.5">
                        {translate("whatTimeEndedPoop")}
                      </label>
                      <input
                        type="time"
                        value={hourEnded}
                        onChange={(e) => {
                          setHourEnded(e.target.value);
                          setActivePreset(null);
                        }}
                        className="w-full py-2.5 px-2 sm:px-3 rounded-lg border-2 border-[#353735] bg-white font-typewriter text-sm sm:text-lg font-bold text-center text-ink focus:outline-none focus:ring-2 focus:ring-tile-teal tabular-nums"
                      />
                    </div>
                  </div>

                  {/* Tactile Hydra Valve Push CTA */}
                  <div className="relative pt-1">
                    {burstPieces.length > 0 && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center z-20 overflow-visible"
                      >
                        {burstPieces.map((p) => (
                          <span
                            key={p.id}
                            className="absolute text-xl animate-confetti"
                            style={
                              {
                                "--tx": p.tx,
                                "--ty": p.ty,
                                "--rot": p.rot,
                              } as React.CSSProperties
                            }
                          >
                            {p.emoji}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleCalculateManual}
                      className="hydra-btn w-full py-3.5 px-6 rounded-xl font-display text-xl font-bold text-background flex items-center justify-center gap-2.5"
                    >
                      <FaMoneyBillWave className="text-gold-soft" />
                      <span>{translate("calculate")}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Industrial Restroom Wall Timer LED Unit */
                <div className="bg-[#1b1e1d] text-background rounded-xl p-5 sm:p-6 border-4 border-[#9b988e] shadow-[inset_0_4px_14px_rgba(0,0,0,0.65)] flex flex-col items-center gap-4 text-center">
                  <div className="font-typewriter text-5xl sm:text-6xl font-bold tracking-wider text-emerald-300 tabular-nums drop-shadow-[0_0_8px_rgba(110,231,183,0.35)]">
                    {String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:
                    {String(timerSeconds % 60).padStart(2, "0")}
                  </div>

                  {timerRunning && (
                    <div className="w-full flex flex-col items-center gap-2.5 animate-fade-in">
                      <div className="bg-white/10 px-4 py-2 rounded-lg border border-white/15 text-background text-sm w-full max-w-sm">
                        {translate("earnedSoFar")}{" "}
                        <span className="font-bold text-gold-soft font-typewriter text-lg tabular-nums ml-1">
                          {formatMoney(liveEarnedNow, currency)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-background/75">
                        <span className="inline-flex items-center gap-1.5">
                          <FaCoffee className="text-gold-soft" />{" "}
                          {livePower.coffees} {translate("coffees")}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <FaPizzaSlice className="text-gold-soft" />{" "}
                          {livePower.coxinhas} {translate("snacks")}
                        </span>
                      </div>

                      <a
                        href="#arcade"
                        onClick={() => AudioService.playPop()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gold text-ink text-xs font-bold transition-transform hover:scale-105"
                      >
                        <FaGamepad size={13} />
                        <span>{translate("liveHudPlayGames")} ↓</span>
                      </a>
                    </div>
                  )}

                  {numbnessAlertShown && (
                    <div className="w-full bg-red-950 border border-red-400 rounded-lg p-3 flex items-start gap-3 text-left">
                      <FaExclamationTriangle className="text-red-400 text-lg shrink-0 mt-0.5" />
                      <div>
                        <span className="text-red-200 font-bold text-sm block">
                          {translate("numbnessWarningTitle")}
                        </span>
                        <span className="text-red-200/80 text-xs block mt-0.5">
                          {translate("numbnessWarningDesc")}
                        </span>
                      </div>
                    </div>
                  )}

                  {!timerRunning ? (
                    <button
                      type="button"
                      onClick={handleStartTimer}
                      className="w-full py-3.5 px-6 rounded-xl text-base sm:text-lg font-bold bg-vacant hover:bg-emerald-600 text-white transition-colors flex items-center justify-center gap-2.5"
                    >
                      <FaPlay size={14} />
                      <span>{translate("startTimer")}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopTimer}
                      className="w-full py-3.5 px-6 rounded-xl text-base sm:text-lg font-bold bg-occupied hover:bg-red-700 text-white transition-colors flex items-center justify-center gap-2.5"
                    >
                      <FaStop size={14} />
                      <span>{translate("stopTimer")}</span>
                    </button>
                  )}

                  <div className="w-full pt-3 border-t border-white/15">
                    <button
                      type="button"
                      onClick={() => {
                        AudioService.playPop();
                        setShowStealthBoard(!showStealthBoard);
                      }}
                      className="text-xs font-semibold text-background/75 hover:text-gold-soft inline-flex items-center justify-center gap-1.5"
                    >
                      <FaUserSecret />
                      <span>
                        {showStealthBoard
                          ? translate("hideStealth")
                          : translate("openStealth")}
                      </span>
                    </button>

                    {showStealthBoard && (
                      <div className="mt-3 grid grid-cols-2 gap-2 animate-fade-in">
                        <button
                          type="button"
                          onClick={() =>
                            AudioService.playStealthSound("keyboard")
                          }
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-background flex items-center justify-center gap-1.5"
                        >
                          <FaKeyboard className="shrink-0 text-gold-soft" />
                          <span className="truncate">
                            {translate("stealthTyping")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            AudioService.playStealthSound("faucet")
                          }
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-background flex items-center justify-center gap-1.5"
                        >
                          <FaWater className="shrink-0 text-gold-soft" />
                          <span className="truncate">
                            {translate("stealthWater")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            AudioService.playStealthSound("cough")
                          }
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-background flex items-center justify-center gap-1.5"
                        >
                          <FaVolumeUp className="shrink-0 text-gold-soft" />
                          <span className="truncate">
                            {translate("stealthCough")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            AudioService.playStealthSound("papers")
                          }
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-background flex items-center justify-center gap-1.5"
                        >
                          <FaFileAlt className="shrink-0 text-gold-soft" />
                          <span className="truncate">
                            {translate("stealthPapers")}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Perforated Toilet-Paper Dispenser Sheet Certificate */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center min-w-0">
              {showResult ? (
                <div className="w-full flex flex-col items-center animate-fade-in">
                  {/* Chrome Dispenser Slot Lip */}
                  <div className="w-full max-w-sm h-4 rounded-t-lg bg-gradient-to-b from-[#d8d6ce] to-[#a9a69d] border-2 border-[#353735] shadow-inner flex items-center justify-center">
                    <div className="w-24 h-1 rounded-full bg-[#353735]/40" />
                  </div>

                  {/* Hanging Perforated TP Sheet */}
                  <div
                    ref={resultRef}
                    className="tp-sheet w-[94%] max-w-[356px] px-5 py-6 flex flex-col items-center text-center mt-1"
                  >
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border-2 border-tile-teal text-tile-teal text-xs font-typewriter font-bold uppercase mb-3 -rotate-2">
                      <span>{rank.badge}</span>
                      <span>{rank.title}</span>
                    </div>

                    <img
                      src="/caco.webp"
                      alt="Mascot"
                      className="w-14 h-14 object-contain mb-2"
                    />

                    <span className="text-[10px] font-typewriter uppercase tracking-[0.14em] text-secondary-light font-bold">
                      {translate("officialCertificate")}
                    </span>

                    <div className="w-full border-t border-dashed border-ink/25 my-3" />

                    <p className="text-xs font-semibold uppercase tracking-wider text-secondary-light">
                      {translate("iveEarned")}
                    </p>

                    <p className="font-display text-4xl sm:text-5xl text-primary font-bold my-1.5 tracking-tight tabular-nums break-all">
                      {totalEarned}
                    </p>

                    <p className="text-sm font-medium text-ink/80">
                      {translate("whileMeditating")} ({sessionMinutes} min)
                    </p>

                    <div className="my-4 py-2 px-3 bg-paper rounded-lg border border-ink/20 w-full text-xs font-bold text-ink flex items-center justify-around gap-2">
                      <span>
                        ☕ {resultPower.coffees} {translate("coffees")}
                      </span>
                      <span className="w-[1px] h-3.5 bg-ink/20" />
                      <span>
                        🥐 {resultPower.coxinhas} {translate("snacks")}
                      </span>
                    </div>

                    <div className="w-full flex items-center justify-between text-[11px] font-typewriter text-secondary-light pt-2 border-t border-dashed border-ink/25">
                      <span>{new Date().toLocaleDateString()}</span>
                      <span className="font-bold text-ink">cocoladora.com</span>
                    </div>
                  </div>

                  <div className="w-full max-w-sm grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
                    <button
                      type="button"
                      onClick={downloadCertificate}
                      className="hydra-btn py-2.5 px-4 rounded-xl text-sm font-bold text-background flex items-center justify-center gap-2"
                    >
                      <FaDownload size={13} />
                      <span>{translate("downloadCertificate")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={shareCertificate}
                      className="chrome-btn py-2.5 px-4 rounded-xl text-sm font-bold text-ink flex items-center justify-center gap-2"
                    >
                      <FaShareAlt size={13} />
                      <span>{translate("shareCertificate")}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full flex flex-col items-center">
                  {/* Chrome Dispenser Slot Lip */}
                  <div className="w-full max-w-sm h-4 rounded-t-lg bg-gradient-to-b from-[#d8d6ce] to-[#a9a69d] border-2 border-[#353735] flex items-center justify-center">
                    <div className="w-24 h-1 rounded-full bg-[#353735]/40" />
                  </div>
                  <div className="tp-sheet w-[94%] max-w-[356px] p-6 sm:p-8 flex flex-col items-center justify-center text-center min-h-[220px] lg:min-h-[300px] mt-1">
                    <img
                      src="/caco.webp"
                      alt="Mascot"
                      className="w-16 h-16 mb-3 animate-float-subtle"
                    />
                    <p className="font-display text-lg sm:text-xl text-ink font-bold max-w-xs leading-snug">
                      {translate("calcEmptyCta")}
                    </p>
                    <p className="text-xs sm:text-sm text-secondary-light mt-1.5 max-w-xs">
                      {translate("calcEmptyHint")}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </WallPlaque>
    </div>
  );
}
