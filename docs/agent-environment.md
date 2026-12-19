# Where the agent runs

Permission prompts are one guardrail; where the agent runs is the other. The more the environment limits, the less each prompt has to, and the more the agent can be left to work.

## Four levels

| Level                    | What limits the agent                                                                                | Use it for                                                    |
| ------------------------ | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Your machine, prompts on | The committed ask and deny rules ([rule 3](../rules/03-production-asks-first.md))                    | Day-to-day work with you watching                             |
| Your machine, sandboxed  | Claude Code's sandbox: commands can write only inside the project and reach only the domains allowed | Longer tasks with fewer interruptions                         |
| A dev container          | A container with a network firewall, holding only non-production credentials                         | Running without permission prompts, on repositories you trust |
| A cloud session or a VM  | A separate machine: nothing on your laptop is reachable                                              | Unattended runs, and repositories you haven't read            |
| A Project thread         | A cloud machine, but without the repository's settings and hooks ([below](#project-threads))         | Several tasks at once, with CI and branch protection as gate  |

## The sandbox

Claude Code's sandbox runs shell commands with operating-system limits on what they can write and which hosts they can reach. It works on macOS, Linux and WSL2 (Linux needs `bubblewrap` and `socat`); turn it on with `/sandbox` or in settings. A starting point for a project's `.claude/settings.json`:

```json
{
  "sandbox": {
    "enabled": true,
    "allowUnsandboxedCommands": false,
    "failIfUnavailable": true,
    "network": {
      "allowedDomains": ["registry.npmjs.org", "github.com"]
    },
    "credentials": {
      "envVars": [{ "name": "GITHUB_TOKEN", "mode": "deny" }]
    }
  }
}
```

- `allowUnsandboxedCommands: false` stops a command that fails in the sandbox from being retried outside it.
- `failIfUnavailable: true` stops Claude Code starting without the sandbox, rather than quietly running without it (on native Windows, or a Linux machine missing `bubblewrap`).
- `credentials.envVars` with `mode: "deny"` takes the named variables out of every command's environment. A token exported in your shell is otherwise readable by any dependency a test runs, sandbox or not.
- Add the domains the project really needs: the package registry, the git host, the local database. Not the production API.
- `autoAllowBashIfSandboxed` skips prompts for sandboxed commands. Only turn it on once the network list is tight, and keep the ask rules for anything that reaches production: those still apply.
- `excludedCommands` runs named commands outside the sandbox. It is for tools that can't run inside it, not a way to loosen it. Never list the test runner, or a broad entry such as `docker *`: the test runner is what runs other people's code.
- It covers shell commands only. Hooks, MCP servers and the built-in file and fetch tools run outside it, limited only by permission rules. To put the whole Claude Code process inside the same boundary without Docker, launch it through Anthropic's sandbox runtime (`npx @anthropic-ai/sandbox-runtime claude`, a beta configured in `~/.srt-settings.json`), or use a container.
- List the documentation hosts the project's `CLAUDE.md` tells the agent to read, or that instruction can't be followed. For Expo: `docs.expo.dev`, plus `api.expo.dev` and `reactnative.directory`, which `npx expo install` needs to pick versions. Without those two, read the version from `node_modules/expo/bundledNativeModules.json` and use `npm install <package>@<version>`.

Some reads are about your machine, not the project, so they go in your own `~/.claude/settings.json`, not the repository's: deny `Read(~/.ssh/**)` and `Read(~/.aws/**)` (and any other credentials folder you keep). Some desktop sessions and older versions don't block SSH keys in the sandbox, so keep the rule even with it on.

## Auto mode

Recent versions of Claude Code start in auto mode: a classifier reviews each action and blocks what looks risky (force pushes, production deploys, sending data outside the trusted environment) instead of asking about everything. It sits after the permission rules, not in place of them, so the playbook's committed ask and deny rules still prompt and block. What to know:

- **It trusts only the working directory and this repository's remotes** until told otherwise. Describe the rest (other repositories, internal domains, buckets, which hosts count as production) in `autoMode.environment` in `~/.claude/settings.json` or managed settings, or let `/auto-mode-setup` draft it. Auto mode ignores an `autoMode` block in a project's `.claude/settings.json`, so a repository can't loosen it for you.
- **A narrow allow rule skips the classifier,** so `Bash(npm run test*)` with a surprising argument runs unchecked. Where allow rules are broad, set `autoMode.classifyAllShell` to `true`.
- **Pushes to the default branch are allowed** unless something stops them. The [pre-push hook](../templates/hooks/pre-push) is that something.
- `claude auto-mode config` shows the rules in effect; the `/permissions` dialog's "Recently denied" tab shows what it blocked.

## Cloud sessions

A cloud session (Claude Code on the web, the desktop or mobile app, `claude --cloud`, or a scheduled task) runs in a virtual machine Anthropic hosts, so nothing on your laptop is within its reach. Two settings on the environment decide how far it reaches instead:

