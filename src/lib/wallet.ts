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

// Phone wallets connect through WalletConnect (scan a QR code) when there's no browser wallet.
// It switches on once NEXT_PUBLIC_WC_PROJECT_ID is set (free at cloud.reown.com).
export const WC_PROJECT_ID = process.env.NEXT_PUBLIC_WC_PROJECT_ID ?? "";
let wcProvider: EIP1193Provider | null = null;

export const getProvider = () => (typeof window === "undefined" ? undefined : (wcProvider ?? window.ethereum));
export const canConnect = () => typeof window !== "undefined" && !!(getProvider() || WC_PROJECT_ID);

export async function connect(): Promise<Address> {
  const injected = getProvider();
  if (injected) {
    const [account] = (await injected.request({ method: "eth_requestAccounts" })) as Address[];
    return account;
  }
  if (!WC_PROJECT_ID) throw new Error("No wallet found");
  const { EthereumProvider } = await import("@walletconnect/ethereum-provider");
  const origin = window.location.origin;
  const provider = await EthereumProvider.init({
    projectId: WC_PROJECT_ID,
    chains: [celo.id],
    rpcMap: { [celo.id]: "https://forno.celo.org" },
    showQrModal: true,
    metadata: {
      name: "Puffin",
      description: "Send dollars. They get local money.",
      url: origin,
      icons: [`${origin}/apple-icon.png`],
    },
  });
  await provider.connect();
  wcProvider = provider as unknown as EIP1193Provider;
  return provider.accounts[0] as Address;
}

export async function ensureCelo() {
  if (wcProvider) return; // WalletConnect sessions are opened on Celo already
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

// Gasless: sign a USD₮ permit letting Puffin's agent take exactly this amount (valid 10 minutes).
// Signing is free and needs no CELO; the agent submits it and pays the network fee.
const NONCES_ABI = [
  { type: "function", name: "nonces", stateMutability: "view", inputs: [{ name: "owner", type: "address" }], outputs: [{ type: "uint256" }] },
] as const;

export async function signPermit(opts: { cfg: SiteConfig; account: Address; amountUsd: string }) {
  const { cfg, account, amountUsd } = opts;
  const value = parseUnits(amountUsd, 6);
  const nonce = await publicClient.readContract({ address: cfg.usdt, abi: NONCES_ABI, functionName: "nonces", args: [account] });
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const wallet = createWalletClient({ account, chain: celo, transport: custom(getProvider()!) });
  const signature = await wallet.signTypedData({
    account,
    // Celo USD₮'s EIP-712 domain (checked against the contract's DOMAIN_SEPARATOR).
    domain: { name: "Tether USD", version: "1", chainId: celo.id, verifyingContract: cfg.usdt },
    types: {
      Permit: [
        { name: "owner", type: "address" },
        { name: "spender", type: "address" },
        { name: "value", type: "uint256" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" },
      ],
    },
    primaryType: "Permit",
    message: { owner: account, spender: cfg.agent, value, nonce, deadline },
  });
  return { value: value.toString(), deadline: deadline.toString(), signature };
}

// True when the wallet refused because it can't sign this kind of message (then we fall back).
export const signingUnsupported = (e: unknown) => {
  const err = e as { code?: number; message?: string; shortMessage?: string };
  return err.code === 4200 || /not supported|unsupported|does not support/i.test(err.shortMessage ?? err.message ?? "");
};
