import { useLayoutEffect } from "react";
import L from "leaflet";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Point, Toilet } from "./nearby";

type Props = {
  origin: Point;
  target: Toilet;
  items: Toilet[];
  heading: number;
  reliable: boolean;
  near: boolean;
};

function Follow({ lat, lon, zoom }: Point & { zoom: number }) {
  const map = useMap();
  useLayoutEffect(() => {
    map.setView([lat, lon], zoom, { animate: false });
  }, [map, lat, lon, zoom]);
  return null;
}

// Use Leaflet's projection for both layers, including the nearest world copy
// when a destination is just across the date line.
function offset(origin: Point, point: Point) {
  const project = (p: Point) =>
    L.CRS.EPSG3857.latLngToPoint(L.latLng(p.lat, p.lon), 0);
  const delta = project(point).subtract(project(origin));
  delta.x -= Math.round(delta.x / 256) * 256;
  return delta;
}

export function RadarMap({
  origin,
  target,
  items,
  heading,
  reliable,
  near,
}: Props) {
  const delta = offset(origin, target);
  // Leave space for the pin regardless of the orientation of the phone.
  const radius = Math.hypot(delta.x, delta.y);
  const zoom = Math.max(
    0,
    Math.min(19, Math.floor(4 * Math.log2(84 / radius)) / 4),
  );
  const { x, y } = delta.multiplyBy(2 ** zoom);
  const angle = (Math.atan2(x, -y) * 180) / Math.PI;
  const rotation = { transform: `rotate(${-heading}deg)` };

  return (
    <div className="relative isolate h-64 overflow-hidden bg-paper-deep">
      {/* Cover the diagonal of the widest dialog even at 45 degrees. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex justify-center items-center pointer-events-none"
      >
        <div className="w-[560px] h-[560px] shrink-0" style={rotation}>
          <MapContainer
            className="w-full h-full"
            center={[origin.lat, origin.lon]}
            zoom={zoom}
            zoomSnap={0.25}
            zoomControl={false}
            attributionControl={false}
            keyboard={false}
            dragging={false}
            doubleClickZoom={false}
            scrollWheelZoom={false}
            touchZoom={false}
            boxZoom={false}
            zoomAnimation={false}
            fadeAnimation={false}
          >
            <TileLayer
              maxZoom={19}
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Follow {...origin} zoom={zoom} />
          </MapContainer>
        </div>
      </div>
      <svg
        aria-hidden="true"
        viewBox="-128 -128 256 256"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        {[36, 72, 108].map((r) => (
          <circle
            key={r}
            r={r}
            stroke="#392914"
            strokeWidth="1.5"
            strokeOpacity=".68"
            strokeDasharray={r === 108 ? undefined : "4 4"}
            fill={r === 108 ? "#f3c86a16" : "none"}
          />
        ))}
        <g transform={`rotate(${-heading})`}>
          {reliable &&
            items
              .slice(0, 20)
              .filter((t) => t.id !== target.id)
              .map((t) => {
                const p = offset(origin, t).multiplyBy(2 ** zoom);
                return (
                  <circle
                    key={t.id}
                    cx={p.x}
                    cy={p.y}
                    r="5"
                    stroke="#1e1814"
                    strokeWidth="2"
                    fill="white"
                  />
                );
              })}
          {reliable && !near && (
            <>
              <path d={`M0 0L${x} ${y}`} stroke="white" strokeWidth="6" />
              <path
                d={`M0 0L${x} ${y}`}
                stroke="#1e1814"
                strokeWidth="3"
                strokeDasharray="6 4"
              />
            </>
          )}
          <g transform={`translate(${x} ${y}) rotate(${heading})`}>
            <path
              d="M0 0L-12 -13a16 16 0 1 1 24 0Z"
              fill="#f3c86a"
              stroke="#1e1814"
              strokeWidth="2.5"
            />
            <text
              y="-19"
              textAnchor="middle"
              fontWeight="900"
              fontSize="12"
              fill="#1e1814"
            >
              WC
            </text>
          </g>
          {reliable && !near ? (
            <path
              transform={`rotate(${angle})`}
              d="M0 -18L13 13L0 8L-13 13Z"
              fill="#1e1814"
              stroke="white"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          ) : (
            <circle r="7" fill="#1e1814" stroke="white" strokeWidth="3" />
          )}
        </g>
      </svg>
      <div
        className="absolute left-2 top-2 rounded-full bg-ink text-white font-typewriter text-xs w-10 h-10 flex flex-col items-center justify-center"
        style={rotation}
        aria-hidden="true"
      >
        <span className="text-gold-soft leading-3">▲</span>
        <span style={{ transform: `rotate(${heading}deg)` }}>N</span>
      </div>
      <a
        className="absolute bottom-0 right-0 text-[11px] bg-white/90 px-1 text-ink underline"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
      >
        © OpenStreetMap contributors
      </a>
    </div>
  );
}
