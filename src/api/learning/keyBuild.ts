// Only trusted examples are run by the offline content verifier. No application endpoint executes source.
const broken=`  record Key(String tenant, String id, String display) {}
  final Map<Key,String> receipts = new HashMap<>();
  String accept(String tenant, String id, String display, String receipt) {
    var key = new Key(tenant, id, display);
    receipts.put(key, receipt);
    return receipts.get(key);
  }`;
const repaired=`  record Key(String tenant, String id) {
    Key {
      if (tenant == null || tenant.isBlank() || id == null || id.isBlank())
        throw new IllegalArgumentException();
    }
    // Explicit so that the collision fixture is reproducible.
    public int hashCode() { return 31 * tenant.hashCode() + id.hashCode(); }
  }
  record Value(String display, String receipt) {}
  final Map<Key,Value> receipts = new HashMap<>();
  String accept(String tenant, String id, String display, String receipt) {
    var key = new Key(tenant, id);
    var prior = receipts.get(key);
    var first = prior == null ? Objects.requireNonNull(receipt) : prior.receipt();
    receipts.put(key, new Value(display, first));
    return first;
  }`;
const regional=`  record Row(String tenant, String region, String id) {
    Row {
      if (tenant == null || tenant.isBlank() || region == null || region.isBlank()
          || id == null || !id.matches("[A-Za-z0-9]+"))
        throw new IllegalArgumentException();
      id = id.toUpperCase(Locale.ROOT);
    }
  }
  final Map<Row,String> rows = new HashMap<>();
  String ingest(String tenant, String region, String id, String payload) {
    var key = new Row(tenant, region, id);
    rows.putIfAbsent(key, Objects.requireNonNull(payload));
    return rows.get(key);
  }`;
const guidedTests=`    var a = new Key("t", "Aa");
    var copy = new Key("t", new String("Aa"));
    check(a != copy && a.equals(copy) && a.hashCode() == copy.hashCode(), "equality");
    var b = new Key("t", "BB");
    check(!a.equals(b) && a.hashCode() == b.hashCode(), "collision setup");
    m.accept("t", "Aa", "Lee", "A");
    m.accept("t", "BB", "Lee", "B");
    check(m.receipts.size()==2 && m.receipts.get(b).receipt().equals("B"), "collision");
    check(m.accept("u", "Aa", "Lee", "C").equals("C") && m.receipts.size()==3, "tenant");
    check(m.accept("t", "Aa", "Lee", "D").equals("A"), "retry");
    m.accept("t", "Aa", "Li", "E");
    check(m.receipts.size()==3 && m.receipts.get(copy).equals(new Value("Li", "A")), "edit");
    reject(() -> m.accept("t", " ", "Li", "F"));
    reject(() -> m.accept(null, "id", "Li", "G"));`;
const soloTests=`    check(m.ingest("t", "east", "i01", "first").equals("first"), "initial");
    check(m.ingest("t", "east", "I01", "copy").equals("first"), "case");
    check(m.ingest("t", "west", "I01", "west").equals("west"), "region");
    check(m.ingest("T", "east", "I01", "other").equals("other"), "tenant");
    check(m.ingest("t", "east", "I1", "short").equals("short"), "zeroes");
    check(m.ingest("t", "east", "I01", "again").equals("first"), "retry");
    reject(() -> m.ingest("t", "east", "i 01", "bad"));
    reject(() -> m.ingest("t", null, "x", "bad"));
    reject(() -> m.ingest("t", "east", "é", "bad"));`;
function program(body:string,tests:string) {
  return `import java.util.*;

class Main {
${body}
  static void check(boolean ok, String label) {
    if (!ok) throw new AssertionError(label);
  }
  static void reject(Runnable action) {
    try { action.run(); } catch (IllegalArgumentException expected) { return; }
    throw new AssertionError("invalid input accepted");
  }
  public static void main(String[] args) {
    Main m = new Main();
${tests}
    System.out.println("All checks passed");
  }
}`;
}
export const programs={
  build:{
    prompt:"An import service retries a request after a timeout. The same tenant and request ID must keep the first receipt, even after a rename. Diagnose both bugs in the current implementation. Replace its body with an immutable Key(tenant, id), a Value(display, receipt) and a receipts map. Reject null or blank IDs and tenants. Use 31 × tenant.hashCode() + id.hashCode() to force a reproducible collision. Assume a single writer and non-null receipts.",
    broken,starter:program('  // Replace this section with Key, Value, receipts and accept.',guidedTests),
    solution:program(repaired,guidedTests),
    hints:["Does changing display create a different request? What does the second put overwrite?","Read the existing receipt before updating the display. Aa and BB collide as Java strings."],
    feedback:"Keep editable metadata in the value. The two colliding IDs need different entries. The same logical request keeps its original receipt. A local map alone cannot protect a retry after a restart.",
  },
  solo:{
    prompt:"Implement ingest from scratch for a single-threaded importer. IDs are now unique per tenant and region. Both scopes are case-sensitive and nonblank. IDs accept only ASCII letters and digits, compare case-insensitively and retain leading zeroes. Reject invalid keys with IllegalArgumentException. Assume non-null payloads. The first payload wins. Return the retained payload. Explain how you would handle conflicting rows during migration.",
    starter:program('  // Implement String ingest(String tenant, String region, String id, String payload)',soloTests),
    solution:program(regional,soloTests),
    hints:["Write down which inputs may change without creating a new identity.","Validate the raw ID before folding with Locale.ROOT. Reindex old rows and quarantine ambiguous merges."],
    feedback:"Normalize one component at the boundary. Folding the tenant would merge customers. Rebuild the index from the authoritative rows, record conflicts and choose a deterministic winner before switching reads.",
  },
};
export const faultyRetry=program(broken,`    m.accept("t","1","Lee","A");
    check(m.accept("t","1","Li","B").equals("A"), "lost first receipt");`);
