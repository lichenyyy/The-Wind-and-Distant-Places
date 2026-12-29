"""Shared test server. Never read files outside the selected static project."""
import functools
import http.server
import os
from contextlib import contextmanager
from pathlib import Path
import threading
from urllib.parse import urlsplit, unquote

from playwright.sync_api import sync_playwright

ROOT = Path(os.getenv('WIND_ROOT', Path(__file__).resolve().parents[1])).resolve()


class Quiet(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # Chromium here disallows file: navigation. Cache exactly one real
        # response locally, then disconnect before the game is ever opened.
        if ROOT.name=="dist" and self.path in ("/_cache", "/_cache.js"):
            worker=self.path.endswith(".js")
            data=b"""self.addEventListener("install", event=>event.waitUntil(
              caches.open("single").then(cache=>cache.add("/index.html"))));
              self.addEventListener("activate",event=>event.waitUntil(clients.claim()));
              self.addEventListener("fetch",event=>event.respondWith(
                caches.match(event.request).then(hit=>hit||Response.error())));""" if worker else b"<!doctype html><title>Offline test</title>"
            self.send_response(200)
            self.send_header("Content-Type","text/javascript" if worker else "text/html")
            self.send_header("Content-Length",str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        super().do_GET()

    def log_message(self, *args):
        pass


@contextmanager
def session():
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0),
            functools.partial(Quiet, directory=str(ROOT))) as server, sync_playwright() as p:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            browser = p.chromium.launch(headless=True, executable_path=os.getenv("CHROMIUM_PATH"))
            url = f'http://127.0.0.1:{server.server_port}/index.html'
            print("Chromium", browser.version)
            yield browser, os.getenv('WIND_URL', url)
            browser.close()
        finally:
            server.shutdown()
            thread.join()


def use_local_files(context, url):
    """Intercept this origin only. Keep real localStorage and actual asset bytes."""
    if ROOT.name=="dist" and url.startswith("http://127.0.0.1:"):
        warm=context.pages[0]
        warm.goto(url.rsplit("/",1)[0]+"/_cache")
        size=warm.evaluate("""async()=>{
          await navigator.serviceWorker.register("/_cache.js");
          await navigator.serviceWorker.ready;
          return (await (await caches.match("/index.html")).arrayBuffer()).byteLength;
        }""")
        assert size==(ROOT/"index.html").stat().st_size
        context.set_offline(True)
        warm.goto("about:blank")
        context.set_default_navigation_timeout(120000)
        return
    def local(route):
        request = urlsplit(route.request.url)
        file = (ROOT / unquote(request.path).lstrip('/')).resolve()
        if request.netloc != urlsplit(url).netloc or not file.is_relative_to(ROOT) or not file.is_file():
            route.abort()
        else:
            route.fulfill(path=str(file))
    # Large, embedded copies are transferred through the Playwright protocol.
    # Allow that transport time only for offline navigation, never for input.
    context.set_default_navigation_timeout(120000)
    context.route('**/*', local)
    context.set_offline(True)
