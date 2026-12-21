import { execFileSync } from "node:child_process";
import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir, homedir } from "node:os";
const docker = (...args) => execFileSync("docker", args, { encoding: "utf8" }).trim();
const dir = mkdtempSync(join(tmpdir(), "careeros-jdk-"));
try {
  const root = process.argv[2] ?? join(homedir(), ".m2/repository");
  const base = docker(
    "image",
    "inspect",
    "--format",
    "{{index .RepoDigests 0}}",
    "eclipse-temurin:21-jdk-jammy",
  );
  if (!/@sha256:[a-f0-9]{64}$/.test(base)) throw Error("Pull the official Temurin image first");
  for (const [group, version, names] of [
    [
      "junit/jupiter",
      "5.12.2",
      ["junit-jupiter-api", "junit-jupiter-engine", "junit-jupiter-params"],
    ],
    [
      "junit/platform",
      "1.12.2",
      ["junit-platform-engine", "junit-platform-commons", "junit-platform-launcher"],
    ],
    ["apiguardian", "1.1.2", ["apiguardian-api"]],
    ["opentest4j", "1.3.0", ["opentest4j"]],
  ])
    for (const name of names) {
      const file = name + "-" + version + ".jar";
      copyFileSync(join(root, "org", group, name, version, file), join(dir, file));
    }
  writeFileSync(
    join(dir, "Dockerfile"),
    "FROM " + base + '\nCOPY *.jar /opt/test/\nUSER 65532:65532\nENTRYPOINT ["/bin/bash"]\n',
  );
  docker("build", "--network=none", "-q", "-t", "careeros-sandbox:21", dir);
  console.log(docker("image", "inspect", "--format", "{{.Id}}", "careeros-sandbox:21"));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
