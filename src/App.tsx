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
    <div className="relative bg-paper riso-dots min-h-[100dvh] w-full flex flex-col text-ink font-body overflow-x-clip">
      <div className="paper-grain" aria-hidden="true" />
      <ScrollProgressBar />

      {/* Crisp Neo-Brutalist Editorial Top Utility Bar */}
      <header className="sticky top-0 z-40 w-full bg-paper/95 backdrop-blur-sm border-b-2 border-ink">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* Brand Wordmark */}
          <a
            href="#top"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2 shrink-0 group"
          >
            <img
              src="/caco.webp"
              alt="Cocoladora"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110"
            />
            <span className="font-brand text-2xl sm:text-[1.75rem] tracking-wide text-ink leading-none">
              Cocoladora
            </span>
          </a>

          {/* Clean Text Links (Desktop) */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-5"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => AudioService.playPop()}
                className="text-sm font-bold text-ink/75 hover:text-primary transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Compact Neo-Brutalist Controls + Interactive LIVRE/OCUPADO Stamp */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setManualLock((prev) => !prev);
              }}
              title={isOccupied ? "Cabine ocupada" : "Cabine livre"}
              className={`hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border-2 border-ink font-typewriter text-[10px] font-bold tracking-wider uppercase transition-all active:translate-y-[1px] ${
                isOccupied
                  ? "bg-red-600 text-white shadow-[2px_2px_0_#1E1814]"
                  : "bg-emerald-600 text-white shadow-[2px_2px_0_#1E1814]"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-white" />
              <span>{isOccupied ? "OCUPADO" : "LIVRE"}</span>
            </button>

            <div className="inline-flex items-center border-2 border-ink rounded-lg overflow-hidden bg-background text-[11px] font-typewriter font-bold">
              <button
                type="button"
                onClick={() => changeLanguage("pt")}
                className={`px-2 py-1 transition-colors ${
                  currentLang.includes("pt")
                    ? "bg-ink text-background"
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
                    ? "bg-ink text-background"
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
              className={`w-8 h-8 rounded-lg border-2 border-ink flex items-center justify-center transition-colors ${
                soundEnabled
                  ? "bg-gold text-ink"
                  : "bg-background text-ink/45 hover:text-ink"
              }`}
            >
              {soundEnabled ? <FaVolumeUp size={13} /> : <FaVolumeMute size={13} />}
            </button>

            <TrophyCase />

            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setMobileNavOpen((prev) => !prev);
              }}
              aria-label={mobileNavOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={mobileNavOpen}
              className="md:hidden relative w-8 h-8 rounded-lg border-2 border-ink bg-background flex items-center justify-center"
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
        className={`md:hidden fixed inset-0 top-14 z-30 bg-paper riso-dots flex flex-col justify-between px-5 py-6 transition-all duration-300 ${
          mobileNavOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <nav className="flex flex-col border-t-2 border-ink">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => {
                AudioService.playPop();
                setMobileNavOpen(false);
              }}
              className="font-display text-2xl font-bold text-ink py-3.5 border-b border-ink/15 flex items-center justify-between"
            >
              <span>{item.label}</span>
              <FaArrowRight size={13} className="text-primary" />
            </a>
          ))}
        </nav>

        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              openZeroToMVP();
            }}
            className="press-btn w-full flex items-center justify-between px-4 py-3.5 rounded-xl bg-gold text-ink font-bold text-left"
          >
            <div>
              <span className="text-[11px] font-typewriter uppercase block opacity-75">
                {translate("mvpQuestion")}
              </span>
              <span className="font-display text-lg">{translate("mvpCta")}</span>
            </div>
            <FaRocket size={16} />
          </button>

          <div className="flex items-center justify-center gap-5 text-ink/75">
            <a
              href="https://instagram.com/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="p-2 hover:text-primary"
            >
              <FaInstagram size={20} />
            </a>
            <a
              href="https://apoia.se/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Apoia.se"
              className="p-2 hover:text-primary"
            >
              <FaDonate size={20} />
            </a>
            <a
              href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PayPal"
              className="p-2 hover:text-primary"
            >
              <FaPaypal size={20} />
            </a>
          </div>
        </div>
      </div>

      {/* Editorial Headline Strip + Interactive WebGL 3D Coin Medallion */}
      <section
        id="top"
        className="relative z-10 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-4 sm:pt-7 sm:pb-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <ThreeBadge />
            <h1 className="font-display text-3xl sm:text-[2.6rem] font-bold text-ink leading-[1.05] tracking-[-0.025em] text-balance">
              {translate("subtitle")}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs font-typewriter text-secondary-light shrink-0 pb-0.5">
            <span>
              <strong className="text-ink tabular-nums">
                {isLoading ? "—" : locations.length.toLocaleString("pt-BR")}
              </strong>{" "}
              {translate("heroStatSessions")}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              <strong className="text-primary tabular-nums">
                {isLoading ? "—" : placesCount.toLocaleString("pt-BR")}
              </strong>{" "}
              {translate("heroStatPlaces")}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Flow */}
      <main className="relative z-10 w-full flex-grow">
        {/* 1. FIRST THING: Compute the Poop / Rate a Restroom */}
        <section id="workspace" className="scroll-mt-20 pb-12 sm:pb-16">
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

        {/* Dual Counter-Scrolling Kinetic Neo-Brutalist Marquee Band */}
        <div
          aria-hidden="true"
          className="w-full border-y-2 border-ink overflow-hidden select-none"
        >
          <div className="bg-ink text-paper py-2.5 border-b border-paper/15">
            <div className="editorial-marquee font-typewriter text-xs font-bold uppercase tracking-[0.18em]">
              {Array.from({ length: 2 }).map((_, loopIdx) => (
                <div key={loopIdx} className="flex items-center gap-8 pr-8">
                  <span>
                    ★ {locations.length.toLocaleString("pt-BR")} PAUSAS REMUNERADAS
                  </span>
                  <span className="text-gold">★ FLAPPY CACO</span>
                  <span>★ FUGA DO CHEFE</span>
                  <span className="text-gold">★ CAÇA-LUCRO 30S</span>
                  <span>★ {placesCount} BANHEIROS AVALIADOS</span>
                  <span className="text-gold">★ COFRE 3D WEBGL</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gold text-ink py-1.5">
            <div className="editorial-marquee-reverse font-typewriter text-[11px] font-bold uppercase tracking-[0.2em]">
              {Array.from({ length: 2 }).map((_, loopIdx) => (
                <div key={loopIdx} className="flex items-center gap-10 pr-10">
                  <span>JOGUE ENQUANTO O SALÁRIO PINGA</span>
                  <span>✦</span>
                  <span>GIRE O COCÔMETRO EM 3D</span>
                  <span>✦</span>
                  <span>EMITA SEU RECIBO OFICIAL</span>
                  <span>✦</span>
                  <span>PRODUTIVIDADE EM PRIMEIRO LUGAR</span>
                  <span>✦</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Multi-Layer Parallax Sections */}
        <div className="relative space-y-14 sm:space-y-20 py-12 sm:py-16">
          {/* Desktop Scroll-Rotating Neo-Brutalist Parallax Stamps */}
          <ParallaxLayer
            speed={0.22}
            rotateSpeed={14}
            className="hidden 2xl:block pointer-events-none absolute top-20 right-7"
          >
            <div className="w-24 h-24 rounded-full border-2 border-ink bg-gold flex flex-col items-center justify-center shadow-[4px_4px_0_#1E1814] text-center">
              <img src="/caco.webp" alt="" className="w-11 h-11 object-contain" />
              <span className="font-typewriter text-[8px] font-bold uppercase tracking-wider text-ink mt-0.5">
                ARCADE 60FPS
              </span>
            </div>
          </ParallaxLayer>

          <ParallaxLayer
            speed={-0.18}
            rotateSpeed={-12}
            className="hidden 2xl:block pointer-events-none absolute top-[34%] left-7"
          >
            <div className="px-3.5 py-2.5 rounded-xl border-2 border-ink bg-background shadow-[4px_4px_0_#1E1814] font-typewriter text-xs font-bold text-ink">
              💸 ROI ANUAL
            </div>
          </ParallaxLayer>

          <ParallaxLayer
            speed={0.16}
            rotateSpeed={10}
            className="hidden 2xl:block pointer-events-none absolute top-[62%] right-8"
          >
            <div className="w-20 h-20 rounded-2xl border-2 border-ink bg-background flex items-center justify-center shadow-[4px_4px_0_#1E1814]">
              <img src="/sam.webp" alt="" className="w-12 h-12 object-contain" />
            </div>
          </ParallaxLayer>

          <ParallaxLayer
            speed={-0.2}
            rotateSpeed={-15}
            className="hidden 2xl:block pointer-events-none absolute bottom-24 left-8"
          >
            <div className="px-3.5 py-2 rounded-full border-2 border-ink bg-primary text-background shadow-[4px_4px_0_#1E1814] font-typewriter text-xs font-bold">
              ★ 3D WEBGL ★
            </div>
          </ParallaxLayer>

          {/* 2. Arcade do Trono */}
          <div id="arcade" className="scroll-mt-20">
            <Reveal>
              <ThroneEntertainment />
            </Reveal>
          </div>

          {/* 3. Annual Almanac Projections */}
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

          {/* 5. Global 3D WebGL Cocometer */}
          <div id="cocometer" className="scroll-mt-20">
            <Reveal>
              <Cocometer title={translate("cocometer")} locations={locations} />
            </Reveal>
          </div>
        </div>
      </main>

      {/* Live Floating Stopwatch Bar */}
      {liveHud?.running && (
        <div className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-40 sm:w-max animate-fade-in">
          <div className="bg-ink text-paper border-2 border-ink rounded-full px-4 py-2 shadow-[4px_4px_0_#E0A229] flex items-center justify-between sm:justify-center gap-4">
            <a href="#workspace" className="flex items-center gap-2.5 min-w-0">
              <span className="px-2 py-0.5 rounded bg-red-600 text-white font-typewriter text-[10px] font-bold shrink-0">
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
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors shrink-0"
            >
              <FaStop size={10} />
              <span>{translate("liveHudFinish")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Neo-Brutalist Print Footer */}
      <footer className="relative z-10 w-full border-t-2 border-ink bg-paper-deep/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
          <div className="print-sheet p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 mb-8">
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
              className="press-btn w-full md:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-gold text-ink font-bold text-sm sm:text-base shrink-0"
            >
              <FaRocket size={14} />
              <span>{translate("mvpCta")}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex flex-col sm:flex-row items-center gap-3 text-sm font-medium text-ink/80">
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
                className="press-btn w-10 h-10 rounded-lg bg-background flex items-center justify-center text-ink"
              >
                <FaInstagram size={16} />
              </a>
              <a
                href="https://apoia.se/trilhainfo"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Apoia.se"
                className="press-btn w-10 h-10 rounded-lg bg-background flex items-center justify-center text-ink"
              >
                <FaDonate size={16} />
              </a>
              <a
                href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="PayPal"
                className="press-btn w-10 h-10 rounded-lg bg-background flex items-center justify-center text-ink"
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
