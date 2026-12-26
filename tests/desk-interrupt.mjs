import assert from "node:assert/strict";
import { channel } from "node:diagnostics_channel";
import { execFileSync } from "node:child_process";

// Only this process's newly created disposable containers can emit these names.
export function installCrashProbe() {
  const events = channel("careeros.test.exercise");
  const docker = (...args) =>
    execFileSync("docker", args, {
      encoding: "utf8",
      timeout: 5000,
      stdio: ["ignore", "pipe", "ignore"],
    });
  let stage = "",
    killed = "",
    pending,
    issue;
  function receive({ name, phase }) {
    if (
      !stage ||
      pending ||
      !/^career-(java|browser|pg)-[a-f0-9-]{36}$/.test(name)
    )
      return;
    if (
      phase !== stage &&
      !(phase === "spring" && ["compile", "startup"].includes(stage))
    )
      return;
    try {
      if (phase === "spring") {
        const probe = stage === "compile" ? /\bjavac\b/ : /\bjava\b.*\bJudge\b/;
        let found = false;
        pending = (async () => {
          for (let n = 0; n < 90; n++) {
            let top = "";
            try {
              top = docker("top", name);
            } catch {}
            if (
              top
                .split("\n")
                .some(
                  (x) =>
                    /^java(c)?$/.test(x.trim().split(/\s+/)[7]) &&
                    probe.test(x),
                )
            ) {
              docker("kill", name);
              killed = name;
              found = true;
              break;
            }
            await new Promise((r) => setTimeout(r, 40));
          }
          if (!found) issue = new Error("Phase not observed: " + stage);
        })().catch((e) => {
          issue = e;
        });
      } else {
        docker("kill", name);
        killed = name;
        pending = Promise.resolve();
      }
    } catch (e) {
      issue = e;
    }
  }
  events.subscribe(receive);
  return {
    arm(value) {
      stage = value;
      killed = "";
      pending = null;
      issue = null;
    },
    async verify() {
      await pending;
      if (issue) throw issue;
      assert.ok(killed, stage);
      stage = "";
      for (let i = 0; i < 30; i++) {
        if (!docker("ps", "-aq", "--filter", "name=^/" + killed + "$").trim())
          return;
        await new Promise((r) => setTimeout(r, 100));
      }
      assert.fail("Worker remained after interruption");
    },
    close() {
      events.unsubscribe(receive);
    },
  };
}
