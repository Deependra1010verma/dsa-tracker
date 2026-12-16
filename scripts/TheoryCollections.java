import java.util.*;
import java.nio.file.*;
import java.io.*;
import javax.tools.ToolProvider;

class TheoryCollections {
    static void check(boolean ok){if(!ok)throw new AssertionError();}
    record Port(String name) implements AutoCloseable {
        public void close()throws IOException {throw new IOException(name);}
    }
    static Port decoder() throws IOException {throw new IOException("format");}
    static int pending(){
        try(var r=(AutoCloseable)()->{throw new IllegalStateException("close");}){return 42;}
        catch(RuntimeException e){throw e;}
        catch(Exception e){throw new AssertionError(e);}
    }
    static void compile(String body,boolean accepted)throws Exception{
        var tmp=Files.createTempDirectory("bound-oracle");
        var file=tmp.resolve("Bound.java");
        Files.writeString(file,"import java.util.*; class Bound {void deposit(List<Number> xs){xs.add(2.5);} void move(List<? super Long> sink,List<? extends Long> src){"+body+"}}");
        var errors=new ByteArrayOutputStream();
        int status=ToolProvider.getSystemJavaCompiler().run(null,null,errors,"--release","21","-XDrawDiagnostics",file.toString());
        check(status==(accepted?0:1));
        if(!accepted)check(errors.toString().contains("compiler.err."));
        Files.deleteIfExists(tmp.resolve("Bound.class"));Files.delete(file);Files.delete(tmp);
    }
    record Tag(String id){public int hashCode(){return 1;}}
    record Shipment(int day,int id){}
    static class ChangingKey {
        int id;
        public int hashCode(){return id;}
        public boolean equals(Object other){return other instanceof ChangingKey k&&k.id==id;}
    }
    public static void main(String[] ignored)throws Exception{
        try(var socket=new Port("socket");var reader=decoder()){throw new AssertionError();}
        catch(IOException e){check(e.getMessage().equals("format")&&e.getSuppressed().length==1&&e.getSuppressed()[0].getMessage().equals("socket"));}
        try{pending();throw new AssertionError();}catch(IllegalStateException e){check(e.getMessage().equals("close"));}
        compile("sink.add(src.get(0));",true);
        compile("Long x=sink.get(0);",false);
        compile("src.add(1L);",false);
        compile("deposit(new ArrayList<Integer>());",false);
        check(new ArrayList<>(new LinkedHashSet<>(List.of("Z","A","Z"))).equals(List.of("Z","A")));
        var list=new ArrayList<String>(500);list.add("first");list.add(0,"new");
        check(list.equals(List.of("new","first")));
        var m=new HashMap<Tag,Integer>();m.put(new Tag("a"),4);m.put(new Tag("b"),6);
        check(m.put(new Tag("a"),9)==4&&m.size()==2);
        var unstable=new HashMap<ChangingKey,Integer>();var old=new ChangingKey();unstable.put(old,1);
        old.id=2;var probe=new ChangingKey();probe.id=2;
        check(probe.equals(old));System.out.println("Mutated key lookup, implementation observation only: "+unstable.get(probe));
        var tree=new TreeMap<Shipment,String>(Comparator.comparingInt(Shipment::day));
        tree.put(new Shipment(5,8),"west");tree.put(new Shipment(5,9),"east");
        check(tree.get(new Shipment(5,3)).equals("east")&&tree.size()==1);
        Comparator<Integer> broken=(a,b)->a-b;
        check(broken.compare(Integer.MAX_VALUE,-1)<0&&Integer.compare(Integer.MAX_VALUE,-1)>0);
        var lines=new ArrayList<>(List.of(new StringBuilder("A"),new StringBuilder("B")));
        var view=lines.subList(0,1);lines.set(0,new StringBuilder("C"));check(view.getFirst().toString().equals("C"));
        var nullable=new ArrayList<String>();nullable.add(null);
        var wrapped=Collections.unmodifiableList(nullable);
        try{List.copyOf(wrapped);throw new AssertionError();}catch(NullPointerException expected){}
        var jobs=new ArrayList<>(List.of(4,5,6));var it=jobs.iterator();
        it.next();it.next();it.remove();check(jobs.equals(List.of(4,6)));
        var changed=new ArrayList<>(List.of("A","B"));
        int visits=0;
        for(String name:changed){visits++;changed.remove(name);}
        System.out.println("External change, observed visits on this JDK only: "+visits);
        System.out.println("14 collection probes including two implementation observations");
    }
}
