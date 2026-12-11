# Keep the always-loaded context small

**Area:** agent context · **Enforced by:** project setup skill

## Rule

A project's root `CLAUDE.md` stays under about 200 lines. Rules for one part of the codebase go in `.claude/rules/` files with `paths:` frontmatter, so they load only when the agent works on matching files. Lists that repeat what the code already says, such as function inventories, are removed. Motivational prose is removed, and so is emphasis: capitals such as IMPORTANT, MUST, NEVER or CRITICAL, and lines that only ask for more care. A rule written to patch something an earlier model got wrong is removed once the model in use no longer needs it.

## Why

The root file loads into every session, and longer files cost context and reduce how closely the agent follows them. Inventories drift from the code they describe. Prose asking the agent to aim higher pushes it towards over-engineering.

Emphasis and patches for older models cost work without improving it. Earlier models needed IMPORTANT or MUST to take an instruction seriously; current ones take every instruction seriously, so emphasis now acts as an uncalibrated request for more effort. Anthropic's [harness guidance](https://claude.dev/blog/unhobbling-agent-harnesses/) measured one "be extra careful" line adding 11% to the cost of each task with no gain, and an instruction to look an order up again after every refund adding 23%. How hard the agent works is set by its effort level; a rule that matters is enforced by a check ([rule 12](12-rules-broken-twice-become-checks.md)), not by capitals.

## How to enforce it

- Run `/doctor prompt-audit` on the project's `CLAUDE.md`, rules files and skills now and then, and `/claude-api prompt-audit` on the prompts its workflows send (the CI review's, the slice runner's). They propose cuts for anything Claude can work out from the code, and flag emphasis and patches for older models. Take the findings that hold up.
- Run them again when the project moves to a new model generation, since what a model needs patched changes with each one. Where a trial can measure a change, compare its score and cost before and after.
- `/playbook:init-project` flags emphasis when it audits a project.

Use [`templates/CLAUDE.template.md`](../templates/CLAUDE.template.md). When splitting an existing file, move sections word for word and check with a script that every line still exists somewhere.

## Exceptions

- **Superpowers' own skills** keep their capitalised emphasis: `using-superpowers` opens with `EXTREMELY-IMPORTANT` and "YOU MUST", and the test-driven development and verification skills each have an "Iron Law". The rule covers the files a project writes; a third-party plugin is taken as its authors ship it, at a pinned commit, and a fork to remove the emphasis would have to be kept in step. The [ablation trial](../docs/trials/ablation.md#results) found they didn't earn their cost as defaults, so they are optional; a project that installs one takes its emphasis with it. Leave a prompt audit's findings about them alone; `/playbook:init-project` audits only the project's own files, which still follow the rule.
