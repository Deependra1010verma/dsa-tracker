package careeros;

import static org.junit.jupiter.api.Assertions.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.apache.kafka.clients.consumer.*;
import org.apache.kafka.clients.producer.*;
import org.apache.kafka.common.TopicPartition;
import org.apache.kafka.common.serialization.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.test.EmbeddedKafkaKraftBroker;

class ReceiptDelivery {
    static final String topic="receipt-created",dead="receipt-dead";
    final JdbcTemplate jdbc;
    ReceiptDelivery(JdbcTemplate jdbc){this.jdbc=jdbc;}
    void publish(KafkaProducer<String,String> producer,boolean interrupt) throws Exception {
        for(var job:jdbc.query("select tenant,ref from pending_dispatch order by tenant,ref",
                (rs,i)->new ReceiptKey(rs.getString(1),rs.getString(2)))){
            var event=new ProducerRecord<>(topic,0,job.tenant(),job.ref());
            producer.send(event).get(8,TimeUnit.SECONDS);
            if(interrupt)return; // Process stops after broker acknowledgement.
            jdbc.update("delete from pending_dispatch where tenant=? and ref=?",job.tenant(),job.ref());
        }
    }
    int handle(ConsumerRecord<String,String> event) {
        if(!event.value().matches("[A-Z0-9-]{1,32}"))throw new IllegalArgumentException("invalid reference");
        // The durable notification is the side effect, keyed by creation identity.
        return jdbc.update("insert into notifications values(?,?) on conflict do nothing",event.key(),event.value());
    }
    static KafkaConsumer<String,String> consumer(String servers,String group){
        return new KafkaConsumer<>(Map.of("bootstrap.servers",servers,"group.id",group,
            "auto.offset.reset","earliest","enable.auto.commit",false,"default.api.timeout.ms",8000),
            new StringDeserializer(),new StringDeserializer());
    }
    static ConsumerRecord<String,String> next(KafkaConsumer<String,String> c){
        var records=c.poll(Duration.ofSeconds(8));
        assertFalse(records.isEmpty());
        var event=records.iterator().next();
        c.seek(new TopicPartition(event.topic(),event.partition()),event.offset()+1);
        return event;
    }
    void exercise() throws Exception {
        var broker=new EmbeddedKafkaKraftBroker(1,2,topic,dead);
        broker.brokerListProperty("careeros.fixture.kafka");
        broker.brokerProperties(Map.of("listeners","EXTERNAL://127.0.0.1:0,CONTROLLER://127.0.0.1:0",
            "group.initial.rebalance.delay.ms","0","log.retention.bytes","10485760"));
        try {
            broker.afterPropertiesSet();
            var servers=broker.getBrokersAsString();
            var primary=new TopicPartition(topic,0);
            try(var producer=new KafkaProducer<String,String>(Map.of("bootstrap.servers",servers,"acks","all","max.block.ms",8000),
                    new StringSerializer(),new StringSerializer())){
                publish(producer,true);
                assertEquals(1,jdbc.queryForObject("select count(*) from pending_dispatch",Integer.class));
                publish(producer,false);
                var later=producer.send(new ProducerRecord<>(topic,1,"other","B")).get(8,TimeUnit.SECONDS);
                assertEquals(0,later.offset()); // Offsets restart on another partition.
                producer.send(new ProducerRecord<>(topic,0,"buyer","invalid!")).get(8,TimeUnit.SECONDS);
                try(var c=consumer(servers,"notify")){
                    c.assign(List.of(primary));
                    assertEquals(1,handle(next(c)));
                    // Stop after the DB write but before committing the Kafka offset.
                }
                try(var c=consumer(servers,"notify")){
                    c.assign(List.of(primary));
                    for(int i=0;i<2;i++){
                        var record=next(c);
                        assertEquals(i,record.offset());
                        assertEquals(0,handle(record));
                        c.commitSync();
                    }
                    var bad=next(c);
                    assertEquals(2,bad.offset());
                    for(int attempt=1;attempt<=2;attempt++)
                        assertThrows(IllegalArgumentException.class,()->handle(bad));
                    producer.send(new ProducerRecord<>(dead,0,bad.key(),bad.value())).get(8,TimeUnit.SECONDS);
                    c.commitSync();
                    assertEquals(3,c.committed(Set.of(primary)).get(primary).offset());
                }
                try(var c=consumer(servers,"inspect")){
                    c.assign(List.of(new TopicPartition(dead,0)));
                    assertEquals("invalid!",next(c).value());
                }
                assertEquals(1,jdbc.queryForObject("select count(*) from notifications",Integer.class));
                assertEquals(0,jdbc.queryForObject("""
                    select count(*) from receipts r left join notifications n using(tenant,ref)
                    where n.ref is null
                    """,Integer.class));
                System.out.println("KAFKA replay, offset 3, one durable effect and one dead letter");
            }
        } finally {broker.destroy();System.clearProperty("careeros.fixture.kafka");}
    }
}
