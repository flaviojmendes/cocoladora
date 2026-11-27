import React, { useState, useEffect } from "react";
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
  FaMapMarkerAlt,
  FaPaypal,
  FaRocket,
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
  SpotlightSurface,
} from "./components/MotionPrimitives";

function App() {
  const [locations, setLocations] = useState<Location[]>([]);
  const [places, setPlaces] = useState<{ [key: string]: Place }>({});
  const [isLoading, setIsLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(() =>
    AudioService.getSoundEnabled()
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedComponent, setSelectedComponent] =
    useState<ComponentType | null>(ComponentType.Calculator);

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

  // Load real data from Vercel Postgres API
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

  // Lock body scroll when mobile menu overlay is open
  useEffect(() => {
    if (mobileNavOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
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

  const handleLocationsUpdated = (updatedLocations: Location[]) => {
    setLocations(updatedLocations);
  };

  const handlePlaceAdded = (updatedPlaces: { [key: string]: Place }) => {
    setPlaces(updatedPlaces);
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

  const jumpToWorkspace = (target: ComponentType) => {
    AudioService.playPop();
    setSelectedComponent(target);
    const el = document.getElementById("workspace");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const navItems = [
    { href: "#workspace", label: translate("navCalculator") },
    { href: "#projections", label: translate("navProjections") },
    { href: "#pastimes", label: translate("navPastimes") },
    { href: "#map", label: translate("navMap") },
    { href: "#cocometer", label: translate("navCocometer") },
  ];

  const placesCount = Object.keys(places || {}).length;

  return (
    <div className="relative bg-espresso min-h-[100dvh] w-full flex flex-col text-background font-body overflow-x-clip">
      {/* Subtle fixed grain texture */}
      <div className="agency-grain" aria-hidden="true" />
      <ScrollProgressBar />

      {/* Ambient warm depth lights behind hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 right-0 h-[820px] overflow-hidden"
      >
        <div className="agency-grid-bg absolute inset-0 opacity-65 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_78%)]" />
        <ParallaxLayer
          speed={0.16}
          className="absolute -top-36 left-1/2 -translate-x-1/2 w-[560px] sm:w-[820px] h-[440px] rounded-full bg-[#b56d37]/20 blur-[110px]"
        >
          <div className="w-full h-full" />
        </ParallaxLayer>
        <ParallaxLayer
          speed={-0.12}
          className="hidden md:block absolute top-40 -right-24 w-[420px] h-[420px] rounded-full bg-[#d99b38]/10 blur-[110px]"
        >
          <div className="w-full h-full" />
        </ParallaxLayer>
      </div>

      {/* Floating Fluid Island Header */}
      <header className="sticky top-3 sm:top-5 z-40 w-full px-3 sm:px-6 pointer-events-none">
        <div className="pointer-events-auto max-w-6xl mx-auto bg-[#221c18]/85 backdrop-blur-xl border border-background/[0.12] rounded-full px-3 sm:px-4 py-2 shadow-[0_14px_36px_-10px_rgba(0,0,0,0.65)] flex items-center justify-between gap-2">
          {/* Brand Pill */}
          <a
            href="#top"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2 pl-1 pr-2 py-0.5 rounded-full hover:bg-background/5 transition-colors duration-300 ease-agency shrink-0"
          >
            <img
              src="/caco.webp"
              alt="Cocoladora"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
            />
            <span className="font-brand text-xl sm:text-2xl tracking-wide text-background leading-none">
              Cocoladora
            </span>
          </a>

          {/* Center Anchor Navigation (Desktop) */}
          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-1 bg-background/[0.04] px-1.5 py-1 rounded-full border border-background/[0.08]"
          >
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => AudioService.playPop()}
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide text-background/75 hover:text-background hover:bg-background/10 transition-all duration-300 ease-agency"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Controls: Language, Audio, Trophies, Mobile Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Compact Language Pill */}
            <div className="flex items-center bg-background/[0.07] p-0.5 rounded-full border border-background/[0.12]">
              <button
                type="button"
                onClick={() => changeLanguage("pt")}
                aria-label="Português"
                className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wider transition-all duration-300 ease-agency ${
                  currentLang.includes("pt")
                    ? "bg-primary text-background shadow-sm"
                    : "text-background/65 hover:text-background"
                }`}
              >
                PT
              </button>
              <button
                type="button"
                onClick={() => changeLanguage("en")}
                aria-label="English"
                className={`px-2 sm:px-2.5 py-1 rounded-full text-[11px] sm:text-xs font-bold tracking-wider transition-all duration-300 ease-agency ${
                  currentLang.includes("en")
                    ? "bg-primary text-background shadow-sm"
                    : "text-background/65 hover:text-background"
                }`}
              >
                EN
              </button>
            </div>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={toggleMasterSound}
              aria-label={soundEnabled ? "Desativar sons" : "Ativar sons"}
              title={soundEnabled ? "Sons ativados" : "Sons mutados"}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center transition-all duration-300 ease-agency active:scale-95 ${
                soundEnabled
                  ? "bg-primary/25 border-gold/40 text-gold-soft hover:bg-primary/40"
                  : "bg-background/[0.06] border-background/[0.12] text-background/50 hover:text-background"
              }`}
            >
              {soundEnabled ? <FaVolumeUp size={13} /> : <FaVolumeMute size={13} />}
            </button>

            {/* Trophy Case */}
            <TrophyCase />

            {/* Desktop Socials + MVP quick button */}
            <button
              type="button"
              onClick={openZeroToMVP}
              className="hidden xl:inline-flex items-center gap-1.5 pl-3.5 pr-2 py-1.5 rounded-full bg-gold/15 hover:bg-gold/25 border border-gold/35 text-gold-soft text-xs font-semibold transition-all duration-300 ease-agency active:scale-95 group"
            >
              <span>{translate("mvpCta")}</span>
              <span className="w-5 h-5 rounded-full bg-gold/20 flex items-center justify-center transition-transform duration-300 ease-agency group-hover:translate-x-0.5">
                <FaRocket size={10} />
              </span>
            </button>

            {/* Morphing Hamburger Button (Mobile & Tablet) */}
            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setMobileNavOpen((prev) => !prev);
              }}
              aria-label={mobileNavOpen ? "Fechar menu" : "Abrir menu"}
              aria-expanded={mobileNavOpen}
              className="lg:hidden relative w-9 h-9 rounded-full bg-background/[0.08] border border-background/15 flex items-center justify-center active:scale-95 transition-colors hover:bg-background/15"
            >
              <span
                className={`absolute w-4 h-[1.5px] bg-background rounded-full transition-all duration-500 ease-agency ${
                  mobileNavOpen ? "rotate-45 translate-y-0" : "-translate-y-[4px]"
                }`}
              />
              <span
                className={`absolute w-4 h-[1.5px] bg-background rounded-full transition-all duration-500 ease-agency ${
                  mobileNavOpen ? "-rotate-45 translate-y-0" : "translate-y-[4px]"
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Glass Menu Overlay */}
      <div
        className={`lg:hidden fixed inset-0 z-30 bg-[#181310]/95 backdrop-blur-2xl flex flex-col justify-between px-6 pt-24 pb-8 transition-all duration-500 ease-agency ${
          mobileNavOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <nav className="flex flex-col gap-3">
          {navItems.map((item, idx) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => {
                AudioService.playPop();
                setMobileNavOpen(false);
              }}
              style={{
                transitionDelay: mobileNavOpen ? `${80 + idx * 55}ms` : "0ms",
              }}
              className={`font-display text-3xl font-semibold text-background/90 hover:text-gold-soft py-2.5 border-b border-background/10 flex items-center justify-between transition-all duration-500 ease-agency ${
                mobileNavOpen
                  ? "translate-y-0 opacity-100"
                  : "translate-y-8 opacity-0"
              }`}
            >
              <span>{item.label}</span>
              <FaArrowRight className="text-sm text-gold/70" />
            </a>
          ))}
        </nav>

        <div
          style={{ transitionDelay: mobileNavOpen ? "360ms" : "0ms" }}
          className={`flex flex-col gap-5 transition-all duration-500 ease-agency ${
            mobileNavOpen
              ? "translate-y-0 opacity-100"
              : "translate-y-8 opacity-0"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              openZeroToMVP();
            }}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-primary/20 border border-gold/30 text-left"
          >
            <div>
              <span className="text-xs uppercase tracking-widest text-gold-soft font-semibold block">
                {translate("mvpQuestion")}
              </span>
              <span className="font-display text-xl text-background font-semibold">
                {translate("mvpCta")}
              </span>
            </div>
            <span className="w-10 h-10 rounded-full bg-primary text-background flex items-center justify-center shrink-0">
              <FaRocket size={15} />
            </span>
          </button>

          <div className="flex items-center justify-center gap-6 text-background/75">
            <a
              href="https://instagram.com/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="p-2 hover:text-gold-soft transition-colors"
            >
              <FaInstagram size={22} />
            </a>
            <a
              href="https://apoia.se/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Apoia.se"
              className="p-2 hover:text-gold-soft transition-colors"
            >
              <FaDonate size={22} />
            </a>
            <a
              href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PayPal"
              className="p-2 hover:text-gold-soft transition-colors"
            >
              <FaPaypal size={22} />
            </a>
          </div>
        </div>
      </div>

      {/* Editorial Split Parallax Hero */}
      <section
        id="top"
        className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 sm:pt-16 sm:pb-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            <Reveal delay={40} y={18}>
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-background/[0.06] border border-background/[0.12] text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-soft mb-5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold animate-pulse" />
                <span>{translate("heroEyebrow")}</span>
              </div>
            </Reveal>

            <Reveal delay={110} y={22}>
              <h1 className="font-display text-4xl sm:text-6xl lg:text-[4rem] font-bold text-background leading-[1.05] tracking-[-0.025em] text-balance">
                {translate("subtitle")}
              </h1>
            </Reveal>

            <Reveal delay={190} y={22}>
              <p className="mt-5 text-base sm:text-lg text-background/75 leading-relaxed max-w-xl">
                {translate("heroDesc")}
              </p>
            </Reveal>

            {/* Magnetic Button-in-Button CTA Cluster */}
            <Reveal delay={260} y={22} className="w-full sm:w-auto">
              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => jumpToWorkspace(ComponentType.Calculator)}
                  className="group inline-flex items-center justify-between sm:justify-center gap-4 pl-6 pr-2.5 py-2.5 rounded-full bg-background text-secondary font-bold text-sm sm:text-base shadow-[0_14px_34px_-10px_rgba(217,155,56,0.35)] hover:bg-[#fffdf6] transition-all duration-500 ease-agency active:scale-[0.98]"
                >
                  <span>{translate("heroPrimaryCta")}</span>
                  <span className="w-9 h-9 rounded-full bg-primary text-background flex items-center justify-center transition-transform duration-500 ease-agency group-hover:translate-x-0.5 group-hover:-translate-y-[1px] group-hover:scale-105 shrink-0">
                    <FaArrowRight size={13} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => jumpToWorkspace(ComponentType.RatePlace)}
                  className="group inline-flex items-center justify-between sm:justify-center gap-3.5 pl-5 pr-2.5 py-2.5 rounded-full bg-background/[0.07] hover:bg-background/[0.12] border border-background/15 text-background font-semibold text-sm sm:text-base transition-all duration-500 ease-agency active:scale-[0.98]"
                >
                  <span>{translate("heroSecondaryCta")}</span>
                  <span className="w-9 h-9 rounded-full bg-background/10 text-gold-soft flex items-center justify-center transition-transform duration-500 ease-agency group-hover:scale-105 shrink-0">
                    <FaMapMarkerAlt size={13} />
                  </span>
                </button>
              </div>
            </Reveal>

            {/* Live Real Data Community Strip */}
            <Reveal delay={330} y={18} className="w-full">
              <div className="mt-9 pt-6 border-t border-background/10 flex flex-wrap items-center gap-6 sm:gap-10">
                <div>
                  <span className="font-typewriter text-2xl sm:text-3xl font-bold text-background tabular-nums block">
                    {isLoading ? "—" : locations.length.toLocaleString("pt-BR")}
                  </span>
                  <span className="text-xs text-background/55 font-medium">
                    {translate("heroStatSessions")}
                  </span>
                </div>
                <div className="w-[1px] h-9 bg-background/[0.12]" />
                <div>
                  <span className="font-typewriter text-2xl sm:text-3xl font-bold text-gold-soft tabular-nums block">
                    {isLoading ? "—" : placesCount.toLocaleString("pt-BR")}
                  </span>
                  <span className="text-xs text-background/55 font-medium">
                    {translate("heroStatPlaces")}
                  </span>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Right Column: Parallax Tactile Stage */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <Reveal delay={180} y={30} className="w-full max-w-md">
              <ParallaxLayer speed={0.1}>
                <div className="bezel-outer">
                  <SpotlightSurface className="bezel-dark-inner p-6 sm:p-8 flex flex-col items-center text-center">
                    {/* Decorative subtle radial halo */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-gold/15 blur-3xl"
                    />

                    <div className="relative z-10 w-full flex items-center justify-between text-[11px] font-typewriter text-background/55 uppercase tracking-widest mb-4">
                      <span>THRONE STUDIO</span>
                      <span className="inline-flex items-center gap-1.5 text-emerald-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        LIVE
                      </span>
                    </div>

                    {/* Floating Caco Mascot */}
                    <div className="relative z-10 my-3 animate-float-slow">
                      <img
                        src="/caco.webp"
                        alt="Cocoladora Mascot Caco"
                        className="w-32 h-32 sm:w-40 sm:h-40 object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.55)]"
                      />
                    </div>

                    <span className="relative z-10 font-brand text-4xl sm:text-5xl text-background tracking-wide mt-2">
                      Cocoladora
                    </span>
                    <p className="relative z-10 text-xs sm:text-sm text-background/65 mt-1 max-w-xs">
                      cocoladora.com • {translate("certifiedMeditator").split("•")[1]?.trim() || "Productivity First"}
                    </p>

                    {/* Mini Interactive Preview Pills */}
                    <div className="relative z-10 mt-6 w-full grid grid-cols-2 gap-2.5">
                      <div className="rounded-2xl bg-background/[0.06] border border-background/10 px-3.5 py-3 text-left">
                        <span className="text-[10px] font-typewriter uppercase tracking-wider text-background/50 block">
                          {translate("manualTime")}
                        </span>
                        <span className="font-typewriter text-sm sm:text-base font-bold text-gold-soft mt-0.5 block tabular-nums">
                          +20 min
                        </span>
                      </div>
                      <div className="rounded-2xl bg-background/[0.06] border border-background/10 px-3.5 py-3 text-left">
                        <span className="text-[10px] font-typewriter uppercase tracking-wider text-background/50 block">
                          {translate("liveTimer")}
                        </span>
                        <span className="font-typewriter text-sm sm:text-base font-bold text-background mt-0.5 block tabular-nums">
                          00:00:00
                        </span>
                      </div>
                    </div>
                  </SpotlightSurface>
                </div>
              </ParallaxLayer>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Main Content Flow */}
      <main className="relative z-10 w-full flex-grow space-y-20 sm:space-y-28 pb-16">
        {/* Main Interactive Studio: Calculator & Restroom Rater */}
        <section id="workspace" className="scroll-mt-24">
          <Menu
            locations={locations}
            onLocationsUpdated={handleLocationsUpdated}
            places={places}
            onPlaceAdded={handlePlaceAdded}
            selectedComponent={selectedComponent}
            setSelectedComponent={setSelectedComponent}
          />
        </section>

        {/* Annual Projections ROI Calculator */}
        <div id="projections" className="scroll-mt-24">
          <Reveal>
            <AnnualProjections />
          </Reveal>
        </div>

        {/* Offline Throne Entertainment Pastimes */}
        <div id="pastimes" className="scroll-mt-24">
          <Reveal>
            <ThroneEntertainment />
          </Reveal>
        </div>

        {/* Leaflet Interactive Map */}
        <div id="map" className="scroll-mt-24">
          <Reveal>
            <GoogleMapComponent locations={locations} places={places} />
          </Reveal>
        </div>

        {/* Global Cocometer Odometer */}
        <div id="cocometer" className="scroll-mt-24">
          <Reveal>
            <Cocometer title={translate("cocometer")} locations={locations} />
          </Reveal>
        </div>
      </main>

      {/* Agency-Grade Editorial Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-12">
        {/* Refined Do Zero ao MVP Card */}
        <Reveal className="mb-10">
          <div className="bezel-outer">
            <SpotlightSurface className="bezel-dark-inner p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="max-w-xl">
                <span className="inline-block text-[10px] font-typewriter uppercase tracking-[0.2em] text-gold-soft mb-2">
                  TRILHA INFO • BUILDER EDITION
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-background leading-tight">
                  {translate("mvpQuestion")}
                </h3>
              </div>

              <button
                type="button"
                onClick={openZeroToMVP}
                className="group w-full md:w-auto inline-flex items-center justify-between md:justify-center gap-4 pl-6 pr-2.5 py-2.5 rounded-full bg-gold text-espresso font-bold text-sm sm:text-base hover:bg-gold-soft transition-all duration-500 ease-agency active:scale-[0.98] shrink-0"
              >
                <span>{translate("mvpCta")}</span>
                <span className="w-9 h-9 rounded-full bg-espresso/15 flex items-center justify-center transition-transform duration-500 ease-agency group-hover:translate-x-0.5 group-hover:-translate-y-[1px]">
                  <FaRocket size={13} />
                </span>
              </button>
            </SpotlightSurface>
          </div>
        </Reveal>

        <div className="border-t border-background/10 pt-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3 text-sm text-background/75">
            <span>{translate("madeWith")}</span>
            <a
              href="https://instagram.com/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block transition-transform duration-300 ease-agency hover:scale-105"
            >
              <img
                src="/trilhainfo.png"
                alt="Trilha Info"
                className="w-32 sm:w-36 brightness-110"
              />
            </a>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://instagram.com/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="w-10 h-10 rounded-full bg-background/[0.06] border border-background/10 flex items-center justify-center text-background/75 hover:text-gold-soft hover:border-gold/40 transition-all duration-300 ease-agency"
            >
              <FaInstagram size={17} />
            </a>
            <a
              href="https://apoia.se/trilhainfo"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Apoia.se"
              className="w-10 h-10 rounded-full bg-background/[0.06] border border-background/10 flex items-center justify-center text-background/75 hover:text-gold-soft hover:border-gold/40 transition-all duration-300 ease-agency"
            >
              <FaDonate size={17} />
            </a>
            <a
              href="https://www.paypal.com/donate/?hosted_button_id=9LR5BW2NCE25U"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="PayPal"
              className="w-10 h-10 rounded-full bg-background/[0.06] border border-background/10 flex items-center justify-center text-background/75 hover:text-gold-soft hover:border-gold/40 transition-all duration-300 ease-agency"
            >
              <FaPaypal size={17} />
            </a>
          </div>
        </div>

        <p className="font-typewriter text-[11px] text-background/45 text-center sm:text-left mt-6">
          {translate("footerRealData")}
        </p>
      </footer>
    </div>
  );
}

export default App;
