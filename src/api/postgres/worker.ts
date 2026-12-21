import type { Job } from "./contract.js";
import { execute } from "./engine.js";
const controller = new AbortController();
process.on("disconnect", () => controller.abort());
process.on("message", async (message: Job | false) => {
  if (!message) {
    controller.abort();
    return;
  }
  const result = await execute(message, process.env.CAREER_PG_IMAGE!, controller.signal);
  if (process.connected) process.send?.(result, () => process.exit());
  else process.exit();
});
