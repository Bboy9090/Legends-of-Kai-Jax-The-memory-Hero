/** Map a 0..1 performance factor onto [min, max] device-pixel ratio, in 0.05 steps. */
export function adaptivePixelRatio(min: number, max: number, factor: number): number {
  const lo = Math.min(min, max);
  const f = Number.isFinite(factor) ? Math.min(1, Math.max(0, factor)) : 1;
  const quantized = Math.round((lo + (max - lo) * f) * 20) / 20;
  // Quantizing near a fractional device limit can otherwise cross the cap.
  return Math.min(max, Math.max(lo, quantized));
}
