import type { CSSProperties } from "react";

// Small Unsplash city photos, blurred behind cards by .tile (globals.css) through --city.
export const CITY = { saoPaulo: "1645918899630-85e2f3132a84", lagos: "1765475467677-579353b25ce0", jakarta: "1679239108020-aca50acd5f00" };
export const city = (id: string) => ({ "--city": `url(https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=60&w=900)` }) as CSSProperties;
