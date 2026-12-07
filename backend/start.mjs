// Production is explicit so cookies are secure behind Jumbo's HTTPS proxy.
process.env.NODE_ENV = "production";
const { start } = await import("./server/index.mjs");
const application = await start();
let stopping = false;
async function stop() {
  if (stopping) return;
  stopping = true;
  const deadline = setTimeout(() => process.exit(1), 25000);
  deadline.unref();
  try {
    await application.close();
    clearTimeout(deadline);
  } catch (error) {
    console.error("Production shutdown failed:", error);
    process.exitCode = 1;
  }
}
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
