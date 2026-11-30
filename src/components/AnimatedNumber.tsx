"use client";
// Renders text where each changed character eases in: it grows from zero width (so the
// characters after it slide over), rises a touch and clears out of a soft blur.
// Characters are keyed by position + glyph: unchanged ones stay put, new ones animate.
// When several change at once, a short left-to-right stagger makes it ripple instead of pop.
export function AnimatedNumber({ value, className }: { value: string; className?: string }) {
  return (
    <span className={`tabular-nums inline-flex ${className ?? ""}`} aria-label={value}>
      {value.split("").map((ch, i) => (
        <span key={`${i}-${ch}`} className="digit-in" style={{ animationDelay: `${Math.min(i, 8) * 22}ms` }} aria-hidden>
          {ch === " " ? " " : ch}
        </span>
      ))}
    </span>
  );
}
