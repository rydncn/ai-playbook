// Random sequences of moves against a lifecycle (rule 19). See the README.
import * as fc from "fast-check";
import { test } from "vitest";
import { Library } from "./loans.mjs";

// The design's table, written out again here, never imported from the code.
const MOVES = {
  request: { from: ["none", "returned", "cancelled"], to: "requested" },
  approve: { from: ["requested"], to: "approved" },
  collect: { from: ["approved"], to: "collected" },
  cancel: { from: ["requested", "approved"], to: "cancelled" },
  return: { from: ["collected"], to: "returned" },
};

test("any sequence of moves follows the table and keeps the money", async () => {
  // fast-check 5 returns a promise even for a property with no async in it.
  // Without the await, a failure is an unhandled error and the test passes.
  await fc.assert(
    fc.property(
      fc.array(fc.constantFrom(...Object.keys(MOVES)), { maxLength: 30 }),
      (moves) => {
        const loan = new Library();
        let status = "none";
        for (const move of moves) {
          const allowed = MOVES[move].from.includes(status);
          let refused = false;
          try {
            loan[move]();
          } catch {
            refused = true;
          }
          if (refused === allowed) return false;
          if (allowed) status = MOVES[move].to;
          // What must hold after every move, whatever came before it.
          const held = ["approved", "collected"].includes(status) ? 10 : 0;
          if (loan.status !== status) return false;
          if (loan.held !== held || loan.balance + loan.held !== 100)
            return false;
        }
        return true;
      },
    ),
  );
});
