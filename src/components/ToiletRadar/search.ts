import { parseElements, Point, Toilet, vector } from "./nearby";

type Result = { toilets: Toilet[]; limited: boolean };
let cache: { point: Point; time: number; result: Result } | undefined;

async function json(url: string, signal: AbortSignal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener("abort", cancel);
  const timer = setTimeout(cancel, 6500);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw Error("Search unavailable");
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}

export async function search(
  point: Point,
  signal: AbortSignal,
  refresh: boolean,
): Promise<Result> {
  if (
    !refresh &&
    cache &&
    Date.now() - cache.time < 300000 &&
    vector(point, cache.point).distance < 500
  )
    return cache.result;

  // Round the search centre to a neighbourhood. GPS updates stay on the device.
  const lat = point.lat.toFixed(2),
    lon = point.lon.toFixed(2);
  const endpoint =
    import.meta.env.VITE_OVERPASS_URL ||
    "https://overpass.private.coffee/api/interpreter";
  const query =
    '[out:json][timeout:5];nwr["amenity"="toilets"](around:4000,' +
    lat +
    "," +
    lon +
    ");out center;";
  let result: Result;
  try {
    const data = await json(
      endpoint + "?data=" + encodeURIComponent(query),
      signal,
    );
    if (!Array.isArray(data.elements) || data.remark)
      throw Error("Incomplete results");
    result = { toilets: parseElements(data.elements), limited: false };
  } catch (error) {
    if (signal.aborted) throw error;
    // Photon indexes fewer features and does not provide fee/access tags.
    const data = await json(
      "https://photon.komoot.io/reverse?lon=" +
        lon +
        "&lat=" +
        lat +
        "&radius=4&limit=50&osm_tag=amenity:toilets",
      signal,
    );
    type Feature = {
      properties: Record<string, string>;
      geometry: { coordinates: number[] };
    };
    const toilets = (data.features as Feature[]).flatMap(
      ({ properties: p, geometry }) => {
        if (p.osm_key !== "amenity" || p.osm_value !== "toilets") return [];
        const [x, y] = geometry.coordinates;
        return [
          {
            id: p.osm_type + p.osm_id,
            lat: y,
            lon: x,
            tags: { name: p.name, "addr:street": p.street },
          },
        ];
      },
    );
    result = { toilets, limited: true };
  }
  if (!signal.aborted && !result.limited)
    cache = { point, time: Date.now(), result };
  return result;
}
