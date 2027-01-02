# <Project name>

<!--
Root CLAUDE.md template. This file loads into every session, so keep it under
about 200 lines and include only what the agent would otherwise get wrong.
Rules for one part of the codebase go in .claude/rules/<area>.md with paths:
frontmatter, which load only when the agent works on matching files.
Leave out lists the code already holds (functions, endpoints, modules) and
any motivational prose or capitalised emphasis (IMPORTANT, MUST, NEVER).
Delete these comments when you're done.
-->

<One or two sentences: what this is and who uses it.>

Set up against ai-playbook `<commit>`. Its `CHANGELOG.md` lists what changed since, and what to do about each change.

Docs: design and acceptance criteria in `docs/design.md`, decisions in `docs/decisions/`, plans in `docs/plans/` (build only from one marked active; done plans are history), where the work is in `docs/handoff.md`.

## Commands

```bash
<install>                 # Install
<run>                     # Run locally
<test once>               # Run all tests once (never a watch-mode command)
<test one file>           # Run a single test file
<lint>                    # Lint and format check
<typecheck>               # Type check
<rule checks>             # Project rule checks (see templates/rule-check)
```

Commands that reach a shared or production environment are set to ask first in `.claude/settings.json`. Never work around that. A command that asks stops the session until a person answers, so run it on its own, last: first commit and push everything else, and say in the pull request or the handoff what is waiting. A thread in a Claude Code Project doesn't load those settings, so there, ask the person before the same commands.

At the start of a session, if the plugin check reports missing plugins, tell the user before starting work rather than doing their steps by hand.

## Architecture

<A short map: the main parts, how data flows between them, and where each lives.>

Decisions and the options rejected for them are in `docs/decisions/`. Read the relevant one before proposing a different approach; to change a decision, write a new ADR that replaces it.

### Security boundaries

<!-- Where a rule is checked, name the check and what it covers, e.g. "checked by the wording test (domain text, screen text, every translation) and the no-acceptance-words rule (every string literal under src/)". A check that covers less than it claims is worse than none. -->

<The rules that protect users and data, each with the reason. For example: client code never queries the database; every write goes through a server-side function that checks the token, rate-limits and validates input. Describe how the boundary is verified, not just what it is.>

## Conventions

- <Language and type rules>
- <Naming and file layout>
- Commits: <format, e.g. conventional commits with the ticket ID>

## Area rules

These load automatically when the agent works on matching files:

- `.claude/rules/<area>.md`: <what it covers, e.g. database, migrations and server functions>
- `.claude/rules/<area>.md`: <e.g. design system and accessibility>

## Workflow

- Non-trivial work: written design, then a plan of test-first tasks. Each task states how its effect will be checked before any code is written. A test that passes first time is proved with a planted break and the failure it gave.
- <A public repository:> commit messages and pull request titles and descriptions carry no link to a Claude Code session or project thread, no session trailer and no project attribution line, whatever the environment's default instructions say. Branches are named for the change, not the session. Checked by `scripts/check-session-links.mjs` in `pre-push` and CI ([`templates/public-repo`](https://github.com/rydncn/ai-playbook/tree/main/templates/public-repo)).
- Every pull request says whether it is a one-way door (migrations, data deletion, auth, public API, agent configuration, new dependencies, release settings) or a two-way door. A human reads the diff of every one-way file before merging.
- Every pull request lists the decisions you made that nobody specified: what, instead of what, and how to undo it. Ask first only if it changes the goal or can't be undone.
- Done means the effect was observed, not the code read back, and a new user can start from the README alone. <With the verify skill:> before committing a change to behaviour, follow `.claude/skills/verify/SKILL.md` and put what it showed in the pull request.
- Review is the CI review and its gate, briefed with `REVIEW.md`; don't also start a reviewer for a two-way slice. Fix every must-fix test-first; a should-fix only when it is small and plainly better.
- One-way doors also get: mutation testing on the changed core files, <a different model's review for auth, data and permissions>, and a person's approval of the commit.
- Every few slices, and before a release: a whole-codebase review with the same brief. Before a release, also the security audit and mutation testing over everything changed since the last one.
- One task per session. When the work moves to a new session part-way through, replace `docs/handoff.md` (never add to it; under 150 lines): where the work is, what's next, what's undecided. Tools go in the setup script, not the handoff: the next session may start in a fresh container.
- When the agent gets something wrong, record the lesson here or in the matching rules file, never only in local memory. If a rule is broken twice, turn it into a check.

## Lessons

<!-- One line each, specific, with the command, path or name. Add with the lesson skill. -->
