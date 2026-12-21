import java.nio.file.*;
import java.util.*;
import org.springframework.kafka.test.EmbeddedKafkaKraftBroker;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.*;

// Runs only inside a separate short-lived container. Its files are never shared.
class Broker {
 public static void main(String[] args) throws Exception {
  var b=new EmbeddedKafkaKraftBroker(1,2,"dispatch","dead");
  b.brokerProperties(Map.of("listeners","EXTERNAL://127.0.0.1:0,CONTROLLER://127.0.0.1:0",
    "group.initial.rebalance.delay.ms","0","log.retention.bytes","1048576","auto.create.topics.enable","false"));
  b.afterPropertiesSet();
  var url=b.getBrokersAsString();
  var config=Map.<String,Object>of("bootstrap.servers",url);
  if(!args[0].equals("publish")){
   try(var p=new KafkaProducer<String,String>(config,new StringSerializer(),new StringSerializer())){
    for(String value:args[0].equals("bad")?List.of("invalid"):List.of(args[0],args[0]))
     p.send(new ProducerRecord<>("dispatch",0,"order",value)).get();
   }
  }
  try(var c=new KafkaConsumer<String,String>(config,new StringDeserializer(),new StringDeserializer())){
   var partitions=List.of(new TopicPartition("dispatch",0),new TopicPartition("dead",0));
   c.assign(partitions); c.seekToBeginning(partitions);
   Files.writeString(Path.of("ready"),url);
   int count=0;
   while(count<12){
    for(var r:c.poll(java.time.Duration.ofMillis(100))){
     if(++count>12) break;
     String v=r.value();
     Files.writeString(Path.of("seen"),r.topic()+":"+r.offset()+":"+(v!=null && v.matches("[A-Z0-9]{1,12}")?v:"?")+"\n",StandardOpenOption.CREATE,StandardOpenOption.APPEND);
    }
   }
  }
 }
}
