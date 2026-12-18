import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_ONE_WAY,
  approval,
  chooseVerdict,
  decide,
  globToRegExp,
  oneWayFiles,
  parsePaths,
  parseVerdict,
  projectPaths,
  recordedVerdicts,
  trustedRun,
} from "./gate.mjs";

const head = "a".repeat(40);
const person = { login: "Alex", type: "User" };
const bot = { login: "claude[bot]", type: "Bot" };
const verdict = (v) =>
  JSON.stringify({ must_fix: 0, should_fix: 0, door: "two-way", ...v });
const base = {
  files: ["src/app.ts"],
  globs: DEFAULT_ONE_WAY,
  approvers: ["alex"],
  head,
  reviews: [],
};

test("globs match folders, nested names and nothing else", () => {
  assert.ok(globToRegExp(".claude/**").test(".claude/hooks/x.mjs"));
  assert.ok(globToRegExp("**/CLAUDE.md").test("CLAUDE.md"));
  assert.ok(globToRegExp("**/CLAUDE.md").test("app/CLAUDE.md"));
  assert.ok(globToRegExp("**/migrations/**").test("db/migrations/001.sql"));
  assert.ok(globToRegExp("src/auth").test("src/auth/session.ts"));
  assert.ok(!globToRegExp("package.json").test("apps/web/package.json"));
  assert.ok(!globToRegExp("src/*.ts").test("src/a/b.ts"));
  assert.ok(!globToRegExp(".mcp.json").test("xmcpxjson"));
});

test("a paths file reads one glob per line, ignoring comments", () => {
  assert.deepEqual(parsePaths("# one-way\n/src/auth/\n\nsupabase/** # db\n"), [
    "src/auth",
    "supabase/**",
  ]);
});

test("the shipped one-way-paths template catches what it lists, folders included", () => {
  const globs = parsePaths(
    readFileSync(new URL("./one-way-paths", import.meta.url), "utf8"),
  );
  const files = [
    ".claude/settings.json",
    ".github/workflows/ci.yml",
    "db/migrations/1.sql",
    "scripts/check-criteria.mjs",
    "scripts/check.sh",
    "REVIEW.md",
    "web/package.json",
    "src/a.ts",
  ];
  assert.deepEqual(oneWayFiles(files, globs), files.slice(0, 6));
});

test("the project file's one-way paths are read as folders, and add to the list", () => {
  const text = JSON.stringify({
    playbook: "1.0.0",
    oneWayPaths: ["/supabase/migrations/", "app.json"],
  });
  assert.deepEqual(projectPaths(text), ["supabase/migrations", "app.json"]);
  assert.deepEqual(projectPaths(JSON.stringify({ playbook: "1.0.0" })), []);
  assert.deepEqual(projectPaths(null), []);
  const withReasons = JSON.stringify({
    oneWayPaths: { "prisma/migrations/": "schema", "src/auth.ts": "sessions" },
  });
  assert.deepEqual(projectPaths(withReasons), [
    "prisma/migrations",
    "src/auth.ts",
  ]);
});

test("a project file the gate can't read fails it closed", () => {
  assert.throws(() => projectPaths("{ nope"), /playbook\.json/);
  assert.throws(
    () => projectPaths(JSON.stringify({ oneWayPaths: "app.json" })),
    /oneWayPaths/,
  );
});

test("the default list catches agent configuration, workflows and migrations", () => {
  const files = [
    ".claude/settings.json",
    ".github/workflows/ci.yml",
    "db/migrations/1.sql",
    "src/a.ts",
  ];
  assert.deepEqual(oneWayFiles(files, DEFAULT_ONE_WAY), files.slice(0, 3));
});

test("a missing or malformed verdict fails closed", () => {
  for (const text of [
    "",
    "not json",
    '{"door":"two-way"}',
    '{"must_fix":-1,"door":"two-way"}',
    '{"must_fix":0}',
  ]) {
    assert.ok(parseVerdict(text).error, text);
    assert.equal(decide({ ...base, verdictText: text }).pass, false, text);
  }
});

