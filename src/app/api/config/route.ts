import { toDataSuffix } from "@celo/attribution-tags";
import { connection } from "next/server";
import { CHAIN_ID, EXPLORER, LOCAL_SYMBOLS, TOKENS } from "../../../../agent/constants";

export async function GET() {
  // Runs per request: the agent's wallet code needs secrets that exist at runtime, not at build time.
  await connection();
  try {
    const { ATTRIBUTION_CODE, agent } = await import("../../../../agent/chain");
    const { MAX_USD, MIN_USD } = await import("../../../../agent/execute");
    return Response.json({
      chainId: CHAIN_ID,
      explorer: EXPLORER,
      agent: agent.address,
      usdt: TOKENS.USDT.address,
      dataSuffix: toDataSuffix(ATTRIBUTION_CODE),
      min: MIN_USD,
      max: MAX_USD,
      currencies: LOCAL_SYMBOLS.map((symbol) => ({ symbol, ...TOKENS[symbol] })),
    });
  } catch (e) {
    console.error("config:", (e as Error).message);
    return Response.json({ error: "Puffin isn't fully set up on this server yet." }, { status: 503 });
  }
}
