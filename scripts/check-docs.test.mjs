import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  anchors,
  brokenLinks,
  checkRepository,
  hookFiles,
  links,
  newestRelease,
  wrongRelease,
  reviewQuestionCount,
  slug,
  wrongHookCounts,
  wrongQuestionCounts,
} from "./check-docs.mjs";

test("headings become GitHub's anchors, with repeats numbered", () => {
  assert.equal(slug("5. Independent review"), "5-independent-review");
  assert.equal(slug("The `pre-push` hook"), "the-pre-push-hook");
  assert.deepEqual(
    [...anchors("# A\n## B\n## B\n```\n# not a heading\n```\n")],
    ["a", "b", "b-1"],
  );
});

test("a heading's inline code stays in its anchor, as on GitHub", () => {
  assert.deepEqual(
    [...anchors("## 2026-11-12 · after `dfc984a`: what the trial taught\n")],
    ["2026-11-12--after-dfc984a-what-the-trial-taught"],
  );
});

test("only relative links are collected, outside code", () => {
  const md =
    "[a](rules/a.md) [b](https://x.example) [c](#here) `[d](d.md)`\n```\n[e](e.md)\n```\n";
  assert.deepEqual(links(md), [
    { target: "rules/a.md", anchor: null },
    { target: "", anchor: "here" },
  ]);
});

test("a link to a missing file or heading is a problem", () => {
  const files = { "docs/x.md": "# Real heading\n" };
  const io = { exists: (p) => p in files, read: (p) => files[p] };
  assert.deepEqual(brokenLinks("docs/y.md", "[ok](x.md#real-heading)", io), []);
  assert.deepEqual(brokenLinks("docs/y.md", "[gone](missing.md)", io), [
    "docs/y.md: link to missing.md points at nothing",
  ]);
  assert.deepEqual(brokenLinks("docs/y.md", "[bad](x.md#nope)", io), [
    "docs/y.md: link to x.md#nope has no matching heading",
  ]);
});

test("the review questions are counted from REVIEW.md's item 2", () => {
  const review = [
    "1. **Agent configuration**",
    "2. **The five questions a reader doesn't ask:**",
    "   - **One?** a",
    "   - **Two?** b",
    "   - **Three?** c",
    "3. **Lifecycles.**",
    "   - **Not a question**",
  ].join("\n");
  assert.equal(reviewQuestionCount(review), 3);
});

test("a stale question count is a problem; 'the first four' is not", () => {
  assert.deepEqual(wrongQuestionCounts("a.md", "the five questions", 5), []);
  assert.deepEqual(
    wrongQuestionCounts("a.md", "the first four questions", 5),
    [],
  );
  assert.deepEqual(
    wrongQuestionCounts("a.md", "asks four review questions", 5),
    ['a.md: says "four review questions", but templates/REVIEW.md asks five'],
  );
});

test("a stale hook count is a problem", () => {
  const files = hookFiles([
    "README.md",
    "a.mjs",
    "b.mjs",
    "hooks.test.mjs",
    "pre-push",
    "settings.hooks.json",
  ]);
  assert.deepEqual(files, ["a.mjs", "b.mjs", "pre-push"]);
  assert.deepEqual(wrongHookCounts("a.md", "Copy all three files", 3), []);
  assert.deepEqual(wrongHookCounts("a.md", "Copy all four into", 3), [
    'a.md: says "Copy all four", but templates/hooks has three files to copy',
  ]);
});

test("the newest release is the first versioned changelog heading", () => {
  const log =
    "# Changelog\n\n## 2026-12-09 · an unversioned entry\n\n## 2026-12-08 · v1.3.0: x\n\n## 2026-11-26 · v1.2.0: y\n";
  assert.equal(newestRelease(log), "1.3.0");
  assert.equal(newestRelease("# Changelog\n"), null);
});

test("a plugin release that isn't the newest changelog version is a problem", () => {
  const log = "## 2026-12-08 · v1.3.0: x\n";
  const hook = (v) => `export const RELEASE = "${v}";\n`;
  assert.deepEqual(wrongRelease(log, hook("1.3.0")), []);
  assert.match(wrongRelease(log, hook("1.2.0"))[0], /1\.2\.0.*1\.3\.0/);
  assert.match(wrongRelease(log, "nothing here")[0], /RELEASE/);
});

test("this repository's documents agree", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  assert.deepEqual(checkRepository(root), []);
});
