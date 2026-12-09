import assert from "node:assert/strict";
import { test } from "node:test";
import { findSessionLinks, traces } from "./check-session-links.mjs";
import { findPrivateWords, fold, parseWords } from "./check-private-words.mjs";

// Built from parts, so this file never carries a trace itself.
const host = ["claude", "ai"].join(".");
const session = `https://${host}/code/session_012abc`;
const thread = `https://${host}/code/project/chan_01x?thread=cmsg_01y`;

test("a session link, a session trailer and an attribution comment are each found", () => {
  assert.deepEqual(traces(`See ${session}`), [
    "a link to a Claude Code session or project",
  ]);
  assert.deepEqual(traces(`fix: x\n\nClaude-Session: ${session}`), [
    "a link to a Claude Code session or project",
    "a session trailer",
  ]);
  assert.deepEqual(
    traces(`_Requested by **R** · [project thread](${thread})_`),
    ["a link to a Claude Code session or project"],
  );
  assert.deepEqual(traces(`<!-- claude-projects-${"attribution"}: {} -->`), [
    "a project attribution comment",
  ]);
});

test("ordinary mentions of Claude Code and its co-author trailer pass", () => {
  assert.deepEqual(
    traces(
      "Built with Claude Code (https://claude.com/claude-code).\n\nCo-Authored-By: Claude <noreply@anthropic.com>",
    ),
    [],
  );
  assert.deepEqual(traces(`https://${host}/code/artifact/abc`), []);
});

test("each hit names where it was, and a missing description is skipped", () => {
  assert.deepEqual(
    findSessionLinks([
      ["commit abc1234", "feat: x"],
      ["pull request description", thread],
      ["pull request title", undefined],
    ]),
    ["pull request description: a link to a Claude Code session or project"],
  );
});

test("the private list splits on commas and new lines and drops blanks", () => {
  assert.deepEqual(parseWords("one, two words\n\nthree,"), [
    "one",
    "two words",
    "three",
  ]);
  assert.deepEqual(parseWords(undefined), []);
});

test("private words are matched without case or accents, and reported by position only", () => {
  assert.equal(fold("Café"), "cafe");
  const hits = findPrivateWords(
    ["Acme", "Secret Thing"],
    [
      ["README.md", "Built for ACMÉ"],
      ["docs/a.md", "nothing here"],
      ["commit messages", "chore: the secret thing"],
    ],
  );
  assert.deepEqual(hits, [
    "README.md: private word 1",
    "commit messages: private word 2",
  ]);
  assert.ok(hits.every((h) => !/acme|secret/i.test(h)));
});
