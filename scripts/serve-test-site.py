from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class TestServer(ThreadingHTTPServer):
    # Older Python versions queue only five connections, fewer than parallel browsers need.
    request_queue_size = 128


if __name__ == "__main__":
    site = Path(__file__).resolve().parents[1] / "_site"
    handler = partial(SimpleHTTPRequestHandler, directory=site)
    with TestServer(("127.0.0.1", 4173), handler) as server:
        server.serve_forever()
