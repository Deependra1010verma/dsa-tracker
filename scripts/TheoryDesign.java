import java.util.*;
import java.io.*;
import java.nio.file.*;
import javax.tools.ToolProvider;
import java.net.*;
import java.lang.reflect.InvocationTargetException;

class TheoryDesign {
    static void require(boolean ok){if(!ok) throw new AssertionError();}
    static void compile(Path dir,boolean valid,String... names)throws IOException{
        var errors=new ByteArrayOutputStream();
        List<String> args=new ArrayList<>(List.of("--release","21","-classpath",dir.toString(),"-XDrawDiagnostics"));
        for(var name:names)args.add(dir.resolve(name+".java").toString());
        int status=ToolProvider.getSystemJavaCompiler().run(null,null,errors,args.toArray(String[]::new));
        require(valid?status==0:status==1&&errors.toString().contains("compiler.err."));
    }
    static void evolution()throws Exception{
        Path dir=Files.createTempDirectory("variants");
        try{
            var file=dir.resolve("Model.java");
            Files.writeString(file,"class Model extends Vendor implements Retry {} class Vendor {} interface Retry {}");
            compile(dir,true,"Model");
            Files.writeString(file,"class Model extends Parent {void write(){} void run(){}} abstract class Parent {abstract void write(); final void run(){write();}}");
            compile(dir,false,"Model");
            String a="sealed interface R permits A {} final class A implements R {}";
            Files.writeString(file,a);
            Files.writeString(dir.resolve("Consumer.java"),"public class Consumer { public static int read(R r){return switch(r){case A x->1;};}}");
            compile(dir,true,"Model","Consumer");
            Files.writeString(file,a.replace("permits A","permits A,B")+" final class B implements R {}");
            compile(dir,true,"Model");
            try(var loader=new URLClassLoader(new URL[]{dir.toUri().toURL()},null)){
                var reader=loader.loadClass("Consumer").getMethod("read",loader.loadClass("R"));
                var ctor=loader.loadClass("B").getDeclaredConstructor();ctor.setAccessible(true);
                try{reader.invoke(null,ctor.newInstance());throw new AssertionError();}
                catch(InvocationTargetException e){require(e.getCause() instanceof MatchException);}
            }
            compile(dir,false,"Consumer");
        }finally{
            try(var files=Files.list(dir)){for(var p:files.toList())Files.delete(p);}
            Files.delete(dir);
        }
    }
    enum Flag {FREE,HELD,SOLD}
    sealed interface Result permits Open {}
    non-sealed static class Open implements Result {}
    static class Later extends Open {}
    record Key(byte[] digest){}
    record Ticket(int id,String state){}
    static void fail()throws IOException{
        try{throw new IOException();}finally{throw new IllegalStateException();}
    }
    public static void main(String[] args)throws Exception{
        evolution();
        try{Flag.valueOf("READY");throw new AssertionError();}catch(IllegalArgumentException expected){}
        require(Flag.SOLD.ordinal()>Flag.FREE.ordinal());
        Result r=new Later(); require(r instanceof Open);
        r=null;
        try{int value=switch(r){case Open o->1;};throw new AssertionError(value);}catch(NullPointerException expected){}
        require(new HashSet<>(List.of(new Key(new byte[]{1}),new Key(new byte[]{1}))).size()==2);
        require(!Map.of(new Ticket(4,"ready"),1).containsKey(new Ticket(4,"sent")));
        require(java.util.concurrent.TimeUnit.MILLISECONDS.toMicros(125)==125000);
        require(100+10==105+5);
        try{fail();throw new AssertionError();}catch(IllegalStateException e){require(e.getCause()==null&&e.getSuppressed().length==0);}
        require(105-105*10/100==95&&105*90/100==94);
        var outbox=new ArrayList<>(List.of("K"));var wire=new ArrayList<String>();
        wire.add(outbox.getFirst());wire.add(outbox.removeFirst());require(wire.equals(List.of("K","K")));
        var ttl=new HashMap<>(Map.of("K",60));ttl.values().removeIf(end->end<=120);require(ttl.putIfAbsent("K",180)==null);
        System.out.println("Design probes passed including Java 21 binary and source evolution");
    }
}
