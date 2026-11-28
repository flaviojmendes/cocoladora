import React, { useState } from "react";
import {
  FaCheck,
  FaCheckCircle,
  FaMapMarkerAlt,
  FaPoop,
  FaToiletPaper,
} from "react-icons/fa";
import { Place } from "../../entities/Place";
import { ComponentType } from "../../entities/ComponentType";
import { translate } from "../../languages/translator";
import { StorageService } from "../../services/storage";
import { AudioService } from "../../utils/audio";
import { AchievementService } from "../../utils/achievements";
import { PlaceAutocomplete } from "../PlaceAutocomplete";
import { AutocompletePlace } from "../../services/geocoding";

type RatePlaceProps = {
  selectedComponent: ComponentType | null;
  setSelectedComponent: (component: ComponentType | null) => void;
  onPlaceAdded?: (places: { [key: string]: Place }) => void;
};

export function RatePlace({
  selectedComponent,
  setSelectedComponent,
  onPlaceAdded,
}: RatePlaceProps) {
  const [placeName, setPlaceName] = useState("");
  const [placeCity, setPlaceCity] = useState("");
  const [cleanRating, setCleanRating] = useState<number>(4);
  const [hoverCleanRating, setHoverCleanRating] = useState<number>(0);
  const [facilitiesRating, setFacilitiesRating] = useState<number>(4);
  const [hoverFacilitiesRating, setHoverFacilitiesRating] = useState<number>(0);
  const [privacyRating, setPrivacyRating] = useState<number>(4);
  const [hoverPrivacyRating, setHoverPrivacyRating] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [latitude, setLatitude] = useState<number>(-23.5505);
  const [longitude, setLongitude] = useState<number>(-46.6333);
  const [selectedPlaceInfo, setSelectedPlaceInfo] = useState<string>("");
  const [isLocating, setIsLocating] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (selectedComponent !== ComponentType.RatePlace) {
    return null;
  }

  const getRatingLabel = (score: number) => {
    switch (score) {
      case 1:
        return translate("ratingPoor");
      case 2:
        return translate("ratingFair");
      case 3:
        return translate("ratingGood");
      case 4:
        return translate("ratingGreat");
      case 5:
        return translate("ratingExcellent");
      default:
        return "";
    }
  };

  const handleGetCurrentLocation = () => {
    AudioService.playPop();
    if (!navigator.geolocation) {
      setErrorMessage(translate("geoNotSupported"));
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        if (!placeCity) setPlaceCity(translate("currentLocation"));
        setSelectedPlaceInfo(
          `GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
        );
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setErrorMessage(translate("geoError"));
      }
    );
  };

  const handleSelectAutocompletePlace = (place: AutocompletePlace) => {
    setPlaceName(place.name);
    const bestCity = place.city
      ? place.state && !place.city.includes(place.state)
        ? `${place.city}, ${place.state}`
        : place.city
      : place.state || place.country || "";
    setPlaceCity(bestCity);
    setLatitude(place.latitude);
    setLongitude(place.longitude);
    setSelectedPlaceInfo(`${place.fullAddress}`);
    setErrorMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeName.trim()) {
      setErrorMessage(translate("placeNameRequired"));
      return;
    }

    AudioService.playCoin();

    const newPlace: Place = {
      id: `place-${Date.now()}`,
      name: placeName.trim(),
      latitude,
      longitude,
      cleanRating,
      facilitiesRating,
      privacyRating,
      notes: notes.trim()
        ? [notes.trim()]
        : [translate("defaultCommunityNote")],
    };

    const updatedPlaces = await StorageService.addPlace(newPlace);
    onPlaceAdded?.(updatedPlaces);
    AchievementService.unlock("restroom_critic");

    setIsSuccess(true);
    setErrorMessage("");

    setTimeout(() => {
      setPlaceName("");
      setPlaceCity("");
      setSelectedPlaceInfo("");
      setNotes("");
      setCleanRating(4);
      setFacilitiesRating(4);
      setPrivacyRating(4);
      setIsSuccess(false);
      setSelectedComponent(ComponentType.Calculator);
    }, 1500);
  };

  const renderRatingGroup = (
    label: string,
    current: number,
    hover: number,
    setScore: (n: number) => void,
    setHover: (n: number) => void
  ) => {
    const activeScore = hover || current;
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 bg-paper rounded-xl border-2 border-ink">
        <div>
          <span className="text-sm sm:text-base font-bold text-ink block">
            {label}
          </span>
          <span className="text-xs font-semibold text-primary">
            {getRatingLabel(activeScore)}
          </span>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1">
          <div className="flex items-center gap-0.5 sm:gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                aria-label={`${label} ${star} de 5`}
                onClick={() => {
                  AudioService.playPop();
                  setScore(star);
                }}
                onMouseEnter={() => setHover(star)}
                onMouseLeave={() => setHover(0)}
                className="w-10 h-10 rounded-lg flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
              >
                <FaToiletPaper
                  size={20}
                  className={
                    activeScore >= star ? "text-primary" : "text-ink/20"
                  }
                />
              </button>
            ))}
          </div>
          <span className="font-typewriter text-sm font-bold text-ink ml-2 w-8 text-right tabular-nums">
            {activeScore}/5
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full animate-fade-in">
      <div className="print-sheet text-ink p-4 sm:p-7">
        {isSuccess ? (
          <div className="py-12 flex flex-col items-center justify-center text-center animate-fade-in">
            <FaCheckCircle className="text-emerald-700 text-5xl mb-3" />
            <h3 className="font-display text-2xl sm:text-3xl text-ink font-bold mb-1.5">
              {translate("ratingSuccess")}
            </h3>
            <p className="text-sm sm:text-base text-secondary-light max-w-md">
              {translate("ratingSuccessDesc")}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <p className="text-sm text-secondary-light">
              {translate("rateIntro")}
            </p>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5">
              {[
                "presetMall",
                "presetAirport",
                "presetCafe",
                "presetRestaurant",
                "presetGasStation",
                "presetSubway",
              ].map((key) => {
                const item = translate(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      AudioService.playPop();
                      setPlaceName(item);
                    }}
                    className="text-xs font-bold bg-paper hover:bg-gold text-ink border-2 border-ink px-3 py-1 rounded-lg transition-colors"
                  >
                    + {item}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-ink mb-1.5">
                  {translate("placeNameLabel")}
                </label>
                <PlaceAutocomplete
                  value={placeName}
                  onChange={(val) => {
                    setPlaceName(val);
                    if (!val) setSelectedPlaceInfo("");
                  }}
                  onSelectPlace={handleSelectAutocompletePlace}
                  userLat={latitude}
                  userLng={longitude}
                  placeholder={translate("placeNamePlaceholder")}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-ink mb-1.5">
                  {translate("cityAreaLabel")}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={placeCity}
                    onChange={(e) => setPlaceCity(e.target.value)}
                    placeholder={translate("cityPlaceholder")}
                    className="min-w-0 w-full py-2.5 px-3.5 rounded-xl border-2 border-ink text-sm sm:text-base text-ink bg-white focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                  <button
                    type="button"
                    onClick={handleGetCurrentLocation}
                    disabled={isLocating}
                    title={translate("useCurrentLocation")}
                    aria-label={translate("useCurrentLocation")}
                    className="press-btn w-12 rounded-xl bg-paper text-ink flex items-center justify-center shrink-0"
                  >
                    <FaMapMarkerAlt
                      className={isLocating ? "animate-bounce" : ""}
                    />
                  </button>
                </div>
              </div>
            </div>

            {selectedPlaceInfo && (
              <div className="bg-amber-50 border-2 border-ink rounded-xl py-2 px-3 text-xs sm:text-sm text-ink flex items-center gap-2 min-w-0">
                <FaCheck className="text-emerald-700 shrink-0" />
                <span className="font-bold shrink-0">
                  {translate("selectedLocationBadge")}:
                </span>
                <span className="truncate">{selectedPlaceInfo}</span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              {renderRatingGroup(
                translate("cleaness"),
                cleanRating,
                hoverCleanRating,
                setCleanRating,
                setHoverCleanRating
              )}
              {renderRatingGroup(
                translate("facilities"),
                facilitiesRating,
                hoverFacilitiesRating,
                setFacilitiesRating,
                setHoverFacilitiesRating
              )}
              {renderRatingGroup(
                translate("privacy"),
                privacyRating,
                hoverPrivacyRating,
                setPrivacyRating,
                setHoverPrivacyRating
              )}
            </div>

            <div>
              <label className="block text-sm font-bold text-ink mb-1.5">
                {translate("commentsLabel")}
              </label>
              <textarea
                rows={3}
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={translate("comments")}
                className="w-full p-3.5 rounded-xl border-2 border-ink text-sm sm:text-base text-ink bg-white focus:outline-none focus:ring-2 focus:ring-gold resize-none"
              />
            </div>

            {errorMessage && (
              <div className="bg-red-50 text-red-800 px-4 py-2.5 rounded-xl border-2 border-red-700 text-sm font-semibold">
                {errorMessage}
              </div>
            )}

            <button
              type="submit"
              className="press-btn w-full py-3.5 px-6 rounded-xl font-display text-xl font-bold bg-primary hover:bg-primary-light text-background flex items-center justify-center gap-2.5"
            >
              <FaPoop className="text-gold-soft" />
              <span>{translate("rate")}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
