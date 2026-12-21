import type { Job } from "../execution/contract.js";
import { execute } from "./engine.js";
const controller = new AbortController();
process.on("disconnect", () => controller.abort());
process.on("message", async (message: Job | false) => {
  if (!message) {
    controller.abort();
    return;
  }
  const result =
    message.runtime === "spring"
      ? await (await import("../boot/engine.js")).execute(message, controller.signal)
      : await execute(message, controller.signal);
  if (process.connected) process.send?.(result, () => process.exit());
  else process.exit();
});
