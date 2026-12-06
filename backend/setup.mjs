import { emitKeypressEvents } from "node:readline";
import { setAdminPassword } from "./server/auth.mjs";

function secret(prompt) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) return reject(new Error("Run setup in an interactive terminal."));
    process.stdout.write(prompt);
    emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    let value = "";
    const cleanup = () => {
      process.stdin.removeListener("keypress", onKey);
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdout.write("\n");
    };
    function onKey(text, key = {}) {
      if (key.ctrl && key.name === "c") { cleanup(); reject(new Error("Setup cancelled.")); }
      else if (key.name === "return" || key.name === "enter") { cleanup(); resolve(value); }
      else if (key.name === "backspace") value = value.slice(0, -1);
      else if (text && !key.ctrl && !key.meta && !text.includes("\u001b")) value += text;
    }
    process.stdin.on("keypress", onKey);
  });
}

try {
  if (process.env.ADMIN_PASSWORD_HASH) {
    throw new Error("ADMIN_PASSWORD_HASH overrides the database password. Update that service setting, or remove it and restart the service before using password setup.");
  }
  console.log("Set the Jumbo Travel staff password. Input is hidden. Minimum 12 characters.");
  const password = await secret("Password: ");
  if (password.length < 12) throw new Error("Use at least 12 characters.");
  const confirmation = await secret("Confirm password: ");
  if (password !== confirmation) throw new Error("Passwords do not match. Nothing changed.");
  await setAdminPassword(password);
  console.log("Staff password saved securely. Existing staff sessions have been signed out.");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Setup failed.");
  process.exitCode = 1;
}
