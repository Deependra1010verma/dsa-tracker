// Trusted Kafka reference only. One KRaft process is restarted on the same
// ephemeral storage. The image is pinned and the container has no network.
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { limits } from "../../dist/api/execution/sandbox.js";
import { JavaContainer } from "../../dist/api/execution/sandbox.js";
const image = process.env.CAREER_BOOT_IMAGE;
await new JavaContainer(image).probe(true, true);
const name = "career-restart-" + randomUUID();
const script = `set -eu
export CLASSPATH='/opt/test/*:/opt/boot/*:/opt/advanced/broker/*:/opt/advanced/stream/*'
export JAVA_TOOL_OPTIONS='-Xmx256m -XX:TieredStopAtLevel=1 -XX:ActiveProcessorCount=2 -Djava.io.tmpdir=/work'
cat > server.properties <<'CFG'
process.roles=broker,controller
node.id=1
controller.quorum.voters=1@127.0.0.1:9093
listeners=PLAINTEXT://127.0.0.1:9092,CONTROLLER://127.0.0.1:9093
controller.listener.names=CONTROLLER
advertised.listeners=PLAINTEXT://127.0.0.1:9092
log.dirs=/work/store
offsets.topic.replication.factor=1
offsets.topic.num.partitions=1
group.initial.rebalance.delay.ms=0
log.segment.bytes=1048576
log.retention.bytes=1048576
CFG
cat > Verify.java <<'JAVA'
import java.util.*;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.serialization.*;
import org.apache.kafka.common.TopicPartition;
class Verify {
 public static void main(String[] args)throws Exception{
  String url="127.0.0.1:9092";
  if(args[0].equals("write")){
   try(var p=new KafkaProducer<String,String>(Map.of("bootstrap.servers",url,"acks","all","max.block.ms",5000),new StringSerializer(),new StringSerializer())){
    for(String id:List.of("A","B"))p.send(new ProducerRecord<>("recover",0,"order",id)).get();
   }
  }
  try(var c=new KafkaConsumer<String,String>(Map.of("bootstrap.servers",url,"group.id","author","enable.auto.commit",false,"auto.offset.reset","earliest","max.poll.records",1),new StringDeserializer(),new StringDeserializer())){
   var tp=new TopicPartition("recover",0);c.assign(List.of(tp));
   long start=c.position(tp);
   var r=c.poll(java.time.Duration.ofSeconds(4)).iterator().next();
   if(start!=r.offset()||start!=(args[0].equals("write")?0:1)||!r.value().equals(start==0?"A":"B"))throw new AssertionError();
   c.commitSync();
   System.out.println("Verified "+r.value()+" at offset "+start+", committed "+c.committed(Set.of(tp)).get(tp).offset());
  }
 }
}
JAVA
javac -proc:none Verify.java
java kafka.tools.StorageTool format -t MkU3OEVBNTcwNTJENDM2Qk -c server.properties >format.log 2>&1 || { tail -12 format.log;exit 1; }
for phase in write read; do
 java kafka.Kafka server.properties >kafka.log 2>&1 & pid=$!
 for i in {1..90};do if (echo >/dev/tcp/127.0.0.1/9092) 2>/dev/null;then break;fi;sleep .06;done
 java -cp ".:$CLASSPATH" Verify "$phase" >verify.log 2>&1 || { tail -15 kafka.log;tail -15 verify.log;exit 1; }
 grep '^Verified' verify.log
 kill -TERM "$pid";wait "$pid" || test "$?" -eq 143
done`;
try {
  execFileSync(
    "docker",
    [
      "run",
      ...limits.map((v) =>
        v
          .replace("320m", "768m")
          .replace("size=32m", "size=128m")
          .replace("pids-limit=64", "pids-limit=192")
          .replace("128:128", "512:512"),
      ),
      "--name",
      name,
      "--entrypoint=/usr/bin/timeout",
      image,
      "-k",
      "1",
      "38",
      "bash",
      "-c",
      script,
    ],
    { timeout: 42000, stdio: "inherit" },
  );
} finally {
  try {
    execFileSync("docker", ["rm", "-f", name], { stdio: "ignore", timeout: 4000 });
  } catch {
    /* --rm normally wins */
  }
}
