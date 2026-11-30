"use client";
// Browser wallet helpers (Rabby, MetaMask, MiniPay — anything injected as window.ethereum).
import {
  concat,
  createPublicClient,
  createWalletClient,
  custom,
  encodeFunctionData,
  erc20Abi,
  http,
  parseUnits,
  type Address,
  type EIP1193Provider,
  type Hex,
} from "viem";
import { celo } from "viem/chains";
import { encodeMemo } from "../../agent/memo";
import type { LocalSymbol } from "../../agent/constants";

export type SiteConfig = {
  chainId: number;
  explorer: string;
  agent: Address;
  usdt: Address;
  dataSuffix: Hex;
  min: number;
  max: number;
  currencies: { symbol: LocalSymbol; currency: string; country: string; flag: string; iso: string; decimals: number }[];
};

declare global {
  interface Window {
    ethereum?: EIP1193Provider;
  }
}

export const publicClient = createPublicClient({ chain: celo, transport: http("https://celo-rpc.publicnode.com") });

export const getProvider = () => (typeof window === "undefined" ? undefined : window.ethereum);

export async function connect(): Promise<Address> {
  const provider = getProvider();
  if (!provider) throw new Error("No wallet found");
  const [account] = (await provider.request({ method: "eth_requestAccounts" })) as Address[];
  return account;
}

export async function ensureCelo() {
  const provider = getProvider()!;
  const chainHex = `0x${celo.id.toString(16)}`;
  try {
    await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: chainHex }] });
  } catch (e) {
    if ((e as { code?: number }).code !== 4902) throw e;
    await provider.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: chainHex,
          chainName: "Celo",
          nativeCurrency: { name: "CELO", symbol: "CELO", decimals: 18 },
          rpcUrls: ["https://forno.celo.org"],
          blockExplorerUrls: ["https://celoscan.io"],
        },
      ],
    });
  }
}

export async function usdtBalance(cfg: SiteConfig, account: Address) {
  return publicClient.readContract({ address: cfg.usdt, abi: erc20Abi, functionName: "balanceOf", args: [account] });
}

// One transaction: a USD₮ transfer to the agent, with the recipient/currency memo and the
// hackathon attribution tag appended to the calldata.
export async function sendPayment(opts: {
  cfg: SiteConfig;
  account: Address;
  amountUsd: string;
  recipient: Address;
  currency: LocalSymbol;
}): Promise<Hex> {
  const { cfg, account, amountUsd, recipient, currency } = opts;
  const wallet = createWalletClient({ account, chain: celo, transport: custom(getProvider()!) });
  const data = concat([
    encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: [cfg.agent, parseUnits(amountUsd, 6)] }),
    encodeMemo(recipient, currency),
    cfg.dataSuffix,
  ]);
  return wallet.sendTransaction({ account, to: cfg.usdt, data, chain: celo });
}
