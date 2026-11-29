// Celo clients for the agent. Every transaction the agent sends carries the
// hackathon attribution tag (ERC-8021), added once here so nothing goes out untagged.
import "dotenv/config";
import { createPublicClient, createWalletClient, erc20Abi, http, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { withAttribution } from "@celo/attribution-tags";
import { CELO_RPC } from "./constants";

export const ATTRIBUTION_CODE = process.env.ATTRIBUTION_CODE ?? "";
if (!/^celo_[a-z0-9]{12}$/.test(ATTRIBUTION_CODE)) throw new Error("ATTRIBUTION_CODE missing or malformed in .env");

const key = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;
if (!key) throw new Error("AGENT_PRIVATE_KEY missing in .env");

export const agent = privateKeyToAccount(key);
export const publicClient = createPublicClient({ chain: celo, transport: http(CELO_RPC) });
export const walletClient = createWalletClient({ account: agent, chain: celo, transport: http(CELO_RPC) }).extend(
  withAttribution(ATTRIBUTION_CODE),
);

export const balanceOf = (token: Address, owner: Address) =>
  publicClient.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [owner] });

export const allowance = (token: Address, owner: Address, spender: Address) =>
  publicClient.readContract({ address: token, abi: erc20Abi, functionName: "allowance", args: [owner, spender] });
