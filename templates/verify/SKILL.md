---
name: verify
description: Run this project from a fresh clone and watch a change work, including a case that should fail. Use before committing a change to behaviour, and before reporting work as done.
---

# Verify a change

<!--
Copy to .claude/skills/verify/SKILL.md and fill in the angle brackets. It is
rule 5 of the ai-playbook (done means the effect was observed) written down
for this project. Claude Code reminds the agent to follow a skill by this
name before it commits. Every command must work from a fresh clone in a
cloud session: run them there once before relying on them. This file is
agent configuration, so it is reviewed as code (rule 18). Delete this comment.
-->

Reading the changed code back, or a green test run, is not what this is for. This is about watching the running project do the new thing.

## Start it

From a fresh clone, in order:

```bash
<install>          # e.g. npm ci
<services>         # e.g. service postgresql start (not running when a cloud session starts)
<migrate>          # e.g. npm run migrate
<test data>        # e.g. npm run seed, with test values only, never real secrets
<start>            # e.g. PORT=3000 npm start &
```

If a step fails or needs something you don't have (a secret, a host), stop and say what's missing. Don't mock it, skip it or change the step to get past it. Ask for a fake value where one will do.

## Each change

1. **Say what you expect to see** before you look: the response, the page, the output.
2. **Exercise it from the outside,** as a user or a caller would: <an HTTP request with curl, a page in a browser through Playwright, the command line>. Not through the function you changed.
3. **Try a case that should fail:** <another member refused (403 or 404), bad input refused (422), a state the move isn't allowed from>. A change that only shows its happy path hasn't been seen to work.
4. **Show the evidence** in the pull request or the report: the command and its output, or a screenshot. Trim it; don't paraphrase it.
5. **Say what you couldn't observe here** (a real phone, a screen reader, an outside service) and record it as not run, in `docs/device-checks.md` or the pull request.

## Stop it

Stop what you started, by its process id, and leave the database as the tests expect it.
