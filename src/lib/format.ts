export const usd = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const local = (n: number, currency: string) =>
  `${n.toLocaleString("en-US", { maximumFractionDigits: currency === "IDR" ? 0 : 2, minimumFractionDigits: currency === "IDR" ? 0 : 2 })} ${currency}`;

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// Opens the dashboard's Send page with a saved person already filled in.
export const payHref = (p: { wallet: string; code: string }) => `/dashboard/send?to=${p.wallet}&c=${p.code}`;

// Current time for pages that render per request (after the session check), passed down so the
// server and browser draw from the same moment.
export const requestTime = () => Date.now();
