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
import {
  ParallaxLayer,
  Reveal,
  ScrollProgressBar,
} from "./components/MotionPrimitives";
import { LiveTimerHudState } from "./components/Calculator";
import { StallLockIndicator, WallPlaque } from "./components/RestroomHardware";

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
    <div className="relative restroom-wall min-h-[100dvh] w-full flex flex-col text-ink font-body overflow-x-clip">
      <div className="paper-grain" aria-hidden="true" />
      <ScrollProgressBar />

      {/* Brushed Stainless Steel Restroom Top Fixture Bar */}
      <header className="sticky top-0 z-40 w-full chrome-bar">
        <div className="max-w-5xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Enamel Brand Nameplate */}
          <a
            href="#top"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2 shrink-0 group"
          >
            <img
              src="/caco.webp"
              alt="Cocoladora"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain transition-transform duration-300 group-hover:-rotate-6"
            />
            <span className="font-brand text-2xl sm:text-[1.75rem] tracking-wide text-ink leading-none">
              Cocoladora
            </span>
          </a>

          {/* Navigation Links */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-5"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => AudioService.playPop()}
                className="text-sm font-bold text-ink/75 hover:text-tile-teal transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Physical Hardware Controls: LIVRE/OCUPADO Latch, PT/EN, Sound, Trophies */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:block">
              <StallLockIndicator
                occupied={isOccupied}
                onToggle={() => setManualLock((prev) => !prev)}
              />
            </div>

            <div className="inline-flex items-center border-2 border-[#353735] rounded-md overflow-hidden bg-background text-[11px] font-typewriter font-bold">
              <button
                type="button"
                onClick={() => changeLanguage("pt")}
                className={`px-2 py-1 transition-colors ${
                  currentLang.includes("pt")
                    ? "bg-tile-teal text-background"
                    : "text-ink/70 hover:text-ink"
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => changeLanguage("en")}
                className={`px-2 py-1 transition-colors ${
                  currentLang.includes("en")
                    ? "bg-tile-teal text-background"
                    : "text-ink/70 hover:text-ink"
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
              className={`w-8 h-8 rounded-md border-2 border-[#353735] flex items-center justify-center transition-colors ${
                soundEnabled
                  ? "bg-tile-teal text-background"
                  : "bg-background text-ink/45 hover:text-ink"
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
              className="md:hidden relative w-8 h-8 rounded-md border-2 border-[#353735] bg-background flex items-center justify-center"
            >
              <span
                className={`absolute w-4 h-[2px] bg-ink rounded-full transition-transform duration-300 ${
                  mobileNavOpen ? "rotate-45" : "-translate-y-[3.5px]"
                }`}
              />
              <span
                className={`absolute w-4 h-[2px] bg-ink rounded-full transition-transform duration-300 ${
                  mobileNavOpen ? "-rotate-45" : "translate-y-[3.5px]"
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      <div
        className={`md:hidden fixed inset-0 top-14 z-30 restroom-wall flex flex-col justify-between px-5 py-6 transition-all duration-300 ${
          mobileNavOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div>
          <div className="mb-4">
            <StallLockIndicator
              occupied={isOccupied}
              onToggle={() => setManualLock((prev) => !prev)}
            />
          </div>
          <nav className="flex flex-col bg-background border-2 border-ink rounded-xl overflow-hidden shadow-md">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => {
                  AudioService.playPop();
                  setMobileNavOpen(false);
                }}
                className="font-display text-xl font-bold text-ink px-4 py-3.5 border-b last:border-b-0 border-ink/15 flex items-center justify-between"
              >
                <span>{item.label}</span>
                <FaArrowRight size={13} className="text-tile-teal" />
              </a>
            ))}
          </nav>
        </div>

        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              openZeroToMVP();
            }}
            className="hydra-btn w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-background font-bold text-left"
          >
            <div>
              <span className="text-[11px] font-typewriter uppercase block opacity-85">
                {translate("mvpQuestion")}
              </span>
              <span className="font-display text-lg">{translate("mvpCta")}</span>
            </div>
            <FaRocket size={16} />
          </button>

          <div className="flex items-center justify-center gap-5 text-ink/80">
            <a
              href="https://instagram.com/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="p-2 hover:text-tile-teal"
            >
              <FaInstagram size={20} />
            </a>
            <a
              href="https://apoia.se/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Apoia.se"
              className="p-2 hover:text-tile-teal"
            >
              <FaDonate size={20} />
            </a>
            <a
              href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PayPal"
              className="p-2 hover:text-tile-teal"
            >
              <FaPaypal size={20} />
            </a>
          </div>
        </div>
      </div>

      {/* Compact Enamel Sign Header Right Above the Calculator */}
      <section
        id="top"
        className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-4 sm:pt-7 sm:pb-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-6">
          <h1 className="font-display text-3xl sm:text-[2.55rem] font-bold text-ink leading-[1.06] tracking-[-0.02em] text-balance drop-shadow-[0_1px_0_rgba(255,255,255,0.85)]">
            {translate("subtitle")}
          </h1>

          {/* Mini Enamel Tile Counter Strip */}
          <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-md bg-background/90 border border-ink/25 shadow-sm text-xs font-typewriter text-secondary-light shrink-0 self-start sm:self-auto">
            <span>
              <strong className="text-ink tabular-nums">
                {isLoading ? "—" : locations.length.toLocaleString("pt-BR")}
              </strong>{" "}
              {translate("heroStatSessions")}
            </span>
            <span aria-hidden="true">|</span>
            <span>
              <strong className="text-tile-teal tabular-nums">
                {isLoading ? "—" : placesCount.toLocaleString("pt-BR")}
              </strong>{" "}
              {translate("heroStatPlaces")}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Flow on Ceramic Tile Wall */}
      <main className="relative z-10 w-full flex-grow">
        {/* 1. FIRST THING: Bolted Restroom Calculator / Restroom Rater */}
        <section id="workspace" className="scroll-mt-20 pb-12 sm:pb-14">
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

        {/* Classic Brazilian Glazed Teal Ceramic Tile Wainscot Band (Faixa de Azulejo) */}
        <div
          aria-hidden="true"
          className="tile-dado-band w-full py-3 px-4 select-none"
        >
          <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] font-typewriter font-bold uppercase tracking-[0.16em] text-background/90">
            <span>CABINE 01 · MANTENHA ESTE AMBIENTE LIMPO</span>
            <span className="hidden sm:inline text-gold-soft">
              ★ ECONOMIZE PAPEL · DÊ DESCARGA APÓS CALCULAR ★
            </span>
          </div>
        </div>

        {/* Lower Tile Wall Area with Vintage Bolted Enamel Restroom Signs on Desktop Margins */}
        <div className="relative space-y-12 sm:space-y-16 py-10 sm:py-14">
          {/* Desktop-only parallax enamel signs bolted onto the ceramic tiles */}
          <ParallaxLayer
            speed={0.11}
            className="hidden 2xl:block pointer-events-none absolute top-24 right-7"
          >
            <div className="w-28 bg-tile-teal text-background border-2 border-ink rounded-md p-2.5 text-center shadow-md rotate-3 relative">
              <span className="screw-head absolute top-1 left-1 scale-75" />
              <span className="screw-head absolute top-1 right-1 scale-75" />
              <span className="block text-xl mb-0.5">🚰</span>
              <span className="font-typewriter text-[9px] font-bold uppercase leading-tight block">
                LAVE AS MÃOS
              </span>
            </div>
          </ParallaxLayer>

          <ParallaxLayer
            speed={-0.1}
            className="hidden 2xl:block pointer-events-none absolute top-[54%] left-7"
          >
            <div className="w-28 bg-background text-ink border-2 border-ink rounded-md p-2.5 text-center shadow-md -rotate-2 relative">
              <span className="screw-head absolute top-1 left-1 scale-75" />
              <span className="screw-head absolute top-1 right-1 scale-75" />
              <span className="block text-xl mb-0.5">🧻</span>
              <span className="font-typewriter text-[9px] font-bold uppercase leading-tight block">
                JOGUE PAPEL NO CESTO
              </span>
            </div>
          </ParallaxLayer>

          {/* 2. Arcade do Trono */}
          <div id="arcade" className="scroll-mt-20">
            <Reveal>
              <ThroneEntertainment />
            </Reveal>
          </div>

          {/* 3. Annual Almanac (Restroom Cleaning / ROI Clipboard) */}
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

      {/* Live Floating Occupied Latch Bar when Stopwatch runs */}
      {liveHud?.running && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-40 sm:w-max animate-fade-in">
          <div className="bg-ink text-background border-2 border-[#494945] rounded-xl px-4 py-2.5 shadow-[0_12px_28px_rgba(0,0,0,0.45)] flex items-center justify-between sm:justify-center gap-4">
            <a href="#workspace" className="flex items-center gap-2.5 min-w-0">
              <span className="px-2 py-0.5 rounded bg-occupied text-white font-typewriter text-[10px] font-bold tracking-wider shrink-0">
                OCUPADO
              </span>
              <div className="flex items-baseline gap-2.5 font-typewriter">
                <span className="text-sm sm:text-base font-bold tabular-nums">
                  {liveHud.formattedTime}
                </span>
                <span className="text-xs sm:text-sm font-bold text-gold-soft tabular-nums">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-occupied hover:bg-red-700 text-white text-xs font-bold transition-colors shrink-0"
            >
              <FaStop size={10} />
              <span>{translate("liveHudFinish")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Restroom Baseboard / Rodapé Cerâmico Footer */}
      <footer className="relative z-10 w-full border-t-4 border-tile-teal-dark bg-[#dedad0]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <WallPlaque className="p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 mb-8">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-ink">
                {translate("mvpQuestion")}
              </h3>
              <p className="text-sm text-secondary-light mt-1">
                Aprenda o processo real do zero até publicar seu próprio produto na web.
              </p>
            </div>

            <button
              type="button"
              onClick={openZeroToMVP}
              className="hydra-btn w-full md:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl text-background font-bold text-sm sm:text-base shrink-0"
            >
              <FaRocket size={14} />
              <span>{translate("mvpCta")}</span>
            </button>
          </WallPlaque>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-center gap-3 text-sm font-semibold text-ink/80">
              <span>{translate("madeWith")}</span>
              <a
                href="https://instagram.com/trilhainfo"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-ink px-3 py-1.5 rounded-lg transition-transform hover:scale-105"
              >
                <img
                  src="/trilhainfo.png"
                  alt="Trilha Info"
                  className="w-28 sm:w-32"
                />
              </a>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://instagram.com/trilhainfo"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="chrome-btn w-10 h-10 rounded-lg flex items-center justify-center text-ink"
              >
                <FaInstagram size={16} />
              </a>
              <a
                href="https://apoia.se/trilhainfo"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Apoia.se"
                className="chrome-btn w-10 h-10 rounded-lg flex items-center justify-center text-ink"
              >
                <FaDonate size={16} />
              </a>
              <a
                href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PayPal"
                className="chrome-btn w-10 h-10 rounded-lg flex items-center justify-center text-ink"
              >
                <FaPaypal size={16} />
              </a>
            </div>
          </div>

          <p className="font-typewriter text-[11px] text-secondary-light text-center sm:text-left mt-6">
            {translate("footerRealData")}
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
