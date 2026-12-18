# One task per session

**Area:** agent context · **Enforced by:** a reminder hook, and a length check on the handoff

## Rule

Each task starts in a fresh session (`/clear`, or a new session), and a session doesn't carry one task's context into the next. A subagent is worth it for exploration that would fill the context with files the task won't need again, because it returns only its findings; Claude delegates on its own judgement, so this isn't a step to force. After two corrections on the same problem, start again in a fresh session with a better prompt rather than correcting a third time. When the work moves to a new session part-way through, write a handoff (`/handoff`, or `docs/handoff.md`) and start the new session from it. A handoff replaces the last one rather than adding to it, and stays under 150 lines: where the work is, what's next, what's undecided. History belongs in plans and pull requests. Within one task, let Claude Code compact when it needs to; `/compact <what to keep>` steers what survives.

## Why

Performance falls as the context fills: the instructions loaded at the start compete with everything read since. The cheapest way to keep a context small is not to fill it with unrelated work, which is what Anthropic's own guidance recommends ([best practices](https://code.claude.com/docs/en/best-practices#keep-cost-and-context-down)): `/clear` between tasks, subagents for investigation, and a fresh session after repeated corrections.

This rule used to set a fixed budget of about 100,000 tokens per session, warned by a hook, with a handoff instead of compaction. It was a practitioner's threshold, not a measured one; it went against the tool's own guidance and nagged during long single-task runs (a review, an audit, a mutation run) where stopping would have cost more than carrying on. So the budget is gone, and what's left is the part the guidance agrees with, with a reminder only at the point a second task arrives.

A handoff describes the work, not the machine: a fresh session may start in a fresh container without the tools the last one installed, so tool installs belong in a setup script the next session runs.

## How to enforce it

Two hooks from [`templates/hooks`](../templates/hooks), neither of which blocks:

- **`session-size.mjs`** reminds Claude once per session, when a person sends a message after the session has added more than 150,000 tokens, that a new task belongs in a fresh session, and asks whether this message is one. It runs only on a new message, so a long single task (a review, an audit, a mutation run) is never interrupted. Without it, a project's session ran six tasks to about 282,000 tokens and nothing said so (rule 12: a rule broken without a check gets one).
- **The session-start hook** says when `docs/handoff.md` is past 150 lines. One that each session prepended to grew to 460 lines, about 34,000 tokens read before any work, and conflicted on every stacked branch.

A slice plan or issue that quotes its criteria and names the design sections it needs ([`PLAN.md`](../templates/PLAN.md), [tickets](../templates/tickets)) keeps a fresh session's start cheap, and an unattended run starts each slice in a fresh session by construction. To see how full a session is, use `/context` or a [status line](https://code.claude.com/docs/en/statusline).

In a Claude Code Project, each task is a thread by construction. Have the coordinator propose the threads before starting them, run at most three at once, and never two that change the same files ([agent-environment.md](../docs/agent-environment.md#project-threads)).
