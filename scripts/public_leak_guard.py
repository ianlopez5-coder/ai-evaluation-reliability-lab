#!/usr/bin/env python3
"""Offline public-repo guard; run from the checkout before publishing.

Usage: python3 scripts/public_leak_guard.py [--self-test]
The guard prints categories and locations, never matching text. It is not
a history, binary metadata, deployment, private-system, or runtime audit.
"""
import argparse
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

CONTACT = "evaluationreliabilitylabs@gmail.com"
PUBLIC_HOST = "ianlopez5-coder.github.io"
PUBLIC_PREFIX = "/ai-evaluation-reliability-lab/"
PUBLIC_REPO = PUBLIC_PREFIX.rstrip("/")
PUBLIC_GITHUB = "/ianlopez5-coder/ai-evaluation-reliability-lab"
PRACTICE_DATA = {"challenge-cases.json", "challenge-answer-key.json"}
# These document citations and XML namespaces are not network destinations.
DOCUMENT_REFS = {
    "COMMERCE-ARCHITECTURE.md": {
        "https://x402.org",
        "https://www.coinbase.com/en-gb/developer-platform/discover/launches/agentic-market",
        "https://modelcontextprotocol.io/specification/latest/server/tools",
        "https://a2a-protocol.org/latest/specification",
    },
    "favicon.svg": {"http://www.w3.org/2000/svg"},
    "sitemap.xml": {"http://www.sitemaps.org/schemas/sitemap/0.9"},
}
TEXT_SUFFIXES = {".html", ".htm", ".svg", ".css", ".js", ".mjs", ".json", ".xml", ".txt", ".csv", ".md", ".yml", ".yaml"}
EMAIL = re.compile(r"(?<![\w.+-])[\w.+-]+@[\w.-]+\.[a-z]{2,}\b", re.I)
URL = re.compile(r'(?i)(?:https?:)?//[a-z0-9\[\]][^\s"<>)\x27\\]+')
CREDENTIAL = re.compile(
    r"-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----"
    r"|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b"
    r"|\b(?:gh[pousr]_[a-zA-Z0-9]{25,}|github_pat_[a-zA-Z0-9_]{25,})\b"
    r"|\bsk-(?:proj-)?[A-Za-z0-9_]{24,}(?:-[A-Za-z0-9_-]+)?\b"
    r"|\bxox[baprs]-[A-Za-z0-9-]{12,}\b"
    r"|\b(?:api[_-]?key|access[_-]?token|client[_-]?secret|password)\s*[:=]\s*['\x22][^'\x22\s]{16,}['\x22]",
    re.I,
)
PRIVATE = re.compile(r"(?i)\b(?:localhost|127(?:\.\d{1,3}){3}|0\.0\.0\.0)\b|(?:[A-Z]:\\Users\\|/home/|/Users/)")
NETWORK = re.compile(r"\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|RTCPeerConnection)\s*\(")
URL_DATA = re.compile(r"(?i)@import\b|url\(\s*['\x22]?\s*(?:https?:)?//")

def allowed_ref(raw):
    raw = raw.rstrip(".,;")
    uri = urlsplit(raw if raw.startswith("//") else raw)
    host = (uri.hostname or "").lower()
    if uri.scheme not in ("", "https") or uri.username is not None or uri.password is not None:
        return False
    if re.search(r"(?i)(?:^|[?&])(?:token|key|password|sig|signature|auth)=", uri.query):
        return False
    if host == PUBLIC_HOST:
        return uri.path.startswith(PUBLIC_PREFIX) or uri.path == PUBLIC_REPO
    if host == "github.com":
        return uri.path.rstrip("/") == PUBLIC_GITHUB
    if host == "helpcenter.gorgias.com":
        return uri.path.startswith("/en-US/")
    return raw.rstrip("/") in {
        "https://schema.org", "https://json-schema.org/draft/2020-12/schema",
        "http://www.sitemaps.org/schemas/sitemap/0.9",
    }

class Markup(HTMLParser):
    def __init__(self, flag):
        super().__init__(convert_charrefs=True)
        self.flag = flag
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        line = self.getpos()[0]
        for key, val in attrs.items():
            if not val:
                continue
            embedded = key in {"src", "srcset", "poster", "ping", "data", "action", "formaction"}
            embedded |= tag == "link" and key == "href" and attrs.get("rel") not in {"canonical", "alternate"}
            if embedded and URL.search(val):
                self.flag(line, "external resource or form destination")
            if key in {"action", "formaction", "ping"}:
                self.flag(line, "automatic submission or link reporting")
            if key == "srcdoc":
                self.flag(line, "embedded HTML bypasses normal scan")
        if tag == "meta" and attrs.get("http-equiv", "").lower() == "refresh":
            self.flag(line, "automatic redirect")
    handle_startendtag = handle_starttag

