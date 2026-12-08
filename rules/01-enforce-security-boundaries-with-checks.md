# Enforce security boundaries with checks

**Area:** security · **Enforced by:** CI rule check

## Rule

Every security boundary in a project is written down in `CLAUDE.md` with its reason, and enforced by an automated check. For example, if the database is only reachable through server-side functions, a CI check fails on any direct query from client code.

## Why

An agent takes the shortest path to working code. If the shortest path crosses a security boundary, such as querying the database straight from a screen, the result compiles, works in development and quietly reopens the hole the boundary exists to close. An instruction makes that less likely; only a check makes it fail.

## How to enforce it

Write a rule-check entry for each boundary a script can see ([template](../templates/rule-check)). Run it on the existing code first, fix false positives in the rule rather than in application code, then add it to CI.

A pattern check reads text, so a ban it enforces (no network calls, no direct queries) can be got past by a name put together at run time, by a member reached without its name, or by a comment opener in a string, a regular expression or JSX text that hides code from it. Make the layer that holds one a pattern can't miss: an allowlist of what each folder may import, rather than a list of what it may not, and where the platform allows, a build that doesn't have the capability at all (an app whose release build asks for no network permission). Keep the pattern check as a second layer and a tripwire, say in `CLAUDE.md` which is which, and give it one review round, not one per way past it ([review brief](../templates/REVIEW.md#how-to-report)). Where a check must see every file exactly, take comments from the language's own parser rather than the rule check's blanking.
