// Registers the agent wallet on Celo's ERC-8004 Identity Registry (one tagged transaction, gas only).
//
//   npm run register            (dry run: shows the agent card and checks)
//   npm run register -- --live  (sends the registration)
//
// The agent card is stored as a data: URI for now. Once the site is live we point it at
// https://<site>/agent.json with setAgentURI (same agentId, nothing re-registered).
import { parseArgs } from "node:util";
import { decodeEventLog, parseAbi } from "viem";
import { verifyTx } from "@celo/attribution-tags";
import { EXPLORER, IDENTITY_REGISTRY } from "./constants";
import { ATTRIBUTION_CODE, agent, publicClient, walletClient } from "./chain";

const abi = parseAbi([
  "function register(string agentURI) returns (uint256 agentId)",
  "function balanceOf(address owner) view returns (uint256)",
  "event Registered(uint256 indexed agentId, string agentURI, address indexed owner)",
]);

const { values } = parseArgs({ options: { live: { type: "boolean", default: false } } });

const card = {
  type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
  name: "Local Payout Agent",
  description:
    "Send dollars, they receive their local money. Converts USD₮ to Brazilian real (wBRL) or Mexican peso (wMXN) on Textile FX and pays the recipient's own wallet on Celo.",
  services: [{ name: "web", endpoint: "https://github.com/rohansharmaconnect1-cloud" }],
  x402Support: false,
  active: true,
  supportedTrust: ["reputation"],
};
const agentURI = `data:application/json;base64,${Buffer.from(JSON.stringify(card)).toString("base64")}`;

console.log(`Agent wallet: ${agent.address}`);
console.log("Agent card:", JSON.stringify(card, null, 2));

const owned = await publicClient.readContract({ address: IDENTITY_REGISTRY, abi, functionName: "balanceOf", args: [agent.address] });
if (owned > 0n) {
  console.log(`Already registered (${owned} identity owned by this wallet). Nothing to do.`);
  process.exit(0);
}
const celo = await publicClient.getBalance({ address: agent.address });
if (celo === 0n) throw new Error("Agent has no CELO for gas");

// Simulate first so a revert is caught before anything is sent.
const { request } = await publicClient.simulateContract({ account: agent, address: IDENTITY_REGISTRY, abi, functionName: "register", args: [agentURI] });
if (!values.live) {
  console.log("Simulation passed. Re-run with --live to register.");
  process.exit(0);
}

const hash = await walletClient.writeContract(request);
const receipt = await publicClient.waitForTransactionReceipt({ hash });
if (receipt.status !== "success") throw new Error(`Registration reverted: ${EXPLORER}/tx/${hash}`);

const log = receipt.logs
  .map((l) => {
    try {
      return decodeEventLog({ abi, data: l.data, topics: l.topics });
    } catch {
      return null;
    }
  })
  .find((e) => e?.eventName === "Registered");
const agentId = log && "agentId" in log.args ? log.args.agentId : undefined;
console.log(`Registered: agentId ${agentId ?? "(see tx)"}  ${EXPLORER}/tx/${hash}`);

const tag = await verifyTx({ client: publicClient, hash } as never);
console.log(tag?.codes.includes(ATTRIBUTION_CODE) ? `Tagged ${ATTRIBUTION_CODE}` : "WARNING: attribution tag not found");
