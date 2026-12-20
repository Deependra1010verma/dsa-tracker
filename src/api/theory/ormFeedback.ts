export const ormExamples:Record<string,{request:string;source:string;result:string;sql?:string}>={
  "orm66-entities@1": {
    "request": "Implement a serializable @Embeddable Key for int tenant and String ref. Use it as @EmbeddedId. Explain how two tenants can both own A and why a generated dispatch ID is different.",
    "result": "Two Key(1,A) values compare equal with equal hashes. Key(2,A) differs. Access to amount on an uninitialized reference loaded the receipt.",
    "source": "@Embeddable public static class Key implements Serializable {\n    int tenant;\n    String ref;\n    public Key() {}\n    Key(int tenant,String ref){this.tenant=tenant;this.ref=ref;}\n    public boolean equals(Object o) {\n        return o instanceof Key k && tenant==k.tenant && Objects.equals(ref,k.ref);\n    }\n    public int hashCode(){return Objects.hash(tenant,ref);}\n}\n\n@Entity(name=\"Receipt\") @Table(name=\"receipts\")\npublic static class Receipt {\n    @EmbeddedId Key id;\n    @jakarta.persistence.Version int revision;\n    @Column(nullable=false) int cents;\n    @OneToMany(mappedBy=\"receipt\",cascade=CascadeType.PERSIST,orphanRemoval=true)\n    List<Dispatch> jobs=new ArrayList<>();\n    protected Receipt(){}\n    Receipt(Key id,int cents){this.id=id;this.cents=cents;}\n    public int amount(){return cents;}\n    // example associations\n    void queue(Dispatch job) {\n        jobs.add(job);\n        job.receipt=this;\n    }\n    // end\n}\n@Entity(name=\"Dispatch\") @Table(name=\"dispatches\")\npublic static class Dispatch {\n    @Id @GeneratedValue(strategy=GenerationType.SEQUENCE) Long id;\n    @ManyToOne(fetch=FetchType.LAZY,optional=false)\n    @JoinColumns({@JoinColumn(name=\"tenant\",referencedColumnName=\"tenant\"),\n                  @JoinColumn(name=\"ref\",referencedColumnName=\"ref\")})\n    Receipt receipt;\n    public Dispatch(){}\n}\n\nKey k=new Key(1,\"A\");\nassertEquals(k,new Key(1,\"A\"));\nassertNotEquals(k,new Key(2,\"A\"));\nassertEquals(k.hashCode(),new Key(1,\"A\").hashCode());"
  },
  "orm66-context@1": {
    "request": "In one session find receipt (1,A) twice with equal Key values. Clear, then find again. Predict Java reference equality and SELECT count with L2 disabled. Write the assertions.",
    "result": "Two finds used one SELECT. After clear, a second SELECT returned a different instance.",
    "source": "var first=s.find(Receipt.class,k);\nassertSame(first,s.find(Receipt.class,new Key(1,\"A\")));\nassertEquals(1,sql.size());\ns.clear();\nvar second=s.find(Receipt.class,k);\nassertNotSame(first,second);\nassertEquals(2,sql.size());"
  },
  "orm66-states@1": {
    "request": "Detach a managed receipt worth 100, change it to 120 and merge. Edit the detached source to 999. Predict the committed value and show which reference is managed.",
    "result": "The source stayed detached. The managed copy committed 120. Removing a managed reference later left zero tenant 1 rows.",
    "source": "s.detach(second);\nsecond.cents=120;\nReceipt managed=s.merge(second);\nassertFalse(s.contains(second));\nassertTrue(s.contains(managed));\nsecond.cents=999;\nassertEquals(120,managed.cents);\n\n// After commit\nassertEquals(120,scalar(\"select cents from receipts where tenant=1\"));\n\nvar ref=s.getReference(Receipt.class,k);\nassertFalse(Hibernate.isInitialized(ref));\nassertEquals(125,ref.amount());\nassertTrue(Hibernate.isInitialized(ref));\ns.remove(ref);\nassertFalse(s.contains(ref));"
  },
  "orm66-flush@1": {
    "request": "A response formatter changes managed cents from 120 to 140. No repository save occurs. Predict the SQL before and after explicit flush. Show how to observe it using a statement inspector.",
    "result": "The setter produced no immediate SQL. Flush emitted a version-qualified UPDATE.",
    "source": "var r=s.find(Receipt.class,k);\nsql.clear();\nr.cents=140;\nassertTrue(sql.isEmpty());\ns.flush();\nassertTrue(sql.getFirst().startsWith(\"update receipts\"));",
    "sql": "FLUSH update receipts set cents=?,revision=? where ref=? and tenant=? and revision=?"
  },
  "orm66-transactions@1": {
    "request": "After flushing 140 over committed 120, read the row from an independent Read Committed connection. Roll back and read again. Write the verification and identify the service boundary.",
    "result": "A separate connection saw 120 before rollback and 120 afterward. The Java object alone was insufficient evidence.",
    "source": "assertEquals(120,scalar(\"select cents from receipts where tenant=1\"));\ntx.rollback();\nassertEquals(120,scalar(\"select cents from receipts where tenant=1\"));"
  },
  "orm66-associations@1": {
    "request": "Implement Receipt.queue(Dispatch job) for an inverse collection mappedBy receipt and an owning many-to-one with tenant and ref join columns. Predict what happens if only the collection changes.",
    "result": "Three receipts produced four correctly linked dispatch rows. The legacy nullable Purchase fixture also reproduced a missing FK.",
    "source": "void queue(Dispatch job) {\n    jobs.add(job);\n    job.receipt=this;\n}\n\n@Entity(name=\"Receipt\") @Table(name=\"receipts\")\npublic static class Receipt {\n    @EmbeddedId Key id;\n    @jakarta.persistence.Version int revision;\n    @Column(nullable=false) int cents;\n    @OneToMany(mappedBy=\"receipt\",cascade=CascadeType.PERSIST,orphanRemoval=true)\n    List<Dispatch> jobs=new ArrayList<>();\n    protected Receipt(){}\n    Receipt(Key id,int cents){this.id=id;this.cents=cents;}\n    public int amount(){return cents;}\n    // example associations\n    void queue(Dispatch job) {\n        jobs.add(job);\n        job.receipt=this;\n    }\n    // end\n}\n@Entity(name=\"Dispatch\") @Table(name=\"dispatches\")\npublic static class Dispatch {\n    @Id @GeneratedValue(strategy=GenerationType.SEQUENCE) Long id;\n    @ManyToOne(fetch=FetchType.LAZY,optional=false)\n    @JoinColumns({@JoinColumn(name=\"tenant\",referencedColumnName=\"tenant\"),\n                  @JoinColumn(name=\"ref\",referencedColumnName=\"ref\")})\n    Receipt receipt;\n    public Dispatch(){}\n}"
  },
  "orm66-cascade@1": {
    "request": "Receipt R1 owns two dispatches. Remove exactly one from the managed collection, synchronize both sides and flush. Predict the change across all four dispatch rows.",
    "result": "The private child count dropped from four to three while the parent survived.",
    "source": "Receipt r=s.find(Receipt.class,k);\nvar old=r.jobs.removeFirst();\nold.receipt=null;\ns.flush();"
  },
  "orm66-fetch@1": {
    "request": "A detached receipt fails when the serializer calls jobs.size(). Build a Jakarta fetch graph for this lookup and assert initialization inside the transaction. Explain why switching every relationship to EAGER is risky.",
    "result": "Detached access raised LazyInitializationException. This graph loaded R1 and both jobs in one SELECT.",
    "source": "var graph=s.createEntityGraph(Receipt.class);\ngraph.addAttributeNodes(\"jobs\");\nvar r=s.find(Receipt.class,k,Map.of(\"jakarta.persistence.fetchgraph\",graph));\nassertTrue(Hibernate.isInitialized(r.jobs));\nassertEquals(2,r.jobs.size());\n\n// Detached control\nReceipt detached=factory.fromTransaction(s->s.find(Receipt.class,k));\nassertThrows(LazyInitializationException.class,()->detached.jobs.size());",
    "sql": "GRAPH select r1_0.ref,r1_0.tenant,r1_0.cents,r1_0.revision,j1_0.ref,j1_0.tenant,j1_0.id from receipts r1_0 left join dispatches j1_0 on r1_0.ref=j1_0.ref and r1_0.tenant=j1_0.tenant where (r1_0.ref,r1_0.tenant) in ((?,?))"
  },
  "orm66-n-plus-one@1": {
    "request": "Three receipts own four jobs. Predict SELECT count for ordered root loading followed by jobs.size() per receipt without batching. Write the measurement and propose a bounded alternative.",
    "result": "Three parents caused four SELECTs. The separate 100-purchase fixture measured 101 lazy SELECTs versus one fetch join and one grouped projection.",
    "source": "var list=s.createQuery(\"select r from Receipt r where r.id.tenant=2 order by r.id.ref\",Receipt.class).list();\nassertEquals(4,list.stream().mapToInt(r->r.jobs.size()).sum());\nassertEquals(4,sql.size());",
    "sql": "Hibernate lazy · 101 SELECTs · select l1_0.purchase_id,l1_0.id from purchase_lines l1_0 where l1_0.purchase_id=?\nHibernate fetch join · 1 SELECT · select p1_0.id,l1_0.purchase_id,l1_0.id,p1_0.note,p1_0.status,p1_0.version from purchases p1_0 left join purchase_lines l1_0 on p1_0.id=l1_0.purchase_id order by p1_0.id\nHibernate projection · 1 SELECT · select p1_0.id,count(l1_0.id) from purchases p1_0 left join purchase_lines l1_0 on p1_0.id=l1_0.purchase_id group by p1_0.id order by p1_0.id"
  },
  "orm66-fetch-pagination@1": {
    "request": "Return tenant 2 receipts R1 and R2 in ref order with all jobs. R1 has two jobs. Write two queries that page IDs first, then fetch the collections. Keep tenant scope in both.",
    "result": "Two SELECTs returned two roots. R1 retained both jobs.",
    "source": "var ids=s.createQuery(\"select r.id.ref from Receipt r where r.id.tenant=:t order by r.id.ref\",String.class)\n    .setParameter(\"t\",2).setMaxResults(2).list();\nvar page=s.createQuery(\"select r from Receipt r left join fetch r.jobs where r.id.tenant=:t and r.id.ref in :refs order by r.id.ref\",Receipt.class)\n    .setParameter(\"t\",2).setParameter(\"refs\",ids).list();\nassertEquals(2,page.size());\nassertEquals(2,page.getFirst().jobs.size());"
  },
  "orm66-queries@1": {
    "request": "Build a typed Criteria query returning Summary(String ref,int cents) for tenant 2 in ascending ref order. Explain the equivalent JPQL and how a native query differs.",
    "result": "The Criteria projection produced R1 100, R2 200 and R3 300 in order.",
    "source": "var cb=s.getCriteriaBuilder();\nvar q=cb.createQuery(Summary.class);\nvar r=q.from(Receipt.class);\nq.select(cb.construct(Summary.class,r.get(\"id\").get(\"ref\"),r.get(\"cents\")))\n .where(cb.equal(r.get(\"id\").get(\"tenant\"),2))\n .orderBy(cb.asc(r.get(\"id\").get(\"ref\")));\nassertEquals(List.of(new Summary(\"R1\",100),new Summary(\"R2\",200),\n    new Summary(\"R3\",300)),s.createQuery(q).list());"
  },
  "orm66-bulk@1": {
    "request": "Load (1,A) at 120, bulk-update to 125 with Hibernate mutation HQL, then read through the old reference. Write a safe refresh sequence and check the affected count.",
    "result": "One row changed. The old reference still held 120 and a fresh find read 125.",
    "source": "var loaded=s.find(Receipt.class,k);\nint n=s.createMutationQuery(\"update Receipt r set r.cents=125 where r.id=:k\")\n    .setParameter(\"k\",k).executeUpdate();\nassertEquals(1,n);\nassertEquals(120,loaded.cents);\ns.clear();\nassertEquals(125,s.find(Receipt.class,k).cents);"
  },
  "orm66-locking@1": {
    "request": "Two sessions load the same version at 100. First commits 110, second attempts 120. Write a deterministic interleaving and check the surviving row. Explain when to use PESSIMISTIC_WRITE.",
    "result": "The stale flush threw OptimisticLockException. A separate JDBC read returned 110. The existing pessimistic fixture also rejected a competing NOWAIT lock.",
    "source": "try(var a=factory.openSession();var b=factory.openSession()){\n    var ta=a.beginTransaction();var tb=b.beginTransaction();\n    var first=a.find(Receipt.class,k);\n    var stale=b.find(Receipt.class,k);\n    first.cents=110;\n    ta.commit();\n    stale.cents=120;\n    assertThrows(OptimisticLockException.class,b::flush);\n    tb.rollback();\n}"
  },
  "orm66-batching@1": {
    "request": "Insert ten assigned-key receipts with Hibernate JDBC batch size four. Flush and clear every four and handle the tail. Predict executeBatch calls and committed rows.",
    "result": "Ten inserts made three JDBC executeBatch calls with size four. All ten rows committed. No network round-trip count was inferred.",
    "source": "for(int i=1;i<=10;i++){\n    s.persist(new Receipt(new Key(3,\"K\"+i),i));\n    if(i%4==0){s.flush();s.clear();}\n}\ns.flush();\ns.clear();"
  },
  "orm66-cache@1": {
    "request": "Load R1 twice per session in two fresh sessions with L2 disabled. Count SELECTs and explain why identical Java references inside one session do not imply a shared object cache.",
    "result": "Four find calls in two contexts executed two SELECTs with L2 off. No L2 hit rate was measured.",
    "source": "for(int i=0;i<2;i++) factory.inTransaction(s->{\n    var r=s.find(Receipt.class,k);\n    assertSame(r,s.find(Receipt.class,k));\n});\nassertEquals(2,sql.size());"
  },
  "orm66-pool@1": {
    "request": "Configure a two-connection HikariCP pool with a 500 ms acquisition timeout. Hold both leases, attempt a third, then return both and prove a fresh checkout succeeds. Separate acquisition from statement timeout.",
    "result": "With two active leases the third acquisition timed out. A subsequent checkout succeeded and active leases returned to zero.",
    "source": "try(var a=pool.getConnection();var b=pool.getConnection()){\n    assertEquals(2,pool.getHikariPoolMXBean().getActiveConnections());\n    assertThrows(SQLTransientConnectionException.class,()->{\n        try(var ignored=pool.getConnection()){fail(\"third lease granted\");}\n    });\n}\ntry(var next=pool.getConnection()){assertTrue(next.isValid(1));}\n\n// Pool setup\nvar cfg=new HikariConfig();\ncfg.setDataSource(db.getPostgresDatabase());\ncfg.setMaximumPoolSize(2);\ncfg.setMinimumIdle(0);\ncfg.setConnectionTimeout(500);\npool=new HikariDataSource(cfg);"
  },
  "orm66-import@1": {
    "request": "Implement accept(Session s, Input dto) for validated tenant, ref and positive cents. Atomically claim a PostgreSQL key, classify exact retries and amount conflicts, and persist one pending Dispatch only for a new claim. Caller owns the transaction. Test a crash and two concurrent workers.",
    "result": "An injected failure after flush left no payment or job. Parallel submissions returned NEW and REPLAY. A changed amount returned CONFLICT. Tenant 5 independently accepted A.",
    "source": "static String accept(Session s,Input dto){\n    if(dto.cents()<=0 || dto.ref()==null || dto.ref().isBlank()) return \"INVALID\";\n    int n=s.createNativeMutationQuery(\"\"\"\n        insert into receipts(tenant,ref,cents,revision)\n        values(:t,:ref,:c,0) on conflict(tenant,ref) do nothing\n        \"\"\").setParameter(\"t\",dto.tenant()).setParameter(\"ref\",dto.ref())\n        .setParameter(\"c\",dto.cents()).executeUpdate();\n    var r=s.find(Receipt.class,new Key(dto.tenant(),dto.ref()));\n    if(n==0) return r.cents==dto.cents()?\"REPLAY\":\"CONFLICT\";\n    var job=new Dispatch();\n    r.queue(job);\n    s.persist(job);\n    return \"NEW\";\n}\n\n@Test void importAndRepair() throws Exception {\n    var input=new Input(4,\"A\",100);\n    assertThrows(IllegalStateException.class,()->factory.inTransaction(s->{\n        accept(s,input); s.flush(); throw new IllegalStateException(\"interrupted\");\n    }));\n    assertEquals(0,scalar(\"select count(*) from receipts where tenant=4\"));\n    assertEquals(0,scalar(\"select count(*) from dispatches where tenant=4\"));\n    var gate=new CyclicBarrier(2);\n    try(var workers=Executors.newFixedThreadPool(2)){\n        Callable<String> submit=()->factory.fromTransaction(s->{\n            try {gate.await(3,TimeUnit.SECONDS);}\n            catch(Exception e){throw new IllegalStateException(e);}\n            return accept(s,input);\n        });\n        var a=workers.submit(submit);var b=workers.submit(submit);\n        assertEquals(Set.of(\"NEW\",\"REPLAY\"),Set.of(a.get(6,TimeUnit.SECONDS),b.get(6,TimeUnit.SECONDS)));\n    }\n    factory.inTransaction(s->{\n        assertEquals(\"INVALID\",accept(s,new Input(4,\"A\",0)));\n        assertEquals(\"CONFLICT\",accept(s,new Input(4,\"A\",101)));\n        assertEquals(\"NEW\",accept(s,new Input(5,\"A\",100)));\n    });\n    assertEquals(1,scalar(\"select count(*) from dispatches where tenant=4\"));\n    assertEquals(1,scalar(\"select count(*) from dispatches where tenant=5\"));\n    assertEquals(1,scalar(\"select count(*) from receipts where tenant=4\"));\n}"
  },
  "orm66-reconcile@1": {
    "request": "For tenant 4 report only receipt refs having zero or multiple jobs. Return ref and count in ref order in one query. Do not initialize jobs in a loop. Test zero, one and two jobs and exclude another tenant.",
    "result": "A grouped left join used one SELECT. A valid receipt with exactly one job was omitted. B returned zero and C returned two. Tenant 5 was excluded.",
    "source": "sql.clear();\nvar exceptions=factory.fromTransaction(s->s.createQuery(\"\"\"\n    select r.id.ref, count(j)\n    from Receipt r left join r.jobs j\n    where r.id.tenant=:t\n    group by r.id.ref having count(j)<>1\n    order by r.id.ref\n    \"\"\",Object[].class).setParameter(\"t\",4).list());\nassertEquals(2,exceptions.size());\nassertArrayEquals(new Object[]{\"B\",0L},exceptions.get(0));\nassertArrayEquals(new Object[]{\"C\",2L},exceptions.get(1));\nassertEquals(1,sql.size());",
    "sql": "RECONCILE select r1_0.ref,count(j1_0.id) from receipts r1_0 left join dispatches j1_0 on r1_0.ref=j1_0.ref and r1_0.tenant=j1_0.tenant where r1_0.tenant=? group by r1_0.ref having count(j1_0.id)<>1 order by r1_0.ref"
  }
};
