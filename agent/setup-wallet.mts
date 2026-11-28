// Creates the business's Altana wallet (admin key) and the agent's session key,
// and saves both keys to .env. Prints only public addresses, never keys.
// Safe to run again: existing keys in .env are reused.
import "dotenv/config";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { createClient, CELO, signerFromPrivateKey } from "@altananetwork/sdk";

const ENV_PATH = ".env";

function saveEnv(key: string, value: string) {
  const current = existsSync(ENV_PATH) ? readFileSync(ENV_PATH, "utf8") : "";
  if (new RegExp(`^${key}=`, "m").test(current)) return;
  writeFileSync(ENV_PATH, current + (current && !current.endsWith("\n") ? "\n" : "") + `${key}=${value}\n`);
}

const adminKey = (process.env.ADMIN_PRIVATE_KEY as `0x${string}` | undefined) ?? generatePrivateKey();
const sessionKey = (process.env.AGENT_SESSION_KEY as `0x${string}` | undefined) ?? generatePrivateKey();
saveEnv("ADMIN_PRIVATE_KEY", adminKey);
saveEnv("AGENT_SESSION_KEY", sessionKey);

const client = createClient({ chains: [CELO], appCode: process.env.APP_CODE || "payroll_agent" });
const wallet = await client.createWallet({ signer: signerFromPrivateKey(adminKey) });

console.log("Business wallet (Altana):", wallet.address);
console.log("Agent session key address:", privateKeyToAccount(sessionKey).address);
console.log("Keys are saved in .env, which git ignores. Never share or commit them.");
