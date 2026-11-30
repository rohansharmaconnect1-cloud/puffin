import { Flag } from "../Flag";

// Round profile picture (or initial), with a small country flag tucked into the bottom-right.
export function Avatar({ name, src, country, size = 36 }: { name: string; src?: string; country?: string; size?: number }) {
  const badge = Math.round(size * 0.4);
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full rounded-full object-cover shadow-[0_0_0_1px_var(--line)]" />
      ) : (
        <span
          className="size-full rounded-full bg-puffin-soft text-puffin grid place-items-center font-medium"
          style={{ fontSize: size * 0.4 }}
        >
          {name.trim().slice(0, 1).toUpperCase() || "?"}
        </span>
      )}
      {country && (
        <span
          className="absolute rounded-full bg-white grid place-items-center"
          style={{ width: badge + 4, height: badge + 4, right: -3, bottom: -3 }}
        >
          <Flag iso={country} size={badge} />
        </span>
      )}
    </span>
  );
}
