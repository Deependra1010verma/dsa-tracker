"""Local substitutes for memory pressure and request queuing. No network or cluster."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
from time import monotonic_ns, sleep
from concurrent.futures import ThreadPoolExecutor
from threading import Event, Semaphore

def run():
    jdk=Path(os.environ["JAVA_HOME"])/"bin"
    with tempfile.TemporaryDirectory() as work:
        subprocess.run([jdk/"javac","-d",work,Path(__file__).with_name("Pressure.java")],
                       cwd=work,check=True,timeout=15)
        for attempt, amount in enumerate([32,32,2]):
            p=subprocess.run([jdk/"java","-Xmx24m","-XX:+UseSerialGC","-cp",work,"Pressure",str(amount)],
                             cwd=work,text=True,capture_output=True,timeout=10)
            if amount==32:
                assert p.returncode and "OutOfMemoryError" in p.stderr, p.stderr
            else:
                assert p.returncode==0 and "retainedMiB=2" in p.stdout
            print(json.dumps(dict(attempt=attempt,retainedTargetMiB=amount,exit=p.returncode)))
    # One connection substitute. Explicitly wait until a request attempts admission.
    for blocked in [True,False]:
        pool=Semaphore(1)
        started=Event()
        if blocked:
            pool.acquire()
        def request():
            start=monotonic_ns()
            started.set()
            assert pool.acquire(timeout=3)
            acquired=monotonic_ns()
            try:
                sleep(.003)
            finally:
                pool.release()
            return dict(trace="lab-17",queued=blocked,waitMs=(acquired-start)/1e6,
                        workMs=(monotonic_ns()-acquired)/1e6)
        with ThreadPoolExecutor(max_workers=1) as worker:
            future=worker.submit(request)
            assert started.wait(2)
            if blocked:
                sleep(.08)
                assert not future.done()
                pool.release()
            row=future.result(timeout=4)
            if blocked:
                assert row["waitMs"]>=75
            print(json.dumps(row))
    # A fixed teaching trace for the learner's arithmetic.
    sample=json.loads('{"trace":"lab-42","totalMs":950,"waitMs":810,"sqlMs":30}')
    assert sample["totalMs"]-sample["waitMs"]-sample["sqlMs"]==110
    print(json.dumps(sample))

if __name__=="__main__":
    run()
