// Celo mainnet addresses, from Textile FX's address book
// (https://fx-docs.textilecredit.com/protocol/address-book.html) and Celo's ERC-8004 docs.
import type { Address } from "viem";

export const CHAIN_ID = 42220;
export const CELO_RPC = "https://celo-rpc.publicnode.com";
export const EXPLORER = "https://celoscan.io";

export type TokenSymbol = "USDT" | LocalSymbol;
export type LocalSymbol = "wBRL" | "wMXN" | "wARS" | "wCOP" | "cNGN" | "IDRX";

type Token = { address: Address; decimals: number; currency: string; country?: string; flag?: string; iso?: string };

export const TOKENS: Record<TokenSymbol, Token> = {
  USDT: { address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e", decimals: 6, currency: "USD" },
  wBRL: { address: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0", decimals: 18, currency: "BRL", country: "Brazil", flag: "🇧🇷", iso: "br" },
  wMXN: { address: "0x337E7456B420bD3481e7FA61fA9850343d610d34", decimals: 18, currency: "MXN", country: "Mexico", flag: "🇲🇽", iso: "mx" },
  wARS: { address: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D", decimals: 18, currency: "ARS", country: "Argentina", flag: "🇦🇷", iso: "ar" },
  wCOP: { address: "0x8a1D45e102e886510e891d2Ec656a708991e2D76", decimals: 18, currency: "COP", country: "Colombia", flag: "🇨🇴", iso: "co" },
  cNGN: { address: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f", decimals: 6, currency: "NGN", country: "Nigeria", flag: "🇳🇬", iso: "ng" },
  IDRX: { address: "0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22", decimals: 2, currency: "IDR", country: "Indonesia", flag: "🇮🇩", iso: "id" },
};

export const LOCAL_SYMBOLS = Object.keys(TOKENS).filter((s) => s !== "USDT") as LocalSymbol[];

// Textile FX
export const TEXTILE_API = "https://api.textilecredit.com/v2";
export const TEXTILE_REACTOR: Address = "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3";

// ERC-8004 Identity Registry on Celo
export const IDENTITY_REGISTRY: Address = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
