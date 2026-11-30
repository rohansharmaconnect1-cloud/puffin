"use client";
// Renders text where each changed character blur-fades in, so numbers never "pop".
// Characters are keyed by position + glyph: unchanged ones stay put, new ones animate.
export function AnimatedNumber({ value, className }: { value: string; className?: string }) {
  return (
    <span className={`tabular-nums inline-flex ${className ?? ""}`} aria-label={value}>
      {value.split("").map((ch, i) => (
        <span key={`${i}-${ch}`} className="digit-in" aria-hidden>
          {ch === " " ? " " : ch}
        </span>
      ))}
    </span>
  );
}
