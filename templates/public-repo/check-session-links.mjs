#!/usr/bin/env node
// Fails when a commit message, or a pull request's title or description,
// carries a link to a Claude Code session or project thread. Those links open
// only for their owner and mean nothing to anyone else, and cloud sessions add
// them by default: a public repository refuses them.
//
//   node check-session-links.mjs [revisions...]
//
// The revisions are git rev-list arguments, and default to origin/main..HEAD,
// the commits a pull request adds; commits already on main are not checked
// again. The pre-push hook passes `<sha> --not --remotes` for a new branch. In CI the pull request's
// title and description arrive in PR_TITLE and PR_BODY and are checked too.

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export const PATTERNS = [
  [
    "a link to a Claude Code session or project",
    /claude\.ai\/code\/(?:session_|project\/)/i,
  ],
  ["a session trailer", /^claude-session:/im],
  ["a project attribution comment", /claude-projects-attribution/i],
];

/** What session traces a piece of text carries, as labels. */
export function traces(text) {
  return PATTERNS.filter(([, re]) => re.test(text)).map(([what]) => what);
}

/** One line per trace found, each naming where it was. */
export function findSessionLinks(texts) {
  return texts.flatMap(([where, text]) =>
    traces(text ?? "").map((what) => `${where}: ${what}`),
  );
}

function main() {
  const revisions = process.argv.slice(2);
  if (revisions.length === 0) revisions.push("origin/main..HEAD");
  const range = revisions.join(" ");
  const shas = execFileSync("git", ["rev-list", ...revisions], {
    encoding: "utf8",
  })
    .split("\n")
    .filter(Boolean);
  const texts = shas.map((sha) => [
    `commit ${sha.slice(0, 7)}`,
    execFileSync("git", ["log", "-1", "--format=%B", sha], {
      encoding: "utf8",
    }),
  ]);
  for (const [where, value] of [
    ["pull request title", process.env.PR_TITLE],
    ["pull request description", process.env.PR_BODY],
  ]) {
    if (value !== undefined) texts.push([where, value]);
  }

  const hits = findSessionLinks(texts);
  if (hits.length > 0) {
    console.error(
      `Found ${hits.length} session link(s):\n${hits.join("\n")}\n` +
        "Remove them: reword the commit, or edit the pull request.",
    );
    process.exit(1);
  }
  console.log(
    `No session links in ${shas.length} commit(s) (${range})` +
      (process.env.PR_BODY !== undefined ? " or the pull request." : "."),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
