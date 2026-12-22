import { PerformanceMonitor } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useCallback, useEffect } from "react";
import { adaptivePixelRatio } from "./adaptivePixelRatio";

const START_FACTOR = 0.5;

/**
 * Keeps the 3D layer at full resolution while the device holds frame rate, and
 * steps it down toward `min` only under sustained load (drei PerformanceMonitor
 * samples fps and reports a 0..1 factor). Mirrors the original Android engine,
 * which rendered up to 1.5x and dropped to 1x after two seconds below 26 fps.
 * Starts halfway (about 1.1x) and climbs only while frame rate holds, so a slow
 * device never opens on its most expensive setting.
 */
export default function AdaptiveResolution({ max, min }: { max: number; min: number }) {
  const setDpr = useThree((s) => s.setDpr);
  const apply = useCallback(
    ({ factor }: { factor: number }) => setDpr(adaptivePixelRatio(min, max, factor)),
    [setDpr, min, max],
  );
  useEffect(() => { apply({ factor: START_FACTOR }); }, [apply]);
  return (
    <PerformanceMonitor
      factor={START_FACTOR}
      flipflops={3}
      onChange={apply}
      onFallback={() => setDpr(min)}
    />
  );
}
