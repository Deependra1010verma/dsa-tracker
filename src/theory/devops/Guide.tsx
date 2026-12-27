import EngineeringJourney from "../design/EngineeringJourney";
import { delivery } from "../../api/learning/delivery";
import { withDetour } from "../continuation";
export const guidance: Record<string, { en: string; hi: string }> = {
  "devops:git": {
    en: "Merge preserves ancestry. Rebase replays private commits onto another base and changes IDs. Recover a local tip by inspecting reflog and branching from its old hash. Revert a shared bad change.",
    hi: "Clean merge ka matlab working program nahi hai.",
  },
  "devops:build": {
    en: "Compile, test and package are different Maven phases. Pin the build JDK and parent. Gradle uses a task graph, the wrapper and dependency locking. Compare runtimeClasspath with testRuntimeClasspath before blaming the host.",
    hi: "IDE ka classpath aur packaged runtime alag ho sakte hain.",
  },
  "devops:ci": {
    en: "A job needs an explicit dependency for sequencing. Separate source review, integration tests, published artifacts and protected environment approvals. An environment name alone does not create reviewers.",
    hi: "Job ka naam gate nahi banata, dependency aur policy check karo.",
  },
  "devops:deployment": {
    en: "Rolling changes require coexistence. Blue-green needs parallel capacity. Canary limits exposure only with candidate-specific signals. A code rollback does not undo committed schema changes.",
    hi: "Binary rollback se dropped column wapas nahi aata.",
  },
  "devops:containers": {
    en: "A container shares the host kernel but has separate process and network views. A writable layer may survive stop and start. Replace the container and that layer disappears. A named volume outlives a normal container replacement. Compose services normally resolve each other by service name on a shared network. Use a health check with service_healthy when startup must wait for database readiness, and still handle disconnects at runtime.",
    hi: "Container ke andar localhost usi container ko bolta hai.",
  },
  "devops:image-security": {
    en: "Image instructions form cache dependencies. Copy dependency metadata before mutable source for in-image builds. Pin a reviewed digest for actual promotion, rescan on base updates and keep credentials out of layers.",
    hi: "Baad mein delete karne se pehli layer nahi badalti.",
  },
  "devops:networking": {
    en: "In AWS a VPC contains subnets in zones. A route chooses a path, a security group controls allowed flows and a load balancer checks targets. Kubernetes Ingress rules need a controller.",
    hi: "Route milne ka matlab permission milna nahi hai.",
  },
  "devops:config": {
    en: "A service manager starts a process with its own account, environment and working directory. Directory execute allows traversal. Quote shell expansions such as '$LOG_DIR' when passing a path. Exported values reach child processes. A separate service needs its own injected configuration. Inspect required variable names and presence without printing values.",
    hi: "Terminal ki setting already running service tak nahi jaati.",
  },
  "devops:iam": {
    en: "Separate authentication, role trust and resource authorization. Prefer temporary credentials. A Kubernetes Secret reference avoids embedding values but still needs strict read access.",
    hi: "Jitna kaam hai utna access do. Permanent key share mat karo.",
  },
  "devops:storage": {
    en: "Block devices suit mounted filesystems. Object APIs serve keys and bytes. AWS examples are EBS, S3 and RDS. Replication can copy mistakes quickly.",
    hi: "Replica bhi delete copy karega, independent backup rakho.",
  },
  "devops:compute": {
    en: "Compare virtual machines such as EC2 with managed containers or functions. Include patch ownership, cold starts, scaling latency, quotas and ongoing cost. A CPU limit can throttle a busy process.",
    hi: "App replicas badhe toh database connections bhi badhenge.",
  },
  "devops:orchestration": {
    en: "Kubernetes controllers reconcile desired state through the API. The scheduler assigns Pods to nodes, where kubelets supervise them. A Deployment manages ReplicaSets and a Service routes to eligible endpoints. Requests influence placement and CPU utilization targets for HPA. CPU limits can throttle and memory limits can lead to OOM termination.",
    hi: "Do machines ki bachi CPU jod kar ek Pod schedule nahi hota.",
  },
  "devops:probes": {
    en: "Startup delays other probes until it succeeds. Failed readiness removes normal traffic eligibility. Repeated failed liveness triggers a container restart under the configured policy. Exit 137 alone does not prove OOM.",
    hi: "Ready nahi hai toh traffic roko. Har baar restart karna sahi nahi.",
  },
  "devops:release": {
    en: "Check traffic volume, window and cohort before acting. Kubernetes Deployment rollback changes the Pod template. It cannot restore dropped data or reverse third-party calls.",
    hi: "Overall green ho sakta hai jab naya version fail ho raha hai.",
  },
  "devops:iac": {
    en: "Terraform configuration declares desired resources, providers communicate with APIs and state maps addresses to remote objects. A speculative plan previews changes. An apply can alter resources.",
    hi: "Plan mein replacement dikhe toh pehle data aur ownership check karo.",
  },
  "devops:observability": {
    en: "Emit structured logs with trace IDs. OpenTelemetry instruments spans and propagates context. Prometheus records labeled time series, Grafana queries them. Keep unbounded IDs out of metric labels.",
    hi: "SQL fast hai par connection milne mein der ho sakti hai.",
  },
  "devops:incident": {
    en: "Use ps or top for CPU, free and cgroup counters for memory, df for storage and ss plus curl for listener and HTTP evidence. A pipe passes stdout. Keep stderr visible and check producer exit status.",
    hi: "CPU normal hona poori service healthy hone ka proof nahi hai.",
  },
  "devops:backup": {
    en: "A zone is a failure boundary inside a region. Multi-zone redundancy and cross-region recovery have different latency and cost. RPO limits lost history. RTO includes detection, restore and validation.",
    hi: "Backup lena aur time par restore kar pana alag cheezein hain.",
  },
  "devops:cost": {
    en: "Unit cost per successful request exposes waste. Scale down idle compute only after checking headroom and recovery latency. All example prices are invented credits.",
    hi: "Bill kam karte waqt failure ke baad ki capacity bhi dekho.",
  },
  "devops:devops-interview": {
    en: "Lead with the customer promise, show evidence at the riskiest boundary and explain why a simpler rollback may fail. Separate a tested artifact from a deployed system.",
    hi: "Customer ko impact, safe action aur next update ka time batao.",
  },
};
export function Library() {
  return (
    <details className="course-plan">
      <summary>Delivery labs · receipt service</summary>
      <p>
        Start with source history and the build. Practical topics are interview essentials. Advanced
        exercises introduce failure and recovery. All workload values are synthetic.
      </p>
      <p>
        <a href="#career/projects/receipts">Open receipt milestones</a> ·{" "}
        <a href="#learn/topic/devops:devops-interview/ops-devops-interview-write">Defend the release</a>
      </p>
      <p>
        Follow scripts/delivery/README.md in a local checkout for the bounded checks. CareerOS saves your
        reasoning. It does not run your commands.
      </p>
      {["Source and packaging", "Cloud and runtime", "Release and recovery"].map((label, i) => (
        <details key={label}>
          <summary>{label}</summary>
          <ol start={[1, 7, 14][i]}>
            {delivery.slice([0, 6, 13][i], [6, 13, 20][i]).map((c) => (
              <li key={c.id}>
                <a href={"#learn/topic/" + c.topic + "/ops-" + c.seed + "-write"}>{c.title}</a>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </details>
  );
}
export default function Guide({ topic }: { topic: string }) {
  const lesson = guidance[topic],
    lab = delivery.find((x) => x.topic === topic);
  return lesson && lab ? (
    <>
      <details>
        <summary>Explain this in an interview</summary>
        <p>{lesson.en}</p>
        <p lang="hi-Latn">{lesson.hi}</p>
        {topic==="devops:incident" && <p>Start with the deployed revision, process state and affected request IDs. A shell pipeline can hide an earlier failed command if only the last command's exit status is used. Check the producer exit status and stderr separately. Confirm both service traffic and queue recovery.</p>}
      </details>
      {(topic==="devops:release" || topic==="devops:incident") && <EngineeringJourney/>}
      <p>
        <a href={withDetour("#learn/topic/" + topic + "/ops-" + lab.seed + "-write")}>{lab.title} →</a>
      </p>
    </>
  ) : null;
}
