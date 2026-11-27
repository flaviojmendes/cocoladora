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
import { PaperTearEdge, WallPlaque } from "../RestroomHardware";
import { CoinFountain, CoinFountainHandle } from "../CoinFountain";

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
  const fountainRef = useRef<CoinFountainHandle>(null);

  const triggerCelebrationBurst = () => {
    fountainRef.current?.launch();
    const emojis = ["💩", "💸", "🪙", "✨", "💰", "🧻"];
    const pieces: BurstPiece[] = Array.from({ length: 12 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.35;
      const dist = 60 + Math.random() * 68;
      return {
        id: Date.now() + i,
        emoji: emojis[i % emojis.length],
        tx: `${Math.cos(angle) * dist}px`,
        ty: `${Math.sin(angle) * dist - 18}px`,
        rot: `${Math.round((Math.random() - 0.5) * 160)}deg`,
      };
    });
    setBurstPieces(pieces);
    window.setTimeout(() => setBurstPieces([]), 950);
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
      backgroundColor: "#FFFFFF",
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
          backgroundColor: "#FFFFFF",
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
      <CoinFountain ref={fountainRef} />
      <WallPlaque className="text-ink p-6 sm:p-8">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 mb-6 border-b border-grout">
          {!showHistory ? (
            <div className="grid grid-cols-2 sm:inline-flex bg-wall p-1 rounded-xl border border-grout gap-1">
              <button
                type="button"
                onClick={() => {
                  AudioService.playPop();
                  setIsLiveMode(false);
                }}
                className={`h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  !isLiveMode
                    ? "bg-primary text-white shadow-sm"
                    : "text-secondary-light hover:text-ink"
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
                className={`h-9 px-4 rounded-lg text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                  isLiveMode
                    ? "bg-primary text-white shadow-sm"
                    : "text-secondary-light hover:text-ink"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isLiveMode ? "bg-red-300" : "bg-occupied"
                  }`}
                />
                <span>{translate("liveTimer")}</span>
              </button>
            </div>
          ) : (
            <h2 className="font-display text-2xl font-semibold text-ink tracking-tight">
              {translate("paycheck")}
            </h2>
          )}

          <button
            type="button"
            onClick={() => {
              AudioService.playPop();
              setShowHistory(!showHistory);
            }}
            className="tile-btn h-10 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-ink px-4 rounded-xl self-start sm:self-auto"
          >
            <FaHistory size={12} className="text-secondary-light" />
            <span>
              {showHistory
                ? translate("closePaycheck")
                : translate("myPaycheck")}
            </span>
            <span className="bg-primary text-white text-[11px] px-1.5 py-0.5 rounded-md font-typewriter font-semibold tabular-nums">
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
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-occupied hover:underline shrink-0"
                >
                  <FaTrash size={11} />
                  <span>{translate("clearHistory")}</span>
                </button>
              )}
            </div>

            {myLocations.length === 0 ? (
              <div className="text-center py-12 px-4 bg-wall rounded-xl border border-dashed border-grout">
                <FaPoop className="text-secondary-light/30 text-3xl mx-auto mb-2.5" />
                <p className="text-sm text-secondary-light max-w-md mx-auto">
                  {translate("noHistoryYet")}
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2.5 sm:hidden">
                  {myLocations.map((loc) => (
                    <div
                      key={String(loc.id)}
                      className="bg-wall rounded-xl p-4 border border-grout flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="font-typewriter text-lg font-bold text-primary block tabular-nums">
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
                        className="w-9 h-9 rounded-lg border border-grout bg-white text-secondary-light hover:text-occupied flex items-center justify-center shrink-0"
                      >
                        <FaTrash size={12} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="hidden sm:block overflow-x-auto bg-white rounded-xl border border-grout">
                  <table className="w-full text-left border-collapse font-typewriter">
                    <thead>
                      <tr className="border-b border-grout text-secondary-light text-[11px] uppercase bg-wall">
                        <th className="py-3 px-4 font-semibold">Data</th>
                        <th className="py-3 px-4 font-semibold">Horário</th>
                        <th className="py-3 px-4 font-semibold">Local</th>
                        <th className="py-3 px-4 font-semibold text-right">
                          Faturamento
                        </th>
                        <th className="py-3 px-4 font-semibold text-center">
                          Ações
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-grout text-ink text-sm">
                      {myLocations.map((loc) => (
                        <tr key={String(loc.id)} className="hover:bg-wall/60">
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
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Precision Inputs */}
            <div className="lg:col-span-7 flex flex-col gap-5 min-w-0">
              {/* Salary Field */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="salaryInput"
                    className="text-sm font-semibold text-ink"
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
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline shrink-0"
                  >
                    <FaCog size={11} />
                    <span>Jornada ({salaryConfig.hoursPerWeek}h/sem)</span>
                  </button>
                </div>

                <div className="flex items-center h-12 rounded-xl border border-[#CFC8B9] overflow-hidden bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all">
                  <select
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value);
                      AudioService.playPop();
                    }}
                    aria-label="Currency"
                    className="h-full bg-wall font-typewriter text-sm font-semibold text-ink px-3 border-r border-grout focus:outline-none cursor-pointer shrink-0"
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
                    className="min-w-0 w-full h-full px-4 text-lg font-typewriter font-semibold text-ink bg-transparent focus:outline-none tabular-nums"
                  />
                </div>

                {isSalaryConfigOpen && (
                  <div className="mt-1 p-4 rounded-xl bg-wall border border-grout grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
                    <div>
                      <label className="block text-xs font-semibold text-secondary-light mb-1.5">
                        {translate("mySalary")}
                      </label>
                      <div className="grid grid-cols-3 rounded-lg p-0.5 bg-background-dark border border-grout">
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
                              className={`h-8 text-xs font-semibold rounded-md transition-colors ${
                                salaryConfig.periodicity === period
                                  ? "bg-white text-ink shadow-sm"
                                  : "text-secondary-light hover:text-ink"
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
                            hoursPerWeek: parseInt(e.target.value, 10) || 40,
                          })
                        }
                        className="w-full h-9 px-3 rounded-lg border border-grout bg-white text-sm font-typewriter font-semibold text-center text-ink focus:outline-none focus:border-primary tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Manual Mode vs Live Stopwatch */}
              {!isLiveMode ? (
                <div className="flex flex-col gap-5">
                  {/* 1-Tap Duration Keys */}
                  <div>
                    <span className="block text-xs font-semibold text-secondary-light mb-2">
                      {translate("quickDurationLabel")}
                    </span>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {[5, 10, 15, 20, 30, 45].map((mins) => (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => applyDurationPreset(mins)}
                          className={`h-10 rounded-lg font-typewriter text-xs font-semibold transition-all ${
                            activePreset === mins
                              ? "bg-primary text-white border border-primary-dark shadow-sm"
                              : "tile-btn text-ink"
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs sm:text-sm font-semibold text-ink mb-1.5">
                        {translate("whatTimeStartedPoop")}
                      </label>
                      <input
                        type="time"
                        value={hourStarted}
                        onChange={(e) => {
                          setHourStarted(e.target.value);
                          setActivePreset(null);
                        }}
                        className="w-full h-12 px-2 sm:px-3 rounded-xl border border-[#CFC8B9] bg-white font-typewriter text-sm sm:text-base font-semibold text-center text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-xs sm:text-sm font-semibold text-ink mb-1.5">
                        {translate("whatTimeEndedPoop")}
                      </label>
                      <input
                        type="time"
                        value={hourEnded}
                        onChange={(e) => {
                          setHourEnded(e.target.value);
                          setActivePreset(null);
                        }}
                        className="w-full h-12 px-2 sm:px-3 rounded-xl border border-[#CFC8B9] bg-white font-typewriter text-sm sm:text-base font-semibold text-center text-ink focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all tabular-nums"
                      />
                    </div>
                  </div>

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
                      className="enamel-btn w-full h-12 px-6 rounded-xl text-sm sm:text-base font-semibold flex items-center justify-center gap-2.5"
                    >
                      <FaMoneyBillWave className="text-brass-light" />
                      <span>{translate("calculate")}</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Matte-Charcoal Precision Wall Timer */
                <div className="bg-ink text-white rounded-2xl p-6 border border-white/10 flex flex-col items-center gap-4 text-center">
                  <div className="font-typewriter text-5xl sm:text-6xl font-semibold tracking-wider text-white tabular-nums">
                    {String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:
                    {String(timerSeconds % 60).padStart(2, "0")}
                  </div>

                  {timerRunning && (
                    <div className="w-full flex flex-col items-center gap-2.5 animate-fade-in">
                      <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/10 text-white/90 text-sm w-full max-w-sm">
                        {translate("earnedSoFar")}{" "}
                        <span className="font-semibold text-brass-light font-typewriter text-lg tabular-nums ml-1">
                          {formatMoney(liveEarnedNow, currency)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-white/70">
                        <span className="inline-flex items-center gap-1.5">
                          <FaCoffee className="text-brass-light" />{" "}
                          {livePower.coffees} {translate("coffees")}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <FaPizzaSlice className="text-brass-light" />{" "}
                          {livePower.coxinhas} {translate("snacks")}
                        </span>
                      </div>

                      <a
                        href="#arcade"
                        onClick={() => AudioService.playPop()}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/15 hover:bg-white/20 text-brass-light text-xs font-semibold transition-colors"
                      >
                        <FaGamepad size={13} />
                        <span>{translate("liveHudPlayGames")} ↓</span>
                      </a>
                    </div>
                  )}

                  {numbnessAlertShown && (
                    <div className="w-full bg-red-950/80 border border-red-400/40 rounded-xl p-3.5 flex items-start gap-3 text-left">
                      <FaExclamationTriangle className="text-red-400 text-lg shrink-0 mt-0.5" />
                      <div>
                        <span className="text-red-100 font-semibold text-sm block">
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
                      className="w-full h-12 px-6 rounded-xl text-sm sm:text-base font-semibold bg-primary hover:bg-primary-light text-white transition-colors flex items-center justify-center gap-2.5"
                    >
                      <FaPlay size={13} />
                      <span>{translate("startTimer")}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStopTimer}
                      className="w-full h-12 px-6 rounded-xl text-sm sm:text-base font-semibold bg-occupied hover:bg-red-700 text-white transition-colors flex items-center justify-center gap-2.5"
                    >
                      <FaStop size={13} />
                      <span>{translate("stopTimer")}</span>
                    </button>
                  )}

                  <div className="w-full pt-3 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        AudioService.playPop();
                        setShowStealthBoard(!showStealthBoard);
                      }}
                      className="text-xs font-medium text-white/65 hover:text-brass-light inline-flex items-center justify-center gap-1.5 transition-colors"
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
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-1.5"
                        >
                          <FaKeyboard className="shrink-0 text-brass-light" />
                          <span className="truncate">
                            {translate("stealthTyping")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            AudioService.playStealthSound("faucet")
                          }
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-1.5"
                        >
                          <FaWater className="shrink-0 text-brass-light" />
                          <span className="truncate">
                            {translate("stealthWater")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            AudioService.playStealthSound("cough")
                          }
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-1.5"
                        >
                          <FaVolumeUp className="shrink-0 text-brass-light" />
                          <span className="truncate">
                            {translate("stealthCough")}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            AudioService.playStealthSound("papers")
                          }
                          className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center justify-center gap-1.5"
                        >
                          <FaFileAlt className="shrink-0 text-brass-light" />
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

            {/* Right Column: Minimalist Wall Dispenser + Vector-Serrated Paper Slip */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center min-w-0">
              {/* Recessed Architectural Dispenser Slot */}
              <div className="w-full max-w-[348px] bg-wall border border-grout rounded-t-2xl px-4 pt-3 pb-2 flex flex-col items-center">
                <div className="w-full h-2 rounded-full bg-ink shadow-inner" />
              </div>

              {showResult ? (
                <div className="w-full max-w-[348px] flex flex-col items-center animate-fade-in -mt-1">
                  <div
                    ref={resultRef}
                    className="w-[92%] bg-white border-x border-grout shadow-[0_12px_28px_-12px_rgba(24,22,20,0.16)]"
                  >
                    <div className="px-5 pt-5 pb-4 flex flex-col items-center text-center">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-wall border border-grout text-[11px] font-semibold text-primary mb-3">
                        <span>{rank.badge}</span>
                        <span>{rank.title}</span>
                      </span>

                      <img
                        src="/caco.webp"
                        alt="Mascot"
                        className="w-12 h-12 object-contain mb-2"
                      />

                      <span className="text-[10px] font-typewriter uppercase tracking-[0.14em] text-secondary-light font-semibold">
                        {translate("officialCertificate")}
                      </span>

                      <div className="w-full border-t border-dashed border-grout my-3" />

                      <p className="text-xs font-medium text-secondary-light">
                        {translate("iveEarned")}
                      </p>

                      <p className="font-display text-4xl sm:text-[2.75rem] text-terracotta font-semibold my-1.5 tracking-tight tabular-nums break-all leading-none">
                        {totalEarned}
                      </p>

                      <p className="text-xs sm:text-sm text-secondary-light mt-1">
                        {translate("whileMeditating")} ({sessionMinutes} min)
                      </p>

                      <div className="my-4 py-2 px-3 bg-wall rounded-lg border border-grout w-full text-xs font-semibold text-ink flex items-center justify-around gap-2">
                        <span>
                          ☕ {resultPower.coffees} {translate("coffees")}
                        </span>
                        <span className="w-[1px] h-3.5 bg-grout" />
                        <span>
                          🥐 {resultPower.coxinhas} {translate("snacks")}
                        </span>
                      </div>

                      <div className="w-full flex items-center justify-between text-[11px] font-typewriter text-secondary-light pt-2 border-t border-dashed border-grout">
                        <span>{new Date().toLocaleDateString()}</span>
                        <span className="font-semibold text-ink">
                          cocoladora.com
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="w-[92%]">
                    <PaperTearEdge />
                  </div>

                  <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-5">
                    <button
                      type="button"
                      onClick={downloadCertificate}
                      className="enamel-btn h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <FaDownload size={12} />
                      <span>{translate("downloadCertificate")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={shareCertificate}
                      className="tile-btn h-11 px-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <FaShareAlt size={12} />
                      <span>{translate("shareCertificate")}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-[348px] flex flex-col items-center -mt-1">
                  <div className="w-[92%] bg-white border-x border-grout shadow-[0_12px_28px_-12px_rgba(24,22,20,0.12)] px-6 py-8 flex flex-col items-center justify-center text-center min-h-[240px]">
                    <img
                      src="/caco.webp"
                      alt="Mascot"
                      className="w-16 h-16 mb-3 animate-float-subtle"
                    />
                    <p className="font-display text-lg text-ink font-semibold max-w-[230px] leading-snug">
                      {translate("calcEmptyCta")}
                    </p>
                    <p className="text-xs text-secondary-light mt-1.5 max-w-[230px] leading-relaxed">
                      {translate("calcEmptyHint")}
                    </p>
                  </div>
                  <div className="w-[92%]">
                    <PaperTearEdge />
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
