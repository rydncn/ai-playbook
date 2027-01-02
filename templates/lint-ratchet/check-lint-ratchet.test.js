// Run with: node --test templates/lint-ratchet/check-lint-ratchet.test.js
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { countByRule, compare, evaluate } = require("./check-lint-ratchet");

const SCRIPT = path.join(__dirname, "check-lint-ratchet.js");

const found = (filePath, ...rules) => ({
  filePath,
  messages: rules.map((ruleId) => ({ ruleId, severity: 1 })),
});

test("counts findings per rule and file, errors and warnings alike", () => {
  const results = [
    found("/repo/src/b.tsx", "no-console", null),
    {
      filePath: "/repo/src/a.tsx",
      messages: [
        { ruleId: "no-console", severity: 1 },
        { ruleId: "no-console", severity: 2 },
      ],
    },
    found("/repo/src/clean.tsx"),
  ];
  assert.deepEqual(countByRule(results, "/repo"), {
    "no-console": { "src/a.tsx": 2, "src/b.tsx": 1 },
    "parse-error": { "src/b.tsx": 1 },
  });
});

test("separates files that got worse from files that improved", () => {
  const { increases, decreases } = compare(
    { a: { "x.ts": 3, "y.ts": 2 }, c: { "x.ts": 1 } },
    { a: { "x.ts": 4, "y.ts": 1 }, d: { "x.ts": 1 } },
  );
  assert.deepEqual(increases, [
    { rule: "a", file: "x.ts", before: 3, now: 4 },
    { rule: "d", file: "x.ts", before: 0, now: 1 },
  ]);
  assert.deepEqual(decreases, [
    { rule: "a", file: "y.ts", before: 2, now: 1 },
    { rule: "c", file: "x.ts", before: 1, now: 0 },
  ]);
});

test("fails when one file's fix is swapped for another file's new finding", () => {
  const result = evaluate(
    { ".": { a: { "x.ts": 1, "y.ts": 1 } } },
    { ".": { a: { "x.ts": 0, "y.ts": 2 } } },
  );
  assert.equal(result.ok, false);
  assert.match(result.lines.join("\n"), /y\.ts: a rose from 1 to 2/);
});

test("fails on a rule the baseline never had", () => {
  const result = evaluate({ ".": {} }, { ".": { b: { "x.ts": 1 } } });
  assert.equal(result.ok, false);
});

test("rules and files named like object properties are counted, not inherited", () => {
  const now = countByRule([found("/r/constructor", "constructor")], "/r");
  assert.equal(evaluate({ ".": {} }, { ".": now }).ok, false);
});

test("passes when counts hold or fall, and asks to lock in a fall", () => {
  const result = evaluate(
    { ".": { a: { "x.ts": 5 }, b: { "x.ts": 2 } } },
    { ".": { a: { "x.ts": 5 }, b: { "x.ts": 1 } } },
  );
  assert.equal(result.ok, true);
  assert.match(result.lines.join("\n"), /x\.ts: b fell from 2 to 1/);
});

test("holds an older baseline's totals, and asks for the newer shape", () => {
  const old = { ".": { a: 2 } };
  const held = evaluate(old, { ".": { a: { "x.ts": 1, "y.ts": 1 } } });
  assert.equal(held.ok, true);
  assert.match(held.lines.join("\n"), /records totals only.*--update/);
  const worse = evaluate(old, { ".": { a: { "x.ts": 3 } } });
  assert.equal(worse.ok, false);
  assert.match(worse.lines.join("\n"), /a rose from 2 to 3/);
});

test("fails a target with no baseline rather than passing it", () => {
  const result = evaluate(
    { ".": { a: { "x.ts": 1 } } },
    { web: { a: { "x.ts": 1 } } },
  );
  assert.equal(result.ok, false);
  assert.match(result.lines.join("\n"), /no baseline recorded/);
});

test("end to end: record, hold, worsen, improve", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lint-ratchet-"));
  const bin = path.join(dir, "bin");
  fs.mkdirSync(bin);
  // A stand-in for `npx eslint . --format json` that exits 1, as ESLint does
  // when it finds errors, and reports FAKE_COUNT findings for one rule.
  fs.writeFileSync(
    path.join(bin, "npx"),
    `#!/usr/bin/env node
const n = Number(process.env.FAKE_COUNT || 2);
process.stdout.write(JSON.stringify([{ filePath: "a.tsx", messages: Array(n).fill({ ruleId: "r", severity: 1 }) }]));
process.exit(1);
`,
    { mode: 0o755 },
  );
  const run = (count, ...args) =>
    spawnSync(process.execPath, [SCRIPT, ".", ...args], {
      cwd: dir,
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${bin}${path.delimiter}${process.env.PATH}`,
        FAKE_COUNT: String(count),
      },
    });

  assert.equal(run(2).status, 1, "no baseline yet");
  assert.equal(run(2, "--update").status, 0);
  assert.deepEqual(
    JSON.parse(fs.readFileSync(path.join(dir, "eslint-baseline.json"), "utf8")),
    { ".": { r: { "a.tsx": 2 } } },
  );
  assert.equal(run(2).status, 0, "unchanged");
  assert.equal(run(3).status, 1, "worse");
  assert.equal(run(1).status, 0, "better");
});
