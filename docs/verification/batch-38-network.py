"""Offline and loopback-only author fixtures. Never resolve public hostnames."""
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, HTTPServer
from ipaddress import ip_address, ip_network
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit
import socket
import ssl
import subprocess


def addressing():
    base = urlsplit("https://menu.example/items?q=tea#top")
    for port in (443, 8443):
        for suffix in ("?q=coffee#top", "?q=tea#prices"):
            dest = urlsplit(f"https://menu.example:{port}/items{suffix}")
            assert (dest.hostname, dest.scheme) == (base.hostname, base.scheme)
            assert (dest.port == (base.port or 443)) == (port == 443)
            assert (dest.query == base.query) == ("tea" in suffix)
    for bits, included in [(26, [127,78]), (31, [])]:
        net = ip_network(f"192.0.2.77/{bits}", strict=False)
        assert [n for n in (127,128,78) if ip_address(f"192.0.2.{n}") in net] == included
    assert len(list(ip_network("192.0.2.10/31").hosts())) == 2
    routes = [ip_network(s) for s in ("0.0.0.0/0", "192.0.0.0/16", "192.0.2.0/24")]
    for dest, expected in [("192.0.2.42",[24,16]),("192.0.3.42",[16,16]),("198.51.100.1",[0,0])]:
        for table, length in zip([routes,routes[:2]],expected):
            assert max(r.prefixlen for r in table if ip_address(dest) in r) == length


def local_socket(kind):
    s = socket.socket(socket.AF_INET, kind)
    s.settimeout(4)
    s.bind(("127.0.0.1",0))
    return s


def transports():
    with local_socket(socket.SOCK_DGRAM) as receiver, local_socket(socket.SOCK_DGRAM) as sender:
        for msg in (b"AB",b"C"):
            sender.sendto(msg,receiver.getsockname())
        assert receiver.recv(10)==b"AB" and receiver.recv(10)==b"C"
    with local_socket(socket.SOCK_STREAM) as listener:
        listener.listen()
        with socket.create_connection(listener.getsockname(),timeout=4) as client:
            server,_ = listener.accept()
            with server:
                server.settimeout(4)
                client.sendall(b"ABC")
                client.shutdown(socket.SHUT_WR)
                with server.makefile("rb") as stream:
                    assert stream.read(1)==b"A" and stream.read()==b"BC"
                server.sendall(b"Y")
                assert client.recv(1)==b"Y"


def service_identity():
    with TemporaryDirectory() as directory:
        key, cert, config = [Path(directory)/n for n in ("key.pem","leaf.pem","test.cnf")]
        config.write_text("[req]\ndistinguished_name=dn\nx509_extensions=ext\nprompt=no\n[dn]\nCN=menu.example\n[ext]\nsubjectAltName=DNS:menu.example\n")
        subprocess.run(["openssl","req","-new","-newkey","rsa:2048","-nodes","-x509","-days","1",
                        "-config",str(config),"-keyout",str(key),"-out",str(cert)],
                       check=True,capture_output=True,timeout=15)
        server = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        server.load_cert_chain(cert,key)
        client = ssl.create_default_context(cafile=str(cert))
        # Use an in-memory socket pair. The host name is for validation only.
        for name,valid in [("menu.example",True),("other.example",False)]:
            a,b=socket.socketpair()
            a.settimeout(4)
            b.settimeout(4)
            results=[]
            def serve():
                try:
                    with server.wrap_socket(a,server_side=True) as peer:
                        peer.sendall(b"Y")
                        results.append(True)
                except ssl.SSLError:
                    results.append(False)
            thread=Thread(target=serve)
            thread.start()
            try:
                with client.wrap_socket(b,server_hostname=name) as peer:
                    assert valid and peer.recv(1)==b"Y"
            except ssl.SSLCertVerificationError as exc:
                assert not valid and "hostname" in str(exc).lower()
            thread.join(5)
            assert results==[valid]


class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass

    def do_GET(self):
        if self.path=="/session":
            self.send_response(200 if self.headers.get("Cookie")=="session=fixture" else 401)
        else:
            tag='"'+self.headers.get("Accept-Language","en")+'-1"'
            self.send_response(304 if self.headers.get("If-None-Match")==tag else 200)
            self.send_header("Vary","Accept-Language")
            self.send_header("ETag",tag)
        self.end_headers()


def http():
    with HTTPServer(("127.0.0.1",0),Handler) as server:
        thread=Thread(target=server.serve_forever)
        thread.start()
        try:
            for route,headers,expected in [
                ("/session",{},401),("/session",{"Cookie":"session=fixture"},200),
                ("/menu",{"If-None-Match":'"en-1"'},304),
                ("/menu",{"If-None-Match":'"en-1"',"Accept-Language":"hi"},200)]:
                conn=HTTPConnection(*server.server_address,timeout=4)
                try:
                    conn.request("GET",route,headers=headers)
                    response=conn.getresponse()
                    assert response.status==expected
                    if expected==304:
                        assert response.read()==b""
                finally:
                    conn.close()
        finally:
            server.shutdown()
            thread.join(4)


if __name__=="__main__":
    for check in (addressing,transports,service_identity,http):
        check()
        print(check.__name__, "passed")

