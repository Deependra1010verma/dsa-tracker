// Small standalone examples shared with the author-side Java 21 verifier.
export const investigations:Record<string,{name:string;steps:string[];code:string}>={
  "java:incident":{
    name:"StalledImport",
    steps:[
      "Save as StalledImport.java. Run java -Xmx64m StalledImport.java on Java 21. The invalid row prints its stack first. Break at parse with a debugger and inspect the field count.",
      "Compare the two worker snapshots and queue sizes. Which thread would have to start the pending task? Remove the nested wait and check that the same worker can finish.",
    ],
    code:`import java.util.concurrent.*;

class StalledImport {
  static int parse(String row) {
    String[] fields = row.split(",");
    return Integer.parseInt(fields[1]);
  }

  public static void main(String[] args) throws Exception {
    try { parse("A,"); }
    catch (RuntimeException e) { e.printStackTrace(System.out); }
    var pool = (ThreadPoolExecutor) Executors.newFixedThreadPool(1,
        Thread.ofPlatform().name("import-lab").factory());
    var queued = new CountDownLatch(1);
    try {
      var parent = pool.submit(() -> {
        var child = pool.submit(() -> parse("A,7"));
        queued.countDown();
        return child.get(5, TimeUnit.SECONDS);
      });
      if (!queued.await(2, TimeUnit.SECONDS)) throw new AssertionError();
      for (int i=0; i<2; i++) {
        Thread.sleep(100); // sample interval only
        System.out.println("pending=" + pool.getQueue().size());
        Thread.getAllStackTraces().forEach((t,frames) -> {
          if (t.getName().equals("import-lab"))
            for (var frame : frames) System.out.println(frame);
        });
      }
      parent.cancel(true);
    } finally {
      pool.shutdownNow();
      pool.awaitTermination(2, TimeUnit.SECONDS);
    }
  }
}`,
  },
  "java:heaplab":{
    name:"ListenerLab",
    steps:[
      "Save as ListenerLab.java. Run java -Xmx64m ListenerLab.java in a disposable directory with free disk space. It writes one live heap dump of synthetic data to a new file and prints the path.",
      "In a heap analyzer locate ListenerLab.listeners. Follow one captured byte array to a GC root. Compare shallow and retained size. Predict what changes if you remove each callback in finally, then rerun in a fresh directory. Delete both dumps after inspection.",
    ],
    code:`import java.util.*;
import java.lang.management.ManagementFactory;
import com.sun.management.HotSpotDiagnosticMXBean;

class ListenerLab {
  static final List<Runnable> listeners = new ArrayList<>();
  static void register() {
    byte[] body = new byte[4096];
    listeners.add(() -> Arrays.hashCode(body));
  }
  public static void main(String[] args) throws Exception {
    for (int i=1; i<=64; i++) {
      register();
      if (i%32==0) System.out.println("hooks=" + listeners.size());
    }
    var file = java.nio.file.Path.of("listeners.hprof").toAbsolutePath();
    ManagementFactory.getPlatformMXBean(HotSpotDiagnosticMXBean.class)
        .dumpHeap(file.toString(), true);
    System.out.println(file);
  }
}`,
  },
};
