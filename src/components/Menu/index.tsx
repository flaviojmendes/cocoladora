import React from "react";
import { ComponentType } from "../../entities/ComponentType";
import ReactGA from "react-ga4";
import { Calculator } from "../Calculator";
import { RatePlace } from "../RatePlace";
import { translate } from "../../languages/translator";
import { Location } from "../../entities/Location";
import { Place } from "../../entities/Place";
import { AudioService } from "../../utils/audio";
import { FaArrowRight } from "react-icons/fa";
import { Reveal, SpotlightSurface } from "../MotionPrimitives";

interface MenuProps {
  locations: Location[];
  onLocationsUpdated: (locations: Location[]) => void;
  places: { [key: string]: Place };
  onPlaceAdded: (places: { [key: string]: Place }) => void;
  selectedComponent: ComponentType | null;
  setSelectedComponent: React.Dispatch<React.SetStateAction<ComponentType | null>>;
}

export function Menu({
  locations,
  onLocationsUpdated,
  onPlaceAdded,
  selectedComponent,
  setSelectedComponent,
}: MenuProps) {
  const toggleComponent = (comp: ComponentType) => {
    AudioService.playPop();
    setSelectedComponent((prev) => (prev === comp ? null : comp));
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto px-4 sm:px-6">
      {/* 2-Way Studio Mode Switcher (Door writing option removed) */}
      <Reveal>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mb-6 sm:mb-8">
          {/* Calculate Card */}
          <button
            type="button"
            onClick={() => {
              toggleComponent(ComponentType.Calculator);
              try {
                ReactGA.event({
                  category: "Calculate",
                  action: "Toggle Calculator",
                  label: window.location.pathname,
                });
              } catch {}
            }}
            className={`group text-left rounded-[1.5rem] p-1.5 transition-all duration-500 ease-agency active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
              selectedComponent === ComponentType.Calculator
                ? "bg-gradient-to-br from-gold/55 via-primary/50 to-gold/20 shadow-[0_20px_45px_-16px_rgba(217,155,56,0.45)]"
                : "bg-background/[0.07] hover:bg-background/[0.11] border border-background/10"
            }`}
          >
            <SpotlightSurface
              className={`rounded-[calc(1.5rem-0.375rem)] p-5 sm:p-6 flex items-center justify-between gap-4 transition-colors duration-500 ease-agency ${
                selectedComponent === ComponentType.Calculator
                  ? "bg-primary text-background"
                  : "bg-espresso-card text-background"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-typewriter uppercase tracking-widest font-semibold ${
                      selectedComponent === ComponentType.Calculator
                        ? "bg-background/15 text-background"
                        : "bg-background/[0.08] text-gold-soft"
                    }`}
                  >
                    01 • {translate("navCalculator")}
                  </span>
                </div>
                <span className="font-display text-2xl sm:text-3xl font-bold block leading-tight tracking-tight">
                  {translate("calculatePoop")} 💩
                </span>
                <span
                  className={`text-xs sm:text-sm block mt-1.5 leading-snug ${
                    selectedComponent === ComponentType.Calculator
                      ? "text-background/90"
                      : "text-background/65"
                  }`}
                >
                  {translate("menuCalcSubtitle")}
                </span>
              </div>

              <div className="flex flex-col items-end gap-3 shrink-0">
                <img
                  src="/caco.webp"
                  alt="Mascot Caco"
                  className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-md transition-transform duration-500 ease-agency group-hover:scale-110 group-hover:-rotate-3"
                />
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-500 ease-agency group-hover:translate-x-0.5 ${
                    selectedComponent === ComponentType.Calculator
                      ? "bg-background text-primary rotate-90"
                      : "bg-background/10 text-background/75"
                  }`}
                >
                  <FaArrowRight size={11} />
                </span>
              </div>
            </SpotlightSurface>
          </button>

          {/* Rate Restroom Card */}
          <button
            type="button"
            onClick={() => {
              toggleComponent(ComponentType.RatePlace);
              try {
                ReactGA.event({
                  category: "Rate",
                  action: "Toggle Rating",
                  label: window.location.pathname,
                });
              } catch {}
            }}
            className={`group text-left rounded-[1.5rem] p-1.5 transition-all duration-500 ease-agency active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold ${
              selectedComponent === ComponentType.RatePlace
                ? "bg-gradient-to-br from-gold/55 via-primary/50 to-gold/20 shadow-[0_20px_45px_-16px_rgba(217,155,56,0.45)]"
                : "bg-background/[0.07] hover:bg-background/[0.11] border border-background/10"
            }`}
          >
            <SpotlightSurface
              className={`rounded-[calc(1.5rem-0.375rem)] p-5 sm:p-6 flex items-center justify-between gap-4 transition-colors duration-500 ease-agency ${
                selectedComponent === ComponentType.RatePlace
                  ? "bg-primary text-background"
                  : "bg-espresso-card text-background"
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-typewriter uppercase tracking-widest font-semibold ${
                      selectedComponent === ComponentType.RatePlace
                        ? "bg-background/15 text-background"
                        : "bg-background/[0.08] text-gold-soft"
                    }`}
                  >
                    02 • {translate("navMap")}
                  </span>
                </div>
                <span className="font-display text-2xl sm:text-3xl font-bold block leading-tight tracking-tight">
                  {translate("ratePoop")} 🧻
                </span>
                <span
                  className={`text-xs sm:text-sm block mt-1.5 leading-snug ${
                    selectedComponent === ComponentType.RatePlace
                      ? "text-background/90"
                      : "text-background/65"
                  }`}
                >
                  {translate("menuRateSubtitle")}
                </span>
              </div>

              <div className="flex flex-col items-end gap-3 shrink-0">
                <img
                  src="/sam.webp"
                  alt="Mascot Sam"
                  className="w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-md transition-transform duration-500 ease-agency group-hover:scale-110 group-hover:rotate-3"
                />
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-500 ease-agency group-hover:translate-x-0.5 ${
                    selectedComponent === ComponentType.RatePlace
                      ? "bg-background text-primary rotate-90"
                      : "bg-background/10 text-background/75"
                  }`}
                >
                  <FaArrowRight size={11} />
                </span>
              </div>
            </SpotlightSurface>
          </button>
        </div>
      </Reveal>

      {/* Active Studio Panel (no extra nested horizontal px-4!) */}
      <div className="w-full">
        <Calculator
          selectedComponent={selectedComponent}
          setSelectedComponent={setSelectedComponent}
          locations={locations}
          onLocationsUpdated={onLocationsUpdated}
        />
        <RatePlace
          selectedComponent={selectedComponent}
          setSelectedComponent={setSelectedComponent}
          onPlaceAdded={onPlaceAdded}
        />
      </div>
    </div>
  );
}
