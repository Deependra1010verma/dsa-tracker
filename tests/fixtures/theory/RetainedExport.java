// Java 21. Enumerates only modeled roots; test handles are outside the model.
import java.util.*;
public class RetainedExport {
    static final class Job { Buffer buffer; }
    static final class Buffer { Job owner; }
    static final class Registry { static Job latest; }

    static String visit(Job request, Job alias) {
        var queue = new ArrayDeque<Object>();
        for (var root : new Job[]{request, alias, Registry.latest})
            if (root != null) queue.add(root);
        Set<Object> seen = Collections.newSetFromMap(new IdentityHashMap<>());
        while (!queue.isEmpty()) {
            Object node = queue.remove();
            if (!seen.add(node)) continue;
            if (node instanceof Job j && j.buffer != null) queue.add(j.buffer);
            if (node instanceof Buffer b && b.owner != null) queue.add(b.owner);
        }
        return Integer.toString(seen.size());
    }

    static void run(boolean publish) {
        var sizes = new ArrayList<String>();
        Job request = null, alias = null;
        sizes.add(visit(request, alias));
        request = new Job();
        sizes.add(visit(request, alias));
        alias = request;
        if (alias != request) throw new AssertionError("alias identity");
        sizes.add(visit(request, alias));
        request.buffer = new Buffer();
        request.buffer.owner = request;
        sizes.add(visit(request, alias));
        if (publish) Registry.latest = request;
        sizes.add(visit(request, alias));
        request = null;
        if (alias.buffer.owner != alias) throw new AssertionError("back edge");
        sizes.add(visit(request, alias));
        alias = null; // the modeled method returns
        sizes.add(visit(request, alias));
        Registry.latest = null;
        sizes.add(visit(request, alias));
        String expected = publish ? "0 1 1 2 2 2 2 0" : "0 1 1 2 2 2 0 0";
        String actual = String.join(" ", sizes);
        if (!actual.equals(expected)) throw new AssertionError(actual);
        System.out.println((publish ? "registry " : "local ") + actual);
    }
    public static void main(String[] args) { run(true); run(false); }
}
