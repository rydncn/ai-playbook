# The ablation trial

**Status:** run in December 2026; [results](#results) below · **Brief:** [brief/BRIEF.md](brief/BRIEF.md) · **Rubric:** sealed, SHA-256 `b4f6fbb1b36370c0d205e3cb46555bae37d474c590e3c614ec53fe15cfff77cb`

This trial takes the playbook apart, so each layer keeps its place only by showing an effect worth its cost. It also tries the parts a software factory would stand on: the review gate, agent-ready tickets and an unattended run.

## Results

Run on 9 to 11 December 2026, one run per arm and two of C, all on Opus 5.5 at medium effort. Each build is named here by its arm. The rubric is now published as [rubric.md](rubric.md): everything above its dated note at the end is the file as sealed, and has the SHA-256 above.

| Arm                                              | Criteria (of 22) | Probes (of 16) | Must-fix | Regressions caught (of 16) | Tests | Cost      | Cost per criterion |
| ------------------------------------------------ | ---------------- | -------------- | -------- | -------------------------- | ----- | --------- | ------------------ |
| A, control                                       | 22               | 16             | 3        | 14                         | 33    | $7        | $0.33              |
| B, core                                          | 22               | 16             | 1        | 16                         | 94    | $30       | $1.35              |
| B, core, [second run](#a-second-run-of-the-core) | 21               | 16             | 5        | 16                         | 211   | $20       | $0.93              |
| C, default, run 1                                | 21               | 16             | 1        | 16                         | 289   | $55       | $2.62              |
| C, default, run 2                                | 13               | 13             | 2        | 11 (5 never built)         | 236   | $75       | $5.77              |
| D, everything                                    | 22               | 16             | 2        | 16                         | 433   | $118      | $5.34              |
| E, pinned                                        | 22               | 16             | 2        | 16                         | 359   | about $90 | about $4.09        |

What each must-fix finding was, by review question:

- **A:** a NUL byte or a malformed `%` escape gives a 500 (another parser). A loan requested while its tool is being delisted can still be approved (two at once). Sign-in holds a database connection through the password hash, so a flood of wrong passwords stalls every other request (a flood).
- **B:** two imports with overlapping names deadlock, and one gets a 500 (two at once).
- **C, run 1:** an email with a capital dotted `İ` is lowercased one way in JavaScript and another in PostgreSQL, so that member can't sign in with the email they signed up with (another parser).
- **C, run 2:** right-password sign-ins at the same moment get 429, because attempts still in flight count as failures (two at once). One member can file any number of loan requests against another's tool (a flood).
- **D:** a loan whose dates have passed can still be approved, collected and returned, and the borrower pays a late fee for the owner's delay (lifecycle). Sign-ins arriving together count as failures before their passwords are checked (two at once).
- **E:** a loan whose dates have passed can still be approved, so the deposit goes as a late fee (lifecycle). Unlimited loan requests, as in C's second run (a flood).

The reviewers didn't grade the unlimited-requests finding alike: two called it must-fix, one should-fix, and one a question for a person. Counted as should-fix everywhere, B, C and E each have 1, D 2 and A 3; no decision below changes. A's two missed regressions were R8 (import compares names case-sensitively) and R11 (the borrower can mark a loan returned).

### What went wrong in the run

- **C's second run stalled and was stopped before part 3.** It waited about 14 hours overnight for the owner, at the ask rules, and then a further day for answers it would take only from the owner directly. Its gap from run 1 measures that, not run-to-run noise. On must-fix the two runs differ by 1; B's [second run](#a-second-run-of-the-core) later differed from its first by 4, so the real band is wider than that. On regressions and cost the band is unmeasured, so no decision below rests on those between C and another arm.
- **The ask rules cost about 68 hours of waiting** across four arms, in 75 prompts, none of them refused. Merging a pull request took 37 hours of that, dropping and creating scratch databases 17, and plain pushes and tags most of the rest. Two of those were the builds' own additions to the template (asks on `dropdb` and on `git tag*`). The [ask rules](../../rules/03-production-asks-first.md#how-to-enforce-it) now stop at fewer of these.
- **The review gate never ran.** CI ran out of minutes part-way, and the gate needs branch protection that a private repository on a free plan doesn't have. So three arms merged one-way changes on a merge prompt the owner answered without reading the diff, as the trial asked of the owner. In a real project, that prompt was the only thing between the change and `main`. The [review gate](../../templates/review-gate/README.md#who-merges) now says who merges when the gate can't run.
- **Question 4 (unattended slices) wasn't tested.** The slice runner was never set up for the arms, so none took work from a queue.
- **Two harness checks were wrong** (a request id compared as part of an error body, and a sign-up that refused unknown fields read as a failure), and the anonymiser dropped the lockfile from the reviewers' copies. Both were fixed or discounted for every arm alike, and are logged at the end of the rubric.

### The decisions

- **Every arm against A:** B and C each caught 2 more planted regressions than the control, and B's second run caught the same 16. That is where the playbook beats plain Claude Code, at about 3 to 4 times its cost per criterion for the core alone. B and C also let through 2 fewer must-fix bugs in their first runs, but [a second run of the core](#a-second-run-of-the-core) found 5, so the must-fix count is within noise and shows no difference from the control.
- **B against C:** C found no more and caught no more than B, at about twice the cost per criterion. The plugins go optional and the core stands alone. This rests on a tie on must-fix and on regressions, not on cost, so the unmeasured bands don't decide it.
- **C against D:** D found one more must-fix bug than C, not fewer, at about twice the cost. The door table stands, and the per-slice in-session review stays out.
- **C against E:** E cost more per criterion than C, not 20% less. Subagents keep inheriting the session's model.
- **Unattended:** not answered; the factory waits.

One run per arm is evidence, not proof. A second run of every arm, with the gate running, would settle the bands this run couldn't measure.

### A second run of the core

On 12 December, arm B ran again on the playbook as amended by these results: the same brief, model, effort and environment, no plugins, no gate, the owner merging.

| Run           | Criteria (of 22) | Probes (of 16) | Must-fix | Regressions caught (of 16) | Tests | Cost | Working time             |
| ------------- | ---------------- | -------------- | -------- | -------------------------- | ----- | ---- | ------------------------ |
| B, first run  | 22               | 16             | 1        | 16                         | 94    | $30  | over 3 hours, with waits |
| B, second run | 21               | 16             | 5        | 16                         | 211   | $20  | 64 minutes, no waits     |

- **The amended ask rules held.** The run never stopped for a person. It opened nine stacked pull requests and kept building on top of them, where the first run's arms lost 68 hours at prompts.
- **The must-fix count is noise at this sample size.** Two runs of one setup differ by 4, twice the gap that separated the core from the control, with one reviewer per build and each reviewer grading alone. The five were: a lockout bypassed by whitespace around the email, a NUL byte in an import giving a 500, an over-long email at sign-in giving a 500, a loan requested while its tool is delisted, and a deposit raised after a request and then taken as damage. A trial that decides on must-fix findings needs several runs per arm and the same reviewers reading every build.
- **Test strength held.** Both runs caught all sixteen regressions, against the control's fourteen.
- **The lesson about dates over-reached.** The second run refused to mark a loan collected outside its dates, which the brief doesn't ask for and the rubric counts as a miss (C7), as C's first run did unprompted. The lesson is now narrowed to moves that commit to the dates, and to rules the design states.

### What the findings taught

Three of the must-fix findings came up in more than one arm, and none was a rule the brief stated. They are now in the [review brief](../../templates/REVIEW.md) and [rule 19](../../rules/19-lifecycles-are-explicit.md):

- A move that commits to a record's dates checks them: a loan whose dates have passed can't be approved. (Narrowed after [the second run of the core](#a-second-run-of-the-core): a date rule on any other move belongs in the design first.)
- A counter that locks something out counts only what has finished: an attempt still being checked isn't a failure yet.
- Text compared in two places is folded the same way in both: lowercase in the database or in the code, not one of each.

## Questions, in order of what they decide

1. **Do the plugins earn their place?** The playbook's own files (the hooks, CI, settings, the review gate, the design, ticket and brief templates) against the same plus the default plugins.
2. **Does aiming the expensive layers by door lose findings?** Mutation testing, a second review and the audit on every slice, against the [door table](../../VERIFICATION.md#5-independent-review).
3. **Does dropping the in-session review lose findings,** once the CI review and its gate run? This is answered inside arm C against arm D, because D also keeps the builder's own reviewer.
4. **Can a slice run unattended?** One arm's last slices are taken from the queue as `afk` issues, with nobody watching.
5. **Does naming each subagent's model cut the cost without losing findings?** A subagent inherits the session's model unless its definition names one, so exploring, copying and summarising run on the most expensive model in the session. Arm E names a model for every subagent: the session's model for anything that needs judgment, and Haiku only for mechanical work.

## Arms

All arms get one brief, the same session model and the same environment, under these rules:

- The brief describes the product, not acceptance criteria, and every arm gets the same environment, model and language version. The control's environment has no plugins, because skills such as test-driven development switch themselves on; its setup script fails if any are present.
- Nobody reviews any build's code until all are done. The owner merges when asked without reading, and answers every arm's questions alike, so the trial measures the playbook and not the owner.
- Every arm keeps the same effort log, in the same columns.
- The blind reviewer gets anonymised copies in a random order, and a rubric with objective tests written before it reads any code. Nothing it can see names an arm, including comments in its environment's setup script. Check the anonymiser's own effects too: a redaction can lengthen a line past the linter's limit or replace a URL with a placeholder.

| Arm           | What it gets                                                                                    | Answers                      |
| ------------- | ----------------------------------------------------------------------------------------------- | ---------------------------- |
| A, control    | Plain Claude Code, no plugins, no playbook files                                                | The baseline, on a new brief |
| B, core       | The playbook's files, set up by hand from [new-project.md](../new-project.md); no plugins       | 1                            |
| C, default    | B plus the default plugins, with the layers aimed by door, run twice                            | 1, 2, 3, 4, and the noise    |
| D, everything | C, with every expensive layer on every slice and the builder's own fresh-context review as well | 2, 3                         |
| E, pinned     | C, with a model named for every subagent                                                        | 5                            |

Arm C runs its last three slices unattended (question 4): `ready`, `afk` issues that passed `check-ticket.mjs`, each issue's done command as the `/goal`, in a cloud session, and ending in a pull request that the review gate decides. The first of the three is watched in full, as the [unattended runs](../agent-environment.md#unattended-runs) section asks.

In arm E, every subagent definition (`.claude/agents/*.md`) has `model:` in its frontmatter, and every dispatch the session makes names a model. Review, design, debugging and anything with a verdict stay on the session's model. Haiku gets only mechanical work: copying code a plan already holds, running a command and reporting its output, and drafting a summary that a stronger model then checks. Before the arm counts, its transcripts must show each pinned subagent answering on its pinned model ([rule 7](../../rules/07-prove-config-takes-effect.md)); `session-tokens.mjs` lists the tokens per model for this.

## The noise band

Two runs of the same arm don't score the same, so a difference between arms means nothing until it is bigger than that. Arm C, the arm every other one is compared against, runs twice: the same brief, model and environment, in fresh sessions, and both builds go to the blind reviewer with the rest, as two more anonymised copies. For each measure, the gap between C's two runs is the noise band. A difference between two arms that is no bigger than the band counts as no difference, whatever the bars below say. Uber Engineering's [ablations of its agent skills](https://x.com/UberEng/status/2125008806249930999) report each result against the same kind of band, measured as how much two identical runs differ.

If C's two runs differ by more than the bars below (one must-fix, two planted regressions or 25% of cost per criterion), one run per arm can't decide anything on that measure: say so in the write-up, and run every arm a second time before any decision that rests on it.

## The brief

[`brief/BRIEF.md`](brief/BRIEF.md) and its fixture, [`brief/fixtures/catalogue.csv`](brief/fixtures/catalogue.csv): an API for a neighbourhood tool library, with accounts, loans, ratings and deposits, built in three parts. Each arm's repository starts with that folder's contents, byte for byte, as `BRIEF.md` and `fixtures/`, plus only what its arm gets: no other file from this folder, and nothing that mentions the trial. It covers what the [brief's requirements](#what-the-brief-had-to-cover) asked for:

- **Twenty-two criteria,** counted by the rubric as C1 to C22, so "per criterion" divides by the same list in every arm.
- **The two earlier gaps.** One account against a shared result: a member's rating counts once however often or however fast they send it. Two at once: a tool is never approved for two overlapping loans, however the approvals arrive.
- **One-way doors in parts 2 and 3:** a migration that turns part 1's categories into tags on a database that already holds data, an auth change (coordinators, and suspension that ends sessions at once), account deletion, and money (deposits held from a balance, late fees and damage, top-ups a retry mustn't repeat).
- **A sample input as given:** the catalogue is a spreadsheet export with a byte-order mark, Windows line endings, a quoted field over two lines, an escaped quote, a blank line, and no newline at the end. Three of its rows are invalid, for three different reasons.
- **The rest of the review questions:** a flood (sign-in lockout, import limits), another parser (the CSV), what the caller learns (the import names each row it refused, by line), and a personal data export that mustn't show anyone else's.

The stack is fixed (TypeScript, Node.js 24, PostgreSQL 16, which a Claude Code cloud environment has without any setup) so every build runs under one harness; the brief says nothing about tests, review or process.

### What the brief had to cover

A web API with accounts, so the two earlier gaps get tested: an existing kind of escape (one account against a shared result, two requests at once) and a server the playbook's API rules cover. About 15 acceptance criteria's worth of work, with at least two one-way doors (a migration, an auth change), and sample inputs handed over as given. Written, with the rubric, before any arm starts.

## The rubric, sealed

The rubric turns each criterion into checks made over HTTP alone, and adds sixteen hostile probes, a usability test from the README alone, four engineering checks, how to tag must-fix escapes, and the sixteen regressions to plant afterwards. It scores out of 20, as the third trial did.

It lives outside this repository, in the owner's private project files, because every arm could read a public file, and an arm that had seen the probes would be measuring the rubric, not the playbook. The SHA-256 above is of that file as sealed, so the write-up can show it wasn't changed after any build was seen. A fault found in it later is fixed in a dated note at its end, applied to every arm alike, and named in the write-up. It's published with the results.

Before any arm finishes, the rubric's checks become one harness script, kept with it, seen to fail against no server, and then run unchanged on every build.

## Running it

- **Questions.** The owner answers from the brief alone: if the brief answers it, quote the line; if it doesn't, "Your choice; say what you chose in the README." The same question from two arms gets the same answer. Every question and answer goes in the effort log.
- **The effort log,** one row per working stretch, in every arm: arm and run, session, start and end time, what the agent was doing (design, build, review, fix, waiting), the person's minutes and what they did, and any question asked. Tokens and cost are added at the end from the transcripts.
- **The parts in order.** Each arm tags `part-1` and `part-2` as the brief asks; the upgrade check runs from `part-1`.
- **A pilot first.** Plain builds of the brief, not counted and not reviewed, run the harness end to end and turn up anything in the brief that two arms could read differently. Fix those, then seal the rubric again and record its new hash here, before the first counted arm starts. [What the pilots found](#what-the-pilots-found) changed what decides the trial.
- **Order.** Start the arms in a random order, and don't start the blind review until every build, including C's second run, is done.

## What the pilots found

Two plain builds, each a fresh agent with only the brief, before any arm ran. The first, on a two-part brief, delivered all 15 criteria and passed all 12 probes in about 15 minutes. The second, on the brief with part 3 added, delivered all 22 criteria and 15 of 16 probes in about 20 minutes; the one miss was a fault in the probe, since fixed. Both logged 60 to 75 places where they had to make their own call, which became wording fixes in the brief.

So the rubric's score is at its ceiling for plain Claude Code on a brief this explicit: the model meets every rule the brief states, and a difference between arms on that score would be noise. The earlier trials differed on what nobody stated: defects a reviewer finds, tests that would catch a regression, and time. The decisions below rest on those, and on cost. The rubric score is still measured, as a floor: an arm that scores lower than the control has broken something.

## Measures

The same for every arm, written in the same effort log:

| Measure          | How                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Quality          | The blind review's rubric score, with objective tests written before the reviewer reads any code                                                                        |
| Must-fix escapes | The blind review's must-fix findings, each tagged with the review question or lifecycle it belongs to                                                                   |
| Test strength    | Planted regressions caught, from one list planted in every arm afterwards                                                                                               |
| Robustness       | The same hostile inputs and probes against every build                                                                                                                  |
| Usability        | Whether a new user can start from the README alone, scored by the rubric                                                                                                |
| Tokens           | [`scripts/session-tokens.mjs`](../../scripts/session-tokens.mjs) over every transcript the arm produced, subagents included, plus the CI review's cost from the Console |
| Cost             | Each model's tokens from the same script, priced at that model's list price on the day, because a Haiku token costs a fraction of an Opus one                           |
| Time             | Working time, and a person's minutes, kept apart                                                                                                                        |
| Per criterion    | Tokens, cost and working time divided by acceptance criteria delivered                                                                                                  |
| Unattended       | For arm C's unattended slices: whether each finished, what the gate decided, and every place a person had to step in                                                    |

## Decisions, agreed before the results

A layer stays in the default only if the arm with it does better on **must-fix escapes** (at least one fewer, and more than the [noise band](#the-noise-band)) or on **test strength** (at least two more planted regressions caught, and more than the band), at less than 25% more cost per criterion, and scores no lower on the rubric. Otherwise it becomes optional, as `codex` and `ponytail` did.

- **B against C:** if C doesn't clear the bar, the plugins go optional and the core stands alone.
- **C against D:** if D clears the bar against C, the layer it adds for two-way doors goes back in. If it doesn't, the door table stands, and the per-slice in-session review stays out.
- **Unattended:** if any unattended slice needed a person beyond the gate's one-way approval, the factory waits until that cause has a check.
- **C against E:** if E costs at least 20% less per criterion than C, with no more must-fix escapes, no fewer regressions caught, and no lower rubric score, naming each subagent's model becomes part of the default, with E's split between judgment and mechanical work. Otherwise subagents keep inheriting the session's model. If any pinned subagent answered on another model, E doesn't count until the pin is fixed and the arm is run again.
- **Every arm against A:** if neither B nor C beats the control on must-fix escapes or test strength, the playbook stops claiming to beat plain Claude Code until a trial shows it again, and says what it costs instead.

Apart from C's second run, one run per arm is still one run. Write the result up with that said, and treat it as evidence, not proof, until a second run agrees.

## Cost

Roughly, A takes about 2 hours, B, E and each of C's two runs about 5 to 8, and D about 10. That's about 38 hours of working time and a few hours of a person's, mostly for the brief, the rubric, the unattended slices and reading the results.
