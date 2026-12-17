import type { CSSProperties } from "react";

/**
 * Canon character art (interim pass).
 *
 * Every image here is a background-separated view cut from the approved 2026-11-28
 * multiview turnaround sheets (apps/kaijax-android/src/assets/images/*_multiview_turnaround_*.jpg).
 * Anatomy, markings, clothing, appendages and tail counts are untouched; the cut-outs
 * are not mirrored, repainted or upscaled. Cinematic treatment (aura, rim light, contact
 * shadow, embers, lightning) is CSS only, layered over the existing Raging City scenes.
 *
 * Canon locks this art must keep: Kai has exactly 4 dorsal spider limbs; Jax has the
 * 7-crest storm mane; Kai-Jax has exactly 3 tails (ember, storm, memory) and the
 * three-quarter view is the one that shows all three; Boryn is the orange-and-black
 * striped father-warrior; Borax follows his approved turnaround.
 *
 * The pre-canon wolf/fox art (public/brand/*.png, public/images/lore/*.png) stays in the
 * repo for history but must not be referenced by any screen.
 */
export type CanonId = "kai" | "jax" | "kaijax" | "boryn" | "borax";
export type CanonView = "front" | "back" | "three-quarter";

/** Pixel size of each exported view, used for a stable aspect ratio before load. */
export const CANON_ART: Record<CanonId, { name: string; aura: string; views: Partial<Record<CanonView, [number, number]>> }> = {
  kai: { name: "Kai", aura: "#a855f7", views: { front: [319, 713], back: [319, 709], "three-quarter": [319, 727] } },
  jax: { name: "Jax", aura: "#3b82f6", views: { front: [302, 684], back: [299, 680], "three-quarter": [258, 681] } },
  kaijax: { name: "Kai-Jax", aura: "#c084fc", views: { front: [350, 697], back: [358, 693], "three-quarter": [315, 709] } },
  boryn: { name: "Boryn", aura: "#f97316", views: { front: [370, 672] } },
  borax: { name: "Borax", aura: "#d4a64a", views: { front: [400, 670] } },
};

export const CANON_TURNAROUNDS: { id: CanonId; title: string; url: string }[] = [
  { id: "kai", title: "Kai — Canon Turnaround", url: "/images/canon/turnarounds/kai.webp" },
  { id: "jax", title: "Jax — Canon Turnaround", url: "/images/canon/turnarounds/jax.webp" },
  { id: "kaijax", title: "Kai-Jax — Three Tails, One Body", url: "/images/canon/turnarounds/kaijax.webp" },
  { id: "boryn", title: "Boryn — Father-Warrior", url: "/images/canon/turnarounds/boryn.webp" },
  { id: "borax", title: "Borax — The Returning Fang", url: "/images/canon/turnarounds/borax.webp" },
];

export function canonArtSrc(id: CanonId, view: CanonView = "front"): string {
  if (!CANON_ART[id].views[view]) {
    throw new Error(`No canon ${view} view exported for ${id}`);
  }
  return `/images/canon/${id}-${view}.webp`;
}

function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

interface CanonFigureProps {
  id: CanonId;
  view?: CanonView;
  /** Size/position classes. Give it a height; width follows the art's aspect ratio. */
  className?: string;
  style?: CSSProperties;
  aura?: boolean;
  embers?: boolean;
  eager?: boolean;
}

export function CanonFigure({ id, view = "front", className = "", style, aura = true, embers = false, eager = false }: CanonFigureProps) {
  const art = CANON_ART[id];
  const [w, h] = art.views[view] ?? [1, 2];
  const vars = {
    "--kj-aura-soft": rgba(art.aura, 0.34),
    "--kj-aura-rim": rgba(art.aura, 0.55),
    aspectRatio: `${w} / ${h}`,
    ...style,
  } as CSSProperties;
  return (
    <div className={`kj-canon-figure ${className}`} style={vars} data-canon-figure={id} data-canon-view={view} aria-hidden="true">
      {aura ? <div className="kj-canon-aura" /> : null}
      <div className="kj-canon-contact" />
      <img src={canonArtSrc(id, view)} alt="" draggable={false} decoding="async" loading={eager ? "eager" : "lazy"} className="kj-canon-img" />
      {embers ? <div className="kj-canon-embers" /> : null}
    </div>
  );
}

/** Distant storm flashes for the city scenes (CSS only, disabled for reduced motion). */
export function CanonStormSky({ className = "" }: { className?: string }) {
  return <div className={`kj-canon-storm ${className}`} aria-hidden="true" />;
}
