import { useState } from "react";

/**
 * Character portrait with an honest fallback: when no approved portrait file
 * exists yet, show the character's initials instead of a broken image.
 */
type PortraitProps = { src?: string; name: string; className: string; style?: React.CSSProperties };

// Remount the image state when a different source is selected. A failed
// image must not suppress a later character's verified portrait.
export default function CodexPortrait(props: PortraitProps) {
  return <PortraitImage key={props.src ?? "pending"} {...props} />;
}

function PortraitImage({ src, name, className, style }: PortraitProps) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <img src={src} alt={name} className={className} style={style} onError={() => setFailed(true)} />;
  }
  const initials = name.split(/[\s-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return (
    <div role="img" aria-label={`${name} (portrait pending)`} data-portrait-pending
      className={`${className} flex items-center justify-center border border-[#8b6e3d]/50 bg-black/50 font-semibold tracking-widest text-[#efcf91]`} style={style}>
      {initials}
    </div>
  );
}
