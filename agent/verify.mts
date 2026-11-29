// Prints the attribution codes on the given transaction hashes.
//   npm run verify -- 0xHASH [0xHASH ...]
import { verifyTx } from "@celo/attribution-tags";
import { publicClient } from "./chain";

for (const hash of process.argv.slice(2) as `0x${string}`[]) {
  const r = await verifyTx({ client: publicClient, hash } as never);
  console.log(hash.slice(0, 10), r ? r.codes.join(",") : "UNTAGGED");
}
