// Celo mainnet addresses, from Textile FX's address book
// (https://fx-docs.textilecredit.com/protocol/address-book.html) and Celo's ERC-8004 docs.
import type { Address } from "viem";

export const CHAIN_ID = 42220;
export const CELO_RPC = "https://celo-rpc.publicnode.com";
export const EXPLORER = "https://celoscan.io";

export type TokenSymbol = "USDT" | "wBRL" | "wMXN";

export const TOKENS: Record<TokenSymbol, { address: Address; decimals: number; currency: string }> = {
  USDT: { address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e", decimals: 6, currency: "USD" },
  wBRL: { address: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0", decimals: 18, currency: "BRL" },
  wMXN: { address: "0x337E7456B420bD3481e7FA61fA9850343d610d34", decimals: 18, currency: "MXN" },
};

// Textile FX
export const TEXTILE_API = "https://api.textilecredit.com/v2";
export const TEXTILE_REACTOR: Address = "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3";

// ERC-8004 Identity Registry on Celo
export const IDENTITY_REGISTRY: Address = "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432";
