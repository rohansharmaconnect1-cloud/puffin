// Run: npx tsx src/lib/batch.test.mts
import assert from "node:assert/strict";
import { checkRows, parseCsv, totalUnits } from "./batch";

const A = "0x8c8477127d3f98e96810a5480101335746e3a02a";
const B = "0x1111111111111111111111111111111111111111";
const opts = { min: 1, max: 25, owner: "0x0000000000000000000000000000000000000001", agent: "0x0251928992f437bAac3E9D665590c28dFBAE350C" };

// Header skipped, name optional, "BRL" and "wCOP" both accepted, "$" stripped.
const ok = parseCsv(`name, wallet, currency, amount\nAna, ${A}, brl, $10\n${B}, wCOP, 2.5`);
assert.deepEqual(ok.errors, []);
assert.deepEqual(ok.rows, [
  { name: "Ana", recipient: A, currency: "wBRL", usd: "10" },
  { name: undefined, recipient: B, currency: "wCOP", usd: "2.5" },
]);
assert.equal(totalUnits(ok.rows), 12_500_000n);
assert.equal(checkRows(ok.rows, opts), null);

// Bad lines are reported by line number.
const bad = parseCsv(`Ana, 0x123, BRL, 5\nBo, ${A}, KES, 5\nCy, ${A}, BRL, 5.555`);
assert.equal(bad.rows.length, 0);
assert.equal(bad.errors.length, 3);
assert.match(bad.errors[1], /KES/);

// Rules: limits, row count, never pay yourself or the agent.
const row = (usd: string, recipient = A) => ({ recipient, currency: "wBRL" as const, usd });
assert.match(checkRows([row("0.5")], opts)!, /\$1 to \$25/);
assert.match(checkRows([row("26")], opts)!, /\$1 to \$25/);
assert.match(checkRows(Array(6).fill(row("5")), opts)!, /Up to 5/);
assert.match(checkRows([row("5", opts.agent)], opts)!, /someone else/);
assert.match(checkRows([row("5", opts.owner)], opts)!, /someone else/);
assert.match(checkRows([], opts)!, /at least one/);
assert.match(checkRows([{ ...row("5"), currency: "wKES" as never }], opts)!, /currency/);

console.log("batch: all checks passed");
