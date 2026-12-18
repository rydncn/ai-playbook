# Done means the effect has been observed

**Area:** verification · **Enforced by:** plan format, review, and optionally a `verify` skill

## Rule

A task is done when its effect has been observed: the page renders differently, the request returns the new value, the test fails without the change and passes with it. Reading the changed code back does not count.

## Why

An agent can edit a file, read the edit back and report success while the actual behaviour is unchanged, because something else still wins. The only evidence that counts is evidence that could have shown the change failing.

## How to enforce it

Every task in a plan states how its effect will be observed before any code is written. The verification step runs that check before the task is marked complete, and review looks for it.

A project can write down how to observe a change in a `verify` skill, `.claude/skills/verify/SKILL.md` ([template](../templates/verify/SKILL.md)): the exact commands to install, start and load test data from a fresh clone, and, for each kind of change, how to exercise it from the outside, including a case that should fail, and what output to show. According to [Anthropic](https://claude.dev/blog/rethinking-claude-code-best-practices/), Claude Code reminds the agent to follow it before committing, and `/verify` works without one. It is still an instruction the agent can skip, so the plan and review keep asking for the evidence.
