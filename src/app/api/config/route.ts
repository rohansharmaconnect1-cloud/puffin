import { toDataSuffix } from "@celo/attribution-tags";
import { CHAIN_ID, EXPLORER, LOCAL_SYMBOLS, TOKENS } from "../../../../agent/constants";
import { ATTRIBUTION_CODE, agent } from "../../../../agent/chain";
import { MAX_USD, MIN_USD } from "../../../../agent/execute";

export async function GET() {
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
}
