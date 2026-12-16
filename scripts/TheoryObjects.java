import java.util.*;
import java.util.function.BooleanSupplier;

class TheoryObjects {
    static void check(boolean ok){ if(!ok)throw new AssertionError(); }
    static class Meter { static int total; int local; void hit(){local++;total++;} }
    static class Session {String label;}
    static class Parent {int show(Object s){return 1;}}
    static class Child extends Parent {int show(Object s){return 2;} int show(String s){return 3;}}
    static class Base {static String name(){return "base";} String tag(){return "B";}}
    static class Derived extends Base {static String name(){return "derived";} String tag(){return "D";}}
    static void contracts(){
        Meter a=new Meter(),b=new Meter(); a.hit();b.hit();a.hit();
        check(Meter.total==3&&b.local==1);
        Session x=new Session();var refs=new ArrayList<>(List.of(x,x));refs.set(0,new Session());x.label="paid";
        check(refs.get(0)!=x&&refs.get(1)==x&&refs.get(0).label==null);
        class Buffered {int stored,pending;void save(int n){pending=n;}int read(){return stored;}}
        Buffered file=new Buffered();file.save(9);check(file.read()!=9);
        class Fake {Map<Integer,String> saved=new HashMap<>();
            String send(int key,String data){
                String old=saved.putIfAbsent(key,data);
                return old==null||old.equals(data)?"accepted-"+key:"conflict";
            }
        }
        var fake=new Fake();check(fake.send(3,"x").equals(fake.send(3,"x"))&&fake.send(3,"y").equals("conflict"));
        int[] calls={0},quota={1};
        BooleanSupplier wire=()->++calls[0]>1;
        BooleanSupplier outer=()->quota[0]-->0&&wire.getAsBoolean();
        check(!(outer.getAsBoolean()||outer.getAsBoolean())&&calls[0]==1);
        Map<String,Integer> cache=new HashMap<>();int[] counts={0,0};
        for(int i=0;i<2;i++){counts[0]++;cache.computeIfAbsent("key",k->++counts[1]);}
        check(counts[0]==2&&counts[1]==1);
        check(6<=8&&6>5);
        List<String> result=new ArrayList<>();check(result.add("a"));
        Parent p=new Child();check(p.show("a")==2);
        Base ref=new Derived();check((ref.name()+ref.tag()).equals("baseD"));
    }
    public static void main(String[] args){contracts();System.out.println("Object contract probes passed");}
}
