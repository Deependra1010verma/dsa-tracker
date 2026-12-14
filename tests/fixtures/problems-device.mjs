import assert from "node:assert/strict";
import { once } from "node:events";
import mongoose from "mongoose";
assert.equal(process.env.DOTENV_CONFIG_PATH, "/dev/null");
assert.match(
  process.env.MONGODB_URI ?? "",
  /^(?:mongodb:\/\/127\.0\.0\.1:\d+\/batch16_[a-f0-9]+(?:source|restore)|)$/,
);
const { default: app } = await import("../../dist/api/index.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
process.send(server.address().port);
process.on("disconnect", async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});
