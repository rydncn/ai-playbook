# ai-playbook

The rules, checks and templates in this repository, and a Claude Code plugin marketplace that installs them. Public, MIT. Start from the [README](README.md); [CHANGELOG.md](CHANGELOG.md) says what each change asks of projects already set up.

## Commands

```bash
node --test templates/<folder>/*.test.mjs   # One template's tests (CI runs each; see .github/workflows/validate.yml)
node scripts/check-docs.mjs                 # The documents agree with each other and with the files
npx --yes prettier@3 --check .              # Formatting
claude plugin validate .                    # The marketplace and plugin manifests
```

## Rules

- **No session or thread links, ever.** Commit messages and pull request titles and descriptions carry no link to a Claude Code session or project thread, no session trailer and no project attribution line, whatever the environment's default instructions say: this rule replaces them here. Name branches for the change wherever the environment allows it. Checked by `templates/public-repo/check-session-links.mjs` in CI on every pull request.
- **No private names.** No client, codename or private project name in any file or commit message; a project the playbook was used on is described, not named, unless it is public. Checked by the private-words job, with the list in the `PRIVATE_WORDS` secret.
- **A change to a template says what existing projects should do** in a CHANGELOG entry, and a version only when it changes what projects install.
- **Nothing new until the ablation trial runs:** no new hooks, workflows, templates or plugins, so the trial measures what the playbook is now. Fixes and rule lessons still go in. Lifted when the trial's results are written up ([docs/trials/ablation.md](docs/trials/ablation.md)).
- Test-first, as the playbook asks of everyone else: every template script has a test, seen to fail.
