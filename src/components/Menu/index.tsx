import React from "react";
import { ComponentType } from "../../entities/ComponentType";
import ReactGA from "react-ga4";
import { Calculator, LiveTimerHudState } from "../Calculator";
import { RatePlace } from "../RatePlace";
import { translate } from "../../languages/translator";
import { Location } from "../../entities/Location";
import { Place } from "../../entities/Place";
import { AudioService } from "../../utils/audio";

interface MenuProps {
  locations: Location[];
  onLocationsUpdated: (locations: Location[]) => void;
  places: { [key: string]: Place };
  onPlaceAdded: (places: { [key: string]: Place }) => void;
  selectedComponent: ComponentType | null;
  setSelectedComponent: React.Dispatch<
    React.SetStateAction<ComponentType | null>
  >;
  onLiveStateChange?: (hud: LiveTimerHudState | null) => void;
  stopLiveTimerRef?: React.MutableRefObject<(() => void) | null>;
}

export function Menu({
  locations,
  onLocationsUpdated,
  onPlaceAdded,
  selectedComponent,
  setSelectedComponent,
  onLiveStateChange,
  stopLiveTimerRef,
}: MenuProps) {
  const selectComponent = (comp: ComponentType) => {
    AudioService.playPop();
    setSelectedComponent(comp);
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto px-4 sm:px-6">
      {/* Compact Tactile 2-Way Studio Bar — Keeps Calculator Above the Fold! */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 mb-4 sm:mb-5">
        <button
          type="button"
          onClick={() => {
            selectComponent(ComponentType.Calculator);
            try {
              ReactGA.event({
                category: "Calculate",
                action: "Select Calculator",
                label: window.location.pathname,
              });
            } catch {}
          }}
          className={`group flex items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-5 py-3 sm:py-3.5 rounded-2xl border transition-all duration-300 ease-agency active:scale-[0.98] text-left ${
            selectedComponent === ComponentType.Calculator
              ? "bg-primary border-gold/60 text-background shadow-[0_12px_30px_-10px_rgba(217,155,56,0.45)]"
              : "bg-espresso-card border-background/10 text-background/75 hover:text-background hover:border-background/25"
          }`}
        >
          <div className="min-w-0">
            <span className="font-display text-base sm:text-xl font-bold block leading-tight truncate">
              {translate("calculatePoop")} 💩
            </span>
            <span className="hidden sm:block text-xs opacity-80 mt-0.5 truncate">
              {translate("menuCalcSubtitle")}
            </span>
          </div>
          <img
            src="/caco.webp"
            alt="Caco"
            className="w-9 h-9 sm:w-11 sm:h-11 object-contain shrink-0 transition-transform duration-300 group-hover:scale-110"
          />
        </button>

        <button
          type="button"
          onClick={() => {
            selectComponent(ComponentType.RatePlace);
            try {
              ReactGA.event({
                category: "Rate",
                action: "Select Rating",
                label: window.location.pathname,
              });
            } catch {}
          }}
          className={`group flex items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-5 py-3 sm:py-3.5 rounded-2xl border transition-all duration-300 ease-agency active:scale-[0.98] text-left ${
            selectedComponent === ComponentType.RatePlace
              ? "bg-primary border-gold/60 text-background shadow-[0_12px_30px_-10px_rgba(217,155,56,0.45)]"
              : "bg-espresso-card border-background/10 text-background/75 hover:text-background hover:border-background/25"
          }`}
        >
          <div className="min-w-0">
            <span className="font-display text-base sm:text-xl font-bold block leading-tight truncate">
              {translate("ratePoop")} 🧻
            </span>
            <span className="hidden sm:block text-xs opacity-80 mt-0.5 truncate">
              {translate("menuRateSubtitle")}
            </span>
          </div>
          <img
            src="/sam.webp"
            alt="Sam"
            className="w-9 h-9 sm:w-11 sm:h-11 object-contain shrink-0 transition-transform duration-300 group-hover:scale-110"
          />
        </button>
      </div>

      {/* Active Studio Panel — Calculator stays mounted for live timer continuity */}
      <div className="w-full">
        <Calculator
          selectedComponent={selectedComponent}
          setSelectedComponent={setSelectedComponent}
          locations={locations}
          onLocationsUpdated={onLocationsUpdated}
          onLiveStateChange={onLiveStateChange}
          stopLiveTimerRef={stopLiveTimerRef}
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
