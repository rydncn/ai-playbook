# Security

## Reporting a problem

Please report a security problem privately, through GitHub's [private vulnerability reporting](https://github.com/rydncn/ai-playbook/security/advisories/new), not in a public issue. I aim to reply within a week.

## What counts

The playbook ships code that runs on other people's machines and in their CI, so these are in scope:

- The hooks in `templates/hooks/` and `plugins/playbook/hooks/`, which run inside Claude Code sessions and on `git push`.
- The workflows and scripts in `templates/`, including the review gate and the slice runner, which decide what an agent may merge or push.
- `scripts/install.sh` and the marketplace's plugin pins, which decide what code a machine installs.
- Advice in the rules or templates that would leave a project less safe than it says, such as a permission rule that doesn't stop what it claims to.

The third-party plugins the marketplace lists are their authors'; report problems in them to those projects.
