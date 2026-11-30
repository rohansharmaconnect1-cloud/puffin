// Round flag image (emoji flags don't render on Windows).
export function Flag({ iso, size = 20 }: { iso?: string; size?: number }) {
  if (!iso) return <span style={{ width: size, height: size }} className="inline-block rounded-full bg-soft" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://hatscripts.github.io/circle-flags/flags/${iso}.svg`}
      alt=""
      width={size}
      height={size}
      className="inline-block rounded-full object-cover shadow-[0_0_0_1px_var(--line)]"
      style={{ width: size, height: size }}
    />
  );
}