- **Network access:** None, Trusted (the default: package registries, GitHub and other common hosts), Custom (your own list) or Full. Keep Trusted, or Custom with the hosts the project needs; Full gives a session that reads untrusted pages a way to send anything anywhere ([rule 13](../rules/13-content-is-data-not-instructions.md)).
- **Keys go in network secrets, not environment variables.** Anyone using the environment can read its variables and setup script, and so can the agent. A network secret is added by Anthropic's proxy after a request leaves the machine, for the hosts you list, so the agent can call the API but never sees the key. That stops the key leaking, not its use: every session in the environment can still call that API with it, so a key that spends money still needs [rule 3](../rules/03-production-asks-first.md)'s teardown and hard stop, and an environment of its own. Setup scripts can't use network secrets. GitHub needs neither: a proxy holds your token outside the machine and issues narrower credentials inside it.

A cloud session also **installs nothing from the project's plugin settings**. The plugins in `enabledPlugins` are only offered on a prompt in an interactive session, and in the cloud nobody answers it. Installing them during the session doesn't help either, because skills load when a session starts. Without a fix, every cloud session quietly does the playbook's steps by hand, and nobody notices until someone asks which plugins it used.

The fix is the environment's **setup script**, which runs when the container is built, before Claude Code starts. Set it in the environment's settings, on the session-start screen's environment selector. Install the same plugins the project enables:

```bash
#!/bin/bash
set -euo pipefail

claude plugin marketplace add rydncn/ai-playbook
for p in playbook; do
  claude plugin install "$p@ai-playbook"
done
# Plus each stack or optional plugin the project enables, for example:
# claude plugin install break-ui@ai-playbook
# claude plugin install expo@ai-playbook

claude plugin list
```

- **Start it with `set -e`.** Without it, a failed install lets the session start without the plugin, and the setup reports success.
- **A private marketplace can't be added from GitHub here.** The setup script runs before the session's GitHub credentials are connected. Add it from the environment's clone of the repository instead, if the repository is attached to the environment (`claude plugin marketplace add <path to the clone>`), or make the marketplace public.
- **Check the build's output once** after changing the script. It should list every plugin.
- **The plugin check hook** ([`templates/hooks/check-plugins.mjs`](../templates/hooks/check-plugins.mjs)) warns at the start of any session where an enabled plugin is missing. The account-level plugin list a cloud session can read doesn't show plugins installed in the container, so `claude plugin list` is the check.
- The setup script's result is cached for a few days, so later sessions start quickly.

Services such as PostgreSQL aren't running when a session starts, and the stop hook and CI need the same runtime and test values as the session. Put all of that in one `scripts/check.sh` that the hooks and a person run ([hooks](../templates/hooks/README.md#checks-that-need-a-database-or-a-service)).

### What a cloud session can't do

A project's build met each of these only when its plan needed it, late. Plan around them from the first slice, and say in the plan who does each one:

