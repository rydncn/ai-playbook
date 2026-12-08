#!/usr/bin/env node
// SessionStart hook, shipped with the playbook plugin: says when the project
// was set up against an older playbook release than the one installed.
//
// A project copies the hooks, the review gate and the check scripts, and
// records the release it copied in .claude/playbook.json's "playbook". The
// copies never update themselves, and the plugin does (auto-update), so the
// plugin is what knows the current release. Without this, a fix lands in the
// playbook and every project keeps running the old copy without anyone
// noticing.
//
// Prints nothing when the project is current, has no project file, or the
// file can't be read: the project's own hooks report a broken file. Never
// fails the session. Dependency-free; Node 20 or later.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The playbook release this plugin ships with: the newest in CHANGELOG.md. */
export const RELEASE = "1.4.0";

/** Whether `project` is an earlier release than `current`. */
export function isBehind(project, current) {
  const a = project.split(".").map(Number);
  const b = current.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  return false;
}

/** The message for Claude, or null when there's nothing to say. */
export function behind(projectDir, current = RELEASE) {
  let recorded;
  try {
    recorded = JSON.parse(
      readFileSync(path.join(projectDir, ".claude", "playbook.json"), "utf8"),
    ).playbook;
  } catch {
    return null;
  }
  if (typeof recorded !== "string" || !/^\d+\.\d+\.\d+$/.test(recorded))
    return null;
  if (!isBehind(recorded, current)) return null;
  return (
    `This project was set up against playbook ${recorded}; the installed playbook is ${current}. ` +
    "Tell the user once, at a natural point, not in the middle of a task. To catch up, read the playbook's " +
    `CHANGELOG.md (https://github.com/rydncn/ai-playbook/blob/main/CHANGELOG.md) from ${recorded} upwards: ` +
    'each entry\'s "Existing projects" steps say what to copy. Then set "playbook" in .claude/playbook.json to ' +
    `${current}.`
  );
}

function main() {
  let input = {};
  try {
    input = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    // No input: use the environment.
  }
  const projectDir =
    process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
  try {
    const message = behind(projectDir);
    if (message) process.stdout.write(`${message}\n`);
  } catch {
    // Never fail the session.
  }
  process.exit(0);
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
)
  main();
