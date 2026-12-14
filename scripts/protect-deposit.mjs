/**
 * Guards the owner-locked deposit details block in the member deposit page.
 *
 * The block between PROTECTED-DEPOSIT-DETAILS-START and PROTECTED-DEPOSIT-DETAILS-END
 * holds the wording and the package cards the site owner approved. No AI or coding
 * agent may change it. This script hashes the block and compares it with
 * scripts/protect-deposit.lock.
 *
 * Usage:
 *   node scripts/protect-deposit.mjs          check (exit 1 when the block changed)
 *   node scripts/protect-deposit.mjs --write  record the current block (owner only)
 *
 * `npm run build` and `npm run dev` run the check first, so a changed block stops the app.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const target = path.join(root, "src", "components", "app", "pages", "deposit-screen.tsx");
const lockFile = path.join(root, "scripts", "protect-deposit.lock");
const START = "PROTECTED-DEPOSIT-DETAILS-START";
const END = "PROTECTED-DEPOSIT-DETAILS-END";

function fail(lines) {
  console.error("\n=== PROTECTED DEPOSIT AREA ===");
  for (const line of lines) console.error(line);
  console.error("Do not edit this block. It belongs to the site owner.");
  console.error("================================\n");
  process.exit(1);
}

const source = (await readFile(target, "utf8")).replace(/\r\n/g, "\n");

const startAt = source.indexOf(START);
const endAt = source.indexOf(END);
if (startAt === -1 || endAt === -1 || endAt < startAt) {
  fail([
    `The markers ${START} / ${END} are missing from ${path.relative(root, target)}.`,
    "Put both markers back and restore the block before you build.",
  ]);
}

const block = source.slice(source.indexOf("\n", startAt) + 1, source.lastIndexOf("\n", endAt));
const hash = createHash("sha256").update(block).digest("hex");

if (process.argv.includes("--write")) {
  await writeFile(lockFile, `${JSON.stringify({ file: path.relative(root, target).replace(/\\/g, "/"), hash }, null, 2)}\n`);
  console.log(`protected deposit block recorded: ${hash}`);
  process.exit(0);
}

let expected;
try {
  expected = JSON.parse(await readFile(lockFile, "utf8")).hash;
} catch {
  fail([`Cannot read ${path.relative(root, lockFile)}.`, "Restore the lock file from git."]);
}

if (hash !== expected) {
  fail([
    "The deposit details block changed.",
    `expected ${expected}`,
    `found    ${hash}`,
    "Revert the change: git checkout -- src/components/app/pages/deposit-screen.tsx",
  ]);
}

console.log("protected deposit block unchanged");
