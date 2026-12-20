import { labPath } from "../../api/learning/keyLab";
import { withDetour } from "../continuation";

const util="https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/";
export default function HashGuide() {
  return <section className="key-reading" aria-label="HashMap field guide">
    <h2>How would you use this in a service?</h2>
    <details><summary>One value per key · null and replacement</summary>
      <p>A Map answers “which value belongs to this key?” Use it to recover the receipt for a retry. A second put for an equal key replaces its value and returns the previous value. Use a list of values per key if you need the whole history.</p>
      <pre>{'var fees = new HashMap<String, Integer>();\nfees.put("east", null);\nfees.get("west");          // null\nfees.get("east");          // null\nfees.containsKey("east");  // true'}</pre>
      <p>HashMap permits a null key and null values. A null return alone cannot prove absence. Even putIfAbsent can fill a null mapping.</p>
      <a href={withDetour(labPath+"missing")}>Predict a cached miss</a>
    </details>
    <details><summary>Java contract · equality, collisions and mutation</summary>
      <p>Use == to ask whether two references denote the same object. equals describes logical identity. It must be reflexive, symmetric, transitive, consistent for unchanged state, and false against null. Equal keys need equal, stable hash codes. The converse fails.</p>
      <p>Two invoices can hash to 7. A probe for invoice 42 must still distinguish it from 11. Editing an equality field while the key is stored makes Map behavior unspecified. A record protects its component references but can still hold mutable objects.</p>
      <p lang="hi-Latn">Hash se bucket milti hai. Phir equals se pata chalta hai ki invoice wahi hai ya sirf hash mil raha hai. Naam badle toh receipt nahi badalni chahiye.</p>
      <a href={withDetour(labPath+"build")}>Repair the retry store</a>
    </details>
    <details><summary>OpenJDK 21 · spreading, capacity and tree bins</summary>
      <p>For a non-null key, take h = key.hashCode(). The implementation mixes high bits into low bits with <code>h ^ (h &gt;&gt;&gt; 16)</code>. A null key uses zero. The index is <code>(capacity - 1) &amp; spread</code>. At capacity 16, h = 65,536 becomes 65,537 and selects bucket 1. A candidate still needs a matching stored hash and identity or equality.</p>
      <p>The default load factor is 0.75. With a table of 16, the usual size threshold is 12. A 13th distinct insertion with well-spread keys grows it to 32. An old bin at i splits between i and i + 16 using one more hash bit. A replacement need not grow the size.</p>
      <p>On the ordinary put path, appending to eight entries requests treeification. Below capacity 64 this path resizes instead. A tree does not promise logarithmic searches for every set of colliding keys. These details describe this JDK, beyond the Map contract.</p>
      <p>HashMap get and put are expected constant time with well-distributed hashes. Growth can move many entries. Scans cost capacity plus size. Extra buckets consume memory, and linked or tree nodes add pointers. Prefer <code>HashMap.newHashMap(expectedSize)</code> over guessing a huge capacity.</p>
      <a href={withDetour(labPath+"bins")}>Investigate a hot bucket</a>
    </details>
    <details><summary>Iteration, order and concurrent writers</summary>
      <p>HashMap gives no ordering guarantee. Adding or removing a mapping is structural. Updating an existing value alone is not. Remove through the current iterator or use entrySet().removeIf. Fail-fast exceptions are best effort, never a synchronization strategy.</p>
      <dl>
        <dt>HashMap</dt><dd>Fast lookup with no ordering requirement. Protect concurrent structural writes with external synchronization.</dd>
        <dt>LinkedHashMap</dt><dd>Predictable insertion order by default. Access order is useful for eviction policies. Maintaining links costs memory.</dd>
        <dt>TreeMap</dt><dd>Sorted ranges with logarithmic basic operations. A comparator result of zero identifies the same key, so include a tie-breaker when needed.</dd>
        <dt>ConcurrentHashMap</dt><dd>Concurrent readers and writers. Neither keys nor values may be null. Use an atomic operation like putIfAbsent for a claim. A read followed by a write can race.</dd>
      </dl>
      <p>Interview answer · “I choose the map from the read pattern, ordering and writer model. I define identity before hashing, then test a retry, a collision and a rename. For retries across process crashes I need durable storage.”</p>
      <a href={withDetour(labPath+"race")}>Defend a concurrent design</a>
    </details>
    <details><summary>Sources and version</summary>
      <p>Java SE 21 · {["Map","HashMap","LinkedHashMap","TreeMap","concurrent/ConcurrentHashMap","../lang/Object","List"].map(path=>
        <span key={path}><a href={util+path+".html"} target="_blank" rel="noreferrer">{path.split("/").at(-1)}</a>{" "}</span>)}</p>
      <a href="https://github.com/openjdk/jdk/blob/jdk-21-ga/src/java.base/share/classes/java/util/HashMap.java" target="_blank" rel="noreferrer">OpenJDK 21 GA · HashMap source</a>
    </details>
  </section>;
}
