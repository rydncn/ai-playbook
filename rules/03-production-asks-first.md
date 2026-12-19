# Anything that reaches production asks first

**Area:** agent permissions · **Enforced by:** committed `.claude/settings.json`

## Rule

Every project has a committed `.claude/settings.json` that makes Claude Code ask before any command that reaches a shared or production environment: database pushes, function deploys, secrets, app publishes, release scripts, `git push` and merges. It also denies reads of secret environment files.

## Why

Personal allow lists grow one "don't ask again" at a time, and broad entries such as `Bash(npm run *)` silently cover deploy scripts. Claude Code checks deny and ask rules before allow rules across every settings file, so a shared ask rule holds whatever any personal list says. An instruction in `CLAUDE.md` depends on the agent following it; a permission rule does not.

## Paid resources and public places

Two more things reach outside the project and can't be taken back: spending and publishing.

- **Anything billed by the hour** (a cloud server, a GPU, a managed database) has, before it is created: an estimate from the provider's live price and live availability (a sold-out type doubled one estimate), a named teardown that deletes it when the job ends, and a hard stop that deletes it anyway after a set time. Its token is scoped to its own project, set by the person outside the chat, and read into the process without being printed.
- **Anything posted where others can read it** (an issue, a comment or a gist on a public repository) is read by a person before it goes. Feedback from a private project to a public one once named the project and described one of its weaknesses; the settings template asks before `gh issue create`, `gh issue comment` and `gh gist create`.

## Auto mode

Auto mode, the default permission mode in recent versions of Claude Code, replaces most prompts with a classifier that blocks risky actions. It doesn't weaken this rule: ask and deny rules are checked before the classifier, so a matching command still prompts. Two limits matter. A rule matches the start of a command, so `git -C dir push origin main` slips past `Bash(git push*main*)`; and auto mode allows pushes to the default branch unless something stops them. The [pre-push hook](../templates/hooks/pre-push) refuses a push to `main` however it is spelled, and the settings ask before `--no-verify`, the way past it.

## Where the settings don't load

A thread in a Claude Code Project doesn't read the repository's `.claude/settings.json`, as [Anthropic](https://claude.dev/blog/rethinking-claude-code-best-practices/) says: its ask and deny rules, its Claude Code hooks and its enabled plugins don't apply there. Tested in a thread on 19 December 2026 (Claude Code 2.1.42, a Project with eight repositories): the thread starts in the folder that holds the clones, not in any of them, so no repository's settings are the session's. A file that a repository's `Read(./.env)` rule denies was read without a prompt, and nothing showed that repository's hooks or plugins running. Settings written during the session, in that folder's `.claude/settings.json` or in the user's, didn't take effect either, even a turn later, so a thread can't be given rules from inside it. `CLAUDE.md` and the project's instructions do reach the thread, but as instructions, not checks. So in a thread the boundary is what holds outside the session: branch protection on `main` with CI required, the git `pre-push` hook where the environment installs it (a fresh clone hasn't run `hooks:install`), and an environment that holds only the secrets and hosts every thread may use. Say in the project's instructions what to ask about first ([agent-environment.md](../docs/agent-environment.md#project-threads)), and treat that as a request, not a guarantee.

## What can't be taken back locally

The same test applies on the agent's own machine: if the agent gets this wrong once, can it be taken back? Wrong code can be reverted; uncommitted work discarded by `git reset --hard`, `git checkout -- .`, `git clean`, `git stash drop` or `git restore` can't. The template denies those, and `checkout -f`, `checkout HEAD -- file`, `switch --discard-changes` and the `git -C dir` forms of each, rather than asking: there is no case where the agent needs them that a commit or a stash doesn't serve, and an ask would stop an unattended session. Two harmless uses go with them: `git restore --staged` (unstage with `git reset -- <file>` instead) and the `git clean -n` dry run (`git status --ignored` shows the same). A rule matches the command's text, so `sh -c 'git checkout -- .'` or a script still gets past; the rule catches the slip, not a determined workaround. The patterns follow Anthropic's list and still haven't been tried in a live session: a project thread doesn't load them ([above](#where-the-settings-dont-load)), and a headless run needs a signed-in Claude Code. On your own machine, watch the first denial happen ([rule 7](07-prove-config-takes-effect.md)).

## How to enforce it

Start from [`templates/settings.json`](../templates/settings.json) and trim the ask list to the project's real commands.

Pushing a feature branch doesn't reach production, and asking before it stalls cloud and unattended sessions with nobody there to answer. The template asks before pushes that can: to `main` or `master`, force pushes, deletions and merges. It no longer asks before a bare `git push`: the [pre-push hook](../templates/hooks/pre-push) already refuses one that would reach `main`, and in the [ablation trial](../docs/trials/ablation.md#results) the ask stopped eleven pushes of feature branches. Branch protection on `main` is the boundary behind that; the ask rules catch mistakes before they reach it. A merge asks however it is spelled, `gh pr merge` or the merge API, unless the review gate is a required check nobody can bypass; then the gate decides, and the project drops those two rules ([who merges](../templates/review-gate/README.md#who-merges)).

An ask rule names what reaches something shared, not a command that also has local uses. In the [ablation trial](../docs/trials/ablation.md#results), one build added asks for `dropdb` and `DROP DATABASE` and then waited 17 hours, overnight, to drop its own scratch databases. Scope such a rule to the shared target (a linked project, a production host or URL), and let the agent create and drop local databases freely. A read-only command needs no ask either: another build's ask on `git tag*` held a `git tag -l` for nearly eight hours. A command chained onto ordinary work waits on its riskiest part, so keep a push or a merge in a command of its own. Where nobody is there to answer (an unattended run, a session left overnight), deny a merge rather than ask: a deny fails at once and the agent goes on, while an ask holds the session until morning. Keep personal settings in `settings.local.json`, ignored by git, and review that file now and then.
