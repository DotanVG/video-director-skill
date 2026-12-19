import { accessSync, constants, readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";

const VERSION = "0.8.114";
const commands = new Set(["init", "lint", "check", "snapshot", "render", "beats", "capture", "media-treatment", "catalog"]);
const browserCommands = new Set(["check", "snapshot", "render", "capture", "--verify-local-browser"]);
const [command, ...args] = process.argv.slice(2);

function findCli() {
  const packageDir = realpathSync(resolve("node_modules/hyperframes"));
  const pkg = JSON.parse(readFileSync(resolve(packageDir, "package.json"), "utf8"));
  if (pkg.name !== "hyperframes" || pkg.version !== VERSION) throw new Error("version mismatch");
  const bin = typeof pkg.bin === "string" ? pkg.bin : pkg.bin?.hyperframes;
  if (!bin) throw new Error("missing CLI");
  const entry = realpathSync(resolve(packageDir, bin));
  const child = relative(packageDir, entry);
  if (!child || child === ".." || child.startsWith(".." + sep) || isAbsolute(child) || !statSync(entry).isFile()) {
    throw new Error("invalid CLI entry");
  }
  return entry;
}

function findBrowser() {
  const browser = process.env.HYPERFRAMES_BROWSER_PATH;
  if (!browser || !isAbsolute(browser)) throw new Error("missing absolute browser path");
  const path = realpathSync(browser);
  if (!statSync(path).isFile()) throw new Error("invalid browser");
  accessSync(path, process.platform === "win32" ? constants.F_OK : constants.X_OK);
  return path;
}

function main() {
  if (!commands.has(command) && command !== "--verify-local-browser") {
    console.error("Choose a supported production command; setup is separate and needs approval.");
    return 2;
  }
  // Keep this renderer on the local runtime rather than auto-pulling a Docker image.
  if (command === "render" && args.some((arg) => /^--docker(=|$)/.test(arg))) {
    console.error("Docker rendering is not available through this local launcher.");
    return 2;
  }
  let entry;
  try {
    entry = findCli();
  } catch {
    console.error("Project-local HyperFrames " + VERSION + " is required. No install was attempted; ask before setup.");
    return 1;
  }
  const env = { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1", HYPERFRAMES_NO_TELEMETRY: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1", DO_NOT_TRACK: "1" };
  if (browserCommands.has(command)) {
    try {
      env.HYPERFRAMES_BROWSER_PATH = findBrowser();
    } catch {
      console.error("Set HYPERFRAMES_BROWSER_PATH to an existing Chrome/Chromium executable. No browser install was attempted.");
      return 1;
    }
  }
  if (command === "--verify-local-browser") return 0;
  const child = spawnSync(process.execPath, [entry, command, ...args], { env, stdio: "inherit" });
  if (child.error) console.error(child.error.message);
  return child.status ?? 1;
}

process.exitCode = main();
