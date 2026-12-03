#!/usr/bin/env node
/**
 * PreToolUse guard: blocks any file write under src/ that introduces a
 * runtime network call.
 *
 * tech.md rule: "No runtime network calls."
 *
 * Patterns that are forbidden:
 *   - fetch(
 *   - new XMLHttpRequest(
 *   - new WebSocket(
 *   - new EventSource(
 *   - navigator.sendBeacon(
 *   - import ... from 'http://...'   (URL imports)
 *   - import ... from 'https://...'  (URL imports)
 *
 * Input (stdin): JSON hook event (see Kiro PreToolUse schema).
 * Exit 2 + stderr message: blocks the write.
 * Exit 0: allows the write.
 */

import { readFileSync } from "fs";

// Forbidden patterns with human-readable names.
const FORBIDDEN = [
  { label: "fetch()", pattern: /\bfetch\s*\(/ },
  { label: "new XMLHttpRequest()", pattern: /\bnew\s+XMLHttpRequest\s*\(/ },
  { label: "new WebSocket()", pattern: /\bnew\s+WebSocket\s*\(/ },
  { label: "new EventSource()", pattern: /\bnew\s+EventSource\s*\(/ },
  { label: "navigator.sendBeacon()", pattern: /\bnavigator\s*\.\s*sendBeacon\s*\(/ },
  {
    label: "HTTP/HTTPS URL import",
    pattern: /\bfrom\s+['"`]https?:\/\//,
  },
];

// File-write tool names Kiro uses.
const WRITE_TOOLS = new Set(["fs_write", "fs_append", "str_replace"]);

function main() {
  let raw;
  try {
    raw = readFileSync(process.stdin.fd, "utf8");
  } catch {
    // Cannot read stdin — allow (don't block on a hook infrastructure error).
    process.exit(0);
  }

  let event;
  try {
    event = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const { tool_name, tool_input } = event;

  // Only inspect file-write tools.
  if (!WRITE_TOOLS.has(tool_name)) {
    process.exit(0);
  }

  // Determine the target path.
  const targetPath =
    tool_input?.path ??
    tool_input?.targetFile ??
    tool_input?.file_path ??
    "";

  // Normalise path separators for matching.
  const normalised = targetPath.replace(/\\/g, "/");

  // Only guard writes inside src/.
  const underSrc = /(?:^|\/)src\//.test(normalised);
  if (!underSrc) {
    process.exit(0);
  }

  // Collect the text being written.
  const content =
    tool_input?.text ??    // fs_write, fs_append
    tool_input?.newStr ??  // str_replace (new content)
    "";

  // Scan for forbidden patterns.
  const hits = FORBIDDEN.filter(({ pattern }) => pattern.test(content));

  if (hits.length === 0) {
    process.exit(0);
  }

  // Block with a clear reason on stderr.
  const names = hits.map((h) => h.label).join(", ");
  process.stderr.write(
    `[no-network-calls] BLOCKED write to ${targetPath}\n` +
      `  tech.md forbids runtime network calls; found: ${names}\n` +
      `  Remove the network call before writing this file.\n`
  );
  process.exit(2);
}

main();
