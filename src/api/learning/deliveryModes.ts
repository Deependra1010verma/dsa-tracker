export const deliveryModes: Record<string, string[]> = {
  "devops:ci": [
    "Approved build",
    "Compiler failure",
    "Unit failure",
    "Integration failure",
    "Await review",
    "Deployment error",
  ],
  "devops:image-security": [
    "No edits",
    "New base",
    "Dependency change",
    "Source edit",
    "Runtime config",
  ],
  "devops:containers": [
    "db with volume",
    "localhost with volume",
    "db without mount",
    "localhost without mount",
  ],
  "devops:orchestration": ["250m CPU request", "700m CPU request", "500m CPU request"],
  "devops:probes": ["Readiness only", "Liveness threshold", "Pod deleted", "Slow startup"],
  "devops:compute": ["30% CPU", "60% CPU", "90% CPU", "150% CPU"],
  "devops:release": [
    "Healthy canary",
    "Candidate gate",
    "Aggregate gate",
    "Incompatible schema",
    "Unready candidate",
  ],
  "devops:networking": [
    "Healthy route",
    "Missing route",
    "Blocked target",
    "Failed readiness",
    "Database rule missing",
  ],
  "devops:cost": ["Standard", "One spare", "Double egress"],
};
export const deliveryInputs: Record<string, [string, number]> = {
  "devops:orchestration": ["Requested Pods", 3],
  "devops:probes": ["Initial replicas", 2],
  "devops:compute": ["Current replicas", 4],
  "devops:cost": ["Demand · hundreds of requests/s", 7],
};
