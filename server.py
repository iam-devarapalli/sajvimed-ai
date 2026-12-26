"""Local demo. Only expose the built application and reference data."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import json

ROOT = Path(__file__).resolve().parent / "dist"
types = {"index.html":"text/html", "style.css":"text/css", "app.js":"text/javascript", "topics.json":"application/json"}

def lookup(query):
    import re
    for item in json.loads((ROOT/"topics.json").read_text()):
        if any(re.search(r"\b"+re.escape(term)+r"\b", query.lower()) for term in item[1]):
            return item
    return None

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def send(self, body, mime):
        self.send_response(200)
        self.send_header("Content-Type",mime+"; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        name=urlsplit(self.path).path[1:] or "index.html"
        if name not in types:
            return self.send_error(404)
        data=(ROOT/name).read_bytes()
        if name=="index.html":
            data=data.replace(b'<html lang',b'<html data-local="yes" lang')
        self.send(data, types[name])

    def do_POST(self):
        if self.path!="/api/topic" or self.headers.get_content_type()!="application/json":
            return self.send_error(400)
        try:
            n=int(self.headers.get("Content-Length","0"))
            if not 0<n<=8192: raise ValueError()
            query=json.loads(self.rfile.read(n))["query"]
            if not isinstance(query,str): raise ValueError()
        except (KeyError, TypeError, ValueError):
            return self.send_error(400)
        self.send(json.dumps(lookup(query)).encode(),"application/json")

if __name__=="__main__":
    print("Open http://127.0.0.1:8080")
    ThreadingHTTPServer(("127.0.0.1",8080),Handler).serve_forever()
