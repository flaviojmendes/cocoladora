import html2canvas from "html2canvas";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactGA from "react-ga4";

import {
  FaArrowRight,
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
    if (propLocations) {
      setLocations(propLocations);
    }
  }, [propLocations]);

  // Live Timer Mode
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
    if (salaryConfig.periodicity === "hourly") {
      return s;
    } else if (salaryConfig.periodicity === "monthly") {
      return s / (hours * 4.33);
    } else if (salaryConfig.periodicity === "yearly") {
      return s / (hours * 52);
    }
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
      const hours = minutes / 60;
      const val = hours * hourlyRate;
      return Math.max(0, val);
    },
    [getHourlyRate]
  );

  // Sync live HUD pill with parent App so user sees live earnings while playing Arcade games!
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
      BRL: { coffee: 7, coxinha: 9, streamingHour: 2.5, pizza: 45 },
      USD: { coffee: 4, coxinha: 5, streamingHour: 0.8, pizza: 18 },
      EUR: { coffee: 3.5, coxinha: 4.5, streamingHour: 0.7, pizza: 14 },
    }[cur as "BRL" | "USD" | "EUR"] || {
      coffee: 4,
      coxinha: 5,
      streamingHour: 0.8,
      pizza: 18,
    };

    const coffees = Math.floor(earned / prices.coffee);
    const coxinhas = Math.floor(earned / prices.coxinha);
    const streaming = (earned / prices.streamingHour).toFixed(1);

    return { coffees, coxinhas, streaming };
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

    if (endMinutes < startMinutes) {
      endMinutes += 24 * 60;
    }

    const duration = Math.max(1, endMinutes - startMinutes);
    const earnedVal = calculateEarnedAmount(duration);
    const formatted = formatMoney(earnedVal, currency);

    setSessionMinutes(duration);
    setEarnedNumeric(earnedVal);
    setTotalEarned(formatted);
    setShowResult(true);

    if (duration >= 30) {
      AchievementService.unlock("deep_meditation");
    }
    AchievementService.unlock("first_calc");

    saveSessionRecord(formatted, hourStarted, hourEnded);
  };

  const handleStartTimer = () => {
    AudioService.playPop();
    const now = new Date();
    setTimerStartTimestamp(now);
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
    if (stopLiveTimerRef) {
      stopLiveTimerRef.current = handleStopTimer;
    }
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
      backgroundColor: "#fcf9ea",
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
          backgroundColor: "#fcf9ea",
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

  // Keep component mounted when hidden so Live Stopwatch never resets!
  const isVisible = selectedComponent === ComponentType.Calculator;

  const liveEarnedNow = calculateEarnedAmount(timerSeconds / 60);
  const livePower = getPurchasingPower(liveEarnedNow, currency);
  const resultPower = getPurchasingPower(earnedNumeric, currency);
  const rank = getThroneRank(sessionMinutes);

  return (
    <div className={isVisible ? "w-full animate-fade-in" : "hidden"}>
      <div className="bezel-outer">
        <div className="bezel-inner text-secondary p-4 sm:p-7 lg:p-9">
          {/* Compact Top Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-primary/15 mb-5 sm:mb-6 gap-3">
            <div className="min-w-0">
              <span className="inline-block text-[10px] font-typewriter uppercase tracking-[0.2em] text-primary font-bold">
                STUDIO 01 • REMUNERAÇÃO NO TRONO
              </span>
              <h2 className="font-display text-2xl sm:text-3xl text-secondary font-bold leading-tight tracking-tight mt-0.5">
                {translate("calculatePoop")} 💩
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setShowHistory(!showHistory);
              }}
              className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-primary-dark hover:text-background bg-background-dark hover:bg-primary px-4 py-2 rounded-full border border-primary/20 transition-all duration-300 ease-agency active:scale-[0.98] self-start sm:self-auto"
            >
              <FaHistory size={12} />
              <span>
                {showHistory
                  ? translate("closePaycheck")
                  : translate("myPaycheck")}
              </span>
              <span className="bg-primary text-background text-[11px] px-2 py-0.5 rounded-full font-typewriter font-bold tabular-nums">
                {myLocations.length}
              </span>
            </button>
          </div>

          {showHistory ? (
            <div className="flex flex-col gap-5 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-secondary">
                    {translate("paycheck")}
                  </h3>
                  <p className="text-sm text-secondary-light">
                    {translate("paycheckNote")}
                  </p>
                </div>
                {myLocations.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="inline-flex items-center justify-center gap-2 text-xs font-semibold text-red-700 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3.5 py-2 rounded-full border border-red-200 transition-colors self-start sm:self-auto"
                  >
                    <FaTrash size={11} />
                    <span>{translate("clearHistory")}</span>
                  </button>
                )}
              </div>

              {myLocations.length === 0 ? (
                <div className="text-center py-14 px-4 bg-background-dark/60 rounded-2xl border border-dashed border-primary/25">
                  <FaPoop className="text-primary/35 text-4xl mx-auto mb-3" />
                  <p className="text-base text-secondary-light max-w-md mx-auto">
                    {translate("noHistoryYet")}
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-3 sm:hidden">
                    {myLocations.map((loc) => (
                      <div
                        key={String(loc.id)}
                        className="bg-white rounded-2xl p-4 border border-primary/15 shadow-sm flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <span className="font-typewriter text-lg font-bold text-primary block tabular-nums">
                            {loc.totalearned}
                          </span>
                          <span className="text-xs font-medium text-secondary block truncate mt-0.5">
                            {loc.city || "Meu Trono"}
                          </span>
                          <span className="font-typewriter text-[11px] text-secondary-light block mt-1 tabular-nums">
                            {loc.day || "-"} •{" "}
                            {loc.timestarted && loc.timeended
                              ? `${loc.timestarted} – ${loc.timeended}`
                              : "-"}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteLocation(loc)}
                          aria-label="Delete entry"
                          className="w-10 h-10 rounded-full bg-background-dark/70 text-secondary-light hover:text-red-600 hover:bg-red-50 flex items-center justify-center shrink-0 transition-colors"
                        >
                          <FaTrash size={13} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="hidden sm:block overflow-x-auto bg-white rounded-2xl border border-primary/15 shadow-sm">
                    <table className="w-full text-left border-collapse font-typewriter">
                      <thead>
                        <tr className="border-b border-primary/15 text-primary-dark text-xs uppercase tracking-wider bg-background-dark/40">
                          <th className="py-3.5 px-4">Data</th>
                          <th className="py-3.5 px-4">Horário</th>
                          <th className="py-3.5 px-4">Local</th>
                          <th className="py-3.5 px-4 text-right">Faturamento</th>
                          <th className="py-3.5 px-4 text-center">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-primary/10 text-secondary text-sm">
                        {myLocations.map((loc) => (
                          <tr
                            key={String(loc.id)}
                            className="hover:bg-background-dark/30 transition-colors"
                          >
                            <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                              {loc.day || "-"}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                              {loc.timestarted && loc.timeended
                                ? `${loc.timestarted} – ${loc.timeended}`
                                : "-"}
                            </td>
                            <td className="py-3 px-4 font-secondary">
                              <span className="truncate block max-w-xs">
                                {loc.city || "Meu Trono"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-primary whitespace-nowrap tabular-nums">
                              {loc.totalearned}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteLocation(loc)}
                                aria-label="Delete entry"
                                className="p-2 text-secondary-light/60 hover:text-red-600 rounded-full hover:bg-red-50 transition-colors"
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
              {/* Left Input Column */}
              <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5 min-w-0">
                {/* Mode Toggle */}
                <div className="grid grid-cols-2 bg-background-dark p-1 rounded-2xl border border-primary/15 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      AudioService.playPop();
                      setIsLiveMode(false);
                    }}
                    className={`min-h-[42px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ease-agency ${
                      !isLiveMode
                        ? "bg-primary text-background shadow-md"
                        : "text-secondary-light hover:text-secondary"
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
                    className={`min-h-[42px] py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 ease-agency flex items-center justify-center gap-2 ${
                      isLiveMode
                        ? "bg-primary text-background shadow-md"
                        : "text-secondary-light hover:text-secondary"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                    <span className="truncate">{translate("liveTimer")}</span>
                  </button>
                </div>

                {/* Salary Card */}
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-primary/15 shadow-sm flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="salaryInput"
                      className="text-sm sm:text-base font-bold text-secondary"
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
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background-dark/80 hover:bg-primary hover:text-background text-primary-dark text-xs font-semibold transition-colors shrink-0"
                      title={translate("salaryConfig")}
                    >
                      <FaCog size={12} />
                      <span>Config</span>
                    </button>
                  </div>

                  <div className="flex items-center rounded-xl border-2 border-primary/25 focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/10 overflow-hidden transition-all bg-[#fffdf8]">
                    <select
                      value={currency}
                      onChange={(e) => {
                        setCurrency(e.target.value);
                        AudioService.playPop();
                      }}
                      aria-label="Currency"
                      className="bg-background-dark/75 font-typewriter text-sm sm:text-base font-bold text-primary-dark py-3 px-3 border-r border-primary/20 focus:outline-none cursor-pointer shrink-0"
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
                      className="min-w-0 w-full py-3 px-4 text-lg sm:text-xl font-typewriter font-semibold text-secondary bg-transparent focus:outline-none tabular-nums"
                    />
                  </div>

                  {isSalaryConfigOpen && (
                    <div className="mt-1 pt-3.5 border-t border-primary/15 flex flex-col gap-3 animate-fade-in">
                      <span className="text-xs font-typewriter uppercase tracking-wider text-primary font-bold">
                        {translate("salaryConfig")}
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-secondary-light mb-1.5">
                            {translate("mySalary")}
                          </label>
                          <div className="grid grid-cols-3 rounded-xl overflow-hidden border border-primary/20 bg-background-dark/40 p-0.5 gap-0.5">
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
                                  className={`py-2 px-1 text-xs font-semibold rounded-lg transition-colors ${
                                    salaryConfig.periodicity === period
                                      ? "bg-primary text-background shadow-sm"
                                      : "text-secondary hover:bg-white"
                                  }`}
                                >
                                  {translate(period)}
                                </button>
                              )
                            )}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-secondary-light mb-1.5">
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
                                hoursPerWeek:
                                  parseInt(e.target.value, 10) || 40,
                              })
                            }
                            className="w-full py-2 px-3 rounded-xl border border-primary/25 text-sm font-typewriter font-semibold text-center text-secondary focus:outline-none focus:border-primary tabular-nums"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Manual Mode vs Live Stopwatch */}
                {!isLiveMode ? (
                  <div className="bg-white rounded-2xl p-4 sm:p-5 border border-primary/15 shadow-sm flex flex-col gap-4">
                    {/* 1-Tap Quick Duration Pills */}
                    <div>
                      <span className="block text-xs font-semibold text-secondary-light mb-2">
                        {translate("quickDurationLabel")}
                      </span>
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                        {[5, 10, 15, 20, 30, 45].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => applyDurationPreset(mins)}
                            className={`py-2 rounded-xl font-typewriter text-xs font-bold border transition-all duration-200 active:scale-95 ${
                              activePreset === mins
                                ? "bg-primary text-background border-primary shadow-sm"
                                : "bg-background-dark/60 text-primary-dark border-primary/15 hover:border-primary/40"
                            }`}
                          >
                            {mins}m
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-secondary mb-1.5">
                          {translate("whatTimeStartedPoop")}
                        </label>
                        <input
                          type="time"
                          value={hourStarted}
                          onChange={(e) => {
                            setHourStarted(e.target.value);
                            setActivePreset(null);
                          }}
                          className="w-full py-2.5 px-2 sm:px-3 rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-4 focus:ring-primary/10 font-typewriter text-sm sm:text-lg font-semibold text-center text-secondary bg-[#fffdf8] focus:outline-none transition-all tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-secondary mb-1.5">
                          {translate("whatTimeEndedPoop")}
                        </label>
                        <input
                          type="time"
                          value={hourEnded}
                          onChange={(e) => {
                            setHourEnded(e.target.value);
                            setActivePreset(null);
                          }}
                          className="w-full py-2.5 px-2 sm:px-3 rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-4 focus:ring-primary/10 font-typewriter text-sm sm:text-lg font-semibold text-center text-secondary bg-[#fffdf8] focus:outline-none transition-all tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="relative">
                      {/* Celebration Confetti Burst */}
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
                        className="group w-full pl-6 pr-2.5 py-2.5 rounded-full font-bold text-base sm:text-lg bg-primary hover:bg-primary-dark text-background shadow-[0_12px_28px_-8px_rgba(140,84,41,0.5)] transition-all duration-300 ease-agency active:scale-[0.98] flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2.5">
                          <FaMoneyBillWave className="text-gold-soft" />
                          <span>{translate("calculate")}</span>
                        </span>
                        <span className="w-10 h-10 rounded-full bg-background/15 flex items-center justify-center transition-transform duration-300 ease-agency group-hover:translate-x-0.5">
                          <FaArrowRight size={13} />
                        </span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Machined Live Stopwatch Panel */
                  <div className="bg-espresso-soft text-background rounded-2xl p-5 sm:p-7 border border-primary/30 shadow-inner flex flex-col items-center gap-4 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-background/[0.08] text-[10px] font-typewriter uppercase tracking-[0.2em] text-gold-soft">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          timerRunning
                            ? "bg-emerald-400 animate-pulse"
                            : "bg-background/30"
                        }`}
                      />
                      <span>
                        {timerRunning
                          ? translate("sessionInProgress")
                          : translate("liveTimer")}
                      </span>
                    </div>

                    <div className="font-typewriter text-5xl sm:text-6xl font-bold tracking-wider text-background tabular-nums">
                      {String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:
                      {String(timerSeconds % 60).padStart(2, "0")}
                    </div>

                    {timerRunning && (
                      <div className="w-full flex flex-col items-center gap-2.5 animate-fade-in">
                        <div className="bg-background/[0.08] px-4 py-2.5 rounded-xl border border-gold/25 text-background/90 text-sm w-full max-w-sm">
                          {translate("earnedSoFar")}{" "}
                          <span className="font-bold text-gold-soft font-typewriter text-lg tabular-nums ml-1">
                            {formatMoney(liveEarnedNow, currency)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-background/70">
                          <span className="inline-flex items-center gap-1.5">
                            <FaCoffee className="text-gold-soft" />{" "}
                            {livePower.coffees} {translate("coffees")}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <FaPizzaSlice className="text-gold-soft" />{" "}
                            {livePower.coxinhas} {translate("snacks")}
                          </span>
                        </div>

                        {/* Bridge straight into Arcade while timer ticks! */}
                        <a
                          href="#arcade"
                          onClick={() => AudioService.playPop()}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gold/15 hover:bg-gold/25 border border-gold/35 text-gold-soft text-xs font-bold transition-colors"
                        >
                          <FaGamepad size={13} />
                          <span>{translate("liveHudPlayGames")} ↓</span>
                        </a>
                      </div>
                    )}

                    {numbnessAlertShown && (
                      <div className="w-full bg-red-950/70 border border-red-400/40 rounded-xl p-3.5 flex items-start gap-3 text-left">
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
                        className="w-full py-3.5 px-6 rounded-full text-base sm:text-lg font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg transition-all duration-300 ease-agency active:scale-[0.98] flex items-center justify-center gap-2.5"
                      >
                        <FaPlay size={14} />
                        <span>{translate("startTimer")}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStopTimer}
                        className="w-full py-3.5 px-6 rounded-full text-base sm:text-lg font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg transition-all duration-300 ease-agency active:scale-[0.98] flex items-center justify-center gap-2.5"
                      >
                        <FaStop size={14} />
                        <span>{translate("stopTimer")}</span>
                      </button>
                    )}

                    {/* Stealth Soundboard */}
                    <div className="w-full pt-3 border-t border-background/10">
                      <button
                        type="button"
                        onClick={() => {
                          AudioService.playPop();
                          setShowStealthBoard(!showStealthBoard);
                        }}
                        className="text-xs font-semibold text-background/70 hover:text-gold-soft inline-flex items-center justify-center gap-1.5 transition-colors"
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
                            className="px-3 py-2.5 rounded-xl bg-background/10 hover:bg-background/15 border border-background/10 text-xs font-semibold text-background flex items-center justify-center gap-1.5 transition-transform active:scale-95"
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
                            className="px-3 py-2.5 rounded-xl bg-background/10 hover:bg-background/15 border border-background/10 text-xs font-semibold text-background flex items-center justify-center gap-1.5 transition-transform active:scale-95"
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
                            className="px-3 py-2.5 rounded-xl bg-background/10 hover:bg-background/15 border border-background/10 text-xs font-semibold text-background flex items-center justify-center gap-1.5 transition-transform active:scale-95"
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
                            className="px-3 py-2.5 rounded-xl bg-background/10 hover:bg-background/15 border border-background/10 text-xs font-semibold text-background flex items-center justify-center gap-1.5 transition-transform active:scale-95"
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

              {/* Right Column: Official Embossed Certificate */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center min-w-0">
                {showResult ? (
                  <div className="w-full flex flex-col items-center animate-fade-in">
                    <div
                      ref={resultRef}
                      className="w-full max-w-sm bg-background border-2 border-primary/80 rounded-[1.5rem] p-2 shadow-xl"
                    >
                      <div className="rounded-[calc(1.5rem-0.5rem)] border border-dashed border-primary/40 p-5 sm:p-6 flex flex-col items-center text-center bg-gradient-to-b from-[#fffef8] to-[#f6efe0]">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[11px] font-bold text-primary-dark mb-3">
                          <span>{rank.badge}</span>
                          <span>{rank.title}</span>
                        </div>

                        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-2.5">
                          <img
                            src="/caco.webp"
                            alt="Mascot"
                            className="w-12 h-12 object-contain"
                          />
                        </div>

                        <span className="text-[10px] font-typewriter uppercase tracking-[0.18em] text-primary font-bold">
                          {translate("officialCertificate")}
                        </span>

                        <div className="h-[1px] w-24 bg-primary/25 my-2.5" />

                        <p className="text-sm font-medium text-secondary-light">
                          {translate("iveEarned")}
                        </p>

                        <p className="font-display text-4xl sm:text-5xl text-primary font-bold my-2 tracking-tight tabular-nums break-all">
                          {totalEarned}
                        </p>

                        <p className="text-sm font-medium text-secondary-light">
                          {translate("whileMeditating")} ({sessionMinutes} min)
                        </p>

                        <div className="my-4 py-2.5 px-3 bg-background-dark/80 rounded-xl border border-primary/15 w-full text-xs font-semibold text-primary-dark flex items-center justify-around gap-2">
                          <span>
                            ☕ {resultPower.coffees} {translate("coffees")}
                          </span>
                          <span className="w-[1px] h-3.5 bg-primary/20" />
                          <span>
                            🥐 {resultPower.coxinhas} {translate("snacks")}
                          </span>
                        </div>

                        <div className="mt-1 pt-3 border-t border-primary/15 w-full flex items-center justify-between text-[11px] font-typewriter text-secondary-light">
                          <span>{new Date().toLocaleDateString()}</span>
                          <span className="font-bold text-primary">
                            cocoladora.com
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="w-full max-w-sm grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
                      <button
                        type="button"
                        onClick={downloadCertificate}
                        className="min-h-[44px] py-2.5 px-4 rounded-full text-sm font-bold bg-primary hover:bg-primary-dark text-background shadow-md transition-all duration-300 ease-agency active:scale-[0.98] flex items-center justify-center gap-2"
                      >
                        <FaDownload size={13} />
                        <span>{translate("downloadCertificate")}</span>
                      </button>

                      <button
                        type="button"
                        onClick={shareCertificate}
                        className="min-h-[44px] py-2.5 px-4 rounded-full text-sm font-bold bg-secondary hover:bg-espresso-card text-background shadow-md transition-all duration-300 ease-agency active:scale-[0.98] flex items-center justify-center gap-2"
                      >
                        <FaShareAlt size={13} />
                        <span>{translate("shareCertificate")}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="w-full flex flex-col items-center justify-center p-6 sm:p-8 bg-background-dark/55 rounded-2xl border border-dashed border-primary/25 text-center min-h-[240px] lg:min-h-[360px]">
                    <img
                      src="/caco.webp"
                      alt="Mascot"
                      className="w-20 h-20 mb-3 opacity-85 animate-float-subtle"
                    />
                    <p className="font-display text-lg sm:text-xl text-secondary font-bold max-w-xs leading-snug">
                      {translate("calcEmptyCta")}
                    </p>
                    <p className="text-xs sm:text-sm text-secondary-light mt-2 max-w-xs leading-relaxed">
                      {translate("calcEmptyHint")}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
