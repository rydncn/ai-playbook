#!/usr/bin/env node
// Fails if any tracked file, file name or commit message contains a word from
// the private list: names of clients, codenames and private projects that must
// never appear in a public repository.
//
// The list is private, so it is never committed. It comes from the
// PRIVATE_WORDS environment variable (one word or phrase per line, or
// comma-separated): a repository secret in CI, a local variable for anyone
// who has the list. In CI a missing list is a failure, not a pass (rule 9);
// locally it is a warning. Hits are reported by their position in the list,
// never the word itself, because CI logs of a public repository are public.
//
//   PRIVATE_WORDS="first,second phrase" node check-private-words.mjs

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** The list from PRIVATE_WORDS's text. */
export function parseWords(value) {
  return (value ?? "")
    .split(/[\n,]/)
    .map((w) => w.trim())
    .filter(Boolean);
}

/** Lower case without accents, so "Café" also catches "cafe". */
export function fold(s) {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** One line per (place, word) hit, naming the word by its position only. */
export function findPrivateWords(words, texts) {
  const needles = words.map(fold);
  return texts.flatMap(([where, text]) => {
    const haystack = fold(text);
    return needles.flatMap((needle, i) =>
      haystack.includes(needle) ? [`${where}: private word ${i + 1}`] : [],
    );
  });
}

function main() {
  const words = parseWords(process.env.PRIVATE_WORDS);
  if (words.length === 0) {
    const message =
      "PRIVATE_WORDS is empty: the private-words check checked nothing.";
    if (process.env.CI) {
      console.error(message);
      process.exit(1);
    }
    console.warn(`${message} Set it to run the check locally.`);
    return;
  }

  const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean);
  const texts = files.map((file) => {
    let text = "";
    try {
      text = readFileSync(file, "utf8");
    } catch {
      // A file in the index but not on disk: its name is still checked.
    }
    return [file, `${file}\n${text}`];
  });
  texts.push([
    "commit messages",
    execFileSync("git", ["log", "--format=%an%n%ae%n%B"], { encoding: "utf8" }),
  ]);

  const hits = findPrivateWords(words, texts);
  if (hits.length > 0) {
    console.error(`Found ${hits.length} private word(s):\n${hits.join("\n")}`);
    process.exit(1);
  }
  console.log(
    `No private words in ${files.length} files or the commit history (${words.length} checked).`,
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
