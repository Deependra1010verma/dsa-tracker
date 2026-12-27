export const systemsTracks = [
  [
    "os",
    "Operating Systems",
    20,
    `
processes|Processes and address spaces|Explain ownership and isolation across running programs|infographic|foundation|
syscalls|System calls and privilege|Trace a user-code request across the kernel boundary|trace|foundation|processes
threads|Threads and shared memory|Identify state shared by threads within a process|comparison|foundation|processes
scheduling|Scheduling and context switches|Compare response time and throughput on a small schedule|simulation|practical|threads,syscalls
context|Context switch state|Identify preserved execution state during a thread switch|trace|practical|scheduling
vm|Virtual memory|Separate virtual addresses from physical pages|infographic|foundation|processes
paging|Page tables and TLB|Trace a translation and explain a TLB miss|simulation|advanced|vm
faults|Page faults and replacement|Classify demand paging and invalid access|simulation|advanced|paging
memory-mapping|File mapping and caching|Explain what changes when an application maps a file|trace|advanced|paging,files
files|Files and descriptors|Explain handle ownership and closing semantics|code|foundation|syscalls
filesystem|Filesystem and metadata|Relate paths and metadata to stored file blocks|infographic|practical|files
sync|Mutexes and semaphores|Choose mutual exclusion or admission control|comparison|practical|threads
conditions|Condition variables|Wait for a predicate and recheck on wakeup|simulation|advanced|sync
deadlock|Deadlocks and lock order|Find a wait cycle and remove one necessary condition|simulation|advanced|sync
io|Blocking and nonblocking I/O|Trace a thread waiting and a readiness-driven alternative|comparison|practical|files
ipc|Interprocess communication|Choose a pipe socket or shared memory for an exchange|comparison|practical|processes,files
signals|Signals and process lifecycle|Explain graceful interruption and child process cleanup|trace|practical|syscalls
containers|Namespaces and cgroups|Distinguish visibility isolation from resource limits|infographic|practical|processes,vm
observability|Diagnosing CPU memory and I/O|Choose an observable before proposing a fix|story|practical|scheduling,vm,io
os-interview|OS debugging interview|Reason about a service that slows under concurrent load|interview|advanced|deadlock,observability
`,
  ],
  [
    "net",
    "Computer Networks",
    20,
    `
layers|Layering and encapsulation|Map application messages to transport and packet boundaries|infographic|foundation|
url|URLs and origins|Identify the scheme host port and path of a request|micro|foundation||click
ip|IP and routing|Explain how a packet is forwarded across networks|trace|foundation|layers
cidr|CIDR and subnetting|Compute a subnet membership match|simulation|practical|ip
lan|Link-layer delivery|Distinguish local next-hop delivery from IP routing|comparison|practical|ip
nat|NAT and port mapping|Trace source address and port translation|trace|practical|ip,lan
dns|DNS resolver path|Follow a cold name lookup and identify the cache boundary|simulation|practical|url,ip|click
dns-cache|DNS cache and negative answers|Differentiate unexpired cached records from name-not-found|simulation|practical|dns|click
transport|TCP versus UDP|Choose a transport given reliability and ordering needs|comparison|practical|ip
tcp|TCP connection establishment|Explain what connection setup establishes|trace|practical|transport|click
tcp-loss|TCP loss and flow control|Distinguish retransmission flow control and congestion control|simulation|advanced|tcp
http|HTTP requests and responses|Trace a request for a resource and interpret its response|trace|foundation|url|click
tls|TLS and HTTPS identity|Separate transport connection from server authentication|trace|practical|tcp,http|click
http-cache|HTTP cache and validation|Choose an expiry or conditional validation strategy|simulation|practical|http
http-versions|HTTP versions and multiplexing|Compare protocol framing and head-of-line effects|comparison|advanced|tcp,http
proxies|Forward and reverse proxies|Place a proxy relative to clients and backends|infographic|practical|http
load-balancing|Network load balancing|Choose a routing and health-check policy|simulation|advanced|proxies
websocket|WebSocket and SSE|Choose bidirectional or server-to-client delivery|comparison|practical|http
timeouts|Time budgets and retries|Budget time across connections and requests|story|practical|http,tcp
net-interview|End-to-end network interview|Isolate a failure across DNS transport TLS and HTTP|interview|advanced|dns,tls,http,timeouts,load-balancing
`,
  ],
] as const;
