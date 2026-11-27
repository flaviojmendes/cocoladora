import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { Place } from "../../entities/Place";
import "leaflet/dist/leaflet.css";
import { Modal } from "../Modal";
import { Location } from "../../entities/Location";
import {
  FaCheckSquare,
  FaMapMarkedAlt,
  FaRegSquare,
  FaToiletPaper,
  FaMapMarkerAlt,
  FaSearchPlus,
} from "react-icons/fa";
import { translate } from "../../languages/translator";
import { PlaceAutocomplete } from "../PlaceAutocomplete";
import { AutocompletePlace } from "../../services/geocoding";
import { AudioService } from "../../utils/audio";
import { clusterInView, MapBounds } from "../../utils/mapClusters";

const mapFillStyle = {
  width: "100%",
  height: "100%",
  zIndex: 1,
};

const ratedIcon = new L.Icon({
  iconUrl: "/sam.webp",
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -38],
  className: "drop-shadow-md",
});

const poopIcon = new L.Icon({
  iconUrl: "/caco.webp",
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -38],
  className: "drop-shadow-md",
});

const clusterIconCache = new Map<string, L.DivIcon>();

function getClusterIcon(count: number, kind: "poop" | "rated"): L.DivIcon {
  const size = count > 99 ? 48 : count > 20 ? 42 : 36;
  const key = `${kind}-${count}-${size}`;
  const cached = clusterIconCache.get(key);
  if (cached) return cached;

  const icon = L.divIcon({
    html: `<div class="cluster-pin cluster-${kind}" style="width:${size}px;height:${size}px">${count}</div>`,
    className: "cocoladora-cluster",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
  clusterIconCache.set(key, icon);
  return icon;
}

function SetViewOnce({
  coords,
}: {
  coords: { lat: number; lng: number } | null;
}) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (!coords || done.current) return;
    done.current = true;
    map.setView(coords, Math.max(map.getZoom(), 10));
  }, [coords, map]);
  return null;
}

function MapPanController({
  targetCoords,
  zoom,
}: {
  targetCoords: { lat: number; lng: number } | null;
  zoom?: number;
}) {
  const map = useMap();
  useEffect(() => {
    if (targetCoords) {
      map.flyTo([targetCoords.lat, targetCoords.lng], zoom || 14, {
        duration: 1.2,
      });
    }
  }, [targetCoords, zoom, map]);
  return null;
}

type JitteredLocation = Location & { displayLat: number; displayLng: number };

