import { createServer } from "node:http";
import mongoose from "mongoose";
import handler from "../../api/index.ts";

// Simulate the function host. The app's exported handler owns no listener.
const server = createServer(handler);
server.listen(0, "127.0.0.1", () => process.send(server.address().port));
process.on("disconnect", async () => {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  await mongoose.disconnect();
});
