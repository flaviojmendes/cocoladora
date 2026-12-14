export type Point = { lat: number; lon: number };
export type Toilet = Point & {
  id: string;
  tags: Record<string, string>;
  community?: boolean;
  council?: string;
};

const rad = Math.PI / 180;
export function vector(from: Point, to: Point) {
  const a = from.lat * rad,
    b = to.lat * rad,
    d = (to.lon - from.lon) * rad;
  const h =
    Math.sin((b - a) / 2) ** 2 +
    Math.cos(a) * Math.cos(b) * Math.sin(d / 2) ** 2;
  const angle = Math.atan2(
    Math.sin(d) * Math.cos(b),
    Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d),
  );
  return {
    distance: 12742000 * Math.asin(Math.sqrt(Math.min(1, h))),
    bearing: (angle / rad + 360) % 360,
  };
}

export function categories(t: Toilet["tags"]) {
  const access = t.access || t["toilets:access"];
  return [
    ["public", "yes", "permissive"].includes(access)
      ? "public"
      : access === "customers"
        ? "customers"
        : "unknownAccess",
    t.fee === "yes" ? "paid" : t.fee === "no" ? "free" : "unknownFee",
    ...(t.wheelchair === "yes" ? ["accessible"] : []),
    ...(t.opening_hours === "24/7" ? ["24/7"] : []),
  ];
}

type Element = Partial<Point> & {
  type: string;
  id: number;
  center?: Point;
  tags?: Toilet["tags"];
};
export function parseElements(elements: Element[]): Toilet[] {
  return elements.flatMap((e) => {
    const { lat, lon } = e.center || e;
    const t = e.tags;
    if (
      typeof lat !== "number" ||
      typeof lon !== "number" ||
      !t ||
      t.amenity !== "toilets" ||
      [t.access, t["toilets:access"]].some(
        (a) => a && !["yes", "public", "permissive", "customers"].includes(a),
      ) ||
      ["no", "off", "closed"].includes(t.opening_hours) ||
      t.disused === "yes" ||
      t.construction === "yes"
    )
      return [];
    return [{ id: e.type + e.id, lat, lon, tags: t }];
  });
}

export function walkingUrl(p: Point) {
  return (
    "https://www.google.com/maps/dir/?api=1&travelmode=walking&dir_action=navigate&destination=" +
    encodeURIComponent(p.lat + "," + p.lon)
  );
}
