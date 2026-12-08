#!/usr/bin/env node
// UserPromptSubmit hook: when a new prompt arrives in a session that has
// already added a lot of context, reminds Claude once that a new task belongs
// in a fresh session (rule 17). 150,000 tokens added unless
// CLAUDE_SESSION_SIZE_MARK says otherwise.
//
// Rule 17 is one task per session, and it was broken without anything
// noticing: a project's session ran six tasks and reached about 282,000
// tokens, and the only thing that said so was an older hook the playbook had
// already removed. That hook warned after every tool call against a fixed
// budget, which nagged long single-task runs. This one runs only when a person
// sends a new message, which is when a second task arrives, warns once per
// session (again only after a compaction starts the count afresh), and asks
// the question rather than telling Claude to stop: the same task carries on.
//
// The size is a main-thread reply's usage in the transcript, counted from the
// session's first reply (or the first after a compaction), because the
// harness's own instructions arrive before any work and vary widely. Never
// fails or blocks the prompt.

import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_MARK = 150_000;

const size = (usage) =>
  (usage.input_tokens ?? 0) +
  (usage.cache_read_input_tokens ?? 0) +
  (usage.cache_creation_input_tokens ?? 0) +
  (usage.output_tokens ?? 0);

/**
 * The context size at the first main-thread reply since the session started
 * or was last compacted, and at its latest one, from the transcript's JSONL.
 */
export function contextSizes(transcript) {
  let start = null;
  let last = null;
  for (const line of transcript.split("\n")) {
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    if (row?.type === "system" && row.subtype === "compact_boundary") {
      start = null;
      last = null;
      continue;
    }
    const usage = row?.message?.usage;
    if (row?.type !== "assistant" || row.isSidechain || !usage) continue;
    last = size(usage);
    start ??= last;
  }
  return { start, last };
}

const thousands = (n) => (Math.round(n / 1000) * 1000).toLocaleString("en-GB");
const short = (n) => `${Math.round(n / 1000)}k`;

function main() {
  try {
    const input = JSON.parse(readFileSync(0, "utf8"));
    const { start, last } = contextSizes(
      readFileSync(input.transcript_path, "utf8"),
    );
    if (start === null || last === null) return;
    const configured = Number.parseInt(
      process.env.CLAUDE_SESSION_SIZE_MARK ?? "",
      10,
    );
    const mark = configured > 0 ? configured : DEFAULT_MARK;
    const added = last - start;
    if (added < mark) return;

    const id = String(input.session_id ?? "session").replace(/[^\w-]/g, "_");
    const stateFile = path.join(
      process.env.SESSION_SIZE_STATE_DIR || tmpdir(),
      `claude-session-size-${id}.json`,
    );
    let warnedStart = null;
    try {
      warnedStart = JSON.parse(readFileSync(stateFile, "utf8")).warnedStart;
    } catch {
      // Not warned yet in this session.
    }
    if (warnedStart === start) return;
    writeFileSync(stateFile, JSON.stringify({ warnedStart: start }));

    process.stdout.write(
      JSON.stringify({
        systemMessage: `This session has ${short(added)} tokens added. A new task belongs in a fresh session (/clear).`,
        hookSpecificOutput: {
          hookEventName: "UserPromptSubmit",
          additionalContext:
            `Session size: this session has added about ${thousands(added)} tokens of context since it started ` +
            `(about ${thousands(last)} in all). Rule 17 is one task per session. ` +
            "If this message starts a new task, tell the user before starting it, and suggest a handoff (/handoff, or replace docs/handoff.md) " +
            "and a fresh session (/clear) for it. If it is the same task, carry on; this reminder won't repeat.",
        },
      }),
    );
  } catch {
    // A missing or unreadable transcript just means no reminder.
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  main();
  process.exit(0);
}
