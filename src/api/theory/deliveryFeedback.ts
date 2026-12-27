export const deliveryFeedback: Record<
  string,
  Record<"setup" | "task" | "answer" | "fault" | "repair", string>
> = {
  "ops-git@1": {
    setup:
      "Both branches change max-units from 10 to 8 and 12. The approved pilot allows 9. git status --short prints UU order-policy.txt.",
    task: "Reproduce the disposable merge. Inspect both stages, submit the exact resolution and show how to prove both histories survived.",
    answer:
      "Use git show :2:order-policy.txt and :3:order-policy.txt. Replace the conflict with max-units=9, stage it, commit and verify two parents with git rev-list --parents -n 1 HEAD. Rerun OrderCheck at 9 and 10.",
    fault:
      "A clean merge now fails node --check with duplicate shared declarations. How can both branches have passed?",
    repair:
      "Git merges text. Independent edits can collide semantically. Inspect the merged file, rename one binding with its callers and retest the combined tree.",
  },
  "ops-build@1": {
    setup:
      "The build reports tests passed but java -jar target/lab.jar reports no main manifest attribute.",
    task: "Stage the delivery fixture. Compare the thin archive and executable Boot artifact. Identify the verification command and class location.",
    answer:
      "Run mvn -Pbundle package and inspect jar tf target/receipt-delivery-1.jar for BOOT-INF/classes/careeros/ReceiptApi.class. Run mvn -Ddelivery.jar=target/receipt-delivery-1.jar test. Promote exactly those bytes.",
    fault:
      "A developer has a local driver but a clean build cannot connect because the driver is test scoped.",
    repair:
      "Declare the PostgreSQL driver for runtime, inspect mvn dependency:tree for exclusions and run the packaged read against a fresh database.",
  },
  "ops-ci@1": {
    setup:
      "The review job has no needs entry. Tests fail while artifact review starts. The checkout has write access.",
    task: "Inspect workflow.example.yml. Write a minimal dependency and permission fix. Demonstrate a negative gate.",
    answer:
      "Set jobs.review.needs to test, grant contents read, keep checks mandatory and remove unconditional success overrides. Run check.rb against the missing dependency variant.",
    fault:
      "The job downloads the correct archive name but rebuilds it before promotion. A dependency changed between jobs.",
    repair:
      "Compare the tested digest with the promoted bytes. Download the exact archive and checksum from the same run. Never rebuild between environments. A checksum alone cannot prove provenance.",
  },
  "ops-deployment@1": {
    setup:
      "New writers require customer_ref. Old readers still select ref. A migration drops ref before old nodes drain.",
    task: "Write an expand and contract plan with one rollback gate. Identify the test that could disprove compatibility.",
    answer:
      "Add the new nullable column, deploy compatible readers and dual writes, backfill in bounded chunks, verify equality and switch reads. Test both application versions. Remove the old field only after the rollback window.",
    fault:
      "A restore rehearsal loads old data but cannot run the new binary. Operations requests immediate rollback.",
    repair:
      "Freeze incompatible writes. Restore the matching version into isolation, replay compatible changes and compare tenant totals. Prefer a forward repair if rollback would discard accepted receipts.",
  },
  "ops-containers@1": {
    setup:
      "An API container tries localhost:5432 and reports connection refused. Replacing the database also removes test rows.",
    task: "Read compose.yaml. Correct the database URL and choose a persistent mount. Explain how to test replacement separately from restart.",
    answer:
      "Use jdbc:postgresql://db:5432/receipts on the shared Compose network and attach ledger to the PostgreSQL 17 data directory. Check docker compose config. A real replacement test must read a previously committed marker.",
    fault:
      "The API now resolves db but starts before PostgreSQL accepts requests. A fixed sleep works intermittently.",
    repair:
      "Wait for service_healthy with pg_isready, then bound application retries and validate the schema separately. Readiness must recover after later outages.",
  },
  "ops-image-security@1": {
    setup:
      "COPY . . precedes dependency setup. A docs edit invalidates the build. The final stage runs as root and contains source.",
    task: "Write a minimal multi-stage recipe for the already tested receipt artifact. Identify exactly what enters the context and verify its user.",
    answer:
      "Stage only target/receipt-delivery-1.jar via .dockerignore. Check classes in a JDK stage, copy the JAR into the runtime stage and set USER 10001:10001. Compare against Dockerfile and run the negative user check.",
    fault: "A secret was copied and then removed in a later layer. Is the released image safe?",
    repair:
      "Treat it as exposed. Revoke the credential and rebuild from a clean context with scoped build secrets. Check image history and access records before republishing.",
  },
  "ops-networking@1": {
    setup:
      "The public load balancer answers but targets fail TCP health checks. The app listens on 127.0.0.1:8080 in a separate network namespace.",
    task: "Draw DNS, edge, routing, target and database hops. Identify a minimal bind and firewall change and a denial check from a simulated client outside the allowed group.",
    answer:
      "Bind the container app to its interface. Permit only the load balancer on the app port and only the app group on the DB port. Test target health, a permitted request and direct DB denial.",
    fault:
      "A private subnet can reach the database but cannot call an external tax API. Should the database be made public?",
    repair:
      "No. Trace egress routes, DNS and policy. Use controlled NAT or an appropriate private provider endpoint. Verify destination reachability and retain inbound restrictions.",
  },
  "ops-config@1": {
    setup:
      "The application exits with Missing SPRING_DATASOURCE_URL. The interactive shell has the value. Service user cannot traverse /opt/lab/config.",
    task: "Use the failed launch in DeliveryTest. Explain how to inspect permissions, process status and effective configuration without printing secrets.",
    answer:
      "Check service status and exit code, ls -ld each parent and test readability as the workload user. Grant only directory traversal and file read as required. Supply runtime references, restart and check readiness.",
    fault:
      "A ConfigMap was updated but env-based Pods still use the previous URL. Propose a safe refresh.",
    repair:
      "Create replacement Pods with the new revision, wait for readiness then drain old replicas. Compare a nonsecret configuration version and monitor failed connections.",
  },
  "ops-iam@1": {
    setup:
      "A reporting worker must read objects under merchant-a/reports. Its role currently grants every storage action on the bucket.",
    task: "Describe the minimum action, resource scope, workload identity and two rejection tests.",
    answer:
      "Grant only object reads for the agreed prefix to the workload role. In AWS use s3:GetObject on the prefix object ARN. Add listing only if required and constrain its prefix. Deny sibling access and writes in tests.",
    fault:
      "A customer requests a shared long-lived key for an integration. How do you deliver without it?",
    repair:
      "Agree a short-lived delegated identity, scoped trust and a revocation procedure. Review audit events and verify access stops on expiry.",
  },
  "ops-storage@1": {
    setup:
      "Invoices need immutable archival while active balances need transactional queries. A single VM disk is the only current copy.",
    task: "Separate the access patterns. Define a retention check, restore test and one cost to monitor.",
    answer:
      "Use object storage for immutable exports, a managed relational database for indexed transactions and independent backups. Reconcile checksums and row totals in an isolated restore. Track retrieval and request costs.",
    fault:
      "An operator deletes rows and the read replica reflects the delete. Can it restore yesterday’s state?",
    repair:
      "Use a retained point-in-time recovery chain. Restore to a separate target, validate before selective reconciliation and protect later writes.",
  },
  "ops-compute@1": {
    setup:
      "At 720 requests/s each instance safely handles 200/s. The customer needs one spare instance through a failure.",
    task: "Calculate the minimum fleet and compare managed compute with self-managed virtual machines.",
    answer:
      "Ceiling of 720 divided by 200 gives four serving instances. Allocate five to tolerate one loss. Verify load redistribution and check the shared DB budget.",
    fault:
      "Six instances open 20 connections each against a DB budget of 80. Latency climbs after autoscaling.",
    repair:
      "Cap pools at most 13 per instance before accounting for other clients. Reserve headroom, monitor acquisition wait and bound admission.",
  },
  "ops-orchestration@1": {
    setup:
      "A Pod requests 700m CPU. Each of two nodes has 500m free by requests. Service selector app=old misses labels app=receipt.",
    task: "Review kubernetes.yaml. Explain both scheduling and endpoint failures and propose separate verification steps.",
    answer:
      "One Pod must fit one node. Add capacity or right-size measured requests. Match the Service selector and named target port to ready Pods. Inspect scheduler events and EndpointSlices.",
    fault: "A CPU autoscaler has no reading for containers with no CPU requests. What must be checked?",
    repair:
      "Provide realistic requests, confirm resource metrics are available and examine HPA conditions. Verify scale-out does not create unschedulable Pods.",
  },
  "ops-probes@1": {
    setup:
      "Startup takes 70 seconds. A probe begins immediately, repeats every 10 seconds and restarts after three consecutive liveness failures. Readiness also depends on the database.",
    task: "Write distinct probe paths and startup timing. Compare the contract with the packaged endpoint checks.",
    answer:
      "Use a startup probe on the startup or liveness endpoint with failureThreshold 9 and periodSeconds 10. Allow margin and check actual timing. Until startup succeeds, liveness and readiness do not run. Gate traffic with readiness afterward. Keep transient DB outages out of liveness. Check restart count and healthy endpoint membership separately.",
    fault:
      "The last termination says OOMKilled. Heap peaks at 420 MiB with 160 MiB native usage under a 512 MiB limit. Will a longer startup probe solve it?",
    repair:
      "No. The illustrative total is 580 MiB. Verify memory events and previous logs, inspect allocations and concurrency, then reduce usage or budget sufficient headroom. Reproduce under load.",
  },
  "ops-release@1": {
    setup:
      "A 5% candidate fails 30% of requests while stable fails 1%. The overall alarm threshold is 5%.",
    task: "Compute aggregate error, compare cohort gates and document a safe stop condition.",
    answer:
      "Overall failure is 2.45%. Pause promotion on the candidate signal, shift traffic back only if compatible, preserve evidence and compare errors against the stable cohort.",
    fault: "The new binary already wrote incompatible rows. Support requests instant traffic reversal.",
    repair:
      "Stop risky writes. Test the previous binary against a copy. If it cannot read new rows, keep a compatible reader and repair forward. Publish a customer update with the next check time.",
  },
  "ops-iac@1": {
    setup:
      "A Terraform plan proposes replacing a managed database after a name change. The state file contains sensitive attributes.",
    task: "Explain a safe review without applying anything. Include ownership, state controls and restore evidence.",
    answer:
      "Stop at the proposed replacement. Verify resource identity, provider version and migration options. Protect remote state with restricted access and supported locking. Require independent recovery evidence.",
    fault:
      "A colleague edits the live resource after review. Can a new implicit plan be treated as approved?",
    repair:
      "No. Reconcile drift with the declared intent. Review changes again, protect the saved plan and serialize writers. Never print sensitive plan contents to shared logs.",
  },
  "ops-observability@1": {
    setup:
      "A 950 ms request spends 810 ms waiting for a connection and 30 ms executing SQL. CPU is 35%.",
    task: "Run the synthetic log fixture. Identify the dominant interval, a competing explanation and one regression signal.",
    answer:
      "Correlate the trace ID with pool acquisition, active connections and transaction duration. Check for leaks or blocked holders before resizing. Compare tail wait and error rate under equal load.",
    fault:
      "Grafana shows a drop in errors but the ingestion exporter has stopped. What do you tell the customer?",
    repair:
      "State that coverage is incomplete. Compare independent probes and request volume, restore exporter health and validate the missing interval before declaring recovery.",
  },
  "ops-incident@1": {
    setup:
      "A deploy is followed by HTTP 503. CPU is low, disk is full and service logs report No space left on device.",
    task: "Build a read-only Linux triage sequence. Write a customer update and assign a preventive action with a verification owner.",
    answer:
      "Inspect systemctl status, journalctl -u receipt, df -h and df -i. Check open deleted files before assuming a restart frees space. Preserve evidence, stop log growth and restore safe capacity. Verify writes before announcing recovery.",
    fault: "The disk has free blocks but new files still fail. Requests now queue behind logging.",
    repair:
      "Check inode exhaustion and quotas. Compare write failures with request traces. Document impact, timeline, mitigation, contributing factors and a tested retention rule with an owner.",
  },
  "ops-backup@1": {
    setup:
      "A backup is from 10:00, failure starts at 10:37 and validation ends at 11:02. Targets are RPO 15 minutes and RTO 30 minutes.",
    task: "Calculate both gaps. Run the file-restore fixture and explain what it cannot prove.",
    answer:
      "The copy may lose 37 minutes, missing RPO. Verified recovery took 25 minutes and fits RTO. A file comparison does not establish database consistency. Test transaction replay and tenant reconciliation.",
    fault:
      "The standby and primary fail in the same zone. Identify the next dependency to test before declaring regional recovery.",
    repair:
      "Restore a protected independent copy in isolation. Verify encryption access, network routing, application compatibility and data totals. Fence the old writer before cutover.",
  },
  "ops-cost@1": {
    setup:
      "Three nodes run 720 hours each at 4 credits per hour. Outbound traffic is 600 GB at 2 credits per GB.",
    task: "Estimate monthly credits. State excluded costs and one safer optimization than deleting a spare blindly.",
    answer:
      "Compute is 8640 credits and transfer 1200, total 9840. Include database, logs, NAT, storage, snapshots and cross-zone charges in a real budget. Compare utilization and failure capacity.",
    fault:
      "A team proposes one zone to cut cost. The customer requires uninterrupted service through a zone loss.",
    repair:
      "Reject that shortcut. Measure zonal capacity after loss, test failover and compare caching or retention tuning against the availability objective.",
  },
  "ops-devops-interview@1": {
    setup:
      "A merchant needs safe releases after duplicate retries. Preserve owner isolation and one dispatch intent per receipt. The customer cannot tolerate a dropped acknowledged receipt.",
    task: "Defend source review, build, tests, artifact, configuration, container, rollout, monitoring and recovery. Specify evidence at each gate in the existing receipt roadmap.",
    answer:
      "Test concurrent equal keys and mixed schema compatibility before promotion. Promote one checksum, inject runtime references, require readiness and gate canaries by cohort. Trace one receipt through commit and dispatch. Reconcile pending events on recovery.",
    fault:
      "The customer adds an air-gapped site with no public registry and demands an urgent update during a database migration. Explain the new gate and a plain-English fallback.",
    repair:
      "Transfer a reviewed immutable bundle through the approved offline path. Verify integrity and schema compatibility locally, rehearse restore and hold the upgrade if old readers fail. Tell the customer which writes are safe and when the next update will arrive.",
  },
};
