export const usd = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const local = (n: number, currency: string) =>
  `${n.toLocaleString("en-US", { maximumFractionDigits: currency === "IDR" ? 0 : 2, minimumFractionDigits: currency === "IDR" ? 0 : 2 })} ${currency}`;

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
