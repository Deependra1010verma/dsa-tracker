"""Author fixtures. No application imports, connections or learner input."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from itertools import groupby, product
from tempfile import TemporaryDirectory
from threading import Barrier, Lock
import heapq
import sqlite3


def prefixes(a):
    p = [0]
    for x in a:
        p.append(p[-1]+x)
    return p


def limited(a, limit):
    p, seen, total = prefixes(a), Counter(), 0
    for j in range(1, len(p)):
        seen[p[j-1]] += 1
        if j > limit:
            seen[p[j-limit-1]] -= 1
        total += seen[p[j]]
    return total


def sorted_pairs(a):
    return sum(k*(k-1)//2 for k in
               (len(list(g)) for _, g in groupby(sorted(prefixes(a)))))


def sweep(trips):
    change = Counter()
    for s, e, w in trips:
        change[s] += w
        change[e] -= w
    load, best, at = 0, 0, None
    for t in sorted(change):
        load += change[t]
        if load > best:
            best, at = load, t
    return best, at


def heap_peak(trips):
    active = []
    load, best, at = 0, 0, None
    for s, e, w in sorted(trips):
        while active and active[0][0] <= s:
            load -= heapq.heappop(active)[1]
        heapq.heappush(active, (e,w))
        load += w
        if load > best:
            best, at = load, s
    return best, at


def online():
    arrays = windows = batches = 0
    for size in range(8):
        for a in product((-1,0,1),repeat=size):
            arrays += 1
            for limit in range(size+2):
                windows += 1
                count = sum(sum(a[i:j]) == 0 for i in range(size)
                            for j in range(i+1,min(size,i+limit)+1))
                assert limited(a,limit) == count
            assert sorted_pairs(a) == count
    assert sorted_pairs([3,-3,0]) == 3
    assert limited([0,0,0],2) == 5
    assert limited([0]*200000,200000) == 20_000_100_000
    possibilities = [(i,j,w) for i in range(4) for j in range(i+1,5) for w in (1,3)]
    for size in range(4):
        for trips in product(possibilities,repeat=size):
            batches += 1
            demand = [sum(w for s,e,w in trips if s <= t < e) for t in range(5)]
            expected = (max(demand),demand.index(max(demand)) if trips else None)
            assert sweep(trips) == heap_peak(trips) == expected
    assert sweep([(0,3,2),(3,5,4),(1,4,2)]) == (6,3)
    assert sweep([(0,10**9,100000)]*200000) == (20_000_000_000,0)
    print(arrays, "arrays,", windows, "window comparisons,", batches, "trip batches")


def race(left,right):
    gate = Barrier(2)
    def invoke(f):
        gate.wait(timeout=5)
        return f()
    with ThreadPoolExecutor(2) as pool:
        futures = [pool.submit(invoke,f) for f in (left,right)]
        return tuple(f.result(timeout=8) for f in futures)


class Desk:
    def __init__(self):
        self.lock, self.items, self.index = Lock(), {}, {}

    def hold(self,item,user,now):
        with self.lock:
            old = self.items.get(item)
            if old and (old[2] or now < old[1]):
                return "Busy"
            token = len(self.index)+1
            self.index[token] = item
            self.items[item] = (token,now+30,False,user)
            return token

    def transition(self,token,now,cancel=False):
        with self.lock:
            item = self.index.get(token)
            old = self.items.get(item)
            if not old or old[0] != token:
                return "Invalid"
            if old[2]:
                return "Invalid" if cancel else "Booked"
            if now >= old[1]:
                return "Invalid"
            if cancel:
                del self.items[item]
                return "Released"
            self.items[item] = (token,old[1],True,old[3])
            return "Booked"


def reservations():
    d = Desk()
    t = d.hold("X","A",10)
    assert d.hold("X","B",39) == "Busy"
    assert d.transition(t,40) == "Invalid"
    u = d.hold("X","B",40)
    assert u != t and d.transition(t,40,True) == "Invalid"
    assert d.transition(u,40) == d.transition(u,99) == "Booked"
    assert d.transition(u,99,True) == "Invalid"
    v = d.hold("Y","B",10)
    assert d.transition(v,10,True) == "Released"
    assert d.transition(v,10) == d.transition(v,10,True) == "Invalid"
    for _ in range(25):
        d = Desk()
        holds = race(lambda:d.hold("Z","A",0),lambda:d.hold("Z","B",0))
        assert holds.count("Busy") == 1
        token = next(t for t in holds if t != "Busy")
        pair = race(lambda:d.transition(token,1),lambda:d.transition(token,1,True))
        assert pair in {("Booked","Invalid"),("Invalid","Released")}
    print("Expiry, stale tokens, both serial orders and 50 hold/transition races passed")


def receipts():
    with TemporaryDirectory() as folder:
        path = folder+"/credits.sqlite"
        conn = sqlite3.connect(path)
        conn.executescript("""
        create table accounts(id text primary key, balance integer);
        create table receipts(account text, k text, amount integer, result integer, primary key(account,k));
        """)
        conn.close()

        def credit(account,key,amount,fail=""):
            if not account or not key or not 0 < amount <= 10**6:
                return "Invalid"
            db = sqlite3.connect(path)
            try:
                db.execute("begin immediate")
                previous = db.execute("select amount,result from receipts where account=? and k=?", (account,key)).fetchone()
                if previous:
                    return previous[1] if previous[0] == amount else "Conflict"
                db.execute("insert or ignore into accounts values (?,0)",(account,))
                db.execute("update accounts set balance=balance+? where id=?",(amount,account))
                if fail=="before":
                    raise InterruptedError()
                result = db.execute("select balance from accounts where id=?",(account,)).fetchone()[0]
                db.execute("insert into receipts values (?,?,?,?)",(account,key,amount,result))
                db.commit()
                if fail=="after":
                    raise InterruptedError()
                return result
            finally:
                db.close()

        assert credit("A","k",0)=="Invalid"
        for phase in ("before","after"):
            try:
                credit("A","k",4,phase)
            except InterruptedError:
                pass
            else:
                raise AssertionError("fault not exercised")
        assert credit("A","j",3)==7
        assert credit("A","k",4)==4
        assert credit("A","k",5)=="Conflict"
        assert credit("B","k",5)==5
        assert race(lambda:credit("A","p",8),lambda:credit("A","p",8))==(15,15)
        assert credit("A","q",1)==16
        print("Rollback, reopen after lost reply, duplicate race, conflict and account isolation passed")


if __name__ == "__main__":
    online()
    reservations()
    receipts()
