import React, { useState } from "react";
import {
  FaArrowRight,
  FaCheck,
  FaCheckCircle,
  FaMapMarkerAlt,
  FaPoop,
  FaTimes,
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
      setErrorMessage("Geolocalização não suportada no seu navegador.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        if (!placeCity) {
          setPlaceCity("Local Atual");
        }
        setSelectedPlaceInfo(
          `GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`
        );
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setErrorMessage("Não foi possível obter sua localização atual.");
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

  const handlePresetSelect = (preset: string) => {
    AudioService.playPop();
    setPlaceName(preset);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placeName.trim()) {
      setErrorMessage("Por favor, preencha o nome do local.");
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
        : ["Banheiro avaliado pela comunidade."],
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
      setSelectedComponent(null);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-4 bg-white rounded-2xl border border-primary/15 shadow-sm">
        <div>
          <span className="text-sm sm:text-base font-bold text-secondary block">
            {label}
          </span>
          <span className="text-xs font-medium text-primary">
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
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-transform duration-200 hover:scale-110 active:scale-95"
              >
                <FaToiletPaper
                  size={21}
                  className={
                    activeScore >= star
                      ? "text-gold drop-shadow-sm"
                      : "text-[#ddd2bc]"
                  }
                />
              </button>
            ))}
          </div>
          <span className="font-typewriter text-base font-bold text-primary-dark ml-2 w-8 text-right tabular-nums">
            {activeScore}/5
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full animate-fade-in">
      <div className="bezel-outer">
        <div className="bezel-inner text-secondary p-5 sm:p-8 lg:p-10">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 pb-5 border-b border-primary/15 mb-6 sm:mb-8">
            <div className="min-w-0">
              <span className="inline-block text-[10px] font-typewriter uppercase tracking-[0.2em] text-primary font-semibold mb-1">
                STUDIO 02 • GUIA MICHELIN DO TRONO
              </span>
              <h2 className="font-display text-2xl sm:text-4xl text-secondary font-bold leading-tight tracking-tight">
                {translate("ratePoop")} 🧻
              </h2>
              <p className="text-sm text-secondary-light mt-1">
                Ajude a comunidade a catalogar os melhores e piores tronos do mundo
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                AudioService.playPop();
                setSelectedComponent(null);
              }}
              aria-label={translate("close")}
              className="w-10 h-10 rounded-full bg-background-dark hover:bg-primary text-primary-dark hover:text-background flex items-center justify-center shrink-0 transition-colors duration-300 ease-agency"
            >
              <FaTimes size={16} />
            </button>
          </div>

          {isSuccess ? (
            <div className="py-12 flex flex-col items-center justify-center text-center animate-fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <FaCheckCircle size={32} />
              </div>
              <h3 className="font-display text-2xl sm:text-3xl text-secondary font-bold mb-2">
                {translate("ratingSuccess")}
              </h3>
              <p className="text-sm sm:text-base text-secondary-light max-w-md">
                Seu banheiro foi gravado e já está visível no mapa de exploração.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* Quick Suggestions */}
              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-secondary-light mb-2">
                  Sugestões rápidas
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Shopping",
                    "Aeroporto",
                    "Café / Coworking",
                    "Restaurante",
                    "Posto de Estrada",
                    "Metrô / Trem",
                  ].map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handlePresetSelect(item)}
                      className="text-xs font-semibold bg-background-dark hover:bg-primary hover:text-background text-primary-dark border border-primary/15 px-3.5 py-1.5 rounded-full transition-colors duration-200 active:scale-95"
                    >
                      + {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Place Name Autocomplete & City */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-secondary mb-1.5">
                    Nome do Local *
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
                  <label className="block text-sm font-bold text-secondary mb-1.5">
                    Cidade ou Bairro
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={placeCity}
                      onChange={(e) => setPlaceCity(e.target.value)}
                      placeholder={translate("cityPlaceholder")}
                      className="min-w-0 w-full py-2.5 px-3.5 rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-4 focus:ring-primary/10 text-sm sm:text-base text-secondary bg-white focus:outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={handleGetCurrentLocation}
                      disabled={isLocating}
                      title="Usar minha localização atual (GPS)"
                      aria-label="Usar minha localização atual"
                      className="w-12 rounded-xl bg-background-dark hover:bg-primary hover:text-background border border-primary/25 text-primary-dark transition-colors flex items-center justify-center shrink-0 active:scale-95"
                    >
                      <FaMapMarkerAlt
                        className={isLocating ? "animate-bounce" : ""}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {selectedPlaceInfo && (
                <div className="bg-amber-50 border border-gold/40 rounded-xl py-2.5 px-3.5 text-xs sm:text-sm text-primary-dark flex items-center gap-2 min-w-0">
                  <FaCheck className="text-emerald-600 shrink-0" />
                  <span className="font-bold shrink-0">
                    {translate("selectedLocationBadge")}:
                  </span>
                  <span className="truncate">{selectedPlaceInfo}</span>
                </div>
              )}

              {/* Ratings */}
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

              {/* Comments */}
              <div>
                <label className="block text-sm font-bold text-secondary mb-1.5">
                  {translate("commentsLabel")}
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={translate("comments")}
                  className="w-full p-3.5 rounded-xl border-2 border-primary/25 focus:border-primary focus:ring-4 focus:ring-primary/10 text-sm sm:text-base text-secondary bg-white focus:outline-none transition-all resize-none"
                />
              </div>

              {errorMessage && (
                <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl border border-red-200 text-sm font-medium">
                  {errorMessage}
                </div>
              )}

              <button
                type="submit"
                className="group w-full pl-6 pr-2.5 py-2.5 rounded-full text-base sm:text-lg font-bold bg-primary hover:bg-primary-dark text-background shadow-[0_12px_28px_-8px_rgba(140,84,41,0.5)] transition-all duration-300 ease-agency active:scale-[0.98] flex items-center justify-between"
              >
                <span className="flex items-center gap-2.5">
                  <FaPoop className="text-gold-soft" />
                  <span>{translate("rate")}</span>
                </span>
                <span className="w-10 h-10 rounded-full bg-background/15 flex items-center justify-center transition-transform duration-300 ease-agency group-hover:translate-x-0.5">
                  <FaArrowRight size={13} />
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
