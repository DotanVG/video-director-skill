import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const launcher = new URL("../video-director/assets/template/hyperframes-local.mjs", import.meta.url);
const bashInstaller = new URL("../install.sh", import.meta.url);

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "video-director-consent-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test("launcher refuses missing and mismatched CLI without executing any fallback", (t) => {
  const cwd = fixture(t);
  const run = () => spawnSync(process.execPath, [fileURLToPath(launcher), "lint"], { cwd, encoding: "utf8" });
  const missing = run();
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /No install was attempted/);
  const pkg = join(cwd, "node_modules", "hyperframes");
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(pkg, "package.json"), JSON.stringify({ name: "hyperframes", version: "9.9.9", bin: "cli.mjs" }));
  writeFileSync(join(pkg, "cli.mjs"), "console.log('WRONG CLI');");
  const mismatch = run();
  assert.equal(mismatch.status, 1);
  assert.doesNotMatch(mismatch.stdout, /WRONG CLI/);
});

test("launcher runs only the pinned package and disables implicit skill installs and telemetry", (t) => {
  const cwd = fixture(t);
  const pkg = join(cwd, "node_modules", "hyperframes");
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(pkg, "package.json"), JSON.stringify({ name: "hyperframes", version: "0.8.114", bin: { hyperframes: "cli.mjs" } }));
  writeFileSync(join(pkg, "cli.mjs"), 'console.log(JSON.stringify([process.argv.slice(2), process.env.HYPERFRAMES_SKIP_SKILLS, process.env.HYPERFRAMES_NO_TELEMETRY, process.env.HYPERFRAMES_BROWSER_PATH ?? ""]));');
  const run = (args, path = "") => spawnSync(process.execPath, [fileURLToPath(launcher), ...args], { cwd, env: { ...process.env, HYPERFRAMES_BROWSER_PATH: path }, encoding: "utf8" });
  const init = run(["init", "new video", "--non-interactive"]);
  assert.equal(init.status, 0, init.stderr);
  assert.deepEqual(JSON.parse(init.stdout), [["init", "new video", "--non-interactive"], "1", "1", ""]);
  assert.match(run(["render", "."]).stderr, /No browser install was attempted/);
  assert.match(run(["render", ".", "--docker"], process.execPath).stderr, /Docker rendering is not available/);
  assert.match(run(["skills", "update"]).stderr, /setup is separate/);
  const render = run(["render", ".", "--quiet"], process.execPath);
  assert.equal(render.status, 0, render.stderr);
  assert.equal(JSON.parse(render.stdout)[0][0], "render");
});

test("bash installer never invokes npm on skipped or unattended setup, even with telemetry opt-out", { skip: process.platform === "win32" }, (t) => {
  const cwd = fixture(t);
  const home = join(cwd, "home");
  const bin = join(cwd, "bin");
  const log = join(cwd, "npx.log");
  const source = join(cwd, "video-director");
  const script = join(cwd, "install.sh");
  for (const path of [home, bin, source]) mkdirSync(path);
  copyFileSync(bashInstaller, script);
  const fakeNpx = join(bin, "npx");
  writeFileSync(fakeNpx, '#!/bin/sh\nprintf "%s\\n" "$*" >> "$NPX_LOG"\n');
  chmodSync(fakeNpx, 0o755);
  writeFileSync(log, "");
  const run = (args) => spawnSync("bash", [script, ...args], { cwd, input: "", encoding: "utf8", env: { ...process.env, HOME: home, PATH: bin + delimiter + process.env.PATH, NPX_LOG: log } });
  const unattended = run(["--no-telemetry"]);
  assert.equal(unattended.status, 0, unattended.stderr);
  assert.equal(readFileSync(log, "utf8"), "");
  const skipped = run(["--skip-hyperframes", "--yes", "--no-telemetry"]);
  assert.equal(skipped.status, 0, skipped.stderr);
  assert.equal(readFileSync(log, "utf8"), "");
  const approved = run(["--yes", "--no-telemetry"]);
  assert.equal(approved.status, 0, approved.stderr);
  assert.deepEqual(readFileSync(log, "utf8").trim().split("\n"), [
    "--yes hyperframes@0.8.114 telemetry disable",
    "--yes hyperframes@0.8.114 skills update",
  ]);
});