test("no approvers configured fails, saying what to set", () => {
  const r = decide({ ...base, approvers: [], verdictText: verdict() });
  assert.equal(r.pass, false);
  assert.match(r.lines.at(-1), /HUMAN_APPROVERS/);
});

test("a clean two-way change passes without a person", () => {
  assert.equal(decide({ ...base, verdictText: verdict() }).pass, true);
});

test("a must-fix finding fails until fixed or a person rules on it", () => {
  const r = decide({ ...base, verdictText: verdict({ must_fix: 2 }) });
  assert.equal(r.pass, false);
  assert.match(r.lines.at(-1), /2 must-fix/);
});

test("a one-way path fails without a person, whatever the reviewer says", () => {
  const r = decide({
    ...base,
    files: [".claude/settings.json"],
    verdictText: verdict(),
  });
  assert.equal(r.pass, false);
  assert.match(r.lines.join("\n"), /paths: \.claude\/settings\.json/);
});

test("the reviewer calling it one-way is enough to need a person", () => {
  assert.equal(
    decide({ ...base, verdictText: verdict({ door: "one-way" }) }).pass,
    false,
  );
});

test("an approving review on the head commit by an approver passes a one-way door", () => {
  const reviews = [{ state: "APPROVED", commit_id: head, user: person }];
  const r = decide({
    ...base,
    files: ["db/migrations/1.sql"],
    reviews,
    verdictText: verdict(),
  });
  assert.equal(r.pass, true);
  assert.match(r.lines.at(-1), /approved by Alex/);
});

test("an approval on an older commit, by a bot or by someone else doesn't count", () => {
  const cases = [
    [{ state: "APPROVED", commit_id: "b".repeat(40), user: person }],
    [{ state: "APPROVED", commit_id: head, user: bot }],
    [
      {
        state: "APPROVED",
        commit_id: head,
        user: { login: "mallory", type: "User" },
      },
    ],
    [{ state: "COMMENTED", commit_id: head, user: person }],
  ];
  for (const reviews of cases)
    assert.equal(approval({ ...base, reviews }), null);
});

test("a review naming the head commit approves it, even as a comment from the author", () => {
  const named = (body, user = person, state = "COMMENTED") => ({
    ...base,
    reviews: [{ state, commit_id: "c".repeat(40), user, body }],
  });
  assert.match(
    approval(named("Approved aaaaaaa")),
    /approved by Alex, naming aaaaaaa/,
  );
  assert.match(approval(named(`Read it all. approve ${head}`)), /naming/);
  assert.match(approval(named("APPROVED AAAAAAA")), /naming/);
});

test("an approval naming another commit, too short a sha, or from a bot or a stranger doesn't count", () => {
  const named = (body, user = person, state = "COMMENTED") => ({
    ...base,
    reviews: [{ state, commit_id: head, user, body }],
  });
  // Read commit b, then the agent pushed a: b's approval doesn't carry over.
  assert.equal(approval(named(`Approved ${"b".repeat(7)}`)), null);
  assert.equal(approval(named("Approved aaaaaa")), null);
  assert.equal(approval(named("Looks fine, approved")), null);
  assert.equal(approval(named("Approved aaaaaaa", bot)), null);
  assert.equal(
    approval(named("Approved aaaaaaa", { login: "mallory", type: "User" })),
    null,
  );
  assert.equal(
    approval(named("Approved aaaaaaa", person, "CHANGES_REQUESTED")),
    null,
  );
  assert.equal(approval(named("Approved aaaaaaa", person, "DISMISSED")), null);
});

test("a label is no longer an approval", () => {
  const ctx = {
    ...base,
    labels: ["human-approved"],
    labelEvents: [
      { event: "labeled", label: { name: "human-approved" }, actor: person },
    ],
  };
  assert.equal(approval(ctx), null);
  assert.equal(
    decide({ ...ctx, files: [".claude/x"], verdictText: verdict() }).pass,
    false,
  );
});

