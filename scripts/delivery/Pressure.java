import java.util.ArrayList;

// Run only as a disposable child with -Xmx24m. No host or container limit changes.
class Pressure {
    public static void main(String[] args) {
        int count = Integer.parseInt(args[0]);
        if (count < 1 || count > 32) throw new IllegalArgumentException();
        var blocks = new ArrayList<byte[]>();
        for (int i=0; i<count; i++) blocks.add(new byte[1024*1024]);
        System.out.println("retainedMiB="+blocks.size());
    }
}
