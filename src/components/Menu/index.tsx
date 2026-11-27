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
      {/* Enameled Restroom Door Plate Tabs bolted directly into the wall panel */}
      <div className="flex items-end gap-1.5 sm:gap-2 pl-2 sm:pl-5">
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
          className={`relative px-4 sm:px-6 py-2.5 sm:py-3 rounded-t-xl border-2 border-b-0 border-[#2a2c2a] font-display text-base sm:text-lg font-bold transition-colors flex items-center gap-2 ${
            selectedComponent === ComponentType.Calculator
              ? "bg-background text-ink -mb-[2px] z-10 pb-3 sm:pb-3.5"
              : "bg-tile-teal text-background/90 hover:bg-tile-teal-dark"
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
          className={`relative px-4 sm:px-6 py-2.5 sm:py-3 rounded-t-xl border-2 border-b-0 border-[#2a2c2a] font-display text-base sm:text-lg font-bold transition-colors flex items-center gap-2 ${
            selectedComponent === ComponentType.RatePlace
              ? "bg-background text-ink -mb-[2px] z-10 pb-3 sm:pb-3.5"
              : "bg-tile-teal text-background/90 hover:bg-tile-teal-dark"
          }`}
        >
          <span>{translate("ratePoop")} 🧻</span>
        </button>
      </div>

      {/* Active Wall-Mounted Unit */}
      <div className="w-full relative z-0">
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
