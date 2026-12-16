import java.util.*;
import java.util.function.Supplier;
import java.io.*;

// Fixed server-author oracles. These programs never accept user input.
class TheoryCalls {
    static void require(boolean condition){if(!condition) throw new AssertionError();}
    static class Worker {
        int attempts=8;
        void run(int attempts){
            {int saved=attempts++; this.attempts=saved;}
            require(this.attempts==2 && attempts==3);
        }
    }
    static Supplier<String> capture(){
        {StringBuilder buf=new StringBuilder("x");return ()->buf.toString();}
    }
    static List<Integer> sanitize(List<Integer> q){q.removeFirst();return List.of(8);}
    static int entries;
    static int log(){entries++;return 4;}
    static int fail(){throw new IllegalStateException();}
    static int resolve(int a,int b){throw new AssertionError("unreachable");}
    static void test(String suffix){
        String value="A"+suffix;
        require(value!="AB" && value.equals("AB"));
    }
    static class Stream implements AutoCloseable {
        public void close() throws IOException {throw new IOException("close");}
    }
    public static void main(String[] unused){
        int n=6;int[] r={6};int k=n;int[] s=r;k--;s[0]--;
        require(n==6 && r[0]==5);
        int[][] original={{7}};var copy=original.clone();
        copy[0][0]=9;copy[0]=new int[]{4};
        require(original[0][0]==9&&copy[0][0]==4);
        new Worker().run(2);
        require(capture().get().equals("x"));
        var q=new ArrayList<>(List.of(2,3));sanitize(q);
        require(q.equals(List.of(3)));
        int account=12;
        try{account=resolve(log(),fail());throw new AssertionError();}catch(IllegalStateException expected){}
        require(account==12&&entries==1);
        var map=new HashMap<String,Integer>();map.put("x",null);
        try{int attempts=map.getOrDefault("x",3)+1;throw new AssertionError();}catch(NullPointerException expected){}
        Integer stored=null;boolean use=true;
        try{Integer answer=use?stored:7;throw new AssertionError();}catch(NullPointerException expected){}
        test("B");
        String value=new String("GO");value.replace('G','N');String t=value.intern();
        require(value.equals("GO")&&t=="GO");
        var b=new StringBuilder("xy");var snapshots=new ArrayList<String>();snapshots.add(b.toString());
        b.setLength(0); b.append("z");snapshots.add(b.toString());
        require(snapshots.equals(List.of("xy","z")));
        b.setLength(0); snapshots.clear();
        for(int i=0;i<4;i++)snapshots.add(b.append('x').toString());
        require(snapshots.stream().mapToInt(String::length).sum()==10);
        var error=new NumberFormatException();
        try{try{throw error;}catch(NumberFormatException e){throw new IllegalArgumentException("bad input",e);}}
        catch(IllegalArgumentException problem){require(problem.getCause()==error);}
        try(var stream=new Stream()){throw new IOException("read");}
        catch(IOException e){require(e.getMessage().equals("read")&&e.getSuppressed().length==1&&e.getSuppressed()[0].getMessage().equals("close")&&e.getCause()==null);}
        System.out.println("14 independent and delayed Java outcomes passed");
    }
}
