import { useEffect, useState } from "react";
import { Point } from "./nearby";

type Fix = Point & { accuracy: number; time: number; course: number | null };

export function usePosition(retry: number) {
  const [fix, setFix] = useState<Fix>();
  const [error, setError] = useState("");
  useEffect(() => {
    setError("");
    if (!navigator.geolocation) {
      setError("noGps");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      ({ coords: c, timestamp }) => {
        setFix({
          lat: c.latitude,
          lon: c.longitude,
          accuracy: c.accuracy,
          time: timestamp,
          course:
            (c.speed ?? 0) > 0.6 && Number.isFinite(c.heading)
              ? c.heading
              : null,
        });
        setError("");
      },
      (e) => {
        if (e.code === 1) setFix(undefined);
        setError(e.code === 1 ? "denied" : "noGps");
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [retry]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 3000);
    return () => clearInterval(id);
  }, []);
  return {
    fix,
    error: error || (fix && now - fix.time > 20000 ? "stale" : ""),
  };
}

// Only use headings anchored to north. Relative alpha starts at an arbitrary angle.
export function useCompass() {
  const [heading, setHeading] = useState<number>();
  useEffect(() => {
    let last = -Infinity;
    let expiry: number;
    function update(event: Event) {
      const e = event as DeviceOrientationEvent & {
        webkitCompassHeading?: number;
      };
      const degrees =
        e.webkitCompassHeading ??
        (e.absolute && e.alpha != null ? 360 - e.alpha : NaN);
      if (!Number.isFinite(degrees) || performance.now() - last < 100) return;
      last = performance.now();
      setHeading((degrees + (screen.orientation?.angle || 0)) % 360);
      clearTimeout(expiry);
      expiry = window.setTimeout(() => setHeading(undefined), 4000);
    }
    window.addEventListener("deviceorientationabsolute", update);
    window.addEventListener("deviceorientation", update);
    return () => {
      clearTimeout(expiry);
      window.removeEventListener("deviceorientationabsolute", update);
      window.removeEventListener("deviceorientation", update);
    };
  }, []);
  return heading;
}

export function useScreen(enabled: boolean) {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!enabled || !navigator.wakeLock) return;
    let disposed = false;
    let lock: WakeLockSentinel | undefined;
    async function acquire() {
      if (document.hidden || (lock && !lock.released)) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (disposed) {
          await next.release();
          return;
        }
        lock = next;
        setAwake(true);
        next.addEventListener("release", () => {
          if (!disposed && lock === next) setAwake(false);
        });
      } catch {
        if (!disposed) setAwake(false);
      }
    }
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release();
      setAwake(false);
    };
  }, [enabled]);
  return awake;
}