def check(path, body):
    problems = set()
    def flag(line, category):
        problems.add((line, category))
    body = unquote(body)
    for pattern, category in [(CREDENTIAL, "credential-like value"), (PRIVATE, "local/private reference")]:
        for hit in pattern.finditer(body):
            flag(body.count("\n", 0, hit.start()) + 1, category)
    for hit in EMAIL.finditer(body):
        if hit.group().lower() != CONTACT:
            flag(body.count("\n", 0, hit.start()) + 1, "unexpected email address")
    for hit in URL.finditer(body):
        raw = hit.group()
        try:
            allowed = raw.rstrip("/.,;") in DOCUMENT_REFS.get(path, set()) or allowed_ref(raw)
        except ValueError:
            allowed = False
        if not allowed:
            flag(body.count("\n", 0, hit.start()) + 1, "unapproved URL")
    suffix = Path(path).suffix
    if suffix in {".html", ".htm", ".svg"}:
        Markup(flag).feed(body)
    if suffix in {".css", ".html", ".htm", ".svg"}:
        for m in URL_DATA.finditer(body):
            flag(body.count("\n", 0, m.start()) + 1, "remote CSS/import")
    if suffix in {".js", ".mjs", ".html", ".htm"}:
        reviewed = {"support-practice.js"}
        cleaned = body
        if path in reviewed:
            # Current public script has one same-origin wrapper and two static file callers.
            dynamic_calls = re.findall(r"\breadJSON\s*\(\s*([^)\n]+)\)", body)
            expected = {"url"} | {f'"{item}"' for item in PRACTICE_DATA}
            if len(dynamic_calls) == 3 and set(dynamic_calls) == expected:
                cleaned = re.sub(r'\bfetch\(url,\{credentials:"same-origin"\}\)', "localPracticeRead()", body)
        for m in NETWORK.finditer(cleaned):
            flag(cleaned.count("\n", 0, m.start()) + 1, "unreviewed network API")
    return sorted(problems)

def self_test():
    cases = [
        ("contact", "index.html", f'<a href="mailto:{CONTACT}">Contact</a>', False),
        ("public schema", "sitemap.xml", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', False),
        ("SVG namespace", "favicon.svg", '<svg xmlns="http://www.w3.org/2000/svg">', False),
        ("namespace is not a script permit", "favicon.svg", '<image src="http://www.w3.org/2000/svg">', True),
        ("specific doc citation", "COMMERCE-ARCHITECTURE.md", "https://x402.org/", False),
        ("doc citation elsewhere", "index.html", "https://x402.org/", True),
        ("public reading", "index.html", '<a href="https://helpcenter.gorgias.com/en-US/public-guide">Guide</a>', False),
        ("identifier", "index.html", '<meta name="google-site-verification" content="publicVerificationToken">', False),
        ("unexpected email", "services.json", '{"address":"person%40example.invalid"}', True),
        ("credential", "example.json", 'api_key = "' + ('X' * 22) + '"', True),
        ("private URL", "agents.html", '<a href="http://localhost:8090/admin">Internal</a>', True),
        ("offsite resource", "index.html", '<img src="https://helpcenter.gorgias.com/en-US/public.png">', True),
        ("network API", "enquiry.js", "navigator.sendBeacon('/submit', formData);", True),
        ("dynamic fetch", "support-practice.js", "fetch(destination);", True),
        ("known local fetch", "support-practice.js", 'function readJSON(url){fetch(url,{credentials:"same-origin"})} readJSON("challenge-cases.json");readJSON("challenge-answer-key.json");', False),
        ("unexpected wrapper caller", "support-practice.js", 'function readJSON(url){fetch(url,{credentials:"same-origin"})} readJSON("challenge-cases.json");readJSON("challenge-answer-key.json");readJSON(target);', True),
    ]
    for name, path, snippet, expected in cases:
        if bool(check(path, snippet)) != expected:
            raise SystemExit("Self-test failed: " + name)
    print(f"PASS {len(cases)} synthetic fixtures")

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--self-test", action="store_true")
    ns = ap.parse_args()
    if ns.self_test:
        self_test()
        return
    root = Path(subprocess.check_output(["git", "rev-parse", "--show-toplevel"], text=True).strip())
    tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=root).decode().split("\0")
    hits = scanned = 0
    for name in filter(None, tracked):
        path = Path(name)
        if path.parts[0] in {"scripts", ".github"}:
            continue
        if path.name in {".env", ".env.local", "evaluator.py"} or path.suffix in {".pem", ".p12", ".key"}:
            print(f"{name}: private-looking filename")
            hits += 1
            continue
        if path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        body = (root / path).read_text(encoding="utf-8")
        scanned += 1
        for line, category in check(name, body):
            print(f"{name}:{line}: {category}")
            hits += 1
    print(f"Checked {scanned} tracked text assets; {hits} finding(s).")
    raise SystemExit(bool(hits))

if __name__ == "__main__":
    main()
