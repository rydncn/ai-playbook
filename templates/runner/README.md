# Slice runner

**Experimental.** It has run in no trial, so it isn't part of any level in the [README's start here](../../README.md#start-here). It stays optional until the [ablation trial's](../../docs/trials/ablation.md) unattended arm shows a slice can finish with no person stepping in beyond the gate. Until then, an unattended slice is as easily run by hand in a cloud session, from the issue, with its done command as the `/goal`.

Runs one slice unattended, from a `ready` issue to a pull request that meets the same gates as anyone's. It's the execution step of the loop: the [design](../../plugins/playbook/skills/design/SKILL.md) and [slices](../../plugins/playbook/skills/slices/SKILL.md) skills write the issues, the [ticket check](../tickets) says when one is agent-ready, and the runner takes it from there. CI, the [criteria check](../criteria) and the [review gate](../review-gate) judge the result, and a person merges it.

## The boundary

The session can be talked into anything by what it reads, and with a shell it can run any code: through a git hook, a test, or a script it edits and then runs. So nothing that matters depends on the prompt. It depends on which job holds which credential:

| Job                                                              | Has a model | Its credentials                                                  | What it does                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------------- | ----------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Choose the work** ([`claim.mjs`](claim.mjs))                   | No          | The job token, to label issues                                   | Takes the oldest open issue labelled `slice`, `ready` and `afk`, written by a person in `HUMAN_APPROVERS`, not `in-progress`, and passing `check-ticket.mjs` again now. Labels it `in-progress`. Or, given a pull request, takes a fix round on it, at most two. |
| **Build the slice**                                              | Yes         | A **read-only** job token, and the Claude API credential         | A fresh session on that issue: test-first, each test named for its criterion, the done command until it passes. Commits locally and hands over a git bundle and a summary. It can't push, open a pull request, label or merge.                                   |
| **Check and publish** ([`publish-check.mjs`](publish-check.mjs)) | No          | `SLICE_PUBLISH_TOKEN`: contents and pull requests, not workflows | Refuses the bundle if it touches the workflows, agent configuration, the check scripts or test runner configuration, or a one-way path on a two-way slice. Then pushes to `slice/<issue>` with an explicit refspec, and opens the pull request.                  |
| **Hand back**                                                    | No          | The job token, to label issues                                   | If nothing was published, the issue loses `afk` and `in-progress`, gains `hitl`, and gets a comment linking the run, with the session's summary and its problems.                                                                                                |

What this does and doesn't stop:

- **The session can't write to the repository.** Its token is read-only, and the Claude GitHub App's token isn't in its job. Whatever it runs, the only way out for its code is the bundle, and the publish check reads that as data, in a job the session never touched.
- **Only `slice/<issue>` is pushed.** The refspec is fixed by the workflow, not the session. A new slice won't overwrite an existing branch, and a fix round only adds to the commit it started from.
- **The publish token can't change workflows.** Without the Workflows permission, GitHub itself refuses a push that touches `.github/workflows/`, even if the publish check had a gap.
- **The session reaches only the hosts on the build job's allowlist.** Harden-Runner in block mode refuses the rest and turns off `sudo`, and the next step fails the job if `example.com` is reachable, so a limit that isn't working stops the run rather than going unnoticed. Harden-Runner's free tier covers public repositories; on a private one, use its paid tier, run unattended slices in a cloud session with a custom network allowlist ([where the agent runs](../../docs/agent-environment.md)), or set `SLICE_EGRESS` to `open` and accept the risk below. DNS and the allowed hosts are still ways out, so the allowlist narrows the leak rather than closing it.
- **The session can read its own job's Claude credential,** so assume that credential can leak. Use workload identity federation, so it's a token that lasts minutes, and a spend limit on the workspace. With the API key fallback, use a dedicated key and rotate it if a run looks wrong. The job's `id-token: write` also lets the session mint GitHub OIDC tokens, so don't let any cloud account trust this repository's tokens more broadly than this one federation rule.
- **Nothing here merges.** On GitHub Free with a private repository there's no branch protection, so a required check can't stop a merge: the person merging reads the gates first, and the review gate's README asks for an ADR saying so. The publish token can push to the default branch if misused, which is why it lives only in a job with no model and fixed commands.

## Using it

1. Set up the [tickets](../tickets), the [criteria check](../criteria) and the [review gate](../review-gate) first. The runner relies on all three to judge a slice.
2. Copy `claim.mjs` and `publish-check.mjs` to `scripts/`, next to `check-ticket.mjs`, and `runner.yml` to `.github/workflows/`. Create the labels `in-progress`, `fix-round-1` and `fix-round-2`.
3. Follow the setup steps at the top of `runner.yml`: `HUMAN_APPROVERS`, the Claude API authentication, `SLICE_PUBLISH_TOKEN`, the network allowlist, the project's setup and services, and the commands the session may run.
4. Watch the first run in full ([unattended runs](../../docs/agent-environment.md#unattended-runs)). Check that it claimed the issue, opened a pull request from `slice/<issue>` that closes it, and that CI ran on that pull request.
5. See the boundary hold ([rule 15](../../rules/15-tests-must-be-seen-to-fail.md)): give it a slice whose done command can't pass, and check that the issue comes back as `hitl`. Then a slice whose task asks for a change to `.github/`, and check that the publish check refuses it. Then one whose task fetches a host not on the allowlist, and check the fetch fails in the log.
6. For a fix round, run the workflow with the pull request's number once its checks or the review have finished.

## Limits

- The allowlist narrows where data can go, but doesn't close it. `github.com`, `api.github.com` and `*.blob.core.windows.net` are on it because Claude Code and Actions need them, and anyone can own a repository or a storage account there. A session talked into leaking its credential could still send it to one. Short-lived federation tokens and a spend limit are what bound that.
- Fix rounds start by hand (or from a schedule you add): nothing triggers one when a check fails, so a red slice pull request waits until someone runs one or takes it over.
- The session reads issue text and review comments that people wrote. Only issues an approver wrote are claimed, but comments and review findings come from whoever can post them. On a public repository, read the run's log before merging anything it built.
- `in-progress` stays on while a pull request is open. If a person closes that pull request without merging, they take the label off too.
- The session is told when the job will stop and how many turns it has, and ends its summary with the problems the environment gave it (a missing tool, a credential that failed, a command that did nothing). A hand-back comment quotes that summary, so it is the session's own text, written after reading whatever the issue and comments said: read it as such.
- It has run in no trial yet. The [ablation trial](../../docs/trials/ablation.md) runs it on arm C's last three slices, and its result decides whether it stays.

The tests run with `node --test templates/runner/claim.test.mjs templates/runner/publish-check.test.mjs`.
