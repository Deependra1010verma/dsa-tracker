import { business } from "./business.js";
import { scenario, type Lab } from "./scenario.js";
const workers = `try(var workers=Executors.newFixedThreadPool(2)){
   var gate=new CyclicBarrier(2);
   Callable<String> call=()->{gate.await(2,TimeUnit.SECONDS);return f.fromTransaction(s->apply(s,key,amount));};
   var a=workers.submit(call);var b=workers.submit(call);
   var result=new ArrayList<>(List.of(a.get(),b.get())); Collections.sort(result);
   return String.join(":",result)`;
const accept = `static String apply(Session s,Key key,int amount){
   int count=s.createNativeMutationQuery("insert into receipts values(:t,:r,:n,0) on conflict do nothing")
    .setParameter("t",key.tenant).setParameter("r",key.ref).setParameter("n",amount).executeUpdate();
   var receipt=s.find(Receipt.class,key);
   if(count==0)return receipt.cents==amount?"REPLAY":"CONFLICT";
   receipt.queue(new Dispatch());
   return "NEW";
 }`;
const tx = (s: string) => "return f.fromTransaction(s->{" + s + "});";
const report = (having: string, value: string) =>
  tx(
    `var rows=s.createQuery(
    "select r.id.ref,` +
      value +
      ` from Receipt r left join r.jobs j where r.id.tenant=:t group by r.id.ref,r.cents having ` +
      having +
      ` order by r.id.ref",Object[].class)
    .setParameter("t",tenant).list();
    return rows.stream().map(a->a[0]+":"+a[1]).toList().toString();`,
  );
