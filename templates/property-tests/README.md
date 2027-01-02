# Property tests for a lifecycle

Optional. The transition-table test ([rule 19](../../rules/19-lifecycles-are-explicit.md)) takes each state and each action once. Some faults need a sequence: a deposit given back twice, a count that drifts after the third cancellation. A property test makes random sequences of moves and checks after every one that the record is in the state the table says, that a refused move was refused, and that what must always hold still does. When it fails it shrinks the sequence to the shortest that fails.

Use one where a lifecycle carries money, stock, permissions or a count. Elsewhere the table test is enough.

- [`loans.property.mjs`](loans.property.mjs) is the test, with [fast-check](https://fast-check.dev/) and Vitest; rename it to match your runner's pattern. In Python, [Hypothesis](https://hypothesis.readthedocs.io/)'s stateful testing does the same job.
- [`loans.mjs`](loans.mjs) is a loan to try it on.

To use it, replace the moves and the invariant with the design's:

1. **Copy the table from the design, not from the code.** A table imported from the code agrees with the code's mistakes.
2. **Write down what always holds:** money held plus money free is constant, at most one loan is open, nobody sees a deleted record.
3. **See it fail** ([rule 15](../../rules/15-tests-must-be-seen-to-fail.md)). With `cancel` changed to give the deposit back even when none was taken, this one failed within a dozen sequences and named the shortest: request, cancel. Check that the runner counts it as a failed test: fast-check 5's `assert` returns a promise, and an earlier draft without `await` reported the test as passed beside an unhandled error.
4. **Keep what it finds as an ordinary test** with that exact sequence, because the next run's sequences will differ. The failure prints a `seed` and `path` to replay it.

Against a real database each move is a query, so run fewer and shorter sequences there (`numRuns`, `maxLength`) and give each its own record. It makes one move at a time: two at once is still a test of its own.

This example was run with fast-check 5.0.1 and Vitest 5.1.2. CI here doesn't run it, since the playbook has no dependencies. No project has used it yet.
