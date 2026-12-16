"""Author checks only. Run with Python 3, JAVA_HOME pointing at JDK 21, Node and Git.
No repository history, network service, container daemon or cloud account required.
"""
import hashlib
import json
import os
import pathlib
import shutil
import sqlite3
import subprocess
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[2]


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


class ArchitectureExamples(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="careeros-b40-")
        self.addCleanup(temp.cleanup)
        self.d = pathlib.Path(temp.name)

    def run_tool(self, *args, status=0, settings=None):
        env = dict(PATH=os.environ["PATH"], GIT_CONFIG_GLOBAL=os.devnull,
                   GIT_CONFIG_NOSYSTEM="1", GIT_TERMINAL_PROMPT="0", HOME=str(self.d))
        env.update(settings or {})
        result = subprocess.run(args, cwd=self.d, env=env, timeout=25,
                                capture_output=True, text=True)
        self.assertEqual(result.returncode, status, result.stderr)
        return result.stdout

    def test_merge_and_index(self):
        # Preserve the clean-merge counterexample from scripts/verify-devops.ts
        # without its separate commit-history exercise.
        base = "const left = 1;\n" + "// shared context\n"*12 + "const right = 2;\n"
        self.run_tool("git", "init", "-q", "--template=")
        for name in ("base", "left", "right"):
            file = name + ".mjs"
            (self.d/file).write_text(base.replace(name, "shared"))
            self.run_tool("node", "--check", file)
        merged = self.run_tool("git", "merge-file", "-p", "left.mjs", "base.mjs", "right.mjs")
        self.assertEqual(merged.count("const shared"), 2)
        target = self.d/"combined.mjs"
        target.write_text(merged)
        self.run_tool("node", "--check", target, status=1)
        target.write_text(merged.replace("shared", "primary", 1))
        self.run_tool("node", "--check", target)
        self.run_tool("git", "add", "combined.mjs")
        staged = target.read_text()
        target.write_text(staged + "// later edit\n")
        self.assertEqual(self.run_tool("git", "show", ":combined.mjs"), staged)

    def test_artifact_and_runtime(self):
        java = pathlib.Path(os.environ["JAVA_HOME"])/"bin"
        self.assertTrue(self.run_tool(java/"javac", "-version").startswith("javac 21"))
        src = ROOT/"scripts/devops-verification/OrderCheck.java"
        jars = []
        for i, date in enumerate(("2025-01-01", "2025-01-01", "2025-02-01")):
            classes = self.d/str(i)
            classes.mkdir()
            self.run_tool(java/"javac", "--release", "21", "-d", classes, src)
            jar = self.d/f"release{i}.jar"
            self.run_tool(java/"jar", "--create", "--file", jar,
                          "--date="+date+"T00:00:00Z", "-C", classes, ".")
            jars.append(jar)
        self.assertEqual(digest(jars[0]), digest(jars[1]))
        self.assertNotEqual(digest(jars[0]), digest(jars[2]))
        promoted = self.d/"promoted.jar"
        shutil.copyfile(jars[0], promoted)
        for limit in (9, 5):
            for qty in (5, 7):
                result = self.run_tool(java/"java", "-cp", promoted, "OrderCheck", str(qty),
                                       settings={"ORDER_MAX_UNITS": str(limit)})
                self.assertEqual(result.strip(), "ORDER_ACCEPTED" if qty <= limit else "ORDER_REFUSED")
        self.run_tool(java/"java", "-cp", promoted, "OrderCheck", "1", status=2)
        self.assertEqual(digest(promoted), digest(jars[0]))

    def database(self):
        db = sqlite3.connect(self.d/"fixture.db")
        self.addCleanup(db.close)
        db.executescript("""
            CREATE TABLE claim(id INTEGER PRIMARY KEY, free INTEGER);
            INSERT INTO claim VALUES(1,1);
            CREATE TABLE outbox(event TEXT PRIMARY KEY);
            CREATE TABLE receipt(event TEXT PRIMARY KEY);
            CREATE TABLE effect(n INTEGER);
            INSERT INTO effect VALUES (0);
        """)
        return db

    def test_atomic_claim_and_outbox_rollback(self):
        db = self.database()
        with self.assertRaises(sqlite3.IntegrityError), db:
            db.execute("UPDATE claim SET free=0")
            db.execute("INSERT INTO outbox VALUES ('E'), ('E')")
        self.assertEqual(db.execute("SELECT count(*) FROM outbox").fetchone(), (0,))
        self.assertEqual(db.execute("SELECT free FROM claim").fetchone(), (1,))
        winners = []
        for event in ("first", "second"):
            with db:
                if db.execute("UPDATE claim SET free=free-1 WHERE id=1 AND free>0").rowcount:
                    winners.append(event)
                    db.execute("INSERT INTO outbox VALUES (?)", (event,))
        self.assertEqual(winners, ["first"])
        self.assertEqual(db.execute("SELECT event FROM outbox").fetchall(), [("first",)])

    def test_replayed_local_effect_and_partition_scope(self):
        db = self.database()
        for event in ("P:42", "P:42", "Q:42", "Q:42"):
            with db:
                if db.execute("INSERT OR IGNORE INTO receipt VALUES (?)", (event,)).rowcount:
                    db.execute("UPDATE effect SET n=n+1")
        self.assertEqual(db.execute("SELECT n FROM effect").fetchone(), (2,))

    def test_stale_replica_and_recovery_point(self):
        db = self.database()
        copy = sqlite3.connect(self.d/"copy.db")
        self.addCleanup(copy.close)
        db.backup(copy)
        with db:
            db.execute("UPDATE claim SET free=0")
        self.assertEqual(copy.execute("SELECT free FROM claim").fetchone(), (1,))
        db.backup(copy)
        self.assertEqual(copy.execute("SELECT free FROM claim").fetchone(), (0,))
        safe = self.d/"safe.sql"
        safe.write_text("\n".join(copy.iterdump()))
        with db:
            db.execute("DELETE FROM claim")
        db.backup(copy)
        self.assertEqual(copy.execute("SELECT count(*) FROM claim").fetchone(), (0,))
        recovery = sqlite3.connect(self.d/"recovered.db")
        self.addCleanup(recovery.close)
        recovery.executescript(safe.read_text())
        self.assertEqual(recovery.execute("SELECT * FROM claim").fetchall(), [(1, 0)])

    def test_identity_validation_beyond_checksum(self):
        snapshot = self.d/"snapshot.json"
        snapshot.write_text(json.dumps({"owners":["A"], "rows":[[1,"A"],[2,"A"]]}))
        expected = digest(snapshot)
        output = json.loads(snapshot.read_text())
        output["rows"][1][1] = "missing"
        self.assertEqual(digest(snapshot), expected)
        self.assertEqual(len(output["rows"]), 2)
        self.assertEqual([k for k,v in output["rows"] if v not in output["owners"]], [2])

    def test_scoped_cache_and_url_versions(self):
        cache = {}
        for buyer in ("A", "B"):
            cache.setdefault("/latest", buyer)
            cache.setdefault((buyer, "/latest"), buyer)
        self.assertEqual(cache["/latest"], "A")
        self.assertEqual(cache[("B","/latest")], "B")
        cache["/logo"] = b"v1"
        store = {"/logo":b"v2", "/logo.v2":b"v2"}
        for key, expected in (("/logo", b"v1"), ("/logo.v2", b"v2")):
            self.assertEqual(cache.setdefault(key, store[key]), expected)

    def test_capacity_and_tail(self):
        durations = [50]*96 + [900]*4
        self.assertEqual(sum(durations)/len(durations), 84)
        durations[0:2] = [900]*2
        self.assertLess(sum(durations)/100, 200)
        self.assertEqual(sum(t<=200 for t in durations),94)
        for arrivals,expected in [(80,0),(120,200),(160,400)]:
            queue = 100
            for _ in range(5):
                queue += arrivals
                queue -= min(queue,100)
            self.assertEqual(queue,expected)

    def test_weighted_canary(self):
        # Exact counts rather than the production model's weighted formula.
        for candidate_count,errors in ((500,245),(2500,825)):
            candidate_failures = sum(i%10 < 3 for i in range(candidate_count))
            stable_failures = sum(i%100 == 0 for i in range(10000-candidate_count))
            self.assertEqual(candidate_failures + stable_failures, errors)

    def test_payload_granularity(self):
        file = self.d/"block.bin"
        file.write_bytes(bytes(65536))
        with file.open("r+b") as out:
            out.seek(4096)
            self.assertEqual(out.write(b"x"*4096),4096)
        replacement = self.d/"whole.bin"
        self.assertEqual(replacement.write_bytes(file.read_bytes()),65536)
        self.assertEqual(digest(file),digest(replacement))


if __name__ == "__main__":
    unittest.main(verbosity=2)
