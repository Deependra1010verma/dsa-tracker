import { execFileSync as run } from "node:child_process";
import {
  mkdtempSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  existsSync,
  rmSync,
} from "node:fs";
import { join, basename } from "node:path";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
const boot = process.argv.includes("--spring");
const dir = mkdtempSync(join(tmpdir(), "career-orm-"));
try {
  const lock = JSON.parse(
    readFileSync(
      new URL(boot ? "spring-dependencies.json" : "hibernate-dependencies.json", import.meta.url),
    ),
  );
  const pin = process.env.CAREER_IMAGE;
  const base = run("docker", ["image", "inspect", "--format", "{{.Id}}", "careeros-sandbox:21"], {
    encoding: "utf8",
  }).trim();
  if (!pin || base !== pin)
    throw Error("Build the trusted Java 21 sandbox and export its verified CAREER_IMAGE first.");
  for (const [path, digest] of Object.entries(lock)) {
    const local = process.argv[2] && process.argv[2] !== "--spring" && join(process.argv[2], path),
      out = join(dir, basename(path));
    if (local && existsSync(local)) copyFileSync(local, out);
    else
      run("curl", [
        "-fsS",
        "--max-time",
        "60",
        "https://repo.maven.apache.org/maven2/" + path,
        "-o",
        out,
      ]);
    if (createHash("sha256").update(readFileSync(out)).digest("hex") !== digest)
      throw Error("Unexpected dependency " + path);
  }
  writeFileSync(
    join(dir, "Dockerfile"),
    "FROM careeros-sandbox:21\nCOPY *.jar /opt/" + (boot ? "boot" : "orm") + "/\n",
  );
  run("docker", [
    "build",
    "--pull=false",
    "--network=none",
    "-q",
    "-t",
    boot ? "careeros-boot:3.5.8" : "careeros-hibernate:6.6.15",
    dir,
  ]);
  console.log(
    run(
      "docker",
      [
        "image",
        "inspect",
        "--format",
        "{{.Id}}",
        boot ? "careeros-boot:3.5.8" : "careeros-hibernate:6.6.15",
      ],
      {
        encoding: "utf8",
      },
    ).trim(),
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