test("a person's approval also overrides must-fix findings", () => {
  const reviews = [{ state: "APPROVED", commit_id: head, user: person }];
  assert.equal(
    decide({ ...base, reviews, verdictText: verdict({ must_fix: 1 }) }).pass,
    true,
  );
});

test("a bot never approves, even when its login is in the approvers list", () => {
  const reviews = [{ state: "APPROVED", commit_id: head, user: bot }];
  assert.equal(
    approval({ ...base, approvers: ["alex", "claude[bot]"], reviews }),
    null,
  );
});

const actions = { login: "github-actions[bot]", type: "Bot" };
const recorded = (sha, run, v) =>
  `<!-- review-gate-verdict ${sha} run=${run} -->\n\`\`\`json\n${v}\n\`\`\``;

test("recorded verdicts for this commit are listed newest first, each with its run", () => {
  const comments = [
    { user: actions, body: recorded(head, 1, verdict({ must_fix: 3 })) },
    { user: person, body: recorded(head, 2, verdict()) },
    { user: actions, body: recorded("b".repeat(40), 3, verdict()) },
    {
      user: actions,
      body: `<!-- review-gate-verdict ${head} -->\n${verdict()}`,
    },
    { user: actions, body: recorded(head, 4, verdict({ must_fix: 1 })) },
  ];
  const found = recordedVerdicts(comments, head);
  assert.deepEqual(
    found.map((f) => f.runId),
    ["4", "1"],
  );
  assert.equal(JSON.parse(found[1].text).must_fix, 3);
});

test("only a pull_request run of the gate's own workflow, on this commit, is trusted", () => {
  const ctx = { head, workflowPath: ".github/workflows/claude-review.yml" };
  const run = {
    path: ".github/workflows/claude-review.yml",
    event: "pull_request",
    head_sha: head,
  };
  assert.equal(trustedRun(run, ctx), true);
  assert.equal(
    trustedRun({ ...run, path: `${run.path}@refs/pull/7/merge` }, ctx),
    true,
  );
  // A workflow pushed on another branch, posting as github-actions[bot].
  assert.equal(
    trustedRun({ ...run, path: ".github/workflows/x.yml", event: "push" }, ctx),
    false,
  );
  assert.equal(trustedRun({ ...run, event: "push" }, ctx), false);
  assert.equal(trustedRun({ ...run, head_sha: "b".repeat(40) }, ctx), false);
  assert.equal(trustedRun(null, ctx), false);
  assert.equal(trustedRun(run, { head, workflowPath: "" }), false);
});

test("when the review ran, the gate takes only its own output", () => {
  const sameRun = verdict();
  const recorded = verdict({ must_fix: 0 });
  assert.equal(
    chooseVerdict({ reviewResult: "success", sameRun, recorded }),
    sameRun,
  );
  assert.equal(
    chooseVerdict({ reviewResult: "success", sameRun: "", recorded }),
    "",
  );
  assert.equal(
    chooseVerdict({ reviewResult: "failure", sameRun, recorded }),
    "",
  );
  assert.equal(
    chooseVerdict({ reviewResult: "cancelled", sameRun, recorded }),
    "",
  );
  assert.equal(chooseVerdict({ reviewResult: "", sameRun, recorded }), "");
  assert.equal(
    chooseVerdict({ reviewResult: "skipped", sameRun, recorded }),
    recorded,
  );
  assert.equal(
    chooseVerdict({ reviewResult: "skipped", sameRun, recorded: null }),
    "",
  );
});

test("no verdict passes only with a person's approval of this commit", () => {
  assert.equal(decide({ ...base, verdictText: "" }).pass, false);
  const reviews = [{ state: "APPROVED", commit_id: head, user: person }];
  assert.equal(decide({ ...base, reviews, verdictText: "" }).pass, true);
});
