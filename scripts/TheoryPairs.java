import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.function.*;
import java.util.stream.*;
import javax.tools.ToolProvider;

// Run with java scripts/TheoryPairs.java. Only these fixed instructor sources are compiled.
class TheoryPairs {
    static void check(boolean b) { if (!b) throw new AssertionError(); }
    static void reject(Class<? extends Throwable> expected, Runnable action) {
        try { action.run(); throw new AssertionError("unexpected success"); }
        catch (RuntimeException ex) { check(expected.isInstance(ex)); }
    }
    int retries = 4;
    void trace(int retries) { retries++; check(this.retries == 4); this.retries++; check(this.retries == 5); }
    static final List<String> events = new ArrayList<>();
    static int step(String event, boolean fail) {
        events.add(event);
        if (fail) throw new IllegalStateException();
        return 0;
    }
    static void send(int a, int b) { events.add("send"); }
    static class Plugin {
        static final int LIMIT = 3;
        static final int LIVE = step("init",false);
    }
    record Key(int id) { public int hashCode() { return 7; } }
    record Job(int priority,int id) {}
    record Payment(String id,int cents) {}
    record Cart(List<String> items) { Cart() { this(new ArrayList<>()); } }
    static class Base { int show(Object o){return 1;} }
    static class Child extends Base { int show(Object o){return 2;} int show(String s){return 3;} }
    static class Store {
        void put(String s) {}
        void putAll(List<String> batch){batch.forEach(this::put);}
    }
    static class Counting extends Store {
        int count;
        void put(String s){super.put(s);count++;}
        void putAll(List<String> batch){super.putAll(batch);count+=batch.size();}
    }
    static class BadReader implements Closeable {
        public void close() throws IOException { throw new IOException("close"); }
    }
    static void read(boolean fail) throws IOException {
        try(var r = new BadReader()) { if (fail) throw new IllegalArgumentException(); }
    }
    static void compile(Path dir,String source,boolean success) throws IOException {
        var f = Files.writeString(dir.resolve("Trial.java"),source);
        var log = new ByteArrayOutputStream();
        int code = ToolProvider.getSystemJavaCompiler().run(null,log,log,"-proc:none","--release","21",f.toString());
        if (code != (success ? 0 : 1)) throw new AssertionError(log.toString());
    }
    static void diagnostics() throws IOException {
        Path dir = Files.createTempDirectory("pair-javac");
        try {
            for(boolean ok:List.of(true,false)) {
                compile(dir,"class Trial {void run(java.util.List<? extends Number> a){"+
                    (ok?"Number n = a.get(0);":"a.add(4);")+"}}",ok);
                compile(dir,"class Trial {void run(){int a=1;int snapshot=a;java.util.function.IntSupplier f=()->"+
                    (ok?"snapshot":"a")+";a++;}}",ok);
                compile(dir,"class Vendor {} interface Port {} class Retry {} class Trial extends Vendor "+
                    (ok?"implements Port":", Retry")+" {}",ok);
                compile(dir,"sealed interface Result permits A,B,C {} final class A implements Result {} "+
                    "final class B implements Result {} final class C implements Result {} "+
                    "class Trial {int f(Result r){return switch(r){case A a->1;case B b->2;"+
                    (ok?"default->3;":"")+"};}}",ok);
            }
        } finally {
            try (var files = Files.list(dir)) {
                for(Path file : files.toList()) Files.delete(file);
            }
            Files.delete(dir);
        }
    }
    public static void main(String[] args) throws Exception {
        diagnostics();
        int count=2, local=count;
        int[] box={2}, copy=box;
        local++; copy[0]++;
        check(count==2 && local==3 && box[0]==3);
        new TheoryPairs().trace(1);
        reject(IllegalStateException.class,()->send(step("load",true),step("audit",false)));
        check(events.equals(List.of("load"))); events.clear();
        reject(IllegalStateException.class,()->send(step("load",false),step("audit",true)));
        check(events.equals(List.of("load","audit"))); events.clear();
        check(Plugin.LIMIT==3 && events.isEmpty());
        check(Plugin.LIVE==0 && events.equals(List.of("init")));
        Integer quota=null;
        reject(NullPointerException.class,()->{int n=quota;});
        check((quota==null?0:quota)==0);
        String a=new String("OK"), b=new String("OK");
        check(a!=b && a.equals(b));
        var builder=new StringBuilder("A");
        var queued=List.<CharSequence>of(builder,builder.toString());
        builder.append("B");
        check(queued.get(0).toString().equals("AB") && queued.get(1).equals("A"));
        var map=new HashMap<Key,Integer>();
        map.put(new Key(1),10); map.put(new Key(2),20);
        check(map.size()==2 && map.put(new Key(1),20)==10 && map.size()==2);
        check(new HashSet<>(List.of(new Key(5),new Key(5))).size()==1);
        var list=new ArrayList<>(IntStream.rangeClosed(1,500).boxed().toList());
        check(list.get(499)==500);
        var queue=new ArrayDeque<>(List.of(1,1));
        check(queue.pollFirst()==1 && queue.pollFirst()==1 && queue.pollFirst()==null);
        var jobs=List.of(new Job(3,1),new Job(3,2));
        var byPriority=Comparator.comparingInt(Job::priority);
        var grouped=new TreeSet<>(byPriority); grouped.addAll(jobs);
        var distinct=new TreeSet<>(byPriority.thenComparingInt(Job::id)); distinct.addAll(jobs);
        check(grouped.size()==1 && distinct.size()==2);
        var cities=new ArrayList<>(List.of("Delhi"));
        var view=Collections.unmodifiableList(cities);
        var frozen=List.copyOf(cities);
        cities.add("Pune");check(view.size()==2 && frozen.size()==1);
        reject(UnsupportedOperationException.class,()->view.add("third"));
        var it=cities.iterator(); it.next(); it.remove();
        check(it.next().equals("Pune") && cities.size()==1);
        reject(IllegalStateException.class,()->Stream.of(new Payment("A",4),new Payment("A",6))
            .collect(Collectors.toMap(Payment::id,Payment::cents)));
        check(Stream.of(new Payment("A",4),new Payment("A",6))
            .collect(Collectors.toMap(Payment::id,Payment::cents,Integer::sum)).get("A")==10);
        try { read(true); throw new AssertionError(); }
        catch(IllegalArgumentException ex){check(ex.getSuppressed()[0] instanceof IOException);}
        try { read(false); throw new AssertionError(); }
        catch(IOException ex){check(new UncheckedIOException(ex).getCause()==ex);}
        Cart first=new Cart(),second=new Cart(),shared=new Cart(first.items());
        first.items().add("A"); check(second.items().isEmpty() && shared.items().size()==1);
        Child child=new Child(); Base base=child;
        check(base.show("ok")==2 && child.show("ok")==3);
        var store=new Counting();store.putAll(List.of("a","b","c"));check(store.count==6);
        check(105-105*10/100==95 && 105*90/100==94);
        // Observe the queued child while the only worker is occupied. Release without hanging.
        try(var executor=Executors.newFixedThreadPool(1)){
            var childWork=executor.submit(()->{
                var f=executor.submit(()->42);
                check(!f.isDone());
                return f;
            });
            check(childWork.get(2,TimeUnit.SECONDS).get(2,TimeUnit.SECONDS)==42);
        }
        var started=new CountDownLatch(1);
        var stopped=new CountDownLatch(1);
        var v=Thread.startVirtualThread(()->{
            try { started.countDown(); while(!Thread.currentThread().isInterrupted()) Thread.onSpinWait(); }
            finally { stopped.countDown(); }
        });
        check(started.await(2,TimeUnit.SECONDS));v.interrupt();check(stopped.await(2,TimeUnit.SECONDS));
        System.out.println("Fixed Java comparison checks and 4 paired compiler diagnostics passed");
    }
}
