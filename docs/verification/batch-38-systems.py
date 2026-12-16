"""Author-only fixed observations. No learner input, databases or external services."""
import mmap
import os
from pathlib import Path
import selectors
import socket
import subprocess
import sys
import tempfile
import threading
import queue

if __name__ == "__main__" and sys.argv[1:] == ["--child"]:
    # Separate descriptor tables, one inherited open description.
    # The fd is supplied exclusively by the fixed parent fixture.
    fd = int(os.environ["LESSON_FD"])
    os.read(fd, 2)
    os.close(fd)
    raise SystemExit(0)


def execution():
    with tempfile.TemporaryFile() as f:
        f.write(b"ABC")
        f.seek(0)
        subprocess.run([sys.executable, __file__, "--child"], check=True,
                       env={**os.environ, "LESSON_FD": str(f.fileno())},
                       pass_fds=(f.fileno(),), timeout=5)
        assert os.read(f.fileno(), 1) == b"C"
    shared = [1, 2]
    worker = threading.Thread(target=shared.append, args=(3,))
    worker.start()
    worker.join(timeout=3)
    assert shared == [1, 2, 3]
    read, write = os.pipe()
    try:
        os.set_blocking(read, False)
        try:
            os.read(read, 3)
        except BlockingIOError:
            pass
        else:
            raise AssertionError("empty with live writer")
        os.write(write, b"AB")
        assert os.read(read, 3) == b"AB"
    finally:
        os.close(write)
    try:
        assert os.read(read, 3) == b""
    finally:
        os.close(read)


def storage():
    with tempfile.TemporaryDirectory() as directory:
        path = Path(directory) / "events"
        path.write_bytes(b"ABCD")
        with path.open("r+b", buffering=0) as file, path.open("rb", buffering=0) as other:
            dup = os.dup(file.fileno())
            try:
                assert os.read(dup, 1) == b"A"
                assert file.read(1) == b"B"
                assert other.read(1) == b"A"
            finally:
                os.close(dup)
            with mmap.mmap(file.fileno(), 0, access=mmap.ACCESS_COPY) as private:
                private[0] = ord("X")
                assert path.read_bytes() == b"ABCD"
            with mmap.mmap(file.fileno(), 0, access=mmap.ACCESS_WRITE) as shared:
                shared[0] = ord("Y")
                shared.flush()
                assert path.read_bytes() == b"YBCD"
            path.unlink()
            path.write_bytes(b"NEW")
            file.seek(0)
            assert file.read() == b"YBCD" and path.read_bytes() == b"NEW"


def coordination():
    # Both readers observe readiness. Exactly one consumes the single byte.
    reader, writer = socket.socketpair()
    with reader, writer, selectors.DefaultSelector() as sel:
        reader.setblocking(False)
        sel.register(reader, selectors.EVENT_READ)
        writer.sendall(b"x")
        assert sel.select(1) and sel.select(1)
        assert reader.recv(1) == b"x"
        try:
            reader.recv(1)
        except BlockingIOError:
            pass
        else:
            raise AssertionError("readiness reserved data")
        writer.sendall(b"3:a")
        pending = reader.recv(3)
        assert pending == b"3:a"
        writer.sendall(b"bc1:z")
        pending += reader.recv(5)
        messages = []
        while pending:
            n, rest = pending.split(b":", 1)
            messages.append(rest[:int(n)])
            pending = rest[int(n):]
        assert messages == [b"abc", b"z"]
    permits = threading.BoundedSemaphore(2)
    try:
        with permits:
            raise ValueError("synthetic failed task")
    except ValueError:
        pass
    assert permits.acquire(False) and permits.acquire(False) and not permits.acquire(False)
    permits.release()
    permits.release()
    ready = threading.Condition()
    waiting = queue.Queue()
    items, results = [], []
    def consumer():
        with ready:
            waiting.put(True)
            assert ready.wait_for(lambda: bool(items), timeout=5)
            results.append(items.pop())
    workers = [threading.Thread(target=consumer) for _ in range(2)]
    for worker in workers:
        worker.start()
        waiting.get(timeout=3)
    with ready:
        items.append(1)
        ready.notify_all()
    with ready:
        items.append(2)
        ready.notify_all()
    for worker in workers:
        worker.join(timeout=6)
    assert sorted(results) == [1, 2]


if __name__ == "__main__":
    for check in (execution, storage, coordination):
        check()
        print(check.__name__, "passed")

