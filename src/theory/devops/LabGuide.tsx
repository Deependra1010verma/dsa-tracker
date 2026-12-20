const guides: Record<string, [string, string, string]> = {
  git: [
    "Disposable repository",
    "node --import tsx scripts/verify-devops.ts",
    "Compare the conflict with the clean merge that breaks syntax. Which check catches each?",
  ],
  build: [
    "Local Java 21 and PostgreSQL",
    "sh scripts/delivery/verify.sh",
    "Find both archive runs and the final checksum. Explain what a passing source test leaves uncertain.",
  ],
  config: [
    "Local negative startup",
    "sh scripts/delivery/verify.sh",
    "Read the missing-variable branch in DeliveryTest.java. Compare it with the environment supplied on the second launch.",
  ],
  ci: [
    "Offline contract review",
    "ruby scripts/delivery/check.rb",
    "Remove the review dependency in a scratch copy of workflow.example.yml. Which gate should fail?",
  ],
  containers: [
    "Compose model only",
    "LAB_PASSWORD=demo LAB_DB_PASSWORD=demo docker compose --env-file /dev/null -f scripts/delivery/compose.yaml config --quiet",
    "Which configuration errors survive a syntax check? Compare the negative database host fixture.",
  ],
  "image-security": [
    "Static image review",
    "ruby scripts/delivery/check.rb",
    "In a temporary copy, change the final stage user and the copied artifact. Restore the checks independently.",
  ],
  orchestration: [
    "Manifest review",
    "ruby scripts/delivery/check.rb",
    "Compare each selector, port and referenced object in kubernetes.yaml. Use the simulation to test one impossible CPU request.",
  ],
  probes: [
    "Local probes and bounded JVM heap",
    "python3 scripts/delivery/investigate.py",
    "Compare the exit codes. Then inspect the actual HTTP probe checks in DeliveryTest.java. Explain why a Java allocation failure cannot prove a kernel kill.",
  ],
  incident: [
    "Controlled process failure",
    "python3 scripts/delivery/investigate.py",
    "Contrast memory failure evidence with this disk incident. Identify which numbers would distinguish the two.",
  ],
  observability: [
    "Synthetic trace and real local queue",
    "python3 scripts/delivery/investigate.py",
    "Match records by trace. Compare waitMs and workMs with and without admission pressure.",
  ],
  backup: [
    "Disposable file restore",
    "node --import tsx scripts/verify-devops.ts",
    "Name one consistency check that restoring a single file cannot establish.",
  ],
  "devops-interview": [
    "Receipt milestones",
    "sh scripts/delivery/verify.sh",
    "Record evidence from the source, packaged archive and probe gates. Mark the cluster and release steps as design proposals.",
  ],
};
export default function LabGuide({ topic }: { topic: string }) {
  const row = guides[topic.slice(7)];
  return (
    <details>
      <summary>Investigation guide</summary>
      {row ? (
        <>
          <p>{row[0]} · from the repository root</p>
          <pre>{row[1]}</pre>
          <p>{row[2]}</p>
        </>
      ) : (
        <p>
          Reconstruct the sequence from the evidence. Predict a failure and compare a second
          configuration before proposing a change.
        </p>
      )}
      <p>
        Record one observation, the smallest repair and a rejection test. Separate execution from review
        or simulation. See scripts/delivery/README.md for the recovery drill. Use synthetic values only.
      </p>
      {topic === "devops:devops-interview" && (
        <a href="#career/projects/receipts">Receipt service roadmap</a>
      )}
    </details>
  );
}
