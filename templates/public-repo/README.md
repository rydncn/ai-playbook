# Public repository checks

Two checks for a repository anyone can read, each with the reason it exists.

| File                                                 | What it refuses                                                                                                                                                    | Why                                                                                                                                                                                                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`check-session-links.mjs`](check-session-links.mjs) | A link to a Claude Code session or project thread, a `Claude-Session:` trailer or a project attribution comment, in a pull request's commits, title or description | Cloud sessions add these by default. They open only for their owner, so to anyone else they are noise that says which tool wrote the change and nothing more. An instruction in `CLAUDE.md` was not enough: the default came back in later sessions. |
| [`check-private-words.mjs`](check-private-words.mjs) | Any word from a private list (clients, codenames, private projects) in a tracked file, a file name or a commit message                                             | Work on private projects feeds what goes into public ones. The list can't be committed, so it lives in a secret, and hits are reported by their position in the list because CI logs are public.                                                     |

[`public-repo.yml`](public-repo.yml) runs both in CI, and the [`pre-push`](../hooks/pre-push) hook runs the session-link check before anything leaves the machine, once the script is in `scripts/`. Tests: `node --test templates/public-repo/public-repo.test.mjs`.

## Setting it up

1. Copy both scripts into `scripts/` and `public-repo.yml` into `.github/workflows/`.
2. Add the `PRIVATE_WORDS` secret, one word or phrase per line or comma-separated: Settings, Secrets and variables, Actions. If Dependabot opens pull requests, add the same secret under Dependabot, or its pull requests fail the check. A pull request from a fork gets no secrets, so the private-words job fails there; a maintainer re-runs it from a branch.
3. Add the rule to `CLAUDE.md`, from the [template](../CLAUDE.template.md), and name branches for the change (`docs/install`) rather than the session where the environment allows it.
4. Prove each check bites (rule 15): push a commit with a trailer to a branch and watch the push refused, then put a private word in a pull request description's branch and watch CI fail.

Neither check reads history already on main. Commits there keep what they carry: rewriting them breaks every reference to their hashes, and pull request pages keep the old commits anyway. Pull request descriptions can be edited; GitHub keeps each edit's earlier text in a history the author can delete revision by revision.
