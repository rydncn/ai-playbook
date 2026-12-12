# My setup

How the rules and verification in this repository are installed on my machines. This repository is a Claude Code plugin marketplace, so a change merged here reaches each of my machines that has auto-update on, and each project's own knowledge stays in that project's `CLAUDE.md` and `.claude/rules/`.

## Plugins

| Plugin     | What it does                                                                                                                                                                                                               | From            |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `playbook` | Mine. `init-project` sets up or audits a project against the rules in this repository; `design` interviews you for a design; `slices` splits it into slice issues; `lesson` records a mistake as a rule in the right place | This repository |

Until December 2026 Superpowers, Matt Pocock's skills and Cloudflare's security audit were installed by default too. The [ablation trial](trials/ablation.md#results) found the same bugs and caught the same regressions without them, at half the cost, so they are now optional, below. Which plugin's skill does each step of the work, where two overlap, is in [the path](../VERIFICATION.md#the-path).

Third-party plugins are pulled from their own repositories rather than copied. Each must fill a gap rather than duplicate another, and earn its place: every plugin's skill descriptions load into every session, its hooks run code on every machine, and each is one more upstream whose changes need reading. Check the context the set adds with `claude plugin details` after any change.

### Optional

Listed in the marketplace, not installed by default:

| Plugin           | Why it's optional                                                                                                                                                                                                                                                                                                                                                                                                                                            | From                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `superpowers`    | The brainstorm, plan, test-first and verification loop. The trial's core arm followed the same path from the playbook's own files and templates and did as well, at half the cost; its session-start hook loads instructions into every session. Try it on a project whose sessions skip the test-first step.                                                                                                                                                | [obra/superpowers](https://github.com/obra/superpowers)                               |
| `pocock-extras`  | `grill-me`, `handoff`, `retro`, `wait-what` and `improve-codebase-architecture`, plus three skills they depend on. Useful one at a time; not measured to pay for itself as a set.                                                                                                                                                                                                                                                                            | [mattpocock/skills](https://github.com/mattpocock/skills)                             |
| `security-audit` | A multi-phase security audit. The trial's arm with it on every slice found no fewer must-fix bugs. Run it before a release that touches auth, data or money.                                                                                                                                                                                                                                                                                                 | [cloudflare/security-audit-skill](https://github.com/cloudflare/security-audit-skill) |
| `codex`          | A different model's review. The gain is small and its hooks run in every session, so it's for one-way doors touching auth, data, permissions or what leaves the device, with its findings verified before anything changes ([VERIFICATION.md](../VERIFICATION.md#5-independent-review)). Enable it in that project's settings, and run `/codex:setup` once to sign in. Leave its review gate off; an automatic Claude and Codex loop uses up limits quickly. | [openai/codex-plugin-cc](https://github.com/openai/codex-plugin-cc)                   |
| `ponytail`       | Pushes towards the simplest code that works. That's already in `user/CLAUDE.md` and the review brief, and its hooks add context on every prompt. Try it on a project that over-builds anyway.                                                                                                                                                                                                                                                                | [dietrichgebert/ponytail](https://github.com/dietrichgebert/ponytail)                 |

## Stack plugins

Skills for a particular framework are enabled per project rather than everywhere, so a project only pays the context cost for the stack it uses. I register them in the project's committed `.claude/settings.json`, which means every session on that repository gets them, including cloud sessions:

```json
{
  "extraKnownMarketplaces": {
    "ai-playbook": {
      "source": { "source": "github", "repo": "rydncn/ai-playbook" }
    }
  },
  "enabledPlugins": {
    "expo@ai-playbook": true,
    "supabase@ai-playbook": true,
    "postgres-best-practices@ai-playbook": true,
    "react-best-practices@ai-playbook": true,
    "react-native-best-practices@ai-playbook": true,
    "break-ui@ai-playbook": true
  }
}
```

| Plugin                                | What it covers                                                                                                                                                                                                                                                                                 | From                                                                                  |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `expo`                                | Expo's official plugin: skills for EAS Update and Build, upgrades, Expo Router, native UI and app stores, and Expo's MCP server. Listed in this marketplace so it is pinned to a commit                                                                                                        | [expo/skills](https://github.com/expo/skills)                                         |
| `supabase`, `postgres-best-practices` | Supabase's official skills, including the security traps (`SECURITY DEFINER` functions and `PUBLIC` grants, `user_metadata` in auth checks). Listed in this marketplace so they are pinned to a commit                                                                                         | [supabase/agent-skills](https://github.com/supabase/agent-skills)                     |
| `react-best-practices`                | Vercel's React rules, including deriving state without effects and moving effect logic into event handlers. Listed in this marketplace because Vercel does not publish a plugin                                                                                                                | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills)               |
| `react-native-best-practices`         | Callstack's React Native performance guide. Listed here with only this skill, rather than Callstack's five-skill bundle                                                                                                                                                                        | [callstackincubator/agent-skills](https://github.com/callstackincubator/agent-skills) |
| `break-ui`                            | Emil Kowalski's adversarial UI skill: realistic worst-case data (long names, unbreakable emails, "1 members", empty lists, non-Latin text) from the project's own schema limits, then a report of what broke. For any project with a UI. On React Native, see the note in `templates/GATES.md` | [emilkowalski/skills](https://github.com/emilkowalski/skills)                         |

For Next.js, the framework now ships its own agent guidance: bundled docs and an `AGENTS.md` that `next dev` writes from 16.3, or `npx @next/codemod@canary agents-md` on earlier versions. The old `next-best-practices` skill is retired.

Skills guide; lint rules enforce. The [gate checklist](../templates/GATES.md) lists the ESLint rules that back these skills up.

## What each plugin runs on your machine

Plugins can run code in every session, and Anthropic does not review third-party marketplaces, so I read each plugin's hooks before adding it.

| Plugin                            | Runs on your machine                                                                                                                         | Sends data anywhere                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| superpowers                       | A bash hook at session start that loads its instructions                                                                                     | No                                                                             |
| pocock-extras                     | Skills only                                                                                                                                  | No                                                                             |
| security-audit                    | Skills plus small Node validation scripts                                                                                                    | No                                                                             |
| codex                             | Node hooks at session start and end to track background review jobs, and a stop hook that does nothing unless its review gate is switched on | Your code goes to OpenAI for review, under your own ChatGPT or OpenAI account  |
| ponytail                          | Node hooks at session start, on each prompt and for subagents; reads `git ls-files` to map the repository                                    | Only if you set a webhook URL (empty by default); its task log is a local file |
| expo                              | Skills, and Expo's MCP server (`https://mcp.expo.dev/mcp`)                                                                                   | What Claude passes to Expo's MCP tools, once you sign in to it                 |
| supabase, postgres-best-practices | Skills only                                                                                                                                  | No                                                                             |

Every third-party entry is pinned to a commit (`"sha"` in its `source` in [`.claude-plugin/marketplace.json`](../.claude-plugin/marketplace.json)), so a change its authors push reaches no machine until someone has read it. CI fails on an entry without a pin. To update:

1. `node scripts/plugin-pins.mjs --updates` lists each plugin whose upstream has moved, with a link to the changes.
2. Read the changes, the hooks and scripts above all; update this table if what a plugin runs has changed.
3. Move the `sha`, run `claude plugin validate .`, and commit. Auto-update then carries the new pin to every machine.

## Install

Requires [Claude Code](https://code.claude.com). Once per machine:

```bash
git clone https://github.com/rydncn/ai-playbook ~/ai-playbook
~/ai-playbook/scripts/install.sh rydncn/ai-playbook
```

This links my personal defaults from [`user/CLAUDE.md`](../user/CLAUDE.md) into `~/.claude/`, adds the marketplace and installs the `playbook` plugin. Install an optional plugin with `claude plugin install <name>@ai-playbook`. Then, in Claude Code:

- `/plugin` → **Marketplaces** → **ai-playbook** → **Enable auto-update**.

To try my plugin without the install script: `/plugin install playbook --marketplace rydncn/ai-playbook`. If you add Superpowers and it is already installed from another marketplace, uninstall that copy first so it does not load twice.

## Sources

- Anthropic: [How Anthropic teams use Claude Code](https://claude.com/blog/how-anthropic-teams-use-claude-code); [Best practices for agentic coding](https://www.anthropic.com/engineering/claude-code-best-practices); the Claude Code documentation on [plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces.md), [memory and rules files](https://code.claude.com/docs/en/memory.md) and [permissions](https://code.claude.com/docs/en/permissions.md); [claude-code-action](https://github.com/anthropics/claude-code-action).
- Review evidence: [Greptile, Model inversion](https://greptile.com/blog/model-inversion); [Cross-Model LLM Code Review (arXiv, July 2026)](https://arxiv.org/abs/2607.21656).
- Plugins: [Superpowers](https://github.com/obra/superpowers) by Jesse Vincent; [Matt Pocock's skills](https://github.com/mattpocock/skills); [Ponytail](https://github.com/dietrichgebert/ponytail) by Dietrich Gebert and [JetBrains' independent test of it](https://blog.jetbrains.com/ai/2026/07/ponytail-skill-claude-tested/); [Cloudflare's security audit](https://github.com/cloudflare/security-audit-skill); [OpenAI's Codex plugin](https://github.com/openai/codex-plugin-cc).