const entity = (name: string, fields: string) => ({
  ["model/" + name + ".java"]:
    "package model;\nimport jakarta.persistence.*;\n@Entity public class " +
    name +
    " { @Id public int id;\n " +
    fields +
    "\n}",
});
export function domains(): Lab[] {
  const labs: Lab[] = [];
  for (const key of ["import", "claim", "audit"]) {
    const fresh = key === "import",
      audit = key === "audit";
    labs.push({
      key,
      rule: fresh
        ? "Race two independent transactions for the same receipt. Only the winner queues one pending dispatch. Report sorted outcomes joined with : and then append :CONFLICT for a retry with amount+1."
        : audit
          ? "Record a payment as a new receipt and a single dispatch in state paid, or preserve existing history on duplicate. Return NEW, REPLAY for identical value or CONFLICT for different amount."
          : "A restart may find a saved receipt. Return NEW, REPLAY for same value or CONFLICT for changed value. Create a pending dispatch only on first insert. Existing receipts must never be requeued.",
      body: fresh
        ? workers + '+":"+f.fromTransaction(s->apply(s,key,amount+1));}'
        : tx("return apply(s,key,amount);"),
      helpers: audit
        ? accept.replace(
            "receipt.queue(new Dispatch());",
            'var event=new Dispatch();event.state="paid";receipt.queue(event);',
          )
        : accept,
      fault: tx('s.persist(new Receipt(key,amount));return "NEW";'),
      writes: fresh ? "insert" : undefined,
      cases: (fresh ? [0, 0] : audit ? [0, 90, 100] : [100, 120, 0]).map((old, i) => {
        const t = i + 1,
          n = i === 1 && fresh ? 230 : 100;
        return scenario(
          "insert into receipts values(9,'A',18,0);" +
            (old ? "insert into receipts values(" + t + ",'A'," + old + ",0);" : ""),
          fresh ? "NEW:REPLAY:CONFLICT" : old ? (old === n ? "REPLAY" : "CONFLICT") : "NEW",
          old
            ? ""
            : "insert into receipts values(" +
                t +
                ",'A'," +
                n +
                ",0);insert into dispatches(tenant,ref,state) values(" +
                t +
                ",'A','" +
                (audit ? "paid" : "pending") +
                "');",
          t,
          "A",
          n,
        );
      }),
      hint: "Retry mein tenant aur reference ke saath amount bhi compare karo.",
      why: "Defend database arbitration versus a read then insert. What happens if the process dies before commit?",
    });
  }
  for (const [key, having, value, rule, a, b] of [
    [
      "reconcile",
      "count(j)<>1",
      "count(j)",
      "Report receipts with other than one delivery as ref:count",
      "[A:2, B:0]",
      "[A:2, C:0]",
    ],
    [
      "gap",
      "count(j)=0",
      "sum(r.cents)",
      "Report outstanding receipts without deliveries as ref:cents",
      "[B:60]",
      "[C:75]",
    ],
    [
      "missing",
      "sum(case when j.state='sent' then 1 else 0 end)=0",
      "count(j)",
      "List receipts without a sent event as ref:attemptCount",
      "[B:0]",
      "[B:1, C:0]",
    ],
  ]) {
    const seed =
      "insert into receipts values(1,'A',50,0),(1,'B',60,0),(2,'C',100,0);insert into dispatches(tenant,ref,state) values(1,'A','sent'),(1,'A','pending');";
    labs.push({
      key,
      rule: rule + " for tenant, sorted by ref in list format with one read.",
      body: report(having, value),
      fault: report("count(j)>0", value),
      reads: [1, 1],
      cases: [
        scenario(seed, a),
        scenario(
          seed +
            "insert into receipts values(1,'C',75,0);insert into dispatches(tenant,ref) values(1,'B');",
          b,
        ),
      ],
      hint: "Missing child ko inner join hata dega. Zero ko kaise ginoge?",
      why: "Compare a grouped projection with loading every child. Where could a filter remove missing rows?",
    });
  }
  labs.push(
    {
      key: "stock",
      diagram: "Product → available units. Two buyers, one SKU.",
      ddl: "create table product(id int primary key,units int check(units>=0));",
      types: entity("Product", "public int units;"),
      rule: "Race two transactions for product id tenant, each requesting amount units. Lock the product for update. Deduct only on success. Join the two sorted results HOLD or MISS with :.",
      body: workers + ";}",
      helpers: `static String apply(Session s,Key k,int n){
  var p=s.find(Product.class,k.tenant,LockModeType.PESSIMISTIC_WRITE);
  if(p.units<n)return "MISS";
  p.units-=n;return "HOLD";
 }`,
      fault: 'return "HOLD:HOLD";',
      reads: [2, 2],
      cases: [1, 3].map((n) =>
        scenario(
          "insert into product values(1," + n + ");",
          n === 1 ? "HOLD:MISS" : "HOLD:HOLD",
          "update product set units=" + (n === 1 ? 0 : 1),
          1,
          "A",
          1,
        ),
      ),
      hint: "Dono buyers same stock dekhen toh oversell ho sakta hai.",
      why: "Contrast row locking with a conditional update. What changes for a multi-SKU cart?",
    },
    {
      key: "bank",
      diagram: "Account 1 → transfer → Account 2",
      ddl: "create table account(id int primary key,balance int check(balance>=0));",
      types: entity("Account", "public int balance;"),
      rule: "Debit account 1 and credit account 2 by amount. Flush the credit first. Roll back both on overdraft (constraint). Report final balances separated by : from a fresh session.",
      body: `try{f.inTransaction(s->{
    s.find(Account.class,2).balance+=amount;s.flush();
    s.find(Account.class,1).balance-=amount;s.flush();
  });}catch(org.hibernate.exception.ConstraintViolationException expected){}
  return f.fromTransaction(s->s.find(Account.class,1).balance+":"+s.find(Account.class,2).balance);`,
      fault: tx('s.find(Account.class,2).balance+=amount;return "ok";'),
      cases: [
        scenario("insert into account values(1,70),(2,10);", "70:10"),
        scenario(
          "insert into account values(1,150),(2,10);",
          "50:110",
          "update account set balance=case id when 1 then 50 else 110 end;",
        ),
      ],
      hint: "Flush ki hui credit commit nahi hui hai.",
      why: "Compare prevalidation with constraint enforcement. Why discard the failed session?",
    },
  );
  return [...labs, ...business()];
}
