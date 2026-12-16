import java.util.*;
import java.lang.ref.WeakReference;

// Author-only contract probes. No reliance on System.gc, timing or a live provider.
class TheoryBoundaries {
    static void require(boolean ok) { if (!ok) throw new AssertionError(); }
    static final Map<Object,String> liveService = new HashMap<>();
    static WeakReference<Object> finish() {
        Object request = new Object();
        liveService.put(request,"complete");
        return new WeakReference<>(request);
    }
    interface Charge { boolean confirmed(); }
    record Ticket(String id, boolean processed) {}
    interface Readable { String read(); }
    interface Writable extends Readable { void append(String text); }
    static class Archive implements Readable { public String read(){return "frozen";} }
    enum Old {NEW,PAID}
    enum Current {NEW,REVIEW,PAID}
    interface Quotes { int cents(); }
    record Vendor1(int cost) {}
    record Vendor2(String amount) {}
    static int checkout(Quotes port) {return Math.addExact(300,port.cents());}
    static final Map<String,String> timeline=new HashMap<>();
    static String recordDelivery(String id,String payload){
        return timeline.compute(id,(key,old)->{
            if(old!=null&&!old.equals(payload))throw new IllegalArgumentException();
            return payload;
        });
    }
    public static void main(String[] unused) throws Exception {
        var ref=finish();
        require(ref.get()!=null&&liveService.containsKey(ref.get()));
        liveService.clear();
        require(liveService.isEmpty()); // No guarantee about the time of reclamation.
        var queue=new ArrayList<Ticket>();
        Charge premature=()->queue.add(new Ticket("A",false));
        require(premature.confirmed()&&!queue.getFirst().processed());
        Writable broken=new Writable(){
            public String read(){return "frozen";}
            public void append(String s){throw new UnsupportedOperationException();}
        };
        try{broken.append("ok");throw new AssertionError();}catch(UnsupportedOperationException expected){}
        require(!Writable.class.isAssignableFrom(Archive.class)&&new Archive().read().equals("frozen"));
        require(Current.values()[Old.PAID.ordinal()]==Current.REVIEW);
        var codes=Map.of("P",Current.PAID,"N",Current.NEW,"R",Current.REVIEW);
        require(codes.get("P")==Current.PAID&&!codes.containsKey("other"));
        require(checkout(()->new Vendor1(125).cost())==425);
        require(checkout(()->Integer.parseInt(new Vendor2("125").amount()))==425);
        require(Arrays.equals(TheoryBoundaries.class.getDeclaredMethod("checkout",Quotes.class).getParameterTypes(),new Class<?>[]{Quotes.class}));
        var blind=new ArrayList<>(List.of("A"));blind.add("A");require(blind.size()==2);
        require(recordDelivery("A","done").equals(recordDelivery("A","done"))&&timeline.size()==1);
        try{recordDelivery("A","failed");throw new AssertionError();}catch(IllegalArgumentException expected){}
        require(timeline.get("A").equals("done"));
        System.out.println("Six Java/OOP boundary probes passed");
    }
}