function ClusteredLayers({
  locations,
  places,
  showCalculated,
  showRated,
  onSelectLocation,
  onSelectPlace,
}: {
  locations: JitteredLocation[];
  places: Place[];
  showCalculated: boolean;
  showRated: boolean;
  onSelectLocation: (loc: Location, siblings?: Location[]) => void;
  onSelectPlace: (place: Place, siblings?: Place[]) => void;
}) {
  const map = useMap();
  const [view, setView] = useState<{ zoom: number; bounds: MapBounds }>(() => {
    const b = map.getBounds();
    return {
      zoom: map.getZoom(),
      bounds: {
        south: b.getSouth(),
        north: b.getNorth(),
        west: b.getWest(),
        east: b.getEast(),
      },
    };
  });

  useEffect(() => {
    const update = () => {
      const b = map.getBounds();
      setView({
        zoom: map.getZoom(),
        bounds: {
          south: b.getSouth(),
          north: b.getNorth(),
          west: b.getWest(),
          east: b.getEast(),
        },
      });
    };
    map.on("moveend", update);
    map.on("zoomend", update);
    return () => {
      map.off("moveend", update);
      map.off("zoomend", update);
    };
  }, [map]);

  const locationClusters = useMemo(() => {
    if (!showCalculated) return [];
    return clusterInView(
      locations.map((loc) => ({
        lat: loc.displayLat,
        lng: loc.displayLng,
        data: loc,
      })),
      view.zoom,
      view.bounds
    );
  }, [locations, showCalculated, view]);

  const placeClusters = useMemo(() => {
    if (!showRated) return [];
    return clusterInView(
      places.map((place) => ({
        lat: Number(place.latitude) || 0,
        lng: Number(place.longitude) || 0,
        data: place,
      })),
      view.zoom,
      view.bounds
    );
  }, [places, showRated, view]);

  const handleLocationClusterClick = useCallback(
    (count: number, lat: number, lng: number, items: Location[]) => {
      if (count === 1) {
        onSelectLocation(items[0]);
        return;
      }
      if (view.zoom < 16) {
        map.flyTo([lat, lng], Math.min(view.zoom + 2, 16), { duration: 0.6 });
        return;
      }
      onSelectLocation(items[0], items);
    },
    [map, onSelectLocation, view.zoom]
  );

  const handlePlaceClusterClick = useCallback(
    (count: number, lat: number, lng: number, items: Place[]) => {
      if (count === 1) {
        onSelectPlace(items[0]);
        return;
      }
      if (view.zoom < 16) {
        map.flyTo([lat, lng], Math.min(view.zoom + 2, 16), { duration: 0.6 });
        return;
      }
      onSelectPlace(items[0], items);
    },
    [map, onSelectPlace, view.zoom]
  );

  return (
    <>
      {locationClusters.map((cluster) => (
        <Marker
          key={`loc-cluster-${cluster.id}`}
          position={{ lat: cluster.lat, lng: cluster.lng }}
          icon={
            cluster.count === 1
              ? poopIcon
              : getClusterIcon(cluster.count, "poop")
          }
          eventHandlers={{
            click: () =>
              handleLocationClusterClick(
                cluster.count,
                cluster.lat,
                cluster.lng,
                cluster.items.map((i) => i.data)
              ),
          }}
        />
      ))}

      {placeClusters.map((cluster) => (
        <Marker
          key={`place-cluster-${cluster.id}`}
          position={{ lat: cluster.lat, lng: cluster.lng }}
          icon={
            cluster.count === 1
              ? ratedIcon
              : getClusterIcon(cluster.count, "rated")
          }
          eventHandlers={{
            click: () =>
              handlePlaceClusterClick(
                cluster.count,
                cluster.lat,
                cluster.lng,
                cluster.items.map((i) => i.data)
              ),
          }}
        />
      ))}
    </>
  );
}

interface GoogleMapComponentProps {
  locations: Location[];
  places: { [key: string]: Place };
}

