import { useEffect, useRef, useState } from "react";
import {
  FaLocationArrow,
  FaWalking,
  FaTimes,
  FaCrosshairs,
} from "react-icons/fa";
import { Place } from "../../entities/Place";
import { getCurrentLanguage } from "../../languages/translator";
import { categories, Point, Toilet, vector, walkingUrl } from "./nearby";
import { useCompass, usePosition, useScreen } from "./sensors";
import { search } from "./search";
import dublin from "./dublin.json";
import { en, pt } from "./copy";

// Dublin City Council, Find a Public Toilet. The directory is a
// snapshot. Old schedules are omitted, and the original source is linked.
const council: Toilet[] = dublin.map(({ lat, lon, name, url }, i) => ({
  id: "dcc-" + i,
  lat,
  lon,
  tags: { name, access: "public" },
  council: "https://www.dublincity.ie" + url,
}));
const filters = [
  "all",
  "public",
  "free",
  "paid",
  "customers",
  "accessible",
  "24/7",
] as const;
type Filter = (typeof filters)[number];
type Props = { places: Record<string, Place> };
const format = (m: number) =>
  m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(2) + " km";

export function ToiletRadar({ places }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="press-btn bg-gold text-ink rounded-xl flex items-center justify-center gap-2 font-bold text-sm px-4 py-3"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <FaCrosshairs />
        {getCurrentLanguage() === "pt" ? pt.title : en.title}
      </button>
      {open && <Finder places={places} close={() => setOpen(false)} />}
    </>
  );
}

