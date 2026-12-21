import { execFileSync as run } from "node:child_process";
import {
  mkdtempSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
  mkdirSync,
} from "node:fs";
import { join, basename } from "node:path";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
const dir = mkdtempSync(join(tmpdir(), "career-ops-"));
try {
  const lock = JSON.parse(readFileSync(new URL("operations-dependencies.json", import.meta.url)));
  const parent = "careeros-boot:3.5.8";
  if (
    run("docker", ["image", "inspect", "--format", "{{.Id}}", parent], {
      encoding: "utf8",
    }).trim() !== process.env.CAREER_BOOT_IMAGE
  )
    throw Error("Export the verified base Boot ID before building the operations extension.");
  for (const [path, hash] of Object.entries(lock)) {
    const jar = basename(path);
    const group = jar.startsWith("spring-security-")
      ? "security"
      : /^(micrometer-|spring-boot-actuator|HdrHistogram|LatencyUtils)/.test(jar)
        ? "metrics"
        : jar === "kafka-clients-3.9.1.jar"
          ? "stream"
          : "broker";
    mkdirSync(join(dir, group), { recursive: true });
    const file = join(dir, group, jar);
    if (process.argv[2] && existsSync(join(process.argv[2], path)))
      copyFileSync(join(process.argv[2], path), file);
    else
      run("curl", [
        "-fsS",
        "--max-time",
        "60",
        "https://repo.maven.apache.org/maven2/" + path,
        "-o",
        file,
      ]);
    if (createHash("sha256").update(readFileSync(file)).digest("hex") !== hash) throw Error(path);
  }
  copyFileSync(new URL("Broker.java", import.meta.url), join(dir, "Broker.java"));
  writeFileSync(
    join(dir, "Dockerfile"),
    `FROM careeros-boot:3.5.8
USER root
COPY . /opt/advanced/
WORKDIR /opt/advanced
RUN javac -proc:none -cp '/opt/test/*:/opt/boot/*:broker/*:stream/*' Broker.java && \\
    case "$(uname -m)" in aarch64) r=redis-server-6.2.7-linux-arm64;; x86_64) r=redis-server-6.2.6-v5-linux-amd64;; *) exit 1;; esac && \\
    jar xf broker/embedded-redis-1.4.3.jar "$r" && mv "$r" redis && chmod 755 redis && ./redis --version
WORKDIR /work
USER 65532:65532
`,
  );
  run(
    "docker",
    ["build", "--pull=false", "--network=none", "-q", "-t", "careeros-operations:3.5.8", dir],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  console.log(
    run("docker", ["image", "inspect", "--format", "{{.Id}}", "careeros-operations:3.5.8"], {
      encoding: "utf8",
    }).trim(),
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
