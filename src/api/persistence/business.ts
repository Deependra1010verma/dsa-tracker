import { scenario, type Lab } from "./scenario.js";
export function business(): Lab[] {
  const model = (name: string, fields: string) => ({
    ["model/" + name + ".java"]:
      "package model;\nimport jakarta.persistence.*;\n@Entity public class " +
      name +
      " { @Id public int id;\n " +
      fields +
      "\n}",
  });
  const tx = (body: string) => "return f.fromTransaction(s->{" + body + "});";
  return [
    {
      key: "staff",
      diagram: "Department 1 → many Employee. An empty department still appears.",
      ddl: "create table department(id int primary key);create table employee(id int primary key,dept int references department,salary int);",
      types: {
        ...model(
          "Department",
          '@OneToMany(mappedBy="dept") public java.util.List<Employee> staff;',
        ),
        ...model(
          "Employee",
          '@ManyToOne @JoinColumn(name="dept") public Department dept; public int salary;',
        ),
      },
      rule: "Project department payroll as [id:sum, …], ascending by department, including empty teams. One read.",
      body: tx(`return s.createQuery("select d.id,coalesce(sum(e.salary),0) from Department d left join d.staff e group by d.id order by d.id",Object[].class).list()
.stream().map(a->a[0]+":"+a[1]).toList().toString();`),
      fault: 'return "[]";',
      cases: [40, 90].map((n) =>
        scenario(
          "insert into department values(1),(2);insert into employee values(1,1,10),(2,1," +
            n +
            ");",
          "[1:" + (10 + n) + ", 2:0]",
        ),
      ),
      reads: [1, 1],
      hint: "Khali department ko bhi zero payroll ke saath dikhao.",
      why: "Compare a scalar projection with an initialized collection for a payroll export.",
    },
    {
      key: "cart",
      diagram: "Customer number → Purchase 1 → many Line items",
      ddl: "create table purchase(id int primary key,customer int);create table line(id int primary key,order_id int references purchase,cents int);",
      types: {
        ...model(
          "Purchase",
          'public int customer; @OneToMany @JoinColumn(name="order_id") public java.util.List<Line> items;',
        ),
        ...model("Line", "public int cents;"),
      },
      rule: "For customer tenant, return newest two purchase totals in descending purchase id order as [id:cents, …]. Limit after aggregation. Include empty orders. One read.",
      body: tx(`return s.createQuery("select p.id,coalesce(sum(l.cents),0) from Purchase p left join p.items l where p.customer=:c group by p.id order by p.id desc",Object[].class)
.setParameter("c",tenant).setMaxResults(2).list().stream().map(a->a[0]+":"+a[1]).toList().toString();`),
      fault: 'return "[]";',
      cases: [1, 2].map((n) =>
        scenario(
          "insert into purchase values(1,1),(2,1),(3,1),(4,2);insert into line values(1,2,10),(2,2," +
            n +
            ");",
          "[3:0, 2:" + (10 + n) + "]",
        ),
      ),
      reads: [1, 1],
      hint: "Pagination parent par hai, joined rows par nahi.",
      why: "Explain why limiting a collection fetch can be expensive. How would you support cursor pagination?",
    },
    {
      key: "plan",
      diagram: "Subscription 1 → 0 or 1 History record · unique cancellation",
      ddl: "create table subscription(id int primary key,state varchar(16));create table history(id int primary key references subscription,day date);",
      types: {
        ...model(
          "Subscription",
          "public enum State {ACTIVE,CANCELLED} @Enumerated(EnumType.STRING) public State state;",
        ),
        ...model(
          "History",
          '@OneToOne @MapsId @JoinColumn(name="id") public Subscription plan; public java.time.LocalDate day;',
        ),
      },
      rule: "Cancel subscription tenant exactly once. Record the date ref in History only on transition. Return CANCELLED or UNCHANGED.",
      body: tx(`var plan=s.find(Subscription.class,tenant);
if(plan.state==Subscription.State.CANCELLED)return "UNCHANGED";
plan.state=Subscription.State.CANCELLED;
var h=new History();h.plan=plan;h.day=java.time.LocalDate.parse(ref);s.persist(h);return "CANCELLED";`),
      fault: 'return "CANCELLED";',
      cases: [
        scenario(
          "insert into subscription values(1,'ACTIVE');",
          "CANCELLED",
          "update subscription set state='CANCELLED';insert into history values(1,'2026-03-20');",
          1,
          "2026-03-20",
        ),
        scenario(
          "insert into subscription values(2,'CANCELLED');insert into history values(2,'2026-01-01');",
          "UNCHANGED",
          "",
          2,
          "2026-02-01",
        ),
      ],
      hint: "Purana cancellation date retry mein badalna nahi chahiye.",
      why: "Contrast a unique transition record with a full append-only event history.",
    },
    {
      key: "library",
      diagram: "Reader ↔ Book through reservation(reader,book). Reader owns the collection.",
      ddl: "create table reader(id int primary key);create table book(id int primary key);create table reservation(reader int references reader,book int references book,primary key(reader,book));",
      types: {
        ...model(
          "Reader",
          '@ManyToMany @JoinTable(name="reservation",joinColumns=@JoinColumn(name="reader"),inverseJoinColumns=@JoinColumn(name="book")) public java.util.Set<Book> books;',
        ),
        ...model("Book", ""),
      },
      rule: "Reserve book amount for reader tenant. Preserve other reservations. Return ADDED or EXISTS.",
      body: tx(
        'return s.find(Reader.class,tenant).books.add(s.getReference(Book.class,amount))?"ADDED":"EXISTS";',
      ),
      fault: 'return "ADDED";',
      cases: [1, 2].map((n) =>
        scenario(
          "insert into reader values(1);insert into book values(1),(2);insert into reservation values(1,2);",
          n === 1 ? "ADDED" : "EXISTS",
          n === 1 ? "insert into reservation values(1,1);" : "",
          1,
          "A",
          n,
        ),
      ),
      hint: "Join table ka owner update karo, shared book ko delete mat karo.",
      why: "When would a reservation with an expiry timestamp deserve its own entity?",
    },
  ];
}
