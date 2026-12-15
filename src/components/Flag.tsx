import type { CSSProperties } from "react";

const src = (iso: string) => `https://hatscripts.github.io/circle-flags/flags/${iso}.svg`;

// Round flag image (emoji flags don't render on Windows).
export function Flag({ iso, size = 20 }: { iso?: string; size?: number }) {
  if (!iso) return <span style={{ width: size, height: size }} className="inline-block rounded-full bg-soft" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src(iso)}
      alt=""
      width={size}
      height={size}
      className="inline-block rounded-full object-cover shadow-[0_0_0_1px_var(--line)]"
      style={{ width: size, height: size }}
    />
  );
}

// Overlapping round flags sized to the surrounding text; they fan out on hover or focus (.fstack).
export function FlagStack({ isos, href, label }: { isos: string[]; href: string; label: string }) {
  return (
    <a href={href} className="fstack" aria-label={label}>
      {isos.map((iso, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={iso} src={src(iso)} alt="" className="rounded-full" style={{ "--i": i } as CSSProperties} />
      ))}
    </a>
  );
}
