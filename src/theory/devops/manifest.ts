export const devopsTrack = [
    "devops",
    "DevOps and Cloud",
    20,
    `
git|Git history and integration|Explain branch divergence and integrate changes safely|trace|foundation|
build|Reproducible build artifacts|Make a build traceable to source and pinned dependencies|code|foundation|git
ci|Continuous integration checks|Place fast validation before integration checks|flow|practical|build
deployment|Environments and promotion|Promote one tested artifact between environments|trace|practical|ci
containers|Container images and runtime|Separate image contents from running process state|infographic|foundation|os:containers
image-security|Image provenance and patching|Trace a dependency update to a verified image build|story|practical|build,containers
networking|Cloud network boundaries|Explain which services need ingress and egress|flow|practical|net:ip
config|Config and secrets|Separate configuration inputs from distributable artifacts|comparison|practical|deployment
iam|Cloud identity and access|Grant a workload only the permissions needed for its resources|story|practical|networking
storage|Cloud storage choices|Choose block object or file storage for a workload|comparison|practical|networking
compute|VM container and serverless choices|Choose an execution model from workload boundaries|comparison|practical|containers
orchestration|Orchestration and service discovery|Trace a request through a stable service to a changing workload|trace|practical|compute,networking,config
probes|Startup readiness and liveness|Choose probe semantics for startup and serving|simulation|advanced|orchestration
release|Rolling canary and blue-green releases|Choose exposure and rollback controls for a risky change|simulation|advanced|deployment,probes
iac|Infrastructure as code|Plan and review drift and change authority|story|practical|config
observability|Operations metrics and alerting|Choose a signal that reflects an actionable failure|story|practical|orchestration,hld:reliability
incident|Incident response and rollback|Use evidence to decide whether to mitigate or roll back|story|advanced|observability,release
backup|Cloud backup and restore drills|Demonstrate recovery from a retained copy in an isolated environment|code|practical|storage,hld:disaster-recovery
cost|Cost and capacity decisions|Find the main cost drivers in a small deployment|comparison|practical|compute,storage
devops-interview|Delivery and operations interview|Defend a deployment with safe rollback and access boundaries|interview|advanced|incident,iam
`,
  ] as const;
