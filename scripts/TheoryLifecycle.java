import java.util.*;
import java.util.concurrent.*;
import java.util.function.Supplier;
import static java.util.stream.Collectors.toMap;
import java.nio.file.Files;
import javax.tools.ToolProvider;

// Author-only. No request data, user snippets or real remote calls.
class TheoryLifecycle {
    static final List<String> log=new ArrayList<>();
    static class Parent {
        static int flag=1;
        static {log.add("parent");}
    }
    static class Child extends Parent {
        static {log.add("child");}
    }
    static void check(boolean ok){if(!ok)throw new AssertionError();}
    static void compile() throws Exception {
        var dir=Files.createTempDirectory("lifecycle");
        var compiler=ToolProvider.getSystemJavaCompiler();
        var trial=dir.resolve("Trial.java");
        Files.writeString(trial,"class Trial { int f(){int n=1; java.util.function.IntSupplier s=()->n; n=2; return s.getAsInt();}}");
        var errors=new java.io.ByteArrayOutputStream();
        check(compiler.run(null,null,errors,"-XDrawDiagnostics",trial.toString())==1);
        check(errors.toString().contains("compiler.err.cant.ref.non.effectively.final.var"));
        var flags=dir.resolve("Flags.java");
        var client=dir.resolve("Client.java");
        Files.writeString(client,"public class Client {public static int read(){return Flags.RETRIES;}}");
        Files.writeString(flags,"public class Flags {public static final int RETRIES=2;}");
        check(compiler.run(null,null,null,flags.toString(),client.toString())==0);
        Files.writeString(flags,"public class Flags {public static final int RETRIES=3;}");
        check(compiler.run(null,null,null,flags.toString())==0);
        try(var loader=new java.net.URLClassLoader(new java.net.URL[]{dir.toUri().toURL()},null)){
            check((int)loader.loadClass("Client").getMethod("read").invoke(null)==2);
            check(loader.loadClass("Flags").getField("RETRIES").getInt(null)==3);
        }
        for(String name:List.of("Client.java","Flags.java","Trial.java","Client.class","Flags.class")) Files.delete(dir.resolve(name));
        Files.delete(dir);
    }
    record Payment(String merchant,int amount){}
    static class Node {Node next;}
    static int reachable(Node root){
        var nodes=new HashSet<Node>();
        while(root!=null&&nodes.add(root))root=root.next;
        return nodes.size();
    }
    static Runnable task(byte[] input){return ()->check(input[0]==9);}
    public static void main(String[] args)throws Exception{
        var cart=new ArrayList<>(List.of("a"));
        Supplier<List<String>> read=()->List.copyOf(cart);
        cart.add("b");check(read.get().equals(List.of("a","b")));
        compile();
        var orders=List.of(new Payment("A",2),new Payment("B",1),new Payment("A",5));
        check(orders.stream().collect(toMap(Payment::merchant,Payment::amount,Integer::sum)).get("A")==7);
        try{Collections.nCopies(2,new Payment("K",9)).stream().collect(toMap(Payment::merchant,Payment::amount));throw new AssertionError();}
        catch(IllegalStateException expected){}
        check(Child.flag==1&&log.equals(List.of("parent")));
        Node first=new Node();first.next=new Node();first.next.next=first;
        check(reachable(first)==2);first=null;check(reachable(first)==0);
        var queue=new LinkedBlockingQueue<Runnable>();
        var registry=new ArrayList<byte[]>();registry.add(new byte[]{9});queue.add(task(registry.getFirst()));
        registry.clear();queue.remove().run();
        var gate=new CountDownLatch(1);
        try(var pool=Executors.newSingleThreadExecutor()){
            var f=pool.submit(()->{gate.await();return 6;});
            try{
                pool.shutdown();
                try{pool.submit(()->7);throw new AssertionError();}catch(RejectedExecutionException expected){}
                try{f.get(1,TimeUnit.MILLISECONDS);throw new AssertionError();}catch(TimeoutException expected){}
            }finally{gate.countDown();}
            check(f.get()==6);
        }
        FutureTask<Integer> ready=new FutureTask<>(()->8);
        ready.run();check(!ready.cancel(true)&&ready.get()==8);
        Semaphore permits=new Semaphore(0);
        var interrupted=new CountDownLatch(1);
        var thread=Thread.startVirtualThread(()->{
            try{permits.acquire();permits.release();}catch(InterruptedException expected){interrupted.countDown();}
        });
        while(thread.getState()!=Thread.State.WAITING)Thread.sleep(1);
        thread.interrupt();thread.join();check(interrupted.getCount()==0&&permits.availablePermits()==0);
        System.out.println("12 lifecycle checks passed, including graph model. No collection timing assumed.");
    }
}
