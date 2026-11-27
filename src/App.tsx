import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import ReactGA from "react-ga4";
import { GoogleMapComponent } from "./components/GoogleMapsComponent";
import { Location } from "./entities/Location";
import { Place } from "./entities/Place";
import { ComponentType } from "./entities/ComponentType";
import { Cocometer } from "./components/Cocometer";
import { Menu } from "./components/Menu";
import {
  FaArrowRight,
  FaDonate,
  FaInstagram,
  FaPaypal,
  FaRocket,
  FaStop,
  FaVolumeMute,
  FaVolumeUp,
} from "react-icons/fa";
import { translate } from "./languages/translator";
import { ApiService } from "./services/api";
import { AnnualProjections } from "./components/AnnualProjections";
import { ThroneEntertainment } from "./components/ThroneEntertainment";
import { TrophyCase } from "./components/TrophyCase";
import { AudioService } from "./utils/audio";
import { Reveal, ScrollProgressBar } from "./components/MotionPrimitives";
import { LiveTimerHudState } from "./components/Calculator";
import { StallLockIndicator, WallPlaque } from "./components/RestroomHardware";
import { ThreeBadge } from "./components/ThreeBadge";

function App() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [places, setPlaces] = useState<{ [key: string]: Place }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(() =>
    AudioService.getSoundEnabled()
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [manualLock, setManualLock] = useState(false);
  const [selectedComponent, setSelectedComponent] =
    useState<ComponentType | null>(ComponentType.Calculator);
  const [liveHud, setLiveHud] = useState<LiveTimerHudState | null>(null);
  const stopLiveTimerRef = useRef<(() => void) | null>(null);

  const [currentLang, setCurrentLang] = useState<string>(() => {
    try {
      const saved = localStorage.getItem("userLanguage");
      if (saved) return saved.replace(/"/g, "");
      const nav = navigator.language.toLowerCase();
      return nav.includes("pt") ? "pt" : "en";
    } catch {
      return "pt";
    }
  });

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const data = await ApiService.getBootstrap();
        if (isMounted) {
          setLocations(data.locations);
          setPlaces(data.places);
          setIsLoading(false);
        }
      } catch (err) {
        console.error("Error loading initial data:", err);
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const gaId = import.meta.env.VITE_GOOGLE_ANALYTICS_ID;
    if (gaId) {
      try {
        ReactGA.initialize(gaId);
        ReactGA.event({
          category: "Access",
          action: "Accessed page",
          label: window.location.pathname + window.location.search,
        });
      } catch (err) {
        console.warn("GA initialization error:", err);
      }
    }
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileNavOpen]);

  const changeLanguage = (lang: string) => {
    AudioService.playPop();
    setCurrentLang(lang);
    localStorage.setItem("userLanguage", JSON.stringify(lang));
    setLocations((prev) => [...prev]);
  };

  const toggleMasterSound = () => {
    const next = AudioService.toggleSound();
    setSoundEnabled(next);
  };

  const openZeroToMVP = () => {
    AudioService.playPop();
    try {
      ReactGA.event({
        category: "ZeroToMVP",
        action: "Clicked on Zero to MVP",
        label: window.location.pathname,
      });
    } catch {}
    window.open("https://flaviojmendes.gumroad.com/l/dozeroaomvp", "_blank");
  };

  const navItems = [
    { href: "#workspace", label: translate("navCalculator") },
    { href: "#arcade", label: translate("navArcade") },
    { href: "#projections", label: translate("navProjections") },
    { href: "#map", label: translate("navMap") },
    { href: "#cocometer", label: translate("navCocometer") },
  ];

  const placesCount = Object.keys(places || {}).length;
  const isOccupied = Boolean(liveHud?.running || manualLock);

  return (
    <div className="relative subway-tile-wall min-h-[100dvh] w-full flex flex-col text-ink font-body overflow-x-clip">
      <ScrollProgressBar />

      {/* Clean Architectural Porcelain Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-wall/90 backdrop-blur-md border-b border-grout">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <a
            href="#top"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <img
              src="/caco.webp"
              alt="Cocoladora"
              className="w-7 h-7 object-contain transition-transform duration-300 ease-agency group-hover:-rotate-6"
            />
            <span className="font-brand text-[1.65rem] tracking-wide text-ink leading-none">
              Cocoladora
            </span>
          </a>

          {/* Center Navigation Links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => AudioService.playPop()}
                className="text-sm font-medium text-secondary-light hover:text-ink transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Controls: Mechanical Stall Latch + Clean Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <StallLockIndicator
                occupied={isOccupied}
                onToggle={() => setManualLock((prev) => !prev)}
              />
            </div>

            <div className="inline-flex items-center h-9 p-0.5 rounded-lg bg-background-dark border border-grout text-[11px] font-typewriter font-semibold">
              <button
                type="button"
                onClick={() => changeLanguage("pt")}
                className={`h-full px-2 rounded-md transition-colors ${
                  currentLang.includes("pt")
                    ? "bg-white text-ink shadow-sm"
                    : "text-secondary-light hover:text-ink"
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => changeLanguage("en")}
                className={`h-full px-2 rounded-md transition-colors ${
                  currentLang.includes("en")
                    ? "bg-white text-ink shadow-sm"
                    : "text-secondary-light hover:text-ink"
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={toggleMasterSound}
              aria-label={soundEnabled ? "Desativar sons" : "Ativar sons"}
              title={soundEnabled ? "Sons ativados" : "Sons mutados"}
              className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors ${
                soundEnabled
                  ? "bg-white border-grout text-primary shadow-sm hover:border-[#c8c1b1]"
                  : "bg-background-dark border-grout text-secondary-light/60 hover:text-ink"
              }`}
            >
              {soundEnabled ? <FaVolumeUp size={13} /> : <FaVolumeMute size={13} />}
            </button>

            <TrophyCase />

            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setMobileNavOpen((prev) => !prev);
              }}
              aria-label={mobileNavOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={mobileNavOpen}
              className="md:hidden relative w-9 h-9 rounded-lg border border-grout bg-white shadow-sm flex items-center justify-center"
            >
              <span
                className={`absolute w-4 h-[1.5px] bg-ink rounded-full transition-transform duration-300 ease-agency ${
                  mobileNavOpen ? "rotate-45" : "-translate-y-[3.5px]"
                }`}
              />
              <span
                className={`absolute w-4 h-[1.5px] bg-ink rounded-full transition-transform duration-300 ease-agency ${
                  mobileNavOpen ? "-rotate-45" : "translate-y-[3.5px]"
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <div
        className={`md:hidden fixed inset-0 top-16 z-30 subway-tile-wall flex flex-col justify-between px-4 py-6 transition-opacity duration-250 ${
          mobileNavOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <StallLockIndicator
              occupied={isOccupied}
              onToggle={() => setManualLock((prev) => !prev)}
            />
          </div>

          <nav className="porcelain-fixture divide-y divide-grout overflow-hidden">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => {
                  AudioService.playPop();
                  setMobileNavOpen(false);
                }}
                className="font-display text-lg font-semibold text-ink px-5 py-3.5 flex items-center justify-between active:bg-wall"
              >
                <span>{item.label}</span>
                <FaArrowRight size={12} className="text-primary" />
              </a>
            ))}
          </nav>
        </div>

        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              openZeroToMVP();
            }}
            className="enamel-btn w-full flex items-center justify-between px-5 py-3.5 rounded-xl font-semibold text-left"
          >
            <div>
              <span className="text-[11px] opacity-80 block">
                {translate("mvpQuestion")}
              </span>
              <span className="font-display text-lg">{translate("mvpCta")}</span>
            </div>
            <FaRocket size={15} />
          </button>

          <div className="flex items-center justify-center gap-4 text-secondary-light">
            <a
              href="https://instagram.com/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="p-2 hover:text-ink"
            >
              <FaInstagram size={18} />
            </a>
            <a
              href="https://apoia.se/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Apoia.se"
              className="p-2 hover:text-ink"
            >
              <FaDonate size={18} />
            </a>
            <a
              href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PayPal"
              className="p-2 hover:text-ink"
            >
              <FaPaypal size={18} />
            </a>
          </div>
        </div>
      </div>

      {/* Above-the-Fold Title Row with Interactive 3D WebGL Medallion */}
      <section
        id="top"
        className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-5 sm:pt-8 sm:pb-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <ThreeBadge />
            <h1 className="font-display text-3xl sm:text-[2.45rem] font-semibold text-ink leading-[1.08] tracking-[-0.025em] text-balance">
              {translate("subtitle")}
            </h1>
          </div>

          <div className="inline-flex items-center gap-3 text-xs font-typewriter text-secondary-light shrink-0 pb-0.5">
            <span>
              <strong className="text-ink font-semibold tabular-nums">
                {isLoading ? "—" : locations.length.toLocaleString("pt-BR")}
              </strong>{" "}
              {translate("heroStatSessions")}
            </span>
            <span className="text-grout" aria-hidden="true">
              /
            </span>
            <span>
              <strong className="text-primary font-semibold tabular-nums">
                {isLoading ? "—" : placesCount.toLocaleString("pt-BR")}
              </strong>{" "}
              {translate("heroStatPlaces")}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="w-full flex-grow">
        {/* 1. FIRST: Instant Calculator & Restroom Rater */}
        <section id="workspace" className="scroll-mt-20 pb-10 sm:pb-14">
          <Menu
            locations={locations}
            onLocationsUpdated={setLocations}
            places={places}
            onPlaceAdded={setPlaces}
            selectedComponent={selectedComponent}
            setSelectedComponent={setSelectedComponent}
            onLiveStateChange={setLiveHud}
            stopLiveTimerRef={stopLiveTimerRef}
          />
        </section>

        {/* Subtle Architectural Porcelain Dado Molding Divider */}
        <div className="porcelain-dado w-full py-2.5 px-4 select-none">
          <div className="max-w-5xl mx-auto px-0 sm:px-2 flex items-center justify-between text-[11px] font-typewriter text-secondary-light tracking-[0.14em] uppercase">
            <span>CABINE 01 · ÁREA PRIVATIVA</span>
            <span className="hidden sm:inline">
              FAVOR MANTER LIMPO · ECONOMIZE PAPEL
            </span>
          </div>
        </div>

        {/* Lower Wall Sections */}
        <div className="space-y-10 sm:space-y-14 py-10 sm:py-14">
          {/* 2. Arcade do Trono */}
          <div id="arcade" className="scroll-mt-20">
            <Reveal>
              <ThroneEntertainment />
            </Reveal>
          </div>

          {/* 3. Annual Inspection Ledger */}
          <div id="projections" className="scroll-mt-20">
            <Reveal>
              <AnnualProjections />
            </Reveal>
          </div>

          {/* 4. Interactive Restroom Map */}
          <div id="map" className="scroll-mt-20">
            <Reveal>
              <GoogleMapComponent locations={locations} places={places} />
            </Reveal>
          </div>

          {/* 5. Global Cocometer */}
          <div id="cocometer" className="scroll-mt-20">
            <Reveal>
              <Cocometer title={translate("cocometer")} locations={locations} />
            </Reveal>
          </div>
        </div>
      </main>

      {/* Live Floating Occupied Bar when Stopwatch runs */}
      {liveHud?.running && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-40 sm:w-max animate-fade-in">
          <div className="bg-ink text-white border border-white/10 rounded-full pl-3 pr-2 py-2 shadow-[0_14px_32px_rgba(24,22,20,0.38)] flex items-center justify-between sm:justify-center gap-4">
            <a href="#workspace" className="flex items-center gap-2.5 min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-occupied text-white font-typewriter text-[10px] font-bold tracking-wider shrink-0">
                OCUPADO
              </span>
              <div className="flex items-baseline gap-2.5 font-typewriter">
                <span className="text-sm font-semibold tabular-nums">
                  {liveHud.formattedTime}
                </span>
                <span className="text-xs font-semibold text-brass-light tabular-nums">
                  {liveHud.formattedEarned}
                </span>
              </div>
            </a>

            <button
              type="button"
              onClick={() => {
                stopLiveTimerRef.current?.();
                const el = document.getElementById("workspace");
                el?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-occupied hover:bg-red-700 text-white text-xs font-semibold transition-colors shrink-0"
            >
              <FaStop size={9} />
              <span>{translate("liveHudFinish")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Clean Porcelain Baseboard Footer */}
      <footer className="w-full border-t border-grout bg-[#ECE8DF]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <WallPlaque className="p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 mb-8">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-ink tracking-tight">
                {translate("mvpQuestion")}
              </h3>
              <p className="text-sm text-secondary-light mt-1">
                Aprenda o processo real do zero até publicar seu próprio produto na web.
              </p>
            </div>

            <button
              type="button"
              onClick={openZeroToMVP}
              className="enamel-btn w-full md:w-auto h-11 inline-flex items-center justify-center gap-2.5 px-6 rounded-xl font-semibold text-sm shrink-0"
            >
              <FaRocket size={13} />
              <span>{translate("mvpCta")}</span>
            </button>
          </WallPlaque>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-center gap-3 text-sm text-secondary-light">
              <span>{translate("madeWith")}</span>
              <a
                href="https://instagram.com/trilhainfo"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-ink px-3 py-1.5 rounded-lg transition-opacity hover:opacity-90"
              >
                <img
                  src="/trilhainfo.png"
                  alt="Trilha Info"
                  className="w-28"
                />
              </a>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://instagram.com/trilhainfo"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="tile-btn w-9 h-9 rounded-lg flex items-center justify-center text-ink"
              >
                <FaInstagram size={15} />
              </a>
              <a
                href="https://apoia.se/trilhainfo"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Apoia.se"
                className="tile-btn w-9 h-9 rounded-lg flex items-center justify-center text-ink"
              >
                <FaDonate size={15} />
              </a>
              <a
                href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PayPal"
                className="tile-btn w-9 h-9 rounded-lg flex items-center justify-center text-ink"
              >
                <FaPaypal size={15} />
              </a>
            </div>
          </div>

          <p className="font-typewriter text-[11px] text-secondary-light/80 text-center sm:text-left mt-6">
            {translate("footerRealData")}
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