- **Merge its own pull request.** The session's own permission check refused the agent's merge, twice, even where the project allowed it. Decide who merges in an ADR at setup ([who merges](../templates/review-gate/README.md#who-merges)): with the review gate required and unbypassable the agent can merge, and without it a person presses the button.
- **Download a workflow run's artifacts.** A build made in GitHub Actions (an APK, a report) stays on the run's page; the session can't hand it over. A person downloads it.
- **Run a Codex review.** The `codex` plugin needs its CLI, which a cloud session doesn't have. A different model's review runs on a person's machine, or the plan names another reviewer.
- **Build a native app.** No Xcode, no Android SDK, and some native libraries can't be fetched. Build in CI or on a person's machine ([React Native rule](../templates/rules/react-native.md#a-real-phone-from-the-first-slice)).

## Project threads

In a Claude Code Project, a coordinator session starts a thread per task, in the cloud by default, and you talk to the coordinator. Threads get less of the repository's setup than a cloud session on one repository does. The settings row comes from [Anthropic](https://claude.dev/blog/rethinking-claude-code-best-practices/) and was tested in a thread ([rule 3](../rules/03-production-asks-first.md#where-the-settings-dont-load)); so was the subagents row:

|                                       | Your machine | Cloud session, one repository | Project thread     |
| ------------------------------------- | ------------ | ----------------------------- | ------------------ |
| Root `CLAUDE.md`                      | Yes          | Yes                           | Every repository's |
| `.claude/settings.json`: rules, hooks | Yes          | Yes                           | No                 |
| Skills in the repository              | Yes          | Yes                           | Usually            |
| Subagents in `.claude/agents/`        | Yes          | Yes                           | Yes                |
| CI on the pull request                | Yes          | Yes                           | Yes                |

So in a thread nothing in `.claude/settings.json` asks, denies or sends the agent back: not [rule 3](../rules/03-production-asks-first.md)'s ask rules, not the stop hook. It follows that plugins enabled there don't load either; install the ones threads need in the environment's setup script ([above](#cloud-sessions)). What holds is outside the session: branch protection on `main`, CI required, the one-way paths in the review gate where it runs, and an environment with only the secrets and hosts every thread may use. Choose that environment in the Project's settings with that in mind. Run a thread on your own machine when a task needs the repository's own rules and hooks.

In a Project with several repositories, every repository's root `CLAUDE.md` is loaded into every thread at once, whichever repository the thread works on. One repository's rules then reach work on another, and two can contradict each other. Keep each `CLAUDE.md` about its own repository, and put what applies to every thread in the project's instructions.

The project's instructions reach every thread, so they carry the contract, as instructions:

```
This project is for <what it covers, in which repositories>.

You're done when scripts/check.sh passes and you've followed .claude/skills/verify/SKILL.md. Include the output when you report back.

<These tests and files> are off limits, because they decide what passes. If one looks wrong, or you can't reach something you need, stop and say what's blocking you instead of working around it.

Ask me before <anything that leaves the repository: a deploy, a release, a message, a merge>. Open a pull request when you're done.
```

Running several at once:

- **Have the coordinator propose the threads** before it starts them, with what each will change.
- **At most three at once, and never two that change the same files.** There is no setting for either, so say it in the instructions, and check the proposal.
- **Every thread's pull request goes through the same CI and review** as any other ([VERIFICATION.md](../VERIFICATION.md)).

## Unattended runs

An agent can work while nobody watches: a scheduled task, an overnight run through a queue of tickets, a cloud session left running. Mistakes then compound for hours before anyone sees them, so:

1. **Run one iteration with you watching first.** Give it one ticket, read the whole transcript, and fix the prompt, the plan or the checks where it went wrong. Only then let it run unattended, and read the first unattended run in full too.
2. **Only work marked for it.** The queue holds [slice issues](../templates/tickets) labelled `ready` and `afk`: small, with a done command, and passing `check-ticket.mjs` when claimed. Anything that needs a judgement is `hitl` and waits for a person. The [slice runner](../templates/runner), still experimental, does the claiming: one issue an approver wrote per run, labelled `in-progress` while it works, built by a session that holds only a read-only token, and handed back as `hitl` with a comment if nothing was published.
3. **Somewhere that limits the damage.** A dev container or a cloud session, never your own machine with prompts switched off; non-production credentials only ([rule 13](../rules/13-content-is-data-not-instructions.md)); its own worktree and database.
4. **A check that decides when it's done.** Set the issue's done command as a `/goal` condition, so a separate evaluator re-checks it after every turn and the run keeps going until it passes or stalls; the stop hook is the deterministic version of the same thing.
5. **The output is a pull request that closes the issue.** An unattended run never releases or reaches production; the ask rules stay on, so it stops at them ([rule 3](../rules/03-production-asks-first.md)). It merges only where the [review gate](../templates/review-gate/README.md#who-merges) is required and can't be bypassed: there a two-way door merges on the gate alone, and a one-way door waits for a person. Anywhere else, a person merges.
6. **A limit on time and spend,** set where the run starts (a timeout on the job, a spend limit on the key), and shown to the agent: it can't plan around a limit it can't see, and one it hits unawares cuts the work off mid-task. Keep the limits roomy enough for the task, as a backstop rather than a pace. A written summary of each run says what it did, what it skipped and why, and what in the environment got in the way (a missing tool, a credential that failed, a command that failed silently), so the cause of a stall reaches a person instead of staying in the log.

## Repositories you didn't write

A repository's committed `.claude/settings.json` can run hooks as soon as Claude Code trusts the folder, and its `.mcp.json` can start servers. Before accepting the trust prompt for a repository someone else wrote, read `.claude/settings.json`, anything in `.claude/hooks/`, `.mcp.json` and the `CLAUDE.md` files, as you would an install script ([rule 18](../rules/18-agent-configuration-is-code.md)). To look around one you haven't read, open it in a cloud session or a virtual machine that holds no credentials you care about. Not a dev container: it is for repositories you trust (below).

## Dev containers

Anthropic publishes a reference dev container (`.devcontainer/` in the `anthropics/claude-code` repository) with a firewall that allows only the hosts Claude Code and package installs need. Inside it, `--dangerously-skip-permissions` is reasonable for unattended work, with two conditions:

- **Only on repositories you trust.** A malicious repository can still read anything inside the container, including the agent's own credentials, and send it to an allowed host.
- **Only with non-production credentials** ([rule 13](../rules/13-content-is-data-not-instructions.md)). The container limits where the agent can reach; it doesn't make a production key safe to hold.

To stop anyone on a team using the flag outside a container, set `permissions.disableBypassPermissionsMode` to `"disable"` in managed settings.

## Parallel sessions

Several sessions can work at once without colliding, each in its own git worktree: `claude --worktree <name>` creates one under `.claude/worktrees/` on its own branch. Gitignored files a session needs, such as a local env file, are copied in by listing them in `.worktreeinclude`.

- Give each session one task with its own written plan and checks. Parallel sessions multiply the cost of vague work as well as the throughput.
- Each branch goes through the same gates and review as any other ([VERIFICATION.md](../VERIFICATION.md)). The hooks in [`templates/hooks`](../templates/hooks) run in every worktree, since they live in the committed settings.
- Tests that share a database across worktrees break the isolation in [rule 16](../rules/16-acceptance-tests-are-isolated-and-real.md). Give each worktree its own database or schema.
