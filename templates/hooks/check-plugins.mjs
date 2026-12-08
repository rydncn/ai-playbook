#!/usr/bin/env node
// SessionStart hook: tells Claude, at the start of every session, which of
// the plugins the project enables in .claude/settings.json aren't installed,
// whether git will run .claude/hooks/pre-push, and whether docs/handoff.md has
// grown too long to read cheaply.
//
// Enabling a plugin in the project's settings doesn't install it everywhere.
// A cloud session installs nothing from project settings, and the session
// that writes the settings never has the plugins it enabled. Without this
// check the playbook's flow quietly falls back to doing everything by hand,
// and nobody notices. It can't install them for the running session (skills
// load before hooks run), so it says what's missing and how to fix it.
//
// The playbook's .npmrc sets ignore-scripts=true, which also stops the
// project's own `prepare` script, so a fresh clone never points git at
// .claude/hooks and pre-push silently doesn't run. And a handoff that each
// session adds to, rather than replaces, grows until reading it costs a
// large share of the session before any work.
//
// Prints nothing when all is well. Never fails the session.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function defaultExec(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: 30_000,
    shell: process.platform === "win32",
  });
  return { status: result.status ?? 1, output: result.stdout ?? "" };
}

export function enabledPlugins(projectDir) {
  try {
    const settings = JSON.parse(
      readFileSync(path.join(projectDir, ".claude", "settings.json"), "utf8"),
    );
    return Object.entries(settings.enabledPlugins ?? {})
      .filter(([, on]) => on === true)
      .map(([id]) => id)
      .sort();
  } catch {
    return [];
  }
}

/** Returns the message for Claude, or null when there's nothing to say. */
export function checkPlugins({ projectDir, exec = defaultExec }) {
  const enabled = enabledPlugins(projectDir);
  if (enabled.length === 0) return null;

  const list = exec("claude", ["plugin", "list", "--json"], projectDir);
  let installed;
  try {
    if (list.status !== 0) throw new Error("claude plugin list failed");
    installed = new Set(JSON.parse(list.output).map((p) => p.id));
  } catch {
    return (
      "Couldn't check which plugins are installed (`claude plugin list --json` failed). " +
      `The project enables: ${enabled.join(", ")}. Check with \`claude plugin list\` before starting work.`
    );
  }

  const missing = enabled.filter((id) => !installed.has(id));
  if (missing.length === 0) return null;
  return (
    `These plugins are enabled in .claude/settings.json but not installed in this session: ${missing.join(", ")}. ` +
    "Tell the user before starting work, and don't quietly do their steps by hand instead. " +
    "Installing them now won't help this session, because skills load at start. " +
    "In a cloud environment, install them in the environment's setup script; locally, accept the plugin prompt or run " +
    "`claude plugin install <plugin>`. Then start a new session."
  );
}

/**
 * A note when the project has .claude/hooks/pre-push and git won't run it:
 * core.hooksPath isn't .claude/hooks, and no Husky pre-push calls it.
 */
export function checkHooksPath({ projectDir, exec = defaultExec }) {
  if (!existsSync(path.join(projectDir, ".claude", "hooks", "pre-push")))
    return null;
  if (!existsSync(path.join(projectDir, ".git"))) return null;
  const got = exec("git", ["config", "--get", "core.hooksPath"], projectDir);
  const value = got.status === 0 ? got.output.trim() : "";
  const normal = value.replace(/^\.\//, "").replace(/\/+$/, "");
  if (normal === ".claude/hooks") return null;
  const husky = path.join(projectDir, ".husky", "pre-push");
  if (existsSync(husky)) {
    if (/\.claude\/hooks\/pre-push/.test(readFileSync(husky, "utf8")))
      return null;
    return (
      "`.husky/pre-push` doesn't call `.claude/hooks/pre-push`, so git never runs the playbook's pre-push checks. " +
      "Tell the user, and suggest adding the line `sh .claude/hooks/pre-push` to `.husky/pre-push`."
    );
  }
  return (
    `\`.claude/hooks/pre-push\` is here, but git won't run it: core.hooksPath is ${value ? value : "not set"}. ` +
    "Tell the user before pushing anything. The fix is `git config core.hooksPath .claude/hooks`, once per clone " +
    "(or the project's `hooks:install` script): with `ignore-scripts=true` in `.npmrc`, npm never runs a `prepare` script that would set it."
  );
}

export const HANDOFF_LINES = 150;

/** A note when docs/handoff.md is longer than HANDOFF_LINES. */
export function checkHandoff({ projectDir }) {
  let text;
  try {
    text = readFileSync(path.join(projectDir, "docs", "handoff.md"), "utf8");
  } catch {
    return null;
  }
  const lines = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  if (lines <= HANDOFF_LINES) return null;
  return (
    `docs/handoff.md is ${lines} lines, past the ${HANDOFF_LINES} a handoff should fit in (rule 17). ` +
    "Reading it costs this session before any work. When you next write the handoff, replace it rather than adding to it: " +
    "where the work is, what's next, what's undecided. History belongs in the plans and pull requests, not the handoff."
  );
}

function main() {
  try {
    readFileSync(0, "utf8");
  } catch {
    // No input is fine; this hook only needs the project directory.
  }
  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const notes = [checkPlugins, checkHooksPath, checkHandoff]
    .map((check) => {
      try {
        return check({ projectDir });
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  if (notes.length) process.stdout.write(notes.join("\n\n"));
  process.exit(0);
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
)
  main();
