# Changelog

Newest first. Each entry says what a project set up against an earlier version should do about it. From v1.0.0, releases are git tags and a project records its release as `"playbook"` in `.claude/playbook.json`; before that, it recorded a commit in its `CLAUDE.md`. To catch up, read from that release or commit upwards, and skip any step marked **Undone**: a later entry reversed it. An entry that reverses an earlier step marks that step where it is.

## 2027-01-02 · v1.7.0: faster CI, listed decisions, and a ratchet that can't be swapped

From [Gary Basin's CI guide](https://gist.github.com/gbasin/14e1ca2d909ba4bfd388e09a7a9b11fe) and [Matt Pocock's notes](https://x.com/mattpocockuk/status/2138921198729719829) on what he tried.

- **[Keeping CI fast](docs/ci-speed.md).** Measure, read the slowest step's log, then fix waiting before repeated work before splitting jobs. On the first app it was tried on, a five-and-a-half-minute test step held 46 seconds of tests and a Jest that wouldn't exit.
- **[Removing a test](rules/15-tests-must-be-seen-to-fail.md#removing-a-test)** takes the planted breaks that show what else catches what it caught. The [review brief](templates/REVIEW.md) asks for them.
- **The [lint ratchet](templates/lint-ratchet) counts by file.** It compared totals per rule, so fixing a finding in one file paid for a new one in another. A swap inside one file still passes. An older baseline keeps working by totals, with a warning, until it is recorded again. Tested.
- **Pull requests list the agent's decisions** ([template](templates/pull_request_template.md), [VERIFICATION.md](VERIFICATION.md#5-independent-review)): each choice nobody specified, what it was instead of, and how to undo it. The review brief checks for missing ones.
- **[Property tests](templates/property-tests) for a lifecycle,** optional: random sequences of moves against the design's table ([rule 19](rules/19-lifecycles-are-explicit.md)). The example was run and seen to fail; no project has used it yet.

**Existing projects:** copy the updated `REVIEW.md` over the project's, keeping its first line. Add the Decisions section to the pull request template and the new Workflow line to `CLAUDE.md`. If you use the lint ratchet, copy `check-lint-ratchet.js`, run it once without `--update` to see that nothing rose, then run it with `--update` and commit the baseline. Search the last CI log for "did not exit". Then set `"playbook"` to `1.7.0`.

## 2027-01-01 · v1.6.0: releases, old versions, and two ways to look for what the tests missed

Prompted by [one developer's account](https://x.com/forti_ez/status/2138561126140957129) of how they ship a side project with agents. Most of it the playbook already did; these are the parts it didn't.

- **Old versions against the new backend.** People keep an installed app for months, and a backend change can break it while every test on today's code passes. The last release's own journeys now run against the new backend before it deploys ([gate checklist](templates/GATES.md#end-to-end-and-release)); the [API rule](templates/rules/api.md#old-clients-keep-working) says what counts as breaking, and the [review brief](templates/REVIEW.md) asks what a version already on someone's phone does with the change.
- **A [release plan](templates/RELEASE.md).** The playbook stopped at the release. This adds a preview first, a way back that has been rehearsed, and the signals, limits and person watching, decided beforehand. The [React Native rule](templates/rules/react-native.md#updates-reach-old-and-new-builds) has the EAS Update commands, from Expo's documentation and not run here.
- **A [`breaker` agent](templates/breaker/breaker.md),** optional: it didn't build the change, and tries to break it in the running app. It never gates, because its runs differ. Not yet tried on a project; the [backlog](docs/backlog.md) says what would keep or drop it.
- **[API fuzzing](templates/api-fuzz),** optional: Schemathesis on each ready pull request and a ZAP scan weekly, against a throwaway server. On a small API with two planted faults, Schemathesis found both and ZAP one. The workflow's commands were run locally, not yet on GitHub.

**Existing projects:** copy the updated `REVIEW.md` over the project's, keeping its first line. If people install your app or client, add "Old clients keep working" to `.claude/rules/api.md` and, for a phone app, the new section of `react-native.md`, and fill in `RELEASE.md` as `docs/release.md` before the next release. The breaker and the fuzz workflow are optional. Then set `"playbook"` to `1.6.0`.

## 2026-12-18 · v1.5.0: what Anthropic's rethought best practices add

Anthropic's [Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/) moves the weight from the prompt to the setup. Most of it the playbook already did (prompt audits, auto mode, the sandbox, cloud environments, the stop hook, CI, a review brief); these are the parts it didn't.

- **Project threads don't load `.claude/settings.json`,** according to the post: no ask or deny rules and no Claude Code hooks. [Rule 3](rules/03-production-asks-first.md#where-the-settings-dont-load) and [agent-environment.md](docs/agent-environment.md#project-threads) say what holds instead (branch protection, required CI, the environment), give the project instructions that carry the contract to every thread, and limit threads to three at once, never two on the same files ([rule 17](rules/17-one-task-per-session.md)). The `CLAUDE.md` template asks the person before the same commands in a thread. Not yet tested in a thread here.
- **The checks get the session's environment** ([hooks](templates/hooks/README.md#checks-that-need-a-database-or-a-service)). In the trial, a stop hook ran tests without `DATABASE_URL` and another under the wrong Node, and both reported failures that weren't. One `scripts/check.sh` prepares services, runtime and test values for the hooks and a person, and stops with a reason when it can't. The stop hook's message now says a check that is wrong or can't reach something is reported, not worked around. Tested.
- **The checks that decide done are one-way.** `scripts/check.sh` joins the review gate's one-way paths and the runner's refused list, and the [`one-way-paths`](templates/review-gate/one-way-paths) and [CODEOWNERS](templates/CODEOWNERS) templates suggest the committed acceptance tests. Tested.
- **Deny what can't be taken back locally** ([settings template](templates/settings.json)): `git reset --hard`, `git checkout -- …`, `checkout .`, `checkout -f` and `checkout HEAD -- …`, `switch --discard-changes`, `git clean`, `git stash drop` and `clear`, `git restore`, with their `git -C dir` forms. `git restore --staged` and `git clean -n` go with them; rule 3 says what to use instead. [Rule 15](rules/15-tests-must-be-seen-to-fail.md) has warned against `git checkout -- file` since it erased work in a trial; now it's a check. Where nobody answers, rule 3 says to deny a merge rather than ask.
- **The review brief** ([`REVIEW.md`](templates/REVIEW.md)) opens with what failure means for the project, caps should-fixes at five, and has a second round review only what changed, two rounds at most ([VERIFICATION.md](VERIFICATION.md#3-build-against-the-check)). It lives at the project's root as `REVIEW.md`, where Anthropic's managed Code Review reads it from the default branch, and it is a one-way path, since it decides what passes. The [CI review](templates/claude-review.yml) now reads it from the base branch into its prompt, caps should-fix comments at five, reviews a later commit only from the last reviewed one, and from its third round reports must-fix findings only. Tested for the one-way path.
- **A [`verify` skill](templates/verify/SKILL.md),** optional: the project's own steps for running from a fresh clone and observing a change, with a case that should fail ([rule 5](rules/05-done-means-the-effect-was-observed.md)).
- **Three ask rules that never matched are gone:** `Write(./.claude/settings.json)`, `Write(./.claude/playbook.json)` and `Write(./.claude/hooks/**)`. Claude Code matches file edits only against `Edit(...)` rules, which the template already has, and warned about the `Write` ones at every start.
- **Sandbox and personal settings** ([agent-environment.md](docs/agent-environment.md#the-sandbox)): `failIfUnavailable`, `credentials.envVars` to strip tokens from commands, never the test runner in `excludedCommands`, and `Read(~/.ssh/**)` and `Read(~/.aws/**)` denied in your own settings.

**Existing projects:** move `docs/review-brief.md` to `REVIEW.md` at the root, take the template's changes, fill in its first line, and update the path in `CLAUDE.md` and `.claude/agents/`. Copy `before-stop.mjs` to `.claude/hooks/`. Remove the three `Write(...)` ask rules from `.claude/settings.json`. Add the new deny rules from the settings template, after checking nothing in the project's own scripts or skills uses those commands. If the checks need a database or a particular runtime, write `scripts/check.sh` and point `.claude/playbook.json`'s commands and CI at it; add it to `.github/one-way-paths` and CODEOWNERS, with the acceptance tests once committed. Add `REVIEW.md` to `.github/one-way-paths` and CODEOWNERS. Copy `gate.mjs` and, if you run it, `publish-check.mjs`. If you run the CI review, take the template's brief step, `fetch-depth`, "Which round this is" section, summary marker, comment cap and `allowedTools`, keeping your own prompt. If you work in a Project, set its instructions from agent-environment.md. Then set `"playbook"` to `1.5.0`.

## 2026-12-12 · the README catches up with the trial, and says what it assumes

- **The README's evidence is the ablation trial's:** 16 of 16 planted regressions caught in both runs of the core against 14 for plain Claude Code, at about 3 to 4 times the cost per criterion, with must-fix findings within noise. It replaces the earlier trial's score of 15 of 20 against 13.
- **[What this assumes](README.md#what-this-assumes):** what a session and the two CI templates that call a model send to a provider, what the optional second-model review sends to a second one, and that the rules, templates, hooks and check scripts call no model.
- **Auto-update is my own setup,** not advice: this repository is in the supply chain of any machine that follows it, so the README says to leave auto-update off and update on purpose.

**Existing projects:** nothing required.

## 2026-12-12 · a second run of the core, and two corrections

- **[A second run of the core](docs/trials/ablation.md#a-second-run-of-the-core),** on the amended playbook. The ask rules held: all three parts in 64 minutes with no stop for a person, on nine stacked pull requests. It caught all sixteen planted regressions again.
- **Correction: the must-fix count doesn't separate the core from plain Claude Code.** The blind review found 5 in this run against 1 in the first, more than the gap of 2 the earlier entry rested on. The core's measured advantage is test strength: 16 of 16 regressions caught in both runs, against 14.
- **Correction: the lesson about dates is narrower** ([rule 19](rules/19-lifecycles-are-explicit.md), [review brief](templates/REVIEW.md)). A move that commits to a record's dates checks them; any other date rule is the design's to state. The second run, following the wider wording, refused a collection the brief allows.

**Existing projects:** copy the updated `REVIEW.md` over the project's.

## 2026-12-11 · the ablation trial's results: the core stays, the plugins go optional

- **[The results](docs/trials/ablation.md#results).** Six builds of the trial's brief, scored by the sealed rubric, a blind review and sixteen planted regressions. The core files let through 2 fewer must-fix bugs than plain Claude Code (**corrected** above: within noise) and caught 2 more regressions, at about 4 times its cost per criterion. Adding the default plugins found no more and caught no more, at twice the core's cost. Every expensive layer on every slice found no fewer, at four times. Naming a model for each subagent cost more, not less. One run per arm: evidence, not proof.
- **Superpowers, Matt Pocock's skills and Cloudflare's security audit are optional** ([setup](docs/setup.md#optional)). The install script and the cloud setup script install only the `playbook` plugin. [VERIFICATION.md](VERIFICATION.md#the-path) still says which skill to use for a step if one is installed.
- **Three lessons from the findings,** each in more than one build and none stated in the brief: a lifecycle move checks the record's dates as well as its state ([rule 19](rules/19-lifecycles-are-explicit.md)); a lockout counts only attempts that have finished; text compared in two places is folded the same way in both ([review brief](templates/REVIEW.md)).
- **Who merges** ([review gate](templates/review-gate/README.md#who-merges)). With the gate required and unbypassable, the agent merges and the merge asks go. Without it, a person merges after reading the one-way files, and the agent doesn't wait at a merge prompt. In the trial, merge prompts cost 37 hours of waiting and let one-way changes through unread.
- **The ask rules** catch a merge through the API too (`gh api …/pulls/…/merge`), and no longer ask before a bare `git push`, which the pre-push hook already keeps off `main`. [Rule 3](rules/03-production-asks-first.md#how-to-enforce-it) and the setup skill say to scope a rule to the shared target, not to a command with local or read-only uses: a build's own ask on `dropdb` cost it 17 hours, and another's on `git tag*` nearly 8. The [`CLAUDE.md` template](templates/CLAUDE.template.md) tells the agent to run a command that asks on its own, last, with everything else pushed.
- **The freeze on new layers is lifted.** A new layer goes in as optional until a trial shows it pays.

**Existing projects:** to drop the plugins, take `superpowers`, `pocock-extras` and `security-audit` out of the cloud environment's setup script and `enabledPlugins`, or keep any you use; nothing breaks either way. In `.claude/settings.json`, remove `"Bash(git push)"` from the ask list if the pre-push hook is wired (`git config core.hooksPath`), remove any ask on a local or read-only command, and add `"Bash(gh api*/pulls/*/merge*)"`, unless the review gate is required and unbypassable, in which case write the ADR and drop both merge rules. Copy the updated `REVIEW.md` over the project's, and add the template's new sentence about commands that ask to `CLAUDE.md`.

## 2026-12-09 · the ablation trial decides on findings, tests and cost

- **Two pilot builds** of the [ablation trial's](docs/trials/ablation.md#what-the-pilots-found) brief, by a plain agent, delivered every criterion and passed almost every probe in under 20 minutes, even after a third part (deposits, late fees, a personal data export) made the brief harder. The rubric's score is at its ceiling for plain Claude Code on a brief this explicit.
- **So the decisions rest on what the pilots couldn't saturate:** must-fix findings from the blind review, planted regressions the build's own tests catch, and cost per criterion. The rubric's score stays as a floor.
- **The [brief](docs/trials/brief/BRIEF.md)** has a third part, and the rubric 22 criteria and 16 probes. It was sealed again, with its new hash in the trial.

**Existing projects:** nothing required.

## 2026-12-09 · the ablation trial's brief, and the core first

- **The [ablation trial](docs/trials/ablation.md) is ready to run.** Its [brief](docs/trials/brief/BRIEF.md) is an API for a tool library in two parts, with a spreadsheet export to import as given, both earlier gaps (two approvals at once, one member's rating against the average), and three one-way doors in part 2: a migration over part 1's data, coordinators who can suspend accounts, and account deletion. The rubric is sealed outside the repository, so no arm can read it, with its SHA-256 recorded in the trial; it scores out of 20, as the third trial did, from checks made over HTTP alone. The trial also now says how questions are answered and what the effort log holds.
- **The README leads with the core:** the rules, the review brief, the design template, CI, permissions and hooks, which were in place for the one controlled trial. The review gate, tickets, the criteria check and the slice runner, all added since, are listed as optional and not yet measured.
- **New layers wait for the trial:** no new hooks, workflows, templates or plugins until it runs. Fixes and rule lessons still go in.
- **[Rule 10](rules/10-keep-always-loaded-context-small.md) has an exception:** Superpowers' skills keep their capitalised emphasis until the trial's B against C arms say whether the plugins earn their place.
- **A fix:** the document check dropped a heading's inline code from its anchor, so a correct link to a changelog heading with a commit in it failed. GitHub keeps the code's text; the check now does too. Tested, seen failing first.

**Existing projects:** nothing required.

## 2026-12-08 · checks for a public repository

Two projects made public found Claude Code session links in most of their commits and pull request descriptions, because cloud sessions add them by default, and an instruction in `CLAUDE.md` didn't stop them coming back. Both projects added checks; the playbook now has them as templates and runs them on itself.

- **[`templates/public-repo`](templates/public-repo):** `check-session-links.mjs` refuses session and project-thread links, `Claude-Session:` trailers and attribution comments in a pull request's commits, title and description; `check-private-words.mjs` refuses any word from a private list, held in the `PRIVATE_WORDS` secret, in tracked files and commit messages, naming each hit only by its position in the list. `public-repo.yml` runs both. Tested, each seen failing first.
- **[`pre-push`](templates/hooks/pre-push)** runs the session-link check on the commits being pushed when `scripts/check-session-links.mjs` exists, so a private project's pushes are unchanged. Tested with a real push.
- **The [`CLAUDE.md` template](templates/CLAUDE.template.md)** has the rule for a public repository, and the [gate checklist](templates/GATES.md#repository-settings) points to the checks.
- **This repository** has its own `CLAUDE.md` with the rule, and runs both checks. Its history keeps the links already on main: rewriting it would break every project's record of the commit it was set up against.

**Existing projects:** a private project, nothing. A public one: copy the two scripts into `scripts/`, `public-repo.yml` into `.github/workflows/`, and the updated `pre-push` into `.claude/hooks/`; add the `PRIVATE_WORDS` secret, for Dependabot too; add the rule to `CLAUDE.md`.

## 2026-12-08 · documents that match what ships

The rest of the outside review's findings:

- **[VERIFICATION.md](VERIFICATION.md#4-gates) says what the CI template ships,** what it has switched off until the project needs it, and what a project adds from the gate checklist. It listed mutation testing, random-order tests, migrations on an empty database, the privilege check and accessibility checks as if every project's CI ran them; the template runs none of them.
- **The Expo and Supabase stack plugins are pinned** ([setup](docs/setup.md#stack-plugins)). They were added from their own marketplaces with no pin, while the same page said every third party is pinned. They are now listed in this marketplace with a commit, like the Vercel and Callstack entries, and the table of what each plugin runs includes Expo's MCP server.
- **The shell-edit check handles every file name, and lints in one run** ([`after-edit.mjs`](templates/hooks/after-edit.mjs)). It skipped names git quotes (non-ASCII, some spaces), and ran ESLint once per file inside a 60-second limit. Tested.
- Smaller fixes: the `pre-push` header no longer suggests a `prepare` script, which the playbook's `.npmrc` stops; "Three levels" has four rows and is now "Four levels"; rule 17's link follows Anthropic's renamed heading; and the third trial's entry below links to the write-up in the commit that still had it.

**Existing projects:** copy `after-edit.mjs` and `pre-push` to `.claude/hooks/`. If `.claude/settings.json` enables `expo@expo-plugins`, `supabase@supabase-agent-skills` or `postgres-best-practices@supabase-agent-skills`, enable the same names `@ai-playbook` instead, remove the two `extraKnownMarketplaces` entries, and change any cloud setup script the same way.

## 2026-12-08 · v1.4.0: checks that cover what they claim

From the same outside review as the review gate fix: three checks covered less than the playbook said they did, and nothing told a project its copies were old.

- **The Stop hook checks a turn that committed** ([hooks](templates/hooks)). It ran only when `git status` showed changes, so a turn that committed its work, as the playbook asks, was never checked. It now also runs when HEAD has moved since its last check. `testChanged` compares with the main branch (`vitest run --changed origin/main`, `jest --changedSince=origin/main`), since a plain `--changed` finds nothing after a commit. Tested.
- **The secret-file deny rules cover any folder,** and `.env.production`, `.env.staging`, `*.pem` and `*.key` ([settings template](templates/settings.json)). [Rule 13](rules/13-content-is-data-not-instructions.md) now says the rules stop shell reads only with the sandbox on.
- **One list of one-way paths** ([`one-way-paths`](templates/review-gate/one-way-paths)). The gate's defaults, the runner's and the template had drifted, and none covered the rule checks, the lint ratchet, the audit allowlist, the ESLint configuration, `.gitleaksignore`, `.npmrc` or other lockfiles. They are now one list, with a test that keeps the three the same, and the runner refuses every check script, `.js` ones included. Tested.
- **The playbook plugin says when a project is behind** ([plugin](plugins/playbook)). At session start, it compares the project's `"playbook"` release with its own and, when older, tells Claude to say so and where to start reading here. Tested.

**Existing projects:** copy `before-stop.mjs` to `.claude/hooks/`, and change `testChanged` in `.claude/playbook.json` to compare with `origin/main`. Take the deny rules from the settings template. Replace `.github/one-way-paths` with the template, keeping your own group at the end, and copy `gate.mjs` and, if you run it, `publish-check.mjs`. Then set `"playbook"` to `1.4.0`.

## 2026-12-08 · the review gate's approval names the commit

An outside review of the playbook found that the review gate, the one control every unattended run relies on, could be passed by the agent it guards:

- **An approval names the commit it approves** ([review gate](templates/review-gate)). The `human-approved` label is gone: it wasn't tied to a commit, so an approval given after reading one commit also passed a commit pushed later, and it survived a push whenever the job that removed it failed. A person now approves with an approving review on the head commit, or a review (a comment will do, on a pull request opened in your name) that says `Approved <sha>` for it. Submitting a review reruns the gate. Tested.
- **The verdict comes from the review run** ([`claude-review.yml`](templates/claude-review.yml)). Any workflow on any branch posts as `github-actions[bot]`, so the gate no longer trusts a comment for being from that account. It takes the verdict from the review job in its own run; when a person's review reruns it, it takes a recorded verdict only after checking that the run the comment names is this workflow, on a pull request event, for this commit. Tested.
- **Agents get their own GitHub account** ([new project, step 7](docs/new-project.md#7-review)), with a token that can't push workflow files. While agents act as you, the gate can't tell your approval from theirs. The [settings template](templates/settings.json) now asks before `gh pr review` and the reviews API, as a tripwire only.

**Existing projects:** copy `gate.mjs` to `scripts/review-gate.mjs` and `outcomes.mjs` to `scripts/review-outcomes.mjs`. In `.github/workflows/claude-review.yml`, take the template's `on:`, `concurrency:`, the review job's `if:` and `outputs:`, the "Record the verdict" step, and the gate job, and delete the "Reset approval" job; keep your prompt. Add the two ask rules to `.claude/settings.json`. Delete the `human-approved` label, and approve from now on with a review that says `Approved <sha>`. Set up the agent account and its token, and sign the agents' `gh` and cloud sessions in as that account.

## 2026-12-08 · v1.3.0: feedback from a phone app build

A phone app built over about five weeks, mostly in cloud sessions, with thousands of tests and several review rounds, found these:

- **A real phone from the first slice** ([React Native rule](templates/rules/react-native.md#a-real-phone-from-the-first-slice)). The app crashed at launch the first time it ran on a phone, after every device check had said "not run". The first slice now ends with a build that opens on a phone, and CI fails when "not run" rows pass a limit the project sets.
- **Android build memory.** The native build ran out of memory on a laptop, on GitHub's runner and on EAS, each found separately. The React Native rule now starts with one architecture and one Gradle worker.
- **One task per session gets a reminder** ([rule 17](rules/17-one-task-per-session.md)). With nothing to check it, a session ran six tasks to about 282,000 tokens. The new `session-size.mjs` hook reminds Claude once, when a person's message arrives after 150,000 tokens added, that a new task belongs in a fresh session. It runs only on a message, so a long single task is never interrupted. Tested.
- **A handoff is replaced, not added to,** and stays under 150 lines. One grew to 460 lines, about 34,000 tokens, read before any work. The session-start hook says when it's longer. Tested.
- **`pre-push` and `.npmrc` cancelled each other.** `ignore-scripts=true` also stops the project's own `prepare`, so a fresh clone never pointed git at `.claude/hooks`. The hooks README and setup skill now use a `hooks:install` script, and the session-start hook says when git won't run `pre-push`. Tested.
- **The rule check hid code after a comment opener in a regular expression** (`/^\/*$/` hid the rest of the file) or in JSX text with no end. It now reads regular expressions, and leaves a `/*` with no end as code. A `/*` in JSX text that a later real comment closes still hides the code between, so a check that must see every file takes its comments from a parser. Tested, with each fix seen failing first.
- **Pattern checks are a second layer** ([rule 1](rules/01-enforce-security-boundaries-with-checks.md)). Two review rounds found eight and then five ways past one, and only the owner stopped a third. The layer that holds is an allowlist of imports and a build without the capability; the [review brief](templates/REVIEW.md) now reports ways past a second layer as known gaps, in one round.
- **What a cloud session can't do** ([agent-environment.md](docs/agent-environment.md#what-a-cloud-session-cant-do)): merge its own pull request, download a run's artifacts, run a Codex review, or build a native app. [docs/new-project.md](docs/new-project.md) asks who does each from the start.
- **A `CLAUDE.md` line that cites an ADR is checked against it.** One said an ADR rejected a choice the ADR never mentions. The review brief's rules item now asks for it.
- **Dependabot and Expo.** [`dependabot.yml`](templates/dependabot.yml) has a commented block that leaves `react`, `react-dom` and `react-native` to the Expo SDK.
- **Catching up skips what was undone.** The changelog marks a step a later entry reversed as **Undone**; the context-budget steps are the first.
- **Kept:** the Label in Name assertion found a real fault on its first run, and the review brief's "to verify" list and few should-fixes gave a short, checkable review.

**Existing projects:** copy the updated `check-plugins.mjs` and the new `session-size.mjs` into `.claude/hooks/`, and add the `UserPromptSubmit` entry from `settings.hooks.json`. If `.npmrc` has `ignore-scripts=true` and `package.json` wires hooks with `prepare`, add a `hooks:install` script and run it. Replace `docs/handoff.md` with a short one if it is past 150 lines. Copy `templates/rule-check/check-rules.js` over `scripts/check-rules.js`. Copy the two new review brief lines into `docs/review-brief.md`. A phone app adds the "not run" limit to CI and the build memory settings.

## 2026-12-08 · less structure the model no longer needs

From Anthropic's [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/): structure that patched an earlier model's gaps now costs work without improving it, and an agent can't plan around a limit it can't see.

- **[Rule 10](rules/10-keep-always-loaded-context-small.md)** also removes emphasis (IMPORTANT, MUST, NEVER, CRITICAL, "be extra careful") and rules that patched an older model. It names `/doctor prompt-audit` for `CLAUDE.md`, rules and skills, and `/claude-api prompt-audit` for the prompts workflows send, to run again with each new model generation. `/playbook:init-project` flags emphasis, and the `CLAUDE.md` template says to leave it out.
- **`/playbook:lesson`** gives each lesson its reason, dates a lesson about how the model behaved with the model and month so it can be retired, and suggests a higher effort level before a lesson about shallow work.
- **[The slice runner](templates/runner)** tells the session when the job will stop and how many turns it has, and lets it run `date`. Its summary ends with the environment's problems (a missing tool, a failed credential, a command that did nothing), and a hand-back comment now quotes the summary. Checked with zizmor and by running the hand-back script with and without a summary; not yet run in Actions.
- **[Unattended runs](docs/agent-environment.md#unattended-runs)** show the agent its time and spend limits, and report what in the environment got in the way.
- **[Rule 17](rules/17-one-task-per-session.md)** says when a subagent is worth it, rather than sending all exploration to one.

**Existing projects:** run `/doctor prompt-audit` and rewrite any emphasis it or a search for capitalised IMPORTANT, MUST, NEVER and CRITICAL finds, each as a plain instruction with its reason, or as a check where it guards something that matters. If the project copied the slice runner, copy the updated `runner.yml` and refill its TODOs. If its `CLAUDE.md` says to send exploration to subagents, soften it the same way.

## 2026-11-26 · the ablation trial measures its own noise

- **The [noise band](docs/trials/ablation.md#the-noise-band):** arm C runs twice, and a difference between arms counts only when it is bigger than the gap between C's two runs. If that gap is already bigger than the decision bars, every arm runs twice before deciding. About 6 more hours. From Uber Engineering's [skill evals](https://x.com/UberEng/status/2125008806249930999), which report every ablation against how much two identical runs differ.

**Existing projects:** nothing to do.

## 2026-11-26 · v1.2.0: feedback from a feature build

A three-step feature build, on Windows with an existing Husky setup and an orchestrating session directing subagents, confirmed most of v1.1.0 and found these:

- **The stop hook remembers a send-back.** It sent the session back twice, minutes apart, for the same failure. It now doesn't send back again while the tree is unchanged since it did, and shows a one-line note instead. A project file that can't be read is still reported every time. Tested.
- **Its message leads with what fails,** then allows for a failure that is another agent's work in progress: leave it and say exactly what fails. Tested.
- **`lintChanged`** in `.claude/playbook.json`: the stop hook runs it in place of `lint`, for a project whose whole-repo lint is too slow for every turn.
- **`knownFailing`:** a command that exists but fails on this checkout, with the reason. The stop hook skips it; the setup run reports it as known, and says when it passes again. Tested.
- **One-way paths can carry their reason,** as an object from glob to why; the review gate reads both forms. The setup run warns about a glob that matches no tracked file. Tested, including that its glob matching agrees with the gate's.
- **Paths with spaces on Windows.** The edit hook now quotes them for `cmd.exe`, where before they were split. Tested.
- **`.claude/settings.json` asks before an edit,** like the project file and the hooks, since it decides which hooks run.
- **Setup:** the setup skill no longer sets `core.hooksPath` over Husky, and adds the `.prettierignore` and `.gitattributes` lines. A project with no CI uses the run-every-command script as its stand-in, and says so. Coverage counts every source file, so a file's first test can't lower it.
- **Rules:** rule 15 checks `git diff` is empty before the next planted break; rule 9 covers thresholds nothing runs.
- **Subagents** ([VERIFICATION.md](VERIFICATION.md#3-build-against-the-check)): reviewers read commits, not the tree; each commit is type-checked and carries the trailer of the model that wrote it; tasks go out in grouped briefs with one reviewer each; each fix round gets its own review; and where to stop following findings into older code.
- **Designs** ask what else draws on a limit the design uses, and mark a criterion a later slice makes untrue as superseded.

**Existing projects:** copy the updated `after-edit.mjs`, `before-stop.mjs` and `project-config.mjs`, and the review gate's `gate.mjs` to `scripts/review-gate.mjs`. Add the two `settings.json` ask rules. Move any command you dropped for failing on this checkout into `knownFailing`, add `lintChanged` if lint is slow, then run `node .claude/hooks/project-config.mjs`.

## 2026-11-25 · v1.1.0: feedback from a build phase

A project's first build phase, with an orchestrating session handing tasks to subagents, found these:

- **Two more command slots.** `.claude/playbook.json` now takes `integration`, a second test tier such as a real-database suite, and `coverage`, the suite with its threshold enforced. No hook runs either.
- **Every command once, at setup.** `node .claude/hooks/project-config.mjs` runs each command in the file (all but `format`) and says which fail. The setup skill and [docs/new-project.md](docs/new-project.md) now ask for it. Tested, including a real shell run.
- **The stop hook waits for background agents.** It fired about ten times on a session that edited nothing, each time on a subagent's deliberate failing-test step. While a background subagent or workflow is running it now only warns, and it checks at the first stop after they finish. It reads Claude Code's `background_tasks` in the Stop input; a version that doesn't send it checks every time. Tested with recorded input, not yet in a real session.
- **Shell edits are checked.** A `sed -i` reached the pre-commit hook unlinted. The edit hook now also runs after each Bash command, on the files it changed (up to 20), using a new `PreToolUse` entry to note when the command started. Tested, including a real git run.
- **"Unused" mid-change.** The edit hook's message now says an unused name that a later step will use can wait, rather than hiding those errors.
- **The unit tier can't reach a database** ([rule 16](rules/16-acceptance-tests-are-isolated-and-real.md)). The stop hook's changed-tests run picked up a new real-database test under the unit config; a finished one would have connected with whatever `.env` holds. The unit setup now points the database URL at nothing, the other tier's files are excluded by pattern before the first is written, and each real-database test refuses a non-local host. The [project file's README](templates/project/README.md#choosing-commands) says `testChanged` runs only the unit tier.
- **Prove the test bites** ([rule 15](rules/15-tests-must-be-seen-to-fail.md)). Many behaviours already existed and their tests passed first time. A test that passes first time now records a planted break and the failure it gave, in the plan and slice templates too.
- **Undo a break by an edit** (rule 15). `git checkout -- file` on Windows with `core.autocrlf` rewrote a file with CRLF, and the linter flagged every line.
- **Subagents** ([VERIFICATION.md](VERIFICATION.md#3-build-against-the-check)): one implementer at a time in a working tree, a read-only reviewer alongside, commits one at a time because lint-staged stashes the tree, and evidence rather than a report.
- **What only a real browser or screen reader can show.** The design, plan and slice templates now ask it of each criterion and task, and the [review brief](templates/REVIEW.md) lists it, with two more test gaps an independent review found: a concurrency test whose runs never overlap, and a clause of a criterion with no test.

**Existing projects:** copy the updated `after-edit.mjs`, `before-stop.mjs` and `project-config.mjs` into `.claude/hooks/`, and merge the new `PreToolUse` entry and the `Bash` matcher from `settings.hooks.json`. Add `integration` and `coverage` to `.claude/playbook.json` where the project has them, then run `node .claude/hooks/project-config.mjs` and fix what fails. Add the database line to the unit tests' setup, and exclude real-database tests from the unit config. Copy the new `REVIEW.md` items into `docs/review-brief.md`.

## 2026-11-25 · v1.0.0: fixes from the first project on the project file

The first project to use `.claude/playbook.json` (a Node app on Windows, with Husky) found these:

- **The edit hook could run a file name.** On Windows the hooks run commands through `cmd.exe`, so a file named `a&calc.ts` would have run `calc`. The edit hook now refuses a path with a character `cmd.exe` acts on. Tested.
- **The agent could edit what checks it.** [`settings.json`](templates/settings.json) now asks before any edit to `.claude/playbook.json` or `.claude/hooks/`.
- **The stop hook ran every turn on a checkout that's always dirty.** It now skips a turn when the tree is exactly as it was at its last passing run. Tested, and run against a real repository.
- **A misspelt setting** now names the one it's closest to.
- **Line endings, Prettier and Husky:** the [hooks README](templates/hooks/README.md) now says to keep `.claude/hooks/` at LF and out of the formatter, and how to wire `pre-push` with Husky rather than replace it. This repository has a `.gitattributes`, so a Windows clone gets the templates byte for byte.
- **Choosing commands:** the [project file's README](templates/project/README.md) says which commands belong in it, how to lint only what changed, what `format`, `e2e` and an empty `checks` mean, and that releases are git tags.

**Existing projects:** copy the updated `after-edit.mjs`, `before-stop.mjs` and `project-config.mjs`, add the four `ask` rules from `templates/settings.json`, and add `.claude/hooks/** text eol=lf` to `.gitattributes`.

## 2026-11-24 · one project file

The playbook now works the same on any stack, with what's specific to a project in one file, `.claude/playbook.json` ([`templates/project`](templates/project)). It holds the playbook release the project is on, where its tickets live (GitHub issues or Jira), its test, e2e, lint and format commands, its edit checks, its one-way paths and its optional checks. It has examples for Node with Jira, Go and Python.

- **The hooks read it.** Before Claude finishes a turn, the stop hook runs the project's format check, lint, type check and changed tests (or the whole suite) through the shell. The edit hook runs its `afterEdit` checks. A file that can't be read is reported, naming every problem; an unknown setting is a problem.
- **The review gate reads it.** Its `oneWayPaths` are added to `.github/one-way-paths` or the defaults, from the base branch. A project file the gate can't read fails it.
- **Not yet acted on:** `tickets`, `checks` and the release. The ticket check and the runner still read GitHub issues, and nothing warns yet when a project is behind.
- The reader, `project-config.mjs`, sits with the hooks, so the hooks are now six files to copy. Tested, including a real shell run.

**Existing projects:** nothing required; `.claude/checks.json` and the npm defaults still work. To move over, copy `project-config.mjs` and the updated `checks.mjs`, `after-edit.mjs` and `before-stop.mjs` into `.claude/hooks/`, write `.claude/playbook.json` from the closest example (a `checks.json`'s `afterEdit` moves in as is, its stop checks become `commands`), delete `checks.json`, and copy the updated `gate.mjs` to `scripts/review-gate.mjs`. Then break one command on purpose and watch the stop hook send Claude back.

## 2026-11-23 · the ablation trial tests naming subagent models

- **Arm E** in the [ablation trial](docs/trials/ablation.md) is arm C with a model named for every subagent: the session's model for judgment, Haiku only for mechanical work. It becomes the default only if it costs at least 20% less per criterion and loses no findings. The idea comes from ChiefGyk3D's [department-of-internal-arguments](https://github.com/ChiefGyk3D/department-of-internal-arguments/blob/main/policies/model-routing.md), which never lets an agent inherit its model.
- **[`session-tokens.mjs`](scripts/session-tokens.mjs)** also totals tokens per model, for the trial's new cost column and to show a pinned model actually answered. Tested.

**Existing projects:** nothing to do.

## 2026-11-16 · repository settings, and accessibility beyond the checkers

- **Repository settings** join the [gate checklist](templates/GATES.md#repository-settings): read-only workflow tokens that can't approve pull requests, an allowlist of actions, approval for fork runs and private vulnerability reporting on public repositories, and protected release tags. A scheduled audit of them is in the [backlog](docs/backlog.md).
- **Accessibility** in the checklist adds a screen-reader pass through each main journey, and a design review against Microsoft's [Accessibility Considerations Toolkit](https://github.com/microsoft/Microsoft-Accessibility/tree/main/Accessibility-Considerations-Toolkit) for what automated checks can't see, and a device check for pointer and motion: a single-tap alternative to every gesture, nothing that needs shaking or tilting, either orientation, and a way back from an accidental tap.
- **Voice control:** the React Native [tree walk](templates/rules/react-native.md#the-accessibility-gate-walks-the-rendered-tree) also asserts that each pressable's name contains its visible text (WCAG 2.5.3).
- **[`REVIEW.md`](templates/REVIEW.md):** a finding the reviewer can't confirm goes in a "to verify" list instead of being dropped; a finding's title claims no more than its evidence; and a standard component's own behaviour isn't flagged, only how the code uses it.
- **[Rule 14](rules/14-secrets-never-in-code-logs-or-telemetry.md):** assistive-technology settings are personal data in telemetry.

**Existing projects:** check the repository settings once by hand (Settings → Actions → General, and Rules for tags). Add the screen-reader and pointer passes to the device checks. On React Native, add the Label in Name assertion to the tree walk. Check whether analytics attach assistive-technology settings to identified users. Copy the new `REVIEW.md` reporting lines into the project's review brief.

## 2026-11-15 · one path, and no trial write-ups

The playbook is shorter, with nothing taken out of what it asks for:

- **One path through the plugins.** [VERIFICATION.md](VERIFICATION.md#the-path) opens with one table: which skill does each step, from design to release, and which overlapping skill isn't used for it. `user/CLAUDE.md` and [docs/setup.md](docs/setup.md) point at it rather than retelling the flow.
- **Each thing said once.** The README no longer repeats the templates table (it's in [templates/README.md](templates/README.md)) and points at [docs/new-project.md](docs/new-project.md) as the one setup order. The case for Codex is in VERIFICATION.md only.
- **The trial write-ups are gone:** VERIFICATION's "What the trials found" and "Running a trial", the README's trial paragraphs, and the trial stories in the rules, stack packs and backlog. Each rule keeps its reason. The stack packs keep their practical notes, and the Python pack drops its session-measuring script. The planned [ablation trial](docs/trials/ablation.md) stays, with its rules for running it inside it.

**Existing projects:** nothing required. A project `CLAUDE.md` that says "the Superpowers flow" can point at the path instead.

## 2026-11-15 · the factory's pre-trial pieces

What arm C of the [ablation trial](docs/trials/ablation.md) needs to run slices unattended, each tested and none yet tried in a trial:

- **[Criteria coverage](templates/criteria):** a required check that every criterion a slice's issue quotes has a passing test that names it (`AC3`), read from JUnit XML or `go test -json`. In the Node, Go and Python CI templates as "Criteria covered".
- **End to end on every ready commit:** an `e2e` Playwright job in [`ci.yml`](templates/ci.yml), whose report the criteria job also reads. [Rule 16](rules/16-acceptance-tests-are-isolated-and-real.md) now runs tier 2 in CI where it can.
- **`/playbook:design` and `/playbook:slices`:** an interview that writes the design with numbered criteria, and a split into slice issues that pass `check-ticket.mjs`.
- **[The slice runner](templates/runner):** a workflow that claims one `ready` + `afk` issue an approver wrote and builds it test-first in a session holding only a read-only token. A separate job with no model checks the commits ([`publish-check.mjs`](templates/runner/publish-check.mjs): no workflows, agent configuration, check scripts or test configuration, no one-way paths on a two-way slice), pushes them to `slice/<issue>` only and opens the pull request. Fix rounds, at most two, run by hand. Nothing merges. **Experimental** until the ablation trial's unattended arm passes. Its build job reaches only an allowlist of hosts, through Harden-Runner in block mode, and fails if anything else is reachable.
- The review gate's [`one-way-paths`](templates/review-gate/one-way-paths) template now lists the check scripts and test runner configuration. **A fix:** a line ending in `/` (`.claude/`, `.github/`, `**/migrations/`) matched nothing, so the shipped list only caught the files named without a slash. Both the gate and the publish check now read `src/auth/` as the folder.
- The criteria check runs the base branch's copy of its script.

**Existing projects:** a project using the review gate takes the new `gate.mjs` at once: its one-way folders weren't being caught. A project using tickets can add the criteria step to its CI; it passes with a note on pull requests that close no slice issue. The Go pack's test step now uses `go test -json`; take it with the criteria step.

## 2026-11-15 · what happened after the gate

The review gate decides before a merge, and nothing looked at what came after, so letting two-way doors merge on the automated layers alone had no evidence beyond the trials.

- **[`outcomes.mjs`](templates/review-gate/outcomes.mjs)** and a weekly [workflow](templates/review-gate/outcomes.yml) count merged pull requests by how the gate let them through (automated, approved by a person, unreviewed) and how many of each were reverted or blamed by a `regression` issue. It fails when automated merges escape at more than 5%, with at least 20 to judge by, as a kill switch for unreviewed merges. Tested.
- **GitHub Pro** is now the recommended fix where the plan has no branch protection ([rule 9](rules/09-checks-must-prove-they-ran.md), [new project](docs/new-project.md), [review gate](templates/review-gate)): about $4 a month for a personal account, and it makes the gate block a merge instead of only showing red. The ADR stays as the fallback.
- Three items join the [backlog](docs/backlog.md): holdout scenarios for unattended runs, one method instead of three, and feature flags for two-way doors.

**Existing projects:** to track outcomes, copy `outcomes.mjs` to `scripts/review-outcomes.mjs` and `outcomes.yml` to `.github/workflows/`, and create the `regression` label. On GitHub Free with private repositories, consider Pro and then make CI and the review gate required checks.

## 2026-11-15 · one task per session, instead of a context budget

[Rule 17](rules/17-one-task-per-session.md) set a fixed budget of about 100,000 tokens a session, with a hook that warned past it and a handoff instead of compaction. The number was a practitioner's threshold that no trial measured, it went against Anthropic's own guidance, which is to `/clear` between tasks and let compaction work within one, and it nagged during long single-task runs where stopping cost more than carrying on.

- Rule 17 is now **one task per session**: a fresh session per task, subagents for exploration, a fresh start after two failed corrections, a handoff when work moves between sessions, and compaction allowed within a task.
- The `context-budget.mjs` hook and its tests are removed, and `settings.hooks.json` no longer runs it. [`user/CLAUDE.md`](user/CLAUDE.md) and the [CLAUDE template](templates/CLAUDE.template.md) say the same in one line.

**Existing projects:** delete `.claude/hooks/context-budget.mjs`, remove its `UserPromptSubmit` and `PostToolUse` entries from `.claude/settings.json`, drop `CLAUDE_CONTEXT_BUDGET` from its `env` block, and replace the context-budget line in `CLAUDE.md` with the template's.

## 2026-11-15 · the ablation trial, designed

[docs/trials/ablation.md](docs/trials/ablation.md) sets out the next trial: four arms on one new brief (plain Claude Code, the playbook's files alone, those with the default plugins and door-aimed layers, and everything on every slice). It asks whether the plugins earn their place, whether aiming the expensive layers by door loses findings, whether dropping the in-session review does, and whether a slice can run unattended through tickets and the review gate. What each result decides is agreed before it runs. [`scripts/session-tokens.mjs`](scripts/session-tokens.mjs) totals a build's tokens from its transcripts, for the cost column. Tested.

**Existing projects:** nothing to do.

## 2026-11-15 · agent-ready tickets

A slice can now be a GitHub issue rather than a file, so agents can take work from a queue ([`templates/tickets`](templates/tickets)):

- **[`slice.yml`](templates/tickets/slice.yml):** an issue form in the shape of [`PLAN.md`](templates/PLAN.md), with the criteria quoted, the design sections, test-first tasks, the command that decides when it's done, the door, and "Blocked by".
- **Labels:** `afk` (an agent may run it unattended) or `hitl` (it needs a person while it runs), and `ready`.
- **[`check-ticket.mjs`](templates/tickets/check-ticket.mjs):** the definition of agent-ready as a check. It names everything missing, and refuses an issue whose blockers are still open. Tested, including that the form's fields are the ones it reads and that the form's starting text isn't ready.
- [Unattended runs](docs/agent-environment.md#unattended-runs) now take only `ready` and `afk` issues, use the issue's done command as the `/goal`, and end in a pull request that closes the issue. A two-way door can merge on the review gate alone.

**Existing projects:** nothing required. To use a queue, copy the form and the check, and create the four labels.

## 2026-11-15 · a smaller default plugin set

Every plugin costs something in every session: its skill descriptions load into context, its hooks run code, and its upstream changes need reading before a pin moves. Two no longer earned a place by default, and are now **optional**, still in the marketplace, but no longer installed by `scripts/install.sh` or the cloud setup script ([docs/setup.md](docs/setup.md#optional)):

- **`codex`:** in the first trial it found 1 issue where the fresh-context reviews found 30, and its hooks run in every session. Enable it per project for one-way doors touching auth, data, permissions or what leaves the device.
- **`ponytail`:** it duplicates the simplest-solution default in `user/CLAUDE.md` and the review brief, and its hooks add context on every prompt.

**Existing machines:** `claude plugin uninstall ponytail@ai-playbook`, and `codex@ai-playbook` unless you use it. **Projects with cloud sessions:** take `ponytail` out of the environment's setup script.

## 2026-11-15 · the expensive layers follow the door

In the third trial, reviews, the audit, mutation testing and their fixes took 44% of the working time, and were spent the same on every slice. [VERIFICATION.md](VERIFICATION.md#5-independent-review) now has a table of which layer runs for a two-way door, a one-way door and a release:

- **One review per slice.** Where the CI review and its gate run, the building session no longer starts its own reviewer for a two-way slice. That subagent read the same diff with the same brief, and inherited the builder's framing as well.
- **Mutation testing** runs on the core for any change, on every changed file for a one-way door, and over everything changed before a release ([rule 15](rules/15-tests-must-be-seen-to-fail.md)).
- **A different model's review** is for one-way doors touching auth, data, permissions or what leaves the device. **The security audit** comes before releases and after significant auth or deletion changes.
- **Records are for trials:** effort logs are kept only when a project is itself a trial of the playbook.

**Existing projects:** replace the review bullets in `CLAUDE.md`'s Workflow section with the template's three.

## 2026-11-15 · review is a gate, and the one human gate is a check

Until now, every review layer only advised: the building session ran the fresh-context review on itself, the CI review posted comments, and "a person reads every one-way door" was a habit. On a one-person project, CODEOWNERS enforced nothing.

- The [Claude review workflow](templates/claude-review.yml) now reviews every ready commit, not only when a pull request opens. It returns a verdict (the must-fix and should-fix counts and the door) as structured output, and records it in a comment that only the workflow's own token can post.
- A new **Review gate** job runs [`templates/review-gate/gate.mjs`](templates/review-gate) from the base branch and makes the result a required check. A two-way change with nothing to fix passes. A must-fix finding, or a one-way door (by the reviewer's reading, or because a changed path matches [`.github/one-way-paths`](templates/review-gate/one-way-paths) on the base branch), fails until a person in `HUMAN_APPROVERS` approves that commit, by a review or by the `human-approved` label, which every push removes. It fails closed when there's no verdict. Tested, with each guard seen to fail when removed.
- [Rule 18](rules/18-agent-configuration-is-code.md), [CODEOWNERS](templates/CODEOWNERS), [GATES](templates/GATES.md), [VERIFICATION](VERIFICATION.md#5-independent-review) and the setup skill now point at the gate.
- The docs-only path filter is removed: a required check that doesn't run blocks the merge for ever.

**Existing projects:** replace `.github/workflows/claude-review.yml` with the template and keep your prompt's project-specific items. Copy `gate.mjs` to `scripts/review-gate.mjs` and `one-way-paths` to `.github/one-way-paths`, adding your own one-way paths. Set `HUMAN_APPROVERS`, create the `human-approved` label, and once a real run has shown the gate working, make **Review gate** a required check. If agents push as you, give them their own account first.

## 2026-11-15 · after `5ef53c8`: templates carry guidance, not history

The templates a project copies (the CLAUDE template, the review brief, design, plan, ADR and the area rules) had collected the trial stories behind each instruction. Those cost context in every session that loads them and every review that reads the brief, and they say nothing the instruction doesn't. They are removed from the templates; the evidence stays in VERIFICATION.md and the rules. The copied templates are about 5% shorter, the always-loaded CLAUDE template about 7%. Also:

- The review brief asks reviewers to report few should-fixes, instead of asking the builder to ignore most of them.
- The note on Claude Code's `/code-review` moves from the brief to [VERIFICATION.md](VERIFICATION.md#5-independent-review): it is for the person setting up reviews, not the reviewer.
- The CLAUDE template's workflow says the same in fewer lines.

**Existing projects:** nothing required. To save the context, update `docs/review-brief.md` from [`templates/REVIEW.md`](templates/REVIEW.md) and the Workflow section of `CLAUDE.md` from the template.

## 2026-11-15 · after `620677a`: the documents checked against each other

A review of the whole playbook found five places where one document had fallen behind another, each copied into new projects by the setup skill. Fixed:

- The [setup skill](plugins/playbook/skills/init-project/SKILL.md) said to copy four hooks (there are six files, and a stack pack's `checks.json`), ran the context budget on each message only (it also runs after every tool call), and knew of no stack pack but Go (Python has one). [docs/new-project.md](docs/new-project.md) had the same budget wording.
- [VERIFICATION.md](VERIFICATION.md#5-independent-review) named four review questions; [`REVIEW.md`](templates/REVIEW.md) asks five.
- The [CLAUDE template](templates/CLAUDE.template.md)'s review bullet said the should-fix note "asks the five questions by name"; it is the brief that does.
- [user/CLAUDE.md](user/CLAUDE.md) counted the 100,000 tokens from zero; [rule 17](rules/17-one-task-per-session.md) counts what the session added.

So they stay fixed ([rule 12](rules/12-rules-broken-twice-become-checks.md)), [`scripts/check-docs.mjs`](scripts/check-docs.mjs) runs in CI: every relative link and anchor resolves, every "N questions" matches `REVIEW.md`, and every "Copy all N files" matches `templates/hooks`. It was seen to fail on the old text.

**Existing projects:** in `CLAUDE.md`, move "which asks the five questions by name" to follow the review brief, as in the template. Projects set up with the old skill: check `.claude/hooks/` holds all six files and that `settings.hooks.json` runs the context budget after every tool call.

## 2026-11-14 · after `7ac4e2a`: the second trial's last notes

Eight notes from the second trial were written on two branches and never reached the backlog. Three were already in: plant breaks on a clean tree ([rule 15](rules/15-tests-must-be-seen-to-fail.md)), a handoff describes the work, not the container ([rule 17](rules/17-one-task-per-session.md)), and the context-budget hook runs after every tool call. The other five:

- **An input-handling defect is a class** ([`api.md`](templates/rules/api.md), [`REVIEW.md`](templates/REVIEW.md)): every text field refuses a NUL byte and invalid UTF-8 with a validation error, done once for all fields, with a test that posts both to every field. A NUL byte that became a 500 in one field was found on every other field four slices later.
- **A repeated form keys its errors by the item** ([`api.md`](templates/rules/api.md)): with one form per item and errors keyed by field name, a 422 marked every form invalid and repeated the ARIA ids. The test has two items; the trial's had one.
- **A domain check the handler also makes gets its own test** ([`api.md`](templates/rules/api.md)): over HTTP the handler answers first, so a planted break in the domain check passed.
- **Breaking a gate that waits for ready-for-review** ([GATES](templates/GATES.md), the CI templates): run the workflow on the branch with `workflow_dispatch` to see it fail on a draft.
- **A small profile for the security audit** goes in the [backlog](docs/backlog.md), waiting for a project to try it.

**Existing projects:** if you copied `api.md`, add its new bullets and their three checks. Update `docs/review-brief.md` from `templates/REVIEW.md` (item 4).

## 2026-11-14 · after `23b6e9b`: running off your machine

Checked against Anthropic's [sandbox environments comparison](https://code.claude.com/docs/en/sandbox-environments) and [cloud environments](https://code.claude.com/docs/en/cloud-environments) pages. In [where the agent runs](docs/agent-environment.md):

- **A fourth level, a cloud session or a VM,** where nothing on your machine is in reach.
- **Cloud sessions:** keep network access at Trusted or Custom, never Full; keys go in network secrets, which the agent can use but never read, not in environment variables, which anyone using the environment can read.
- **The sandbox covers shell commands only;** hooks, MCP servers and the file tools run outside it. The sandbox runtime wraps the whole process.
- **Repositories you didn't write** open in a cloud session or a VM, not a dev container, which is for repositories you trust.

**Existing projects:** move any key in a cloud environment's variables to a network secret, and check its network level isn't Full.

## 2026-11-14 · after `c3ab36e`: modern web guidance, noted not adopted

The [Node pack](templates/stacks/node/README.md) mentions GoogleChrome/modern-web-guidance for browser UI, with a warning: its skill runs an unpinned npm package before every front-end task. It goes in the marketplace only after a trial ([backlog](docs/backlog.md)).

**Existing projects:** nothing to do. If you use it, pin the npm version.

## 2026-11-12 · after `d7082cc`: the first feedback from an existing codebase

The templates alone (design, plans, ADRs, the review brief) were used for one feature on a production codebase. The fifth review question found a real defect straight away (a loader that dropped a cut-short file's last line and exited 0), and the design's three-direction check and an independent review were worth their cost. What it found missing:

- **A route for using the templates alone** in [docs/new-project.md](docs/new-project.md): the playbook commit goes in the design's header, and the marketplace is kept current.
- **Spikes** in [`PLAN.md`](templates/PLAN.md): Measure, Record and Decides instead of Test, Code and Observed by, and the five questions still apply to throwaway code.
- **Slice plans that stand alone:** each quotes its criteria and names the design sections it needs, so a slice session doesn't read the whole design (rule 17).
- **Paid resources and public places** in [rule 3](rules/03-production-asks-first.md): anything billed by the hour has a live-price-and-availability estimate, a teardown and a hard stop; anything posted publicly is read by a person first. The settings template asks before `gh issue create`, `gh issue comment` and `gh gist create`, and the playbook has a feedback issue template that says not to name the project. The feedback itself was first posted naming its project.
- **The README's reader is whoever runs it,** user or operator; where nobody gave sample inputs, the fixtures are recorded real responses and an unedited cut of real input ([design template](templates/DESIGN.md)).
- **Several stacks in one repository:** scope each pack's checks to its folders ([`stacks/`](templates/stacks)).
- **Rule 13:** infrastructure work gets its own session that doesn't read untrusted input.

**Existing projects:** add the three `gh` ask rules to `.claude/settings.json`; use the plan template's quoted criteria and spike variant from the next plan on.

## 2026-11-12 · after `41b8436`: in step with Anthropic's current guidance

Checked against the [Claude Code best practices](https://code.claude.com/docs/en/best-practices) and the [auto mode reference](https://code.claude.com/docs/en/auto-mode-config).

- **Review findings:** must fix is only what affects correctness, security, data, accessibility or a stated requirement; a should-fix is optional, fixed only when small and plainly better ([`REVIEW.md`](templates/REVIEW.md), the review workflow, the CLAUDE template). Anthropic warns that a reviewer asked to find gaps always finds some, and acting on all of them over-engineers; reviews and their fixes were 44% of the third trial's time.
- **Auto mode:** ask and deny rules still prompt and block, because they run before its classifier ([rule 3](rules/03-production-asks-first.md), [docs/agent-environment.md](docs/agent-environment.md#auto-mode)). But a rule matches only a command's start, and auto mode allows pushes to the default branch, so the template [pre-push hook](templates/hooks/pre-push) now refuses a push to `main` however it is spelled (tested with four spellings), and the settings ask before `--no-verify`.
- **Built-ins where they do the job:** `/code-review` for a quick pass, `/doctor` to prune `CLAUDE.md`, `/goal` for unattended runs, and code intelligence plugins for typed languages.

**Existing projects:** copy the new `pre-push` (it refuses pushes to `main`), add `Bash(*--no-verify*)` to the ask rules, and update the review brief and workflow from the templates. With auto mode, describe trusted infrastructure in `autoMode.environment` in your user settings.

## 2026-11-12 · after `dfc984a`: what the third trial taught

The third trial was the first controlled one: the same brief built under the playbook and by plain Claude Code, then a blind review. The playbook build scored 15 of 20 against 13 and avoided the worst defect (silently storing a payment as income), at about five times the working time, and was harder for a new user to pick up. The detail, and how to run a trial fairly, were in [VERIFICATION.md at the time](https://github.com/rydncn/ai-playbook/blob/6d6268b15ae226af11e64e112369dce83a840d80/VERIFICATION.md#8-what-the-trials-found); the 2026-11-15 entry removed them from the current documents.

- **A fifth review question,** in [`templates/REVIEW.md`](templates/REVIEW.md), the review workflow and the design template: what does the caller learn when it only partly works? Both builds exited 0 on a partial import.
- **The brief's inputs are fixtures** ([rule 16](rules/16-acceptance-tests-are-isolated-and-real.md), the design template, the review brief): read as given, never edited so a test passes. The playbook build edited its copy of a sample it couldn't parse.
- **User documentation is part of done:** a criterion in every design, a gate, a review item, and a line in the CLAUDE template. Design documents and ADRs don't count.
- **Mutation testing aimed at the core** ([rule 15](rules/15-tests-must-be-seen-to-fail.md), GATES): the changed files whose mistakes cost most, and once over everything before a release. On every changed file it was the largest single cost and bought one planted regression in six.
- **The context budget is checked after every tool call,** not only on messages, reading only what the transcript gained since the last run. With messages only, its warnings came between 138,000 and 208,000 tokens added.
- **A draft Python pack,** [`templates/stacks/python`](templates/stacks/python), from the trial: `checks.json`, CI, `pre-push`, mutation testing on the core with mutmut, a `pip-audit` allowlist, a lockfile check, and what the trial learned.

**Existing projects:**

1. **Undone** by 2026-11-15, one task per session: skip. Copy the new `context-budget.mjs` into `.claude/hooks/`, and add its PostToolUse entry from `settings.hooks.json`.
2. Update `docs/review-brief.md` from `templates/REVIEW.md` (the fifth question, fixtures, user documentation), and the review workflow's prompt to match.
3. Add the two criteria every design now has: the brief's examples read as given, and a README a new user can start from.
4. If mutation testing runs on every changed file, aim it at the core: for the Python pack, set the repository variable `MUTATION_CORE`.

## 2026-11-10 · after `1da03c8`: what the second trial taught

**Defects fixed** (each proven before the fix):

- [`templates/ci.yml`](templates/ci.yml) failed as written: the Node LTS ships npm 10.9, and the npm check needs 11.10 for `min-release-age`. Each job now installs npm at an exact version.
- The secrets scan read every branch (gitleaks scans all refs by default, and `fetch-depth: 0` fetches them), so a token planted on a proof branch turned every pull request red. It now scans the history reachable from the checked-out commit (`--log-opts="HEAD"`).
- The gitleaks proof advice planted a token gitleaks ignores: an obviously fake `ghp_` token has too little entropy. [GATES.md](templates/GATES.md) and [docs/new-project.md](docs/new-project.md) now say to plant a random one, on a branch deleted straight afterwards.
- A check piped into `tee` passed when it failed. [Rule 9](rules/09-checks-must-prove-they-ran.md) says so, and the CI template sets `shell: bash`, which runs with `pipefail`.
- [`rules/api.md`](templates/rules/api.md) gave browsers raw JSON errors; a browser now gets the same problem fields as a page.
- [Rule 15](rules/15-tests-must-be-seen-to-fail.md): plant breaks on a clean tree. Undoing one with `git checkout -- file` erased uncommitted work in the trial.

**Added:**

- [`templates/REVIEW.md`](templates/REVIEW.md): one brief for every review, asking four questions by name that both review layers missed in the trial (what another parser does with the input, two at once, a flood, one account against a shared result), plus lifecycles and the door. The review workflow, the CLAUDE template, GATES and VERIFICATION point at it. The [design template](templates/DESIGN.md) checks its criteria against the rules, the four questions and the lifecycles before review.
- [`rules/api.md`](templates/rules/api.md): CSRF before sign-in; sign-up that doesn't reveal accounts; rate limits counted atomically before the slow work and shared across every route that checks a password; a password length cap and a hashing concurrency cap; redirect targets checked by parsing; one vote per account in anything combined; bounded lists; a development mail outbox. Each with the test that proves it.
- **Hooks for any language:** `after-edit.mjs` and `before-stop.mjs` read the project's commands from `.claude/checks.json` (shared code in `checks.mjs`), falling back to the npm defaults without one. A broken `checks.json` is reported, never skipped.
- [`templates/stacks/`](templates/stacks): which templates are generic and which per stack, a Node pack (the existing templates), a Go pack from the trial (CI, `checks.json`, permissions, notes), how to write one, and which rules apply to projects without a UI.
- **"Start here" in three levels:** a prototype, a product (the core), and personal data, accounts or money. The README leads with what the trials showed; [VERIFICATION.md](VERIFICATION.md) has both trials' results side by side.
- Smaller: the [ADR template](templates/ADR.md) says to write one only where a real alternative was rejected; [rule 18](rules/18-agent-configuration-is-code.md) and [CODEOWNERS](templates/CODEOWNERS) say code-owner review enforces nothing on a one-person project; [rule 17](rules/17-one-task-per-session.md) and the CLAUDE template say a handoff describes the work, with tool installs in a setup script.

**Existing projects:**

1. In CI: add the "Use npm 11" step after each `setup-node`, add `--log-opts="HEAD"` to the secrets scan, add `defaults: run: shell: bash`, and wrap file names in the agent configuration summary in code spans.
2. Copy `templates/REVIEW.md` to `docs/review-brief.md` and brief every review from it; in the review workflow, add the four questions and lifecycles as items 2 and 3.
3. Copy the new `after-edit.mjs`, `before-stop.mjs` and `checks.mjs` into `.claude/hooks/`. A project that isn't npm adds its pack's `checks.json` to `.claude/`.
4. A server that renders pages or holds accounts: work through the new `api.md` items, each with its test.
5. Check the design's criteria from the three directions the design template now lists.

## 2026-11-08 · after `8a6882d`: lifecycles are explicit

- **[Rule 19](rules/19-lifecycles-are-explicit.md):** anything with stages has one status field, one function that changes it, derived conditions such as "active" defined once, expiry made by a job or inside that definition, and a transition-table test. From a production codebase where the public map and a dashboard disagreed about which items were active, because only one checked the expiry.
- The [design template](templates/DESIGN.md) gains a **Lifecycles** section before the acceptance criteria; [GATES.md](templates/GATES.md) and the review prompt check for it.

**Existing projects:** list the lifecycles the code already has and where each derived condition is computed; where it is computed in more than one place, make it one definition and add a rule check against the rest; add a transition-table test per lifecycle.

## 2026-11-08 · after `f46009a`: the context budget counts what the session added

- `context-budget.mjs` counted the total, so in a cloud session, where the harness's own instructions take about 80,000 tokens before any work, it warned almost at once (found by the second trial). It now counts what the session added since its first reply, or since its last compaction, and reports the total alongside. [Rule 17](rules/17-one-task-per-session.md) says why that is a compromise.

**Existing projects:** **Undone** by 2026-11-15, one task per session: skip. Copy the new `context-budget.mjs` over the old one.

## 2026-11-08 · after `5ec4a5a`: the core, defined

- The README's **Start here** now names the core exactly: rules 5, 15 and 16 with numbered acceptance criteria; CI with audit and secrets scan, and the hooks; the review cadence with a human on one-way doors; and the agent's boundaries (permissions, credentials, rule 18, `.npmrc`). Everything else is listed as what to add as a project grows. The second trial runs on the core.

**Existing projects:** nothing to change; a small project can drop what isn't in the core.

## 2026-11-08 · after `79ec5df`: context budget, agent configuration as code, review by door

- **[Rule 17](rules/17-one-task-per-session.md): sessions stay under a context budget,** about 100,000 tokens, then hand off to a fresh session rather than compacting. A new `context-budget.mjs` hook reads the size from the transcript on each message and, past the budget, tells Claude and the user; `CLAUDE_CONTEXT_BUDGET` changes it. The personal defaults say the same for projects without the hook.
- **[Rule 18](rules/18-agent-configuration-is-code.md): agent configuration is reviewed as code.** A new [`templates/CODEOWNERS`](templates/CODEOWNERS); a CI step that flags any pull request touching `.claude/`, `.mcp.json`, `CLAUDE.md`, `AGENTS.md`, the workflows or the dev container; the review prompt puts these first and says a human must read them. [docs/agent-environment.md](docs/agent-environment.md) says to read a repository's hooks before trusting a folder you didn't write. The review action restores the root agent configuration from the base branch, but not a `CLAUDE.md` in a subfolder.
- **Review by door** ([VERIFICATION.md](VERIFICATION.md#5-independent-review)): each pull request says whether it is a one-way door (hard to undo) or a two-way door, and a human reads the diff of every one-way file. The review summary names them.
- **Unattended runs** ([docs/agent-environment.md](docs/agent-environment.md#unattended-runs)): one watched iteration first, only work marked for it, a container or cloud session, a draft pull request as the output, limits on time and spend.
- **Plans** carry a status; agents build only from an active one.

**Existing projects:** (**Undone** by 2026-11-15, one task per session: skip copying `context-budget.mjs` and its `UserPromptSubmit` entry.) copy `templates/CODEOWNERS` to `.github/CODEOWNERS` with real reviewers, and add the "Agent configuration changes" step to the CI security job; in the review workflow, add the agent configuration item first and the door line to the summary; add the door line to `CLAUDE.md`'s workflow; add `**Status:**` to existing plans, marking merged ones done.

## 2026-11-08 · after `deba336`: plugin pins, workflows, containers, browser security

- **Plugins pinned to commits** in the marketplace, checked by [`scripts/plugin-pins.mjs`](scripts/plugin-pins.mjs) in CI; [docs/setup.md](docs/setup.md#what-each-plugin-runs-on-your-machine) has the update routine. Until now a push to any of the eight upstreams reached every machine on its next auto-update.
- **Workflows:** `persist-credentials: false` on every checkout in the templates, and [zizmor](https://github.com/zizmorcore/zizmor), pinned by checksum, linting them in [`templates/ci.yml`](templates/ci.yml). Its first online run found the playbook's own `# v6` comments on v7 commits; they now name the exact version.
- **Lockfile and registry:** lockfile-lint (registry hosts, HTTPS, integrity hashes) and `npm audit signatures` in the CI template's security job.
- **[GATES.md](templates/GATES.md):** audits for Go, Python, Rust and Ruby with the same dated-allowlist rule; new Workflows and Containers sections (digest-pinned minimal base, non-root, image scan, the tested image is the shipped one).
- **[`templates/rules/api.md`](templates/rules/api.md):** a section for servers that render pages: security headers and CSP, cookie flags, CSRF, sign-in rate limits, password hashing, escaping, redirects.
- **[`templates/dependabot.yml`](templates/dependabot.yml):** an optional `docker` block.

**Existing projects:** add `persist-credentials: false` to every `actions/checkout` (check first that no step pushes with the checkout's token; `claude-code-action` brings its own) and the two zizmor steps, then fix or annotate what it finds; add the lockfile-lint and signature steps to the security job; for each other language, add its audit; with a container, work through the Containers gates and uncomment the Docker block; a server that renders pages adopts the new `api.md` section, with the test it describes.

## 2026-11-08 · after `d62d6a9`: npm supply-chain hardening

- [`templates/npmrc`](templates/npmrc): install scripts off, a 7-day minimum release age, exact versions. Compromised packages spread by publishing a bad version and running code from its install script within hours; this closes both routes.
- [`templates/ci.yml`](templates/ci.yml) proves the settings take effect, including that npm is 11.10 or later: an older npm reports `min-release-age` but ignores it.
- [`templates/dependabot.yml`](templates/dependabot.yml) waits 7 days for version updates, matching the release age; security updates skip the wait.

**Existing projects:** copy `templates/npmrc` to `.npmrc` in each folder with a `package.json`; run `rm -rf node_modules && npm ci` and the checks, and for any package that stops working without its install script, run it explicitly (`npm rebuild <name>`) and record why in an ADR; add the CI step and the Dependabot `cooldown` blocks; make sure CI's Node ships npm 11.10 or later.

## 2026-11-08 · after `647a602`: what's core, and React Native

- A **"Start here"** section in the [README](README.md): the core that produced the trial's gains (rules 5, 15 and 16, the gates, the review cadence, shared permissions) and what to add as a project grows. The trial put the full playbook at two to three times the effort per feature.
- [VERIFICATION.md](VERIFICATION.md) records the trial's one cross-model review: Codex found one issue in 11,000 lines, already found by a fresh-context review.
- [`templates/rules/react-native.md`](templates/rules/react-native.md): native modules behind adapters with contract-tested fakes, acceptance tests that drive the real app, the tree-walk accessibility gate, and the trial's React Native test lessons.

**Existing projects:** a React Native app can adopt `react-native.md` in `.claude/rules/`; check its conventions against what the project already does, and record any it departs from in an ADR.

## 2026-11-08 · after `7c7eaf0`: the end of the first trial

The rest of the first trial's feedback: a rebuild of a small Expo app across six slices, in cloud sessions.

- **Review at three distances** ([VERIFICATION.md](VERIFICATION.md)): a fresh-context review of each slice before merge; every few slices, a whole-codebase review against the rules; a different model family for risky changes. In the trial, one whole-codebase review found nine must-fix defects that four layers of per-slice review had passed.
- **A check states what it covers** ([rule 12](rules/12-rules-broken-twice-become-checks.md)), with a planted fault per place it claims to cover.
- **No branch protection** ([rule 9](rules/09-checks-must-prove-they-ran.md)): on GitHub Free with a private repository, an ADR on who merges and on what evidence. A green check proves nothing until its log has been read.
- **Cloud sessions** ([docs/agent-environment.md](docs/agent-environment.md#cloud-sessions)) install nothing from project plugin settings: install the plugins in the environment's setup script, with `set -e`. A new [`check-plugins.mjs`](templates/hooks/check-plugins.mjs) hook warns at session start when an enabled plugin is missing, and the day-one list says to start a new session after setup.
- **[`templates/audit`](templates/audit)**: `npm audit` with a dated allowlist, so an advisory nobody can fix yet doesn't turn the gate red for good. The CI template uses it.
- **The review template**: the federation subject in GitHub's ID form, purchased credit, the green skip on the pull request that adds the workflow, and how to find out why a review failed.
- **CI** never cancels a run on `main`. **Dependabot** leaves major versions alone.
- **The hooks** all live in `.claude/hooks/`, `pre-push` included, with `core.hooksPath` pointing there; the README and the tests now agree.
- **Plans** head tasks `### Task N:`, the shape Superpowers' scripts read.
- **GATES.md**: mutation testing confirmed under `jest-expo`; `eslint-plugin-react-native-a11y` dropped (no ESLint 9 support) in favour of checking the rendered tree; `break-ui` on React Native; gitleaks proofs need a token it recognises.
- **The day-one list**: reconcile a generator's own agent files, a clean `npm ci` before the first push and never `--legacy-peer-deps`, and add each rule check with the folder it scans.
- **Expo hosts** for the sandbox and cloud allowlists: `docs.expo.dev`, `api.expo.dev`, `reactnative.directory`.

**Existing projects:** add a fresh-context review per slice and a periodic whole-codebase review to `CLAUDE.md`'s workflow; write each check's scope beside its rule and plant a fault per scope; on a plan without branch protection, write the ADR; for cloud sessions, add the setup script; add `check-plugins.mjs` and its `SessionStart` entry, move `pre-push` to `.claude/hooks/` and point `core.hooksPath` there; replace the audit step with `templates/audit`; copy the new concurrency block into CI so `main` isn't cancelled; add the `ignore` block to Dependabot; rename plan tasks to `### Task N:` if you use Superpowers' scripts; correct the review workflow's federation subject to the ID form.

## 2026-10-29 · after `3608bbe`: Claude review without an API key

- [`templates/claude-review.yml`](templates/claude-review.yml) authenticates with workload identity federation: each run swaps its GitHub OIDC token for a short-lived Claude token, so no API key is stored. One federation rule per repository, scoped to its pull requests; four repository variables. An API key secret remains the fallback.

**Existing projects:** create a federation rule for the repository as in the template's header, add the four repository variables, copy the template's `anthropic_*` inputs into the review workflow, and delete the `ANTHROPIC_API_KEY` secret once a review has run.

## 2026-10-29 · after `6fea86f`: feedback from the first trial

From a trial rebuilding an app with the playbook, in a cloud session without the plugins.

- [VERIFICATION.md](VERIFICATION.md) names the plain steps the plugins automate, so the flow works without them, and a default docs layout: `docs/design.md`, `docs/decisions/`, `docs/plans/`, `docs/handoff.md`, `docs/device-checks.md`. Acceptance criteria live in the design, numbered; plans name the criteria they satisfy; the design links to ADRs rather than restating them.
- New [`templates/DESIGN.md`](templates/DESIGN.md) and [`templates/PLAN.md`](templates/PLAN.md).
- [Rule 16](rules/16-acceptance-tests-are-isolated-and-real.md) names three tiers of acceptance test (in-process, emulator or full stack, real devices), which each project needs, and covers apps with no server. Device observations go in `docs/device-checks.md`.
- [Rule 8](rules/08-check-interactive-states.md) adds the phone equivalents: pressed, selected and disabled states, font scale 2.0, and the accessibility tree.
- [`templates/settings.json`](templates/settings.json) no longer asks before every `git push`, only pushes to `main` or `master`, a bare `git push`, force pushes, deletions and mirrors, so cloud sessions can push feature branches.
- [`templates/ci.yml`](templates/ci.yml) installs gitleaks from its release with a pinned checksum instead of Docker, so the same scan runs locally, and says that `Tests` must be a required check.
- [docs/new-project.md](docs/new-project.md) is now the single ordered day-one checklist, starting with the framework's generator.
- `init-project` records the playbook commit in `CLAUDE.md`, names the GitHub MCP tools alongside `gh`, and works as a checklist by hand.

**Existing projects:** record the playbook commit in `CLAUDE.md`; split the `git push` ask rule as in the template; make `Tests` a required check if CI is draft-aware; add a `scan:secrets` script and switch CI's secrets scan to the binary; add an ADR for the acceptance-test tier; start `docs/device-checks.md` for a native app.

## 2026-10-29 · `6fea86f`

- An [ADR template](templates/ADR.md) and `docs/decisions/` in the design step.
- A git [pre-push hook](templates/hooks/pre-push).
- Draft-aware CI: the test job waits until a pull request is ready for review.
- Emil Kowalski's `break-ui` skill as an optional plugin, and data as a state in [rule 8](rules/08-check-interactive-states.md).

**Existing projects:** add `docs/decisions/` with ADRs for past decisions; copy the pre-push hook to `.githooks/` with a `prepare` script; update CI from the template and open agent pull requests as drafts; enable `break-ui@ai-playbook` if the project has a UI.

## 2026-10-29 · `714e037`: first version

- Sixteen rules in [`rules/`](rules), one per file: the rule, why it matters, and how to enforce it.
- [VERIFICATION.md](VERIFICATION.md): how work goes from a written design to a merged change.
- Templates: a `CLAUDE.md` structure, the rule file format, a gate checklist, shared agent permissions, hooks, a rule-check script, a lint ratchet, CI, Dependabot, a Claude pull request review workflow, and conventions for APIs and observability.
- The Claude Code plugin marketplace this installs from, described in [docs/setup.md](docs/setup.md), including stack plugins enabled per project.
- [docs/agent-environment.md](docs/agent-environment.md) on the sandbox, dev containers and parallel sessions.