export function GoogleMapComponent({
  locations,
  places,
}: GoogleMapComponentProps) {
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const [clickedLocation, setClickedLocation] = useState<
    Place | Location | null
  >(null);
  const [clusterSiblings, setClusterSiblings] = useState<
    (Place | Location)[] | null
  >(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [displayMarkers, setDisplayMarkers] = useState({
    calculated: true,
    rated: true,
  });

  const [searchedPlace, setSearchedPlace] = useState<AutocompletePlace | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [mapTarget, setMapTarget] = useState<{
    lat: number;
    lng: number;
  } | null>(null);

  const handleSelectMapPlace = (place: AutocompletePlace) => {
    AudioService.playPop();
    setSearchedPlace(place);
    setSearchQuery(place.name);
    setMapTarget({ lat: place.latitude, lng: place.longitude });
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        () => {
          setUserLocation({ lat: -23.5505, lng: -46.6333 });
        }
      );
    } else {
      setUserLocation({ lat: -23.5505, lng: -46.6333 });
    }
  }, []);

  const defaultCenter = { lat: -23.5505, lng: -46.6333 };
  const center = userLocation || defaultCenter;

  const isPlace = (item: Place | Location | null): item is Place => {
    return item !== null && (item as Place).cleanRating !== undefined;
  };

  const isLocation = (item: Place | Location | null): item is Location => {
    return item !== null && (item as Location).totalearned !== undefined;
  };

  const jitteredLocations = useMemo(() => {
    const coordCounts: { [key: string]: number } = {};
    return locations.map((loc) => {
      const lat = Number(loc.latitude) || 0;
      const lng = Number(loc.longitude) || 0;
      const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
      const index = coordCounts[key] || 0;
      coordCounts[key] = index + 1;

      if (index === 0) {
        return { ...loc, displayLat: lat, displayLng: lng };
      }

      const angle = (index * 137.5 * Math.PI) / 180;
      const radius = 0.0006 * Math.sqrt(index);
      return {
        ...loc,
        displayLat: lat + radius * Math.cos(angle),
        displayLng: lng + radius * Math.sin(angle),
      };
    });
  }, [locations]);

  const openDetail = (
    item: Place | Location,
    siblings?: (Place | Location)[]
  ) => {
    setClickedLocation(item);
    setClusterSiblings(siblings && siblings.length > 1 ? siblings : null);
    setIsModalOpen(true);
  };

  const renderRatingBar = (score: number = 0) => {
    return (
      <div className="flex items-center justify-center gap-1 mt-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <FaToiletPaper
            key={i}
            size={16}
            className={i <= score ? "text-gold" : "text-[#ddd2bc]"}
          />
        ))}
        <span className="font-typewriter text-sm text-primary-dark font-bold ml-1 tabular-nums">
          {score}/5
        </span>
      </div>
    );
  };

  const placesList = Object.values(places || {});

  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6">
      <div className="bezel-outer">
        <div className="bezel-inner text-secondary p-5 sm:p-8 lg:p-10">
          {/* Header + Mobile-Safe Wrapping Filter Controls */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between pb-5 border-b border-primary/15 mb-6 gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-typewriter uppercase tracking-[0.2em] text-primary font-bold mb-1.5">
                <FaMapMarkedAlt />
                <span>MAPA GLOBAL EM TEMPO REAL</span>
              </span>
              <h2 className="font-display text-2xl sm:text-4xl text-secondary font-bold leading-tight tracking-tight">
                {translate("exploreMapTitle")}
              </h2>
              <p className="text-sm sm:text-base text-secondary-light mt-1 max-w-xl">
                {translate("exploreSubtitle")}
              </p>
            </div>

            {/* Responsive Wrapping Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => {
                  AudioService.playPop();
                  setDisplayMarkers((prev) => ({
                    ...prev,
                    calculated: !prev.calculated,
                  }));
                }}
                className={`flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold border transition-all duration-300 ease-agency active:scale-95 ${
                  displayMarkers.calculated
                    ? "bg-primary text-background border-primary shadow-sm"
                    : "bg-background-dark/80 text-secondary border-primary/15 hover:border-primary/40"
                }`}
              >
                {displayMarkers.calculated ? (
                  <FaCheckSquare size={13} className="shrink-0" />
                ) : (
                  <FaRegSquare size={13} className="shrink-0" />
                )}
                <img
                  src="/caco.webp"
                  alt="Pausas"
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span className="truncate">{translate("calculatedSessions")}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full font-typewriter tabular-nums shrink-0 ${
                    displayMarkers.calculated
                      ? "bg-background/20 text-background"
                      : "bg-primary/10 text-primary-dark"
                  }`}
                >
                  {locations.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  AudioService.playPop();
                  setDisplayMarkers((prev) => ({
                    ...prev,
                    rated: !prev.rated,
                  }));
                }}
                className={`flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-bold border transition-all duration-300 ease-agency active:scale-95 ${
                  displayMarkers.rated
                    ? "bg-primary text-background border-primary shadow-sm"
                    : "bg-background-dark/80 text-secondary border-primary/15 hover:border-primary/40"
                }`}
              >
                {displayMarkers.rated ? (
                  <FaCheckSquare size={13} className="shrink-0" />
                ) : (
                  <FaRegSquare size={13} className="shrink-0" />
                )}
                <img
                  src="/sam.webp"
                  alt="Avaliados"
                  className="w-5 h-5 object-contain shrink-0"
                />
                <span className="truncate">{translate("ratedBathrooms")}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full font-typewriter tabular-nums shrink-0 ${
                    displayMarkers.rated
                      ? "bg-background/20 text-background"
                      : "bg-primary/10 text-primary-dark"
                  }`}
                >
                  {placesList.length}
                </span>
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mb-4">
            <PlaceAutocomplete
              value={searchQuery}
              onChange={(val) => {
                setSearchQuery(val);
                if (!val) setSearchedPlace(null);
              }}
              onSelectPlace={handleSelectMapPlace}
              userLat={center.lat}
              userLng={center.lng}
              placeholder={translate("searchMapPlaceholder")}
            />

            {searchedPlace && (
              <div className="mt-2 py-2 px-3.5 bg-amber-50 rounded-xl border border-gold/40 flex items-center justify-between gap-2 text-xs sm:text-sm text-primary-dark">
                <span className="flex items-center gap-1.5 min-w-0">
                  <FaMapMarkerAlt className="text-primary shrink-0" />
                  <strong className="truncate">{searchedPlace.name}</strong>
                  <span className="hidden sm:inline text-secondary-light truncate">
                    — {searchedPlace.fullAddress}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    AudioService.playPop();
                    setSearchedPlace(null);
                    setSearchQuery("");
                  }}
                  className="text-primary hover:text-primary-dark font-semibold underline text-xs shrink-0 cursor-pointer"
                >
                  Limpar
                </button>
              </div>
            )}
          </div>

          {/* Responsive Height Map Frame */}
          <div className="h-[360px] sm:h-[460px] lg:h-[520px] w-full rounded-2xl overflow-hidden border-2 border-primary/20 shadow-inner relative">
            <MapContainer
              style={mapFillStyle}
              center={center}
              zoom={4}
              scrollWheelZoom={false}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />

              <SetViewOnce coords={userLocation} />
              <MapPanController targetCoords={mapTarget} zoom={14} />

              {searchedPlace && (
                <Marker
                  position={{
                    lat: searchedPlace.latitude,
                    lng: searchedPlace.longitude,
                  }}
                >
                  <Popup>
                    <div className="p-1">
                      <strong className="text-primary-dark block text-sm font-bold">
                        {searchedPlace.name}
                      </strong>
                      <span className="text-xs text-secondary-light block mt-0.5">
                        {searchedPlace.fullAddress}
                      </span>
                    </div>
                  </Popup>
                </Marker>
              )}

              <ClusteredLayers
                locations={jitteredLocations}
                places={placesList}
                showCalculated={displayMarkers.calculated}
                showRated={displayMarkers.rated}
                onSelectLocation={(loc, siblings) => openDetail(loc, siblings)}
                onSelectPlace={(place, siblings) => openDetail(place, siblings)}
              />
            </MapContainer>
          </div>

          {(placesList.length > 0 || locations.length > 0) && (
            <p className="mt-3.5 flex items-center justify-center gap-2 text-center text-xs sm:text-sm text-secondary-light">
              <FaSearchPlus className="text-primary shrink-0" />
              <span>{translate("mapZoomHint")}</span>
            </p>
          )}

          {placesList.length === 0 && locations.length === 0 && (
            <div className="mt-4 py-3 px-4 bg-background-dark/80 rounded-xl border border-primary/15 text-center text-secondary-light text-sm">
              Nenhum ponto registrado no mapa ainda. Calcule uma pausa ou avalie
              um banheiro para adicionar o primeiro marcador.
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setClickedLocation(null);
          setClusterSiblings(null);
        }}
        title={
          clusterSiblings
            ? `${clusterSiblings.length} ${translate("mapClusterTitle")}`
            : clickedLocation && isPlace(clickedLocation)
            ? clickedLocation.name || "Banheiro Avaliado"
            : clickedLocation && isLocation(clickedLocation)
            ? clickedLocation.city || "Sessão no Trono"
            : "Detalhes do Local"
        }
      >
        {clusterSiblings && (
          <div className="flex flex-col gap-2 max-h-80 overflow-y-auto mb-2">
            {clusterSiblings.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  AudioService.playPop();
                  setClickedLocation(item);
                  setClusterSiblings(null);
                }}
                className="text-left bg-white p-3.5 rounded-xl border border-primary/15 hover:border-primary text-secondary transition-colors flex items-center justify-between gap-2"
              >
                {isPlace(item) ? (
                  <span className="font-bold text-primary-dark truncate">
                    {item.name || "Banheiro"}
                  </span>
                ) : (
                  <>
                    <span className="font-bold text-primary-dark truncate">
                      {item.city || "Sessão"}
                    </span>
                    <span className="font-typewriter text-sm font-bold text-primary shrink-0 tabular-nums">
                      {item.totalearned}
                    </span>
                  </>
                )}
              </button>
            ))}
          </div>
        )}

        {!clusterSiblings && clickedLocation && isPlace(clickedLocation) && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-background-dark/70 p-4 rounded-2xl border border-primary/15">
              <div className="flex flex-col items-center text-center p-2">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary-light">
                  {translate("cleaness")}
                </span>
                {renderRatingBar(clickedLocation.cleanRating)}
              </div>

              <div className="flex flex-col items-center text-center p-2 border-y sm:border-y-0 sm:border-x border-primary/15">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary-light">
                  {translate("facilities")}
                </span>
                {renderRatingBar(clickedLocation.facilitiesRating)}
              </div>

              <div className="flex flex-col items-center text-center p-2">
                <span className="text-xs font-bold uppercase tracking-wider text-secondary-light">
                  {translate("privacy")}
                </span>
                {renderRatingBar(clickedLocation.privacyRating)}
              </div>
            </div>

            <div>
              <h4 className="font-display text-lg text-secondary font-bold mb-2">
                {translate("commentsLabel")}
              </h4>
              <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                {clickedLocation.notes &&
                Array.isArray(clickedLocation.notes) ? (
                  clickedLocation.notes.map((note, i) => (
                    <div
                      key={i}
                      className="bg-white p-3.5 rounded-xl border border-primary/15 text-sm text-secondary leading-relaxed"
                    >
                      <span className="text-primary-dark font-bold mr-2">
                        {translate("anonymous")}
                      </span>
                      “{note}”
                    </div>
                  ))
                ) : typeof clickedLocation.notes === "string" ? (
                  <div className="bg-white p-3.5 rounded-xl border border-primary/15 text-sm text-secondary">
                    “{clickedLocation.notes}”
                  </div>
                ) : (
                  <p className="text-sm text-secondary-light italic">
                    Nenhum comentário adicionado ainda.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {!clusterSiblings && clickedLocation && isLocation(clickedLocation) && (
          <div className="flex flex-col gap-4 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center">
              <img
                src="/caco.webp"
                alt="Pausa"
                className="w-12 h-12 object-contain"
              />
            </div>

            <div className="bg-background-dark/80 p-4 rounded-2xl border border-primary/15">
              <span className="text-xs font-bold uppercase tracking-wider text-secondary-light block">
                {translate("totalEarned")}
              </span>
              <span className="font-display text-3xl sm:text-4xl text-primary font-bold tabular-nums">
                {clickedLocation.totalearned}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-secondary font-typewriter text-sm">
              <div className="bg-white p-3 rounded-xl border border-primary/15">
                <span className="text-[11px] text-secondary-light block">
                  {translate("start")}
                </span>
                <span className="font-bold text-primary tabular-nums">
                  {clickedLocation.timestarted || "-"}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-primary/15">
                <span className="text-[11px] text-secondary-light block">
                  {translate("end")}
                </span>
                <span className="font-bold text-primary tabular-nums">
                  {clickedLocation.timeended || "-"}
                </span>
              </div>
            </div>

            {clickedLocation.day && (
              <span className="text-xs font-typewriter text-secondary-light tabular-nums">
                Data: {clickedLocation.day}
              </span>
            )}
          </div>
        )}
      </Modal>
    </section>
  );
}

export default GoogleMapComponent;
