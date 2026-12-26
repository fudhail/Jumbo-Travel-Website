import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}

for (const args of [
  ["--watch", "--experimental-strip-types", "--env-file-if-exists=backend/.env", "backend/server/index.mjs"],
  ["node_modules/vite/bin/vite.js"],
]) {
  const child = spawn(process.execPath, args, { cwd: root, stdio: "inherit" });
  children.push(child);
  child.on("error", (error) => { console.error(error.message); stop(1); });
  child.on("exit", (code, signal) => { if (!stopping) stop(signal ? 1 : code ?? 1); });
}

process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());

