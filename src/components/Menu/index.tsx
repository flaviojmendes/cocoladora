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
    <div className="flex flex-col w-full max-w-5xl mx-auto px-4 sm:px-6">
      {/* Recessed Porcelain Mode Track — Crisp, Balanced, Pixel-Aligned */}
      <div className="grid grid-cols-2 sm:inline-grid sm:w-auto sm:self-start bg-background-dark p-1 rounded-xl border border-grout gap-1 mb-4">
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
          className={`h-10 px-4 sm:px-6 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
            selectedComponent === ComponentType.Calculator
              ? "bg-white text-ink shadow-sm"
              : "text-secondary-light hover:text-ink"
          }`}
        >
          <span>{translate("calculatePoop")} 💩</span>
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
          className={`h-10 px-4 sm:px-6 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
            selectedComponent === ComponentType.RatePlace
              ? "bg-white text-ink shadow-sm"
              : "text-secondary-light hover:text-ink"
          }`}
        >
          <span>{translate("ratePoop")} 🧻</span>
        </button>
      </div>

      {/* Mounted Porcelain Fixture */}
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
