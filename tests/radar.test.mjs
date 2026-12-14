// Run with node --test tests/radar.test.mjs on Node 22.18+.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  vector,
  categories,
  parseElements,
  walkingUrl,
} from "../src/components/ToiletRadar/nearby.ts";

test("shortest bearings cross north and the date line", () => {
  const origin = { lat: 0, lon: 179.999 };
  const east = vector(origin, { lat: 0, lon: -179.999 });
  assert.equal(east.bearing, 90);
  assert.equal(Math.round(east.distance), 222);
  assert.equal(vector(origin, { ...origin, lat: 0.001 }).bearing, 0);
  assert.equal(vector(origin, origin).distance, 0);
});

test("fees and access are independent and missing values stay unknown", () => {
  assert.deepEqual(categories({ access: "yes", fee: "yes" }), [
    "public",
    "paid",
  ]);
  assert.deepEqual(categories({ access: "customers", fee: "no" }), [
    "customers",
    "free",
  ]);
  assert.deepEqual(categories({}), ["unknownAccess", "unknownFee"]);
  assert.deepEqual(categories({ wheelchair: "yes", opening_hours: "24/7" }), [
    "unknownAccess",
    "unknownFee",
    "accessible",
    "24/7",
  ]);
});

test("exclude restricted, closed and unlocated facilities and use building centres", () => {
  const tags = { amenity: "toilets" };
  const node = { type: "node", id: 1, lat: 2, lon: 3, tags };
  const building = { type: "way", id: 2, center: { lat: 0, lon: 0 }, tags };
  const result = parseElements([
    node,
    building,
    { type: "node", id: 3, tags },
    { ...node, tags: { ...tags, access: "private" } },
    { ...node, tags: { ...tags, "toilets:access": "no" } },
    { ...node, tags: { ...tags, opening_hours: "off" } },
  ]);
  assert.deepEqual(
    result.map((t) => t.id),
    ["node1", "way2"],
  );
  const params = new URL(walkingUrl(result[1])).searchParams;
  assert.equal(params.get("destination"), "0,0");
  assert.equal(params.get("travelmode"), "walking");
  assert.equal(params.get("dir_action"), "navigate");
});
