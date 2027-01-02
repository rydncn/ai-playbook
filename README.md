# AI Playbook

[![Validate](https://github.com/rydncn/ai-playbook/actions/workflows/validate.yml/badge.svg)](https://github.com/rydncn/ai-playbook/actions/workflows/validate.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

How I work with AI coding agents, mainly Claude Code: the rules I hold agents to, the checks that enforce them, and templates for Node, Go and Python.

Most of the rules began as a mistake an agent made in real work, and each says which. The [section below](#built-with-this-playbook) links to code built under them, so you can check whether they hold.

## The core

Start with these. In the playbook's [ablation trial](docs/trials/ablation.md#results), a build given only these caught all 16 planted regressions in both of its runs, against 14 for plain Claude Code, at about 3 to 4 times the cost per criterion. That is what the trial shows the core adds: tests that fail when the behaviour breaks. The number of must-fix bugs a blind review found did not separate the two; it varied more between two runs of the core than between the core and plain Claude Code. One or two runs of each is evidence, not proof.

- **[The rules](#rules):** nineteen, each with why it matters and how it's enforced.
- **[`REVIEW.md`](templates/REVIEW.md):** the brief every review gets, with five questions asked by name.
- **[`DESIGN.md`](templates/DESIGN.md):** a page of design with numbered acceptance criteria, checked against the rules and the five questions before any code.
- **[CI](templates/ci.yml)** (or the [stack pack's](templates/stacks)): types, lint, tests, the dependency audit and a secrets scan.
- **[Shared permissions](templates/settings.json):** anything that reaches production asks first, and no personal setting can override it.
- **[The hooks](templates/hooks):** format, lint, the type check and the changed tests, in the agent's own loop.

[Start here](#start-here) says how much of the rest to take for the kind of project you have.

## Optional, not yet measured

These are newer than the core. Their scripts are tested as code, but no trial has yet shown it pays for itself: in the [ablation trial](docs/trials/ablation.md#what-went-wrong-in-the-run) the review gate never ran and the slice runner was never set up. Take one if you want what it does, and expect it may change.

- **The [review gate](templates/review-gate)** and its [outcomes report](templates/review-gate/outcomes.mjs): a required check that holds must-fix findings and one-way doors for a person's approval.
- **[Agent-ready tickets](templates/tickets)**, with `/playbook:design` and `/playbook:slices` to write them, and the [criteria check](templates/criteria) that each criterion has a passing test.
- **The [slice runner](templates/runner):** experimental; builds a ticket unattended and opens a pull request.
- **A [`verify` skill](templates/verify):** the project's own steps for running it from a fresh clone and watching a change work, which Claude Code reminds the agent to follow before it commits ([rule 5](rules/05-done-means-the-effect-was-observed.md)).
- **A [`breaker` agent](templates/breaker/breaker.md):** didn't build the change, and tries to break it in the running app.
- **[API fuzzing](templates/api-fuzz):** requests generated from the OpenAPI document, and a ZAP scan, against a throwaway server.
- **[Property tests](templates/property-tests) for a lifecycle:** random sequences of moves, checked against the design's table.
- **A [release plan](templates/RELEASE.md):** old app versions against the new backend, a preview first, and what to watch afterwards.

## Rules

Each rule has its own file: the rule, why it matters, and how to enforce it. Most are enforced by tooling once a project is set up, through hooks, CI, permissions and the setup skill, so day to day there is little to remember: the agent gets sent back when it breaks one.

1. [Enforce security boundaries with checks](rules/01-enforce-security-boundaries-with-checks.md)
2. [Verify database privileges directly](rules/02-verify-database-privileges-directly.md)
3. [Anything that reaches production asks first](rules/03-production-asks-first.md)
4. [Releases check their own environment](rules/04-releases-check-their-own-environment.md)
5. [Done means the effect has been observed](rules/05-done-means-the-effect-was-observed.md)
6. [Tests exercise behaviour](rules/06-tests-exercise-behaviour.md)
7. [Prove that configuration takes effect](rules/07-prove-config-takes-effect.md)
8. [Check interactive states](rules/08-check-interactive-states.md)
9. [A check has to prove it ran](rules/09-checks-must-prove-they-ran.md)
10. [Keep the always-loaded context small](rules/10-keep-always-loaded-context-small.md)
11. [Lessons live in the repository](rules/11-lessons-live-in-the-repo.md)
12. [A rule broken twice becomes a check](rules/12-rules-broken-twice-become-checks.md)
13. [Content the agent reads is data, not instructions](rules/13-content-is-data-not-instructions.md)
14. [Secrets never live in code, logs or telemetry](rules/14-secrets-never-in-code-logs-or-telemetry.md)
15. [Tests must be seen to fail](rules/15-tests-must-be-seen-to-fail.md)
16. [Acceptance tests are isolated and use real infrastructure](rules/16-acceptance-tests-are-isolated-and-real.md)
17. [One task per session](rules/17-one-task-per-session.md)
18. [Agent configuration is reviewed as code](rules/18-agent-configuration-is-code.md)
19. [Lifecycles are explicit](rules/19-lifecycles-are-explicit.md)

## Start here

Not all of this pays for itself on every project, so pick the level that fits and leave the rest until it earns its place. These levels say what to take; [docs/new-project.md](docs/new-project.md) is the one ordered list of how to set it up.

**A prototype** (a spike, a script, anything you would throw away). About an hour:

- [CI](templates/ci.yml) (or the [stack pack's](templates/stacks)) with the tests and the secrets scan, and the [hooks](templates/hooks).
- [Rule 5](rules/05-done-means-the-effect-was-observed.md): done means the effect was observed.
- The [shared permissions](templates/settings.json), so nothing reaches production without a prompt.

**A product** (people will rely on it). The core, an afternoon's setup. Everything above, and:

- Rules [15](rules/15-tests-must-be-seen-to-fail.md) and [16](rules/16-acceptance-tests-are-isolated-and-real.md): tests are seen to fail, and acceptance tests drive the real thing. They need numbered acceptance criteria and, for anything with stages, its lifecycle ([rule 19](rules/19-lifecycles-are-explicit.md)): a page of [design](templates/DESIGN.md), or the issue.
- The [review cadence](VERIFICATION.md#5-independent-review), every review briefed from [`REVIEW.md`](templates/REVIEW.md): a fresh-context review of each piece of work, a whole-codebase review every few pieces, and a person reading every one-way door. The whole-codebase review finds what per-piece reviews structurally can't.
- The agent's boundaries: non-production credentials ([rule 13](rules/13-content-is-data-not-instructions.md)), agent configuration reviewed as code ([rule 18](rules/18-agent-configuration-is-code.md)), and the stack's supply-chain settings (for npm, the [`.npmrc`](templates/npmrc)). One task per session ([rule 17](rules/17-one-task-per-session.md)).

**Personal data, accounts or money.** Everything above, and:

- The five questions in [`REVIEW.md`](templates/REVIEW.md) answered for the design as well as for each review: what another parser does with the input, what two at once do, what a flood costs, what one account or input can do to a result people rely on, and what the caller learns when it only partly works. Each answer that matters becomes an acceptance criterion.
- The [API rules](templates/rules/api.md) in full, including the browser section, with the tests they describe.
- The security audit before each release, and a second model's review of the one-way doors.
- The data, container and supply-chain sections of the [gate checklist](templates/GATES.md).

**As the project grows** (more people or sessions, a decision argued twice, a long life): plans per slice, a handoff file, rule checks, the lint ratchet and mutation testing. Write an [ADR](templates/ADR.md) only where a real alternative was rejected and someone will ask why; a default needs none.

## Principles

**Done means the effect has been observed.** The most common way an agent fails is by reporting work as done when it is not: it reads its own edit back, its tests pass, or the build goes green, and none of those could see the problem. A task is only done when its effect has been checked by something other than the agent that did the work.

**Checks enforce; instructions guide.** Anything important enough to write in `CLAUDE.md` is enforced by a test, a CI step, a hook or a permission rule where possible. A rule that is broken twice becomes a check.

**Production is behind a prompt.** Anything that can reach a shared or production environment asks first, through committed settings that no personal setting can override.

**Secure by default.** New endpoints, functions and data start closed, and are opened explicitly with a test showing who can and cannot reach them. An agent that forgets a step leaves something locked, not exposed.

**Accessible by default.** Accessibility is checked in CI on every change, in every theme and interactive state, rather than audited at the end. A component that fails is not finished.

**Context is kept small and current.** The instructions loaded into every session stay short; area-specific rules load only when they apply; each task gets a fresh session, with a handoff when work moves between sessions; lessons are written into the repository rather than left in one machine's memory.

## How work gets to done

[VERIFICATION.md](VERIFICATION.md) starts with [the path](VERIFICATION.md#the-path): which plugin's skill does each step, from design to merge. It then sets out each step from a written design to a merged change: a plan of test-first tasks, each stating how its effect will be observed; checks in the agent's loop and in CI; independent review by a second model; guardrails on the agent; and capturing what went wrong. [docs/agent-environment.md](docs/agent-environment.md) covers where the agent runs: the sandbox, dev containers and parallel sessions in worktrees.

## What this assumes

I built this with a hosted model and GitHub, and it shows. If your code can't leave your network, read this first.

- **The agent sends what it reads to its model provider.** Claude Code sends the files, command output and prompts of a session to whichever endpoint it is configured for. Nothing here changes that; the playbook limits what a session can reach ([rule 13](rules/13-content-is-data-not-instructions.md)), not where the model runs.
- **Two templates call a model from CI:** the [automatic review](templates/claude-review.yml) and the [slice runner](templates/runner). Each sends the code it reads to the Claude API. Leave them out and nothing else in CI calls a model.
- **The optional second-model review sends code to a second provider.** The `codex` plugin sends the diff it reviews to OpenAI. It is off by default; where code may go to one provider only, leave it off and have a person read the one-way doors.
- **The rest is plain files.** The rules, the design, plan and review templates, the hooks and the check scripts are Markdown, Node and Python that call no model. The only services they reach are the project's own: its package registry, and its code host or ticket tracker where a check reads a pull request or an issue. They don't depend on which agent writes the code, or on there being one: [VERIFICATION.md](VERIFICATION.md#the-path) says how to follow each step by hand. I have only run them with Claude Code, on GitHub.

## Templates

[`templates/README.md`](templates/README.md) lists every template: a project's `CLAUDE.md`, rules, ADRs, designs and plans, slice tickets, the hooks, CI, the review gate and the checks. [docs/new-project.md](docs/new-project.md) sets out the order to apply them in on a new project.

## Setup

The repository is a Claude Code plugin marketplace. My own machines have auto-update on, so a change merged here reaches them; that makes this repository part of their supply chain, which is why `main` takes changes only through a pull request with its checks passing, and why every third-party plugin is pinned to a commit. If you install it, leave auto-update off and update on purpose, after reading what changed. My own `playbook` plugin sets up or audits a project against these rules. [Superpowers](https://github.com/obra/superpowers), Matt Pocock's skills, Cloudflare's security audit and Codex are listed but optional: the [ablation trial](docs/trials/ablation.md#results) found the core did as well without them, at half the cost. Stack-specific skills (Expo, Supabase, React, React Native) are enabled per project. [docs/setup.md](docs/setup.md) lists each plugin, what it runs on your machine, and how to install the lot.

The full install is my own setup. The templates and rules stand alone: copy any one into a project without installing anything else.

## Built with this playbook

- **[playwright-a11y-interactions](https://github.com/rydncn/playwright-a11y-interactions)**: a Playwright library that puts every control on a page into hover and focus, in every theme, and fails when a state loses contrast or shows no visible change. It is [rule 8](rules/08-check-interactive-states.md) made into a tool, with acceptance tests in three browser engines ([rules 15 and 16](rules/16-acceptance-tests-are-isolated-and-real.md)).
- **[react-native-a11y-reflow](https://github.com/rydncn/react-native-a11y-reflow)**: a React Native library that stacks side-by-side content when the text is large or the screen is narrow. What only a phone can show is recorded by date and device, with "not run" where it wasn't ([rule 5](rules/05-done-means-the-effect-was-observed.md)).
- **Close to the Door**, an app for finding accessible parking, came before the playbook, and several rules grew out of building it. [Rule 2](rules/02-verify-database-privileges-directly.md) is one: database functions that the migrations said were locked down were callable by anyone, because the revokes named the client roles but not `PUBLIC`. The app now works under the playbook, with that check in CI.

## How this was built

With Claude Code, under these rules. Commits authored as Claude are its work; I read and merge every change, and a person approves every one-way door. The changelog records what each project that used the playbook found wrong with it.

## Licence

[MIT](LICENSE). The third-party plugins referenced here are under their own licences.
