"""Independent author examples. No application imports or external databases."""
import sqlite3
from itertools import permutations

# Check legal stale write and serialized outcomes, without assuming SQLite has
# the row-locking implementation described in the prompt.
db = sqlite3.connect(":memory:")
db.execute("create table seats(leg text primary key, n int check(n>=0))")
db.executemany("insert into seats values (?,?)", [("A", 1), ("B", 0)])
db.commit()
def remaining():
    return db.execute("select n from seats where leg='A'").fetchone()[0]

reads = [remaining(), remaining()]
for n in reads:
    assert db.execute("update seats set n=? where leg='A'", (n-1,)).rowcount == 1
assert remaining() == 0 and reads == [1,1]
db.rollback()
def book(leg):
    return db.execute("update seats set n=n-1 where n>0 and leg=?", (leg,)).rowcount

assert [book("A"),book("A")] == [1,0]
db.rollback()
assert [book("A"),book("B")] == [1,0]
db.rollback()
assert remaining() == 1

# Duplicate delivery after commit, including an aborted first delivery.
db.executescript("create table ledger(id text primary key, amount int); create table projection(balance int); insert into projection values(0);")
def credit():
    if db.execute("insert into ledger values('E',7) on conflict do nothing").rowcount:
        db.execute("update projection set balance=balance+7")
credit()
db.rollback()
for _ in range(3):
    credit()
    db.commit()
assert db.execute("select sum(amount), balance from ledger, projection").fetchone() == (7,7)

# Independent enumeration of simple paths for the weighted cases.
def paths(sa, ba, cycle=False):
    costs = dict(SA=sa, SB=1, BA=ba, AT=1, BT=9)
    if cycle:
        costs["TB"] = 1
    result = {}
    for length in range(3):
        for mid in permutations("AB",length):
            p = "S"+"".join(mid)+"T"
            if all(p[i:i+2] in costs for i in range(len(p)-1)):
                result[p] = sum(costs[p[i:i+2]] for i in range(len(p)-1))
    return result
assert paths(5,1) == {"SAT":6, "SBT":10, "SBAT":3}
assert min(paths(0,-3).values()) == -1
assert min(paths(5,1,True).values()) == 3 and 1+1+1 > 0
binary = dict(SA=1,SB=0,BA=0)
assert binary["SA"] > binary["SB"]+binary["BA"]

# Same lost reply with or without a committed effect. A miss on a lagging
# replica cannot tell them apart. The expiry case models permitted eviction.
def effects(committed, same_id, hours):
    seen = {"initial"} if committed and hours < 24 else set()
    return int(committed) + int(("initial" if same_id else "new") not in seen)
assert [effects(c, True, 1) for c in [False,True]] == [1,1]
assert effects(True,False,1) == effects(True,True,30) == 2
print("Stale, guarded and rolled-back writes, credit replay, paths and bounded request keys passed.")