function Finder({ places, close }: Props & { close: () => void }) {
  const copy = getCurrentLanguage() === "pt" ? pt : en;
  const dialog = useRef<HTMLDialogElement>(null);
  const [retry, setRetry] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, select] = useState<Toilet>();
  const [locked, setLocked] = useState(false);
  const [center, setCenter] = useState<Point>();
  const [results, setResults] = useState<Toilet[]>([]);
  const [status, setStatus] = useState<
    "searching" | "limited" | "offline" | ""
  >("searching");
  const [keep, setKeep] = useState(true);
  const [compassError, setCompassError] = useState(false);
  const { fix, error } = usePosition(retry);
  const compass = useCompass();
  const awake = useScreen(keep);
  const request = (
    window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>;
    }
  )?.requestPermission;

  useEffect(() => {
    const el = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  useEffect(() => {
    if (fix && (!center || vector(fix, center).distance > 800)) setCenter(fix);
  }, [fix, center]);
  useEffect(() => {
    if (!center) return;
    const controller = new AbortController();
    setStatus("searching");
    search(center, controller.signal, retry > 0)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResults(data.toilets);
        setStatus(data.limited ? "limited" : "");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("offline");
      });
    return () => controller.abort();
  }, [center, retry]);

  const community = Object.entries(places).map(
    ([id, p]): Toilet => ({
      id: "place-" + id,
      lat: p.latitude,
      lon: p.longitude,
      community: true,
      tags: { name: p.name || "" },
    }),
  );
  const directory =
    fix && vector(fix, { lat: 53.35, lon: -6.26 }).distance < 15000
      ? council.filter((t) => !results.some((r) => vector(t, r).distance < 30))
      : [];
  const items = fix
    ? [...results, ...directory, ...community]
        .map((t) => ({ ...t, ...vector(fix, t) }))
        .filter(
          (t) =>
            t.distance <= 3000 &&
            (filter === "all" || categories(t.tags).includes(filter)),
        )
        .sort((a, b) => a.distance - b.distance)
    : [];
  // Hold a destination through GPS jitter. Allow the initial search to finish
  // before locking a community result, unless the user picked it explicitly.
  const first = items[0];
  const destination =
    selected && (items.find((t) => t.id === selected.id) || selected);
  const target =
    destination && fix
      ? { ...destination, ...vector(fix, destination) }
      : first;
  useEffect(() => {
    if (
      !selected &&
      first &&
      status !== "searching" &&
      !error &&
      fix &&
      fix.accuracy <= 65
    )
      select(first);
    if (!locked && selected && fix && vector(fix, selected).distance > 3000)
      select(undefined);
  }, [selected, first, status, locked, fix, error]);
  const heading = compass ?? fix?.course ?? 0;
  const reliable = fix && !error && fix.accuracy <= 65;
  const near =
    reliable &&
    target &&
    target.distance <= Math.max(12, Math.min(25, fix.accuracy));
  const name = (t: Toilet) =>
    t.tags.name || t.tags["addr:street"] || t.tags.operator || copy.toilet;
  const labels = (t: Toilet) =>
    categories(t.tags)
      .map((k) => copy[k as keyof typeof copy])
      .join(" · ");
  const alert = error || (!fix ? "locating" : status);
  const directions = [
    "N",
    "NE",
    "E",
    "SE",
    "S",
    "S" + copy.west,
    copy.west,
    "N" + copy.west,
  ];
  const scale = target ? Math.max(50, Math.ceil(target.distance / 50) * 50) : 1;
  function choose(t: Toilet) {
    setLocked(true);
    select(t);
    dialog.current?.scrollTo(0, 0);
  }

  return (
    <dialog
      ref={dialog}
      onCancel={close}
      aria-labelledby="finder-title"
      className="m-auto w-full max-w-lg max-h-[100dvh] sm:max-h-[94dvh] sm:rounded-2xl bg-paper text-ink backdrop:bg-ink/70 overscroll-contain"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between bg-paper border-b-2 border-ink px-4 py-1">
        <h2 id="finder-title" className="font-display font-bold text-2xl">
          {copy.title}
        </h2>
        <button onClick={close} aria-label={copy.close} className="p-3">
          <FaTimes />
        </button>
      </div>
      <div className="p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {filters.map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setLocked(false);
                select(undefined);
              }}
              className="border border-ink rounded-full font-bold text-xs px-2.5 py-2 bg-background aria-pressed:bg-ink aria-pressed:text-white"
            >
              {copy[f]}
            </button>
          ))}
        </div>
        {alert && (
          <div
            role="status"
            className="text-sm font-bold flex gap-2 items-center justify-between"
          >
            {copy[alert as keyof typeof copy]}
            {(error || status === "offline" || status === "limited") && (
              <button
                onClick={() => {
                  if (!locked) select(undefined);
                  setStatus("searching");
                  setRetry((r) => r + 1);
                }}
                className="underline p-1 shrink-0"
              >
                {copy.retry}
              </button>
            )}
          </div>
        )}
        {fix && target && (
          <div className="print-sheet-sm overflow-hidden">
            <div className="bg-espresso text-paper flex items-center gap-3 p-3">
              <svg
                viewBox="-110 -110 220 220"
                className="w-[46%] max-w-[190px] shrink-0"
                aria-hidden="true"
              >
                {[30, 60, 90].map((r) => (
                  <circle
                    key={r}
                    r={r}
                    fill="none"
                    stroke="#958572"
                    strokeDasharray={r === 90 ? undefined : "3 4"}
                  />
                ))}
                <g transform={`rotate(${-heading})`}>
                  <path d="M-90 0H90 M0 -90V90" stroke="#756350" />
                  {["N", "E", "S", copy.west].map((d, i) => (
                    <g
                      key={d}
                      transform={`rotate(${90 * i}) translate(0 -101) rotate(${heading - 90 * i})`}
                    >
                      <text
                        y="5"
                        textAnchor="middle"
                        fill={i ? "#FFFDF7" : "#F3C86A"}
                        fontSize="16"
                        fontWeight="bold"
                      >
                        {d}
                      </text>
                    </g>
                  ))}
                  {reliable && !near && (
                    <>
                      {items
                        .slice(0, 20)
                        .filter(
                          (t) => t.distance <= scale && t.id !== target.id,
                        )
                        .map((t) => (
                          <circle
                            key={t.id}
                            transform={`rotate(${t.bearing})`}
                            cy={(-84 * t.distance) / scale}
                            r="4"
                            fill="#fffdf7"
                          />
                        ))}
                      <g transform={`rotate(${target.bearing})`}>
                        <path
                          d={`M0 0V-${Math.max(33, (84 * target.distance) / scale)}`}
                          stroke="#F3C86A"
                          strokeWidth="3"
                          strokeDasharray="5 4"
                        />
                        <circle
                          cy={-Math.max(33, (84 * target.distance) / scale)}
                          r="9"
                          stroke="#F3C86A"
                          fill="#1E1814"
                          strokeWidth="4"
                        />
                        <path
                          d="M0 -23 L14 16 L0 10 L-14 16 Z"
                          fill="#F3C86A"
                          stroke="#1E1814"
                          strokeWidth="2"
                        />
                      </g>
                    </>
                  )}
                </g>
                {(!reliable || near) && <circle r="10" fill="#F3C86A" />}
              </svg>
              <div className="min-w-0">
                <div className="text-gold-soft font-display text-3xl font-bold">
                  {format(target.distance)}
                </div>
                <div className="text-xs">{copy.line}</div>
                <div className="font-bold my-2">
                  {!reliable
                    ? error
                      ? "GPS —"
                      : copy.weak
                    : near
                      ? copy.near
                      : directions[Math.round(target.bearing / 45) % 8] +
                        " · " +
                        (Math.round(target.bearing) % 360) +
                        "°"}
                </div>
                <div className="text-xs">
                  {compass != null
                    ? copy.heading
                    : fix.course != null
                      ? copy.course
                      : copy.north}
                </div>
                <div className="font-typewriter text-xs">
                  GPS ±{Math.ceil(fix.accuracy)} m
                </div>
              </div>
            </div>
            <div className="p-3 space-y-1 text-sm break-words">
              <h3 className="font-display text-xl font-bold">{name(target)}</h3>
              {target.tags.name && target.tags["addr:street"] && (
                <p>{target.tags["addr:street"]}</p>
              )}
              <p className="font-bold text-primary">
                {labels(target)} {target.tags.charge}
              </p>
              <p>
                {target.tags.opening_hours || copy.hours} ·{" "}
                {target.council ? (
                  <a
                    href={target.council}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    Dublin City Council · 2026
                  </a>
                ) : target.community ? (
                  copy.community
                ) : (
                  "OpenStreetMap"
                )}
              </p>
              {target.tags.description && <p>{target.tags.description}</p>}
              <div className="flex pt-2 gap-3">
                <a
                  className="press-btn bg-gold text-base font-bold flex items-center justify-center gap-2 py-3 rounded-xl flex-1"
                  href={walkingUrl(target)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FaWalking />
                  {copy.walk}
                </a>
                {items.length > 1 && (
                  <button
                    className="p-3 rounded-xl border-2 border-ink"
                    aria-label={copy.next}
                    onClick={() =>
                      choose(
                        items[
                          (items.findIndex((i) => i.id === target.id) + 1) %
                            items.length
                        ],
                      )
                    }
                  >
                    →
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
        {fix && !target && status !== "searching" && (
          <p role="status">{copy.empty}</p>
        )}
        <div className="flex items-center justify-between flex-wrap text-sm gap-2">
          <a
            href="https://www.google.com/maps/search/?api=1&query=public%20toilets%20near%20me"
            target="_blank"
            rel="noreferrer"
            className="underline font-bold py-2"
          >
            {copy.maps}
          </a>
          <label className="flex items-center gap-2 py-2">
            <input
              type="checkbox"
              checked={keep && !!navigator.wakeLock}
              disabled={!navigator.wakeLock}
              onChange={(e) => setKeep(e.target.checked)}
            />
            <span>
              {copy.awake}
              {keep && !awake && <small className="block">{copy.sleep}</small>}
            </span>
          </label>
        </div>
        {request && compass == null && (
          <button
            className="underline text-sm"
            onClick={async () => {
              try {
                setCompassError(
                  (await request.call(window.DeviceOrientationEvent)) !==
                    "granted",
                );
              } catch {
                setCompassError(true);
              }
            }}
          >
            {compassError ? copy.compassError : copy.compass}
          </button>
        )}
        <p className="text-xs text-secondary-light">{copy.note}</p>
        {!!items.length && (
          <>
            <h3 className="font-display text-lg font-bold">
              {copy.nearby} · {items.length}
            </h3>
            <div className="divide-y divide-ink/25">
              {items.map((t) => (
                <button
                  key={t.id}
                  onClick={() => choose(t)}
                  aria-pressed={target?.id === t.id}
                  className="w-full flex items-center text-left gap-3 p-3 aria-pressed:bg-gold-soft hover:bg-paper-deep"
                >
                  {reliable && (
                    <FaLocationArrow
                      className="shrink-0"
                      style={{
                        transform:
                          "rotate(" + (t.bearing - heading - 45) + "deg)",
                      }}
                    />
                  )}
                  <span className="flex-1 min-w-0 break-words font-bold">
                    {name(t)}
                    <span className="block text-xs font-normal">
                      {labels(t)}
                    </span>
                  </span>
                  <span className="font-typewriter text-sm">
                    {format(t.distance)}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
        <p className="text-xs text-secondary-light">
          {copy.privacy}{" "}
          <a
            className="underline"
            target="_blank"
            rel="noreferrer"
            href="https://www.openstreetmap.org/copyright"
          >
            © OpenStreetMap contributors
          </a>
          {!!directory.length && (
            <>
              {" "}
              ·{" "}
              <a
                className="underline"
                href="https://www.dublincity.ie/find/public-toilet"
                target="_blank"
                rel="noreferrer"
              >
                © Dublin City Council · 2026
              </a>
            </>
          )}
        </p>
      </div>
    </dialog>
  );
}
