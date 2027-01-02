# Keeping CI fast

A check that takes ten minutes gets waited on, skipped or run late, and agents push more often than people do. This is how to make CI faster without it catching less. It draws on [Gary Basin's guide for coding agents](https://gist.github.com/gbasin/14e1ca2d909ba4bfd388e09a7a9b11fe), which covers more ground: caching, test selection, flakes and types by language.

Do it when people or agents are waiting, not on a schedule. Measure and propose first, and let the owner choose: most of these files are one-way doors.

## 1. Measure before changing anything

From the last 50 or so finished runs, through the API (`gh api repos/<owner>/<repo>/actions/runs/<id>/jobs` gives each step's start and end):

- **The wait:** push to green, median and slowest tenth.
- **The critical path:** the chain of jobs, and the steps in them, that decides when CI finishes. Nothing else shortens the wait.
- **What fails, and how late.** For each failed run: which step, how many minutes in, and the earliest it could have run.
- **What runs twice:** installs, builds, ESLint, the same test files in two jobs.

**Then read the log of the longest step before splitting it.** One app's test step took five and a half minutes, and sharding looked like the answer. The log said the tests finished in 46 seconds. The other four and a half minutes were Jest waiting to exit, on five-minute cache timers that five test files left running: "Jest did not exit one second after the test run has completed". In the same app, 16 of the 18 failed runs sampled failed on the dependency audit, a check of a few seconds that sat at the end of a ten-minute job.

## 2. Fix in this order

1. **Waiting that does nothing:** a process that doesn't exit, a sleep, a queue, a retry with real backoff. Fix the cause; `--forceExit` and its like hide the next leak.
2. **Cheap checks that run late.** What fails often and costs seconds goes first, before the install if it only needs the lockfile.
3. **Work done twice.** Once per commit, and reuse the result where moving it costs less than redoing it.
4. **Slow setup shared by many tests:** one slow helper or fixture slows every file that uses it.
5. **Independent work in a row.** Split only what is on the critical path. Each new job pays for its own checkout and install, so splitting off something short makes CI slower and dearer.
6. **Fewer tests per push,** last, because it is the one that can miss something. Skipping is safe only if a later stage runs the full set on that exact commit and can block the merge. Say in the result what was skipped.

Measure again on CI, on similar runs, and drop any change that didn't help. A laptop has more cores than a runner.

## 3. What speed may not cost

- **The same checks still run, and still block.** Before and after, compare the number of tests in the report and the list of required checks ([rule 9](../rules/09-checks-must-prove-they-ran.md)). On GitHub, a required job skipped by an `if:` counts as passing, and a required workflow skipped by a `paths:` filter blocks the merge for ever: use a job that always runs and decides.
- **Random order and parallel runs stay on** ([rule 16](../rules/16-acceptance-tests-are-isolated-and-real.md)).
- **A test goes only when something else catches what it caught** ([rule 15](../rules/15-tests-must-be-seen-to-fail.md#removing-a-test)).
- **Planted breaks still fail.** After moving or splitting a job, break what it guards and watch it go red.
