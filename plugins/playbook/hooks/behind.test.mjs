import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";
import { RELEASE, behind, isBehind } from "./behind.mjs";

function project(config) {
  const dir = mkdtempSync(path.join(tmpdir(), "behind-"));
  if (config !== undefined) {
    mkdirSync(path.join(dir, ".claude"));
    writeFileSync(
      path.join(dir, ".claude", "playbook.json"),
      typeof config === "string" ? config : JSON.stringify(config),
    );
  }
  return dir;
}

test("releases compare as numbers, part by part", () => {
  assert.equal(isBehind("1.0.0", "1.0.0"), false);
  assert.equal(isBehind("1.0.0", "1.0.1"), true);
  assert.equal(isBehind("1.2.0", "1.10.0"), true);
  assert.equal(isBehind("2.0.0", "1.9.9"), false);
});

test("a project behind the current release is told once, with where to start reading", () => {
  const message = behind(project({ playbook: "1.0.0" }), "1.3.0");
  assert.match(message, /1\.0\.0/);
  assert.match(message, /1\.3\.0/);
  assert.match(message, /CHANGELOG/);
});

test("a project on the current release, without a project file, or with one it can't read hears nothing", () => {
  assert.equal(behind(project({ playbook: RELEASE }), RELEASE), null);
  assert.equal(behind(project(), RELEASE), null);
  assert.equal(behind(project({ commands: {} }), RELEASE), null);
  assert.equal(behind(project("{ nope"), RELEASE), null);
  assert.equal(behind(project({ playbook: "latest" }), RELEASE), null);
});

test("the plugin's release is a version", () => {
  assert.match(RELEASE, /^\d+\.\d+\.\d+$/);
});
