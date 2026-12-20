# Receipt delivery lab

Use **Learn → DevOps and Cloud → Delivery labs** for the independent questions. Keep observations with the original receipt milestones. Use only synthetic values. No deployment or registry access is needed.

## Run the bounded checks

From the repository root use Java 21 with JAVA_HOME set, Maven 3.9, Git, Node with the project dependencies, Ruby, Python 3 and Docker Compose. Set LAB_M2 to a populated Maven repository and MAVEN_ARGS to -o for offline runs. An uncached build needs Maven Central. The script uses empty Maven settings.

```sh
sh scripts/delivery/verify.sh
```

This creates temporary files, exercises the original Git and JAR fixture, checks memory and queuing, validates configuration and runs a thin archive and the packaged Boot JAR. Each Spring test creates an isolated PostgreSQL instance and closes it and the loopback HTTP process. The startup negative case omits the URL. The successful case checks both probes, an unauthorized request, a known receipt and an unknown key. It seeds the row with SQL. The test covers reads. The original ReceiptApiTest owns write, conflict and transaction checks. No Kafka worker runs here.

## Repair in isolation

Use a fresh checkout or copy the indicated files into a temporary directory. Change one input at a time. Make a prediction and record the observed failure, the smallest repair and a regression check before opening the comparison.

| Exercise | Reproduction and evidence | Acceptance |
|---|---|---|
| Git | Run `node --import tsx scripts/verify-devops.ts`. In a scratch copy pause before the resolution and inspect `git status --short` and `git ls-files -u` inside the generated repository. | Preserve both parents, run policy boundaries and catch the separate clean merge with invalid syntax. |
| Build and startup | Run `sh scripts/delivery/stage.sh "$scratch/app"` with scratch set to a fresh temporary directory. Inside app run `mvn -Pbundle package` and `mvn -Ddelivery.jar=target/receipt-delivery-1.jar test`. Inspect target/app.log and the archive. | A missing URL fails before accepting traffic. A configured instance serves the tenant and refuses unauthenticated reads. |
| Image | Rewrite the second stage of Dockerfile in a copy. Try changing USER to 0, then repair it. | The static check rejects root and requires the checked JAR. The context allowlist excludes unrelated source. |
| Compose | Change db to localhost in the JDBC URL in a copy. Run `ruby check.rb`. Contrast with `docker compose config --quiet` using synthetic LAB_PASSWORD and LAB_DB_PASSWORD. | A syntactically valid file can still point at the wrong host. Database data uses the named mount. |
| Kubernetes and health | Break the Service selector or point readiness to /. Run `ruby check.rb` beside the copied files. Compare the probe paths with the HTTP test. | Selectors, target port and probe paths match. The manifest expects local images, receipt-db configuration and receipt-lab secret references. |
| Pipeline | Remove the review dependency in workflow.example.yml. Run `ruby check.rb`. | Review waits for the tested artifact. Configure reviewers separately if using a protected environment. The example is inactive. |
| Pressure and slow requests | Run `python3 scripts/delivery/investigate.py`. Inspect both bounded Java failures, the lower allocation and the two request traces. | Separate Java heap failure from a kernel kill. Distinguish admission wait from useful work. The semaphore substitutes for a pool. Times vary. |
| Release | In the canary simulation compare the candidate and aggregate gates, then try an incompatible schema. | Identify the first stopping weight and whether old readers can safely return. |

## Recovery drill

1. Record the release checksum, schema version, cohort, error rate and oldest pending dispatch. Pause expansion on a failing candidate. Tell the merchant the affected operation and next update time.
2. Verify the previous reader against a copy of current rows. If compatible, route back to the previous artifact and drain in-flight requests. Otherwise pause unsafe writes and repair forward. Keep the pending dispatch record.
3. For data loss, fence the old writer. Restore an isolated copy to the chosen recovery point. Compare owner and reference counts, amounts, duplicates and unexplained pending or delivered keys. Include detection and validation in recovery time.
4. Recheck readiness and tenant boundaries. Confirm a repeated request cannot create a second intent. Reopen in stages, observe the error budget and record one preventive change, owner and follow-up test.

**Scope.** Compose validation and the Ruby mutation tests are static checks. No container, cluster, hosted workflow, IAM change or Terraform apply is required. This lab uses synthetic local authentication and unencrypted loopback HTTP. It is unsuitable for public traffic.
