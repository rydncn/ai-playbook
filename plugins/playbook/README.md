# playbook

The playbook's own skills. They work alone, or alongside the optional Superpowers plugin without replacing any of it:

- `/playbook:init-project` sets up or audits a project: a lean CLAUDE.md, path-scoped rules files, and shared permission guardrails.
- `/playbook:design` interviews you, one question at a time, to write a feature's design with numbered acceptance criteria.
- `/playbook:slices` splits an agreed design into slice issues on GitHub, each agent-ready or saying why not, for a person or an unattended run to take.
- `/playbook:lesson` turns a mistake or correction into a lesson in the right place: the project's `CLAUDE.md`, an area rules file, or a new rule in the playbook.

It also has one hook. At the start of a session, it says when the project's `.claude/playbook.json` records an older playbook release than the installed plugin's, so copied hooks and checks don't fall behind unnoticed.

Install:

```
/plugin install playbook --marketplace rydncn/ai-playbook
```

See the repository's `README.md`, `VERIFICATION.md` and `rules/` for the reasoning behind them.
