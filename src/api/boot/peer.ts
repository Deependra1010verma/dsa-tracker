import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { limits } from "../execution/sandbox.js";
import { availability, downstream } from "./outage.js";
import { streams } from "./catalog.js";
const docker = promisify(execFile);
// The observer runs in the broker container, outside the learner process.
// Read the committed next offset without joining or advancing the group.
const checkpoint = `cat > Offset.java <<'JAVA'
import java.util.*;
import java.nio.file.*;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.common.*;
import org.apache.kafka.common.serialization.*;
class Offset {
 public static void main(String[] args)throws Exception {
  var tp=new TopicPartition("dispatch",0);
  try(var consumer=new KafkaConsumer<String,String>(Map.of("bootstrap.servers",Files.readString(Path.of("ready")),"group.id","notify","enable.auto.commit",false),new StringDeserializer(),new StringDeserializer())){
   var next=consumer.committed(Set.of(tp),java.time.Duration.ofSeconds(2)).get(tp);
   System.out.println("CHECKPOINT="+(next==null?-1:next.offset()));
  }
 }
}
JAVA
export CLASSPATH='.:/opt/boot/*:/opt/advanced/stream/*'
export JAVA_TOOL_OPTIONS='-Xmx64m -XX:ActiveProcessorCount=1 -XX:TieredStopAtLevel=1 -Djava.io.tmpdir=/work'
if ! test -f Offset.class;then javac -proc:none Offset.java >observer.log 2>&1 || exit 1;fi
java Offset >observer.log 2>&1 && grep '^CHECKPOINT=' observer.log`;
export async function startPeer(seed: string, pg: string, hidden: boolean, signal: AbortSignal) {
  const kafka = streams.includes(seed),
    cache = ["redis", "invalidate", "catalogue"].includes(seed);
  const http = availability.includes(seed);
  if (!kafka && !cache && !http) return;
  const image = process.env.CAREER_ORM_IMAGE!;
  if (!/^sha256:[a-f0-9]{64}$/.test(image) || !/^career-pg-[a-f0-9-]{36}$/.test(pg))
    throw Error("Invalid exercise peer");
  const name = pg.replace("-pg-", cache ? "-cache-" : "-peer-");
  const remove = () =>
    docker("docker", ["rm", "-f", name], { timeout: 4000 }).catch(() => undefined);
  const read = async (script: string) =>
    (
      await docker("docker", ["exec", name, "bash", "-c", script], {
        signal,
        timeout: 10000,
        maxBuffer: 1536,
      })
    ).stdout.trim();
  const config = limits
    .filter((v) => v !== "-i")
    .map((v) =>
      v === "--network=none"
        ? "--network=container:" + pg
        : v
            .replace("320m", kafka ? "512m" : http ? "192m" : "64m")
            .replace("pids-limit=64", "pids-limit=128")
            .replace("128:128", "512:512")
            .replace("size=32m", "size=96m"),
    );
  const args = http
    ? [
        "bash",
        "-c",
        "cat > Dependency.java <<'JAVA'\n" +
          downstream +
          '\nJAVA\nexec java -Djava.io.tmpdir=/work -Xmx96m -XX:TieredStopAtLevel=1 Dependency.java "$1"',
        "dependency",
        seed === "client" ? "slow" : seed === "resilience" ? "retry" : "outage",
      ]
    : kafka
      ? [
          "java",
          "-Xmx256m",
          "-Xss512k",
          "-XX:ActiveProcessorCount=2",
          "-XX:TieredStopAtLevel=1",
          "-Djava.io.tmpdir=/work",
          "-cp",
          "/opt/test/*:/opt/boot/*:/opt/advanced:/opt/advanced/broker/*:/opt/advanced/stream/*",
          "Broker",
          seed === "poison" ? "bad" : seed === "events" ? "publish" : hidden ? "B" : "A",
        ]
      : [
          "/opt/advanced/redis",
          "--bind",
          "127.0.0.1",
          "--save",
          "",
          "--appendonly",
          "no",
          "--maxmemory",
          "8mb",
          "--maxclients",
          "12",
          "--user",
          "default",
          "on",
          "nopass",
          "~r:*",
          "-@all",
          "+ping",
          "+get",
          "+set",
          "+del",
          "+pttl",
        ];
  try {
    signal.throwIfAborted();
    await docker(
      "docker",
      [
        "run",
        "-d",
        ...config,
        "--name",
        name,
        "--entrypoint=/usr/bin/timeout",
        image,
        "-k",
        "1",
        "29",
        ...args,
      ],
      { timeout: 6000, signal },
    );
    const address = await read(
      http
        ? "for i in {1..140};do if test -f ready;then echo ok;exit;fi;sleep .055;done;exit 1"
        : kafka
          ? "for i in {1..145};do if test -s ready;then cat ready;exit;fi;sleep .055;done;exit 1"
          : "for i in {1..45};do if { exec 3<>/dev/tcp/127.0.0.1/6379; } 2>/dev/null;then echo ok;exit;fi;sleep .05;done;exit 1",
    );
    if (kafka && !/^(localhost|127\.0\.0\.1):[0-9]{1,5}$/.test(address))
      throw Error("Broker not ready");
    return {
      address,
      remove,
      async offset() {
        if (!kafka) throw Error("Broker required");
        const value = await read(checkpoint);
        if (!/^CHECKPOINT=-?\d+$/.test(value)) throw Error("Checkpoint unavailable");
        return Number(value.slice(11));
      },
      async inspect() {
        if (kafka || http) return read("head -c 350 seen 2>/dev/null || true");
        return read(
          `exec 3<>/dev/tcp/127.0.0.1/6379;printf 'GET r:team-a:A\\r\\nPTTL r:team-a:A\\r\\n' >&3;IFS= read -r a <&3; if [[ $a != '$-1'* ]];then IFS= read -r a <&3;fi;IFS= read -r b <&3; printf '%s %s' "$a" "$b" | tr -d '\\r'`,
        );
      },
    };
  } catch (e) {
    await remove();
    throw e;
  }
}
