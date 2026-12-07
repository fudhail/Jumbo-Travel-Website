// Render and explicit production deployments serve the build and API together.
if (process.env.NODE_ENV === "production" || process.env.RENDER === "true") {
  await import("./start.mjs");
} else {
  await import("./dev.mjs");
}
