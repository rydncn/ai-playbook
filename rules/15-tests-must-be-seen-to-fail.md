# Tests must be seen to fail

**Area:** testing · **Enforced by:** test-first workflow; mutation testing on changed code

## Rule

A test only counts once it has been seen to fail when the behaviour it protects is broken. A new test fails before the implementation exists, for the reason it was written for: an assertion on the missing behaviour, not an import error or a typo. A test added to existing code, or one that passes the first time it runs, is checked by breaking that code on purpose and watching the test fail: prove the test bites. Much of what a task asks for may already exist, so a first run that passes is common. It is not evidence; the failure output is. Mutation testing on changed code does this check mechanically.

### Removing a test

A test is removed, skipped or loosened only after showing what else catches what it caught. List the mistakes it would fail on, plant each one, and watch another test or a static check fail for each. If one gets through, keep the part that caught it. The pull request lists the breaks and what caught each. Line coverage is not that evidence: two tests can run the same lines and check different things. A test whose behaviour was removed on purpose goes with the behaviour, and the pull request names the criterion that changed.

## Why

A test that cannot fail is vacuous. Agents produce vacuous tests often: an assertion inside a callback that never runs, an `async` test that never awaits, a loop over an empty list, a `toThrow` on a function that is never called, or a test skipped by a stray `.only` elsewhere. Each one passes, raises the coverage figure, and catches nothing. Coverage counts lines that ran, not whether anything was checked.

## How to enforce it

- In the plan, each task records the failing test run before the implementation and the passing run after ([VERIFICATION.md](../VERIFICATION.md)). Where the test passed first time, it records the break that was planted and the failure it produced instead. Ask a subagent for that output, not for an assurance that the test was seen to fail.
- Turn on lint rules that catch the common forms: `jest/expect-expect`, `jest/no-focused-tests`, `jest/valid-expect` and `@typescript-eslint/no-floating-promises`, or the Vitest equivalents.
- Run mutation testing on the changed files in the core: the modules whose mistakes cost most (money, parsing, permissions, the domain rules), for example Stryker's `--incremental` mode for JavaScript and TypeScript, or mutmut with the Python pack's `MUTATION_CORE`. A surviving mutant is a behaviour no test protects. Before a release, run it once over everything changed since the last one. Outside the core, a two-way change doesn't need it ([VERIFICATION.md](../VERIFICATION.md#5-independent-review)). Mutation testing on every changed file is slow and buys little outside the core, so aim it rather than spread it.
- Break things on a clean tree, and undo the break with an edit that reverses it. Commit or stash before planting one, and check `git diff` shows nothing before planting the next, so one run never carries two breaks. Don't undo it with `git checkout -- file`: on a dirty tree it restores the committed file and silently erases the uncommitted work in it, and on Windows with `core.autocrlf` it rewrites the file with CRLF line endings, so the linter flags every line. The [settings template](../templates/settings.json) denies it, and the other git commands that discard uncommitted work (`reset --hard`, `checkout .`, `clean`, `stash drop`, `restore`), since that work can't be taken back.
- Review asks of every test removed, skipped or loosened which planted break shows it was spare ([review brief](../templates/REVIEW.md)).
- Fail the test run if no tests ran ([rule 9](09-checks-must-prove-they-ran.md)).
