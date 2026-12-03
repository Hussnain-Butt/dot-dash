#!/usr/bin/env node
/**
 * Stop-hook action: run `npm run build` and `npm test` in the workspace root,
 * streaming their output. Runs via Node so it is independent of the shell
 * and of the hook process's current working directory.
 *
 * Exit code: non-zero if build or tests fail, so the failure is visible
 * before a task is called done.
 */

import { spawnSync } from "child_process";
import { realpathSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const hookDir = dirname(fileURLToPath(import.meta.url));
const rawRoot = resolve(hookDir, "..", "..");
// On Windows, Node's file URL resolution can produce a lowercase drive letter
// (e.g. e:\...) which triggers a Vitest 4/5 bug where every test worker
// fails with "Cannot read properties of undefined (reading 'config')".
// realpathSync.native returns the canonical OS casing (E:\...) which fixes it.
const workspaceRoot =
  process.platform === "win32"
    ? realpathSync.native(rawRoot)
    : rawRoot;

function run(cmd, args) {
  const result = spawnSync(cmd, args, {
    cwd: workspaceRoot,
    stdio: "inherit",
    shell: true,
  });
  return result.status ?? 1;
}

let status = run("npm", ["run", "build"]);
if (status === 0) {
  status = run("npm", ["test"]);
}

process.exit(status);
