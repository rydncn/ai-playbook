#!/usr/bin/env node
/**
 * ESLint ratchet. Counts ESLint findings (errors and warnings) per rule and
 * file for each target folder and fails if any count goes up compared with
 * the committed baseline in eslint-baseline.json. By file, not in total: a
 * total lets a fix in one file pay for a new finding in another. A swap
 * inside one file still passes, and a renamed file's findings count as new
 * until the baseline is updated.
 *
 * Existing findings don't block anything, so stricter rules can be switched
 * on before the backlog is cleared, but nothing gets worse. When counts go
 * down, lower the baseline so the improvement is locked in.
 *
 *   node check-lint-ratchet.js . apps/web            # check
 *   node check-lint-ratchet.js . apps/web --update   # record
 *
 * Run it from the repository root. A target with no baseline fails: a check
 * that has nothing to compare against must not pass.
 */
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const BASELINE_FILE = "eslint-baseline.json";

/** { ruleId: { file: count } } from ESLint's JSON formatter output. */
function countByRule(results, cwd) {
  const counts = new Map();
  for (const { filePath, messages } of results) {
    const file = path
      .relative(cwd, path.resolve(cwd, filePath))
      .split(path.sep)
      .join("/");
    for (const message of messages) {
      const rule = message.ruleId ?? "parse-error";
      if (!counts.has(rule)) counts.set(rule, new Map());
      const files = counts.get(rule);
      files.set(file, (files.get(file) ?? 0) + 1);
    }
  }
  const sorted = (map) => [...map].sort(([a], [b]) => (a < b ? -1 : 1));
  return Object.fromEntries(
    sorted(counts).map(([rule, files]) => [
      rule,
      Object.fromEntries(sorted(files)),
    ]),
  );
}

const own = (object, key) =>
  Object.hasOwn(object ?? {}, key) ? object[key] : undefined;
const total = (files) => Object.values(files ?? {}).reduce((a, b) => a + b, 0);
const keys = (a, b) =>
  [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])].sort();

/**
 * Each file whose count for a rule rose or fell between baseline and current.
 * A rule recorded as a bare number, as baselines were before v1.7.0, is
 * compared by its total, with no file.
 */
function compare(baseline, current) {
  const increases = [];
  const decreases = [];
  const note = (rule, file, before, now) => {
    if (now > before) increases.push({ rule, file, before, now });
    if (now < before) decreases.push({ rule, file, before, now });
  };
  for (const rule of keys(baseline, current)) {
    const before = own(baseline, rule);
    const now = own(current, rule);
    if (typeof before === "number") {
      note(rule, null, before, total(now));
      continue;
    }
    for (const file of keys(before, now))
      note(rule, file, own(before, file) ?? 0, own(now, file) ?? 0);
  }
  return { increases, decreases };
}

/**
 * Decide the outcome for a set of targets. Pure, so it can be tested
 * without running ESLint. Returns { ok, lines }.
 */
function evaluate(baselineFile, currentByTarget) {
  const lines = [];
  let ok = true;
  for (const [target, current] of Object.entries(currentByTarget)) {
    const baseline = baselineFile[target];
    if (!baseline) {
      ok = false;
      lines.push(`✗ ${target}: no baseline recorded. Run again with --update`);
      continue;
    }
    const { increases, decreases } = compare(baseline, current);
    const at = (change) => (change.file ? `${change.file}: ` : "");
    for (const i of increases) {
      ok = false;
      lines.push(
        `✗ ${target}: ${at(i)}${i.rule} rose from ${i.before} to ${i.now}`,
      );
    }
    for (const d of decreases) {
      lines.push(
        `↓ ${target}: ${at(d)}${d.rule} fell from ${d.before} to ${d.now}; lock it in by running again with --update`,
      );
    }
    if (Object.values(baseline).some((b) => typeof b === "number"))
      lines.push(
        `! ${target}: the baseline records totals only, so a finding fixed in one file can hide a new one in another. Record it by file with --update`,
      );
    if (increases.length === 0) {
      const findings = Object.values(current).reduce((n, f) => n + total(f), 0);
      lines.push(
        `✓ ${target}: nothing got worse (${findings} findings in total)`,
      );
    }
  }
  return { ok, lines };
}

function runEslint(root, target) {
  const cwd = path.join(root, target);
  try {
    return JSON.parse(
      execFileSync("npx", ["eslint", ".", "--format", "json"], {
        cwd,
        encoding: "utf8",
        maxBuffer: 512 * 1024 * 1024,
        stdio: ["ignore", "pipe", "inherit"],
      }),
    );
  } catch (error) {
    // ESLint exits 1 when there are errors but still prints the report.
    if (error.stdout) return JSON.parse(error.stdout);
    throw error;
  }
}

function main() {
  const args = process.argv.slice(2);
  const update = args.includes("--update");
  const targets = args.filter((a) => !a.startsWith("--"));
  if (targets.length === 0) {
    console.error("Usage: check-lint-ratchet.js <target>... [--update]");
    process.exitCode = 1;
    return;
  }
  const root = process.cwd();
  const baselinePath = path.join(root, BASELINE_FILE);
  const baselineFile = fs.existsSync(baselinePath)
    ? JSON.parse(fs.readFileSync(baselinePath, "utf8"))
    : {};
  const current = Object.fromEntries(
    targets.map((t) => [
      t,
      countByRule(runEslint(root, t), path.join(root, t)),
    ]),
  );

  if (update) {
    const next = { ...baselineFile, ...current };
    fs.writeFileSync(baselinePath, JSON.stringify(next, null, 2) + "\n");
    console.log(
      `Recorded the baseline for ${targets.join(", ")} in ${BASELINE_FILE}. Commit it.`,
    );
    return;
  }

  const { ok, lines } = evaluate(baselineFile, current);
  for (const line of lines)
    (line.startsWith("✗") ? console.error : console.log)(line);
  if (!ok) process.exitCode = 1;
}

if (require.main === module) main();

module.exports = { countByRule, compare, evaluate };
