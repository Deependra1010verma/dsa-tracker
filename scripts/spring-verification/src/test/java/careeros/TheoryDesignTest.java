package careeros;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.function.*;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class TheoryDesignTest {
    record Money(int cents, String currency) {}
    @Test void equalityAndUnits(){
        var prices=new HashSet<Money>();
        assertTrue(prices.add(new Money(100,"USD")));
        assertFalse(prices.add(new Money(100,"USD")));
        assertTrue(prices.add(new Money(100,"EUR")));
        assertEquals("12.50",BigDecimal.valueOf(1250,2).toPlainString());
        assertEquals(12,1250/100);
    }
    static int discount(int cents){
        return BigDecimal.valueOf(cents,1).setScale(0,RoundingMode.HALF_UP).intValueExact();
    }
    @Test void refactorAndHistoricalPrice(){
        assertEquals(2,discount(5)*2);
        assertEquals(1,discount(10));
        assertEquals(discount(10)*2,discount(20));
        assertEquals(4,discount(15)*2);
        var tax=new AtomicInteger(5);
        IntSupplier quote=()->100+tax.get();
        int receipt=quote.getAsInt();
        tax.set(8);
        assertEquals(105,receipt);
        assertEquals(108,quote.getAsInt());
    }
    @Test void clockAndTicket(){
        Instant end=Instant.parse("2026-12-16T10:00:00Z");
        for(int offset:new int[]{-1,0,1}){
            Clock clock=Clock.fixed(end.plusMillis(offset),ZoneOffset.UTC);
            assertEquals(offset<0,clock.instant().isBefore(end));
            assertEquals(offset<=0,!clock.instant().isAfter(end));
        }
        var spaces=new ConcurrentHashMap<Integer,String>();
        spaces.put(7,"T1");
        assertTrue(spaces.remove(7,"T1"));
        assertNull(spaces.putIfAbsent(7,"T2"));
        assertFalse(spaces.remove(7,"T1"));
        assertEquals("T2",spaces.get(7));
        assertTrue(spaces.remove(7,"T2"));
        assertFalse(spaces.remove(7,"T2"));
    }
    @Test void staleCommandsAndCancellation(){
        var version=new AtomicInteger(5);
        assertTrue(version.compareAndSet(5,6));
        assertFalse(version.compareAndSet(5,7));
        for(boolean paid:new boolean[]{true,false}){
            var state=new AtomicReference<>(paid?"PAID":"HELD");
            int intents=0;
            for(int i=0;i<2;i++) if(state.getAndSet("CANCELLED").equals("PAID"))intents++;
            assertEquals(paid?1:0,intents);
        }
    }
    @Test void callbackIsolation(){
        for(boolean isolate:new boolean[]{false,true}){
            var delivered=new ArrayList<String>();
            List<Runnable> observers=List.of(()->{throw new IllegalStateException();},()->delivered.add("B"));
            Runnable send=()->{
                for(var listener:observers)try{listener.run();}
                catch(IllegalStateException e){if(!isolate)throw e;}
            };
            if(isolate)send.run();
            else assertThrows(IllegalStateException.class,send::run);
            assertEquals(isolate?List.of("B"):List.of(),delivered);
        }
    }
    static Runnable measured(Runnable next, AtomicInteger entries){
        return ()->{entries.incrementAndGet();next.run();};
    }
    static Runnable retry(Runnable next){
        return ()->{try{next.run();}catch(IllegalStateException transientError){next.run();}};
    }
    @Test void decoratorOrder(){
        for(boolean outside:new boolean[]{false,true})for(boolean failFirst:new boolean[]{false,true}){
            var calls=new AtomicInteger();
            var metric=new AtomicInteger();
            Runnable sender=()->{if(calls.incrementAndGet()==1 && failFirst)throw new IllegalStateException();};
            (outside?measured(retry(sender),metric):retry(measured(sender,metric))).run();
            assertEquals(failFirst?2:1,calls.get());
            assertEquals(!outside&&failFirst?2:1,metric.get());
        }
    }
    @Test void boundedQueue() throws Exception {
        for(int threads=1;threads<=2;threads++)for(int slots=1;slots<=2;slots++){
            var gate=new CountDownLatch(1);
            var pool=new ThreadPoolExecutor(threads,threads,0,TimeUnit.SECONDS,new ArrayBlockingQueue<>(slots));
            int rejected=0;
            try{
                for(int n=0;n<4;n++)try{
                    pool.execute(()->{try{gate.await();}catch(InterruptedException e){Thread.currentThread().interrupt();}});
                }catch(RejectedExecutionException full){rejected++;}
                assertEquals(slots,pool.getQueue().size());
                assertEquals(4-threads-slots,rejected);
            }finally{
                gate.countDown();
                pool.shutdown();
                assertTrue(pool.awaitTermination(5,TimeUnit.SECONDS));
            }
        }
    }
    @Test void lastSeatRace() throws Exception {
        for(boolean atomic:new boolean[]{false,true}){
            var seat=new AtomicInteger(1);
            var barrier=new CyclicBarrier(2);
            Callable<Boolean> sell=()->{
                int snapshot=seat.get();
                barrier.await(5,TimeUnit.SECONDS);
                if(atomic)return seat.compareAndSet(1,0);
                seat.set(snapshot-1);
                return snapshot>0;
            };
            try(var pool=Executors.newFixedThreadPool(2)){
                var a=pool.submit(sell);
                var b=pool.submit(sell);
                assertEquals(atomic?1:2,(a.get()?1:0)+(b.get()?1:0));
                assertEquals(0,seat.get());
            }
        }
    }
    @Test void predicateBeforeLimit(){
        var rows=List.of("B","B","A","A","B");
        assertEquals(0,rows.stream().limit(2).filter("A"::equals).count());
        assertEquals(2,rows.stream().filter("A"::equals).limit(2).count());
    }
}
