// The payment memo binds a payer's USD₮ transfer to its recipient and currency, on-chain.
// Layout, appended after the ERC-20 transfer calldata (and before the ERC-8021 tag):
//   "PFN1" (4 bytes) | recipient (20 bytes) | currency index (1 byte)
// Tokens ignore trailing calldata, so the transfer behaves normally; the agent reads the memo
// from the transaction input, so nobody can redirect someone else's payment.
import { concat, getAddress, isAddress, toHex, type Address, type Hex } from "viem";
import { LOCAL_SYMBOLS, type LocalSymbol } from "./constants";

const MAGIC = "0x50464e31" as const; // "PFN1"
const TRANSFER_CALLDATA_BYTES = 4 + 32 + 32;

export function encodeMemo(recipient: Address, currency: LocalSymbol): Hex {
  const index = LOCAL_SYMBOLS.indexOf(currency);
  if (index < 0) throw new Error(`Unknown currency ${currency}`);
  return concat([MAGIC, recipient.toLowerCase() as Hex, toHex(index, { size: 1 })]);
}

export function decodeMemo(input: Hex): { recipient: Address; currency: LocalSymbol } | null {
  const body = input.slice(2 + TRANSFER_CALLDATA_BYTES * 2);
  if (!body.startsWith(MAGIC.slice(2))) return null;
  const recipient = `0x${body.slice(8, 48)}`;
  const index = parseInt(body.slice(48, 50), 16);
  const currency = LOCAL_SYMBOLS[index];
  if (!isAddress(recipient) || !currency) return null;
  return { recipient: getAddress(recipient), currency };
}
