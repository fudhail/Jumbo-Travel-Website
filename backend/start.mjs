// Production is explicit so cookies are secure behind Jumbo's HTTPS proxy.
process.env.NODE_ENV = "production";
const { start } = await import("./server/index.mjs");
await start();
