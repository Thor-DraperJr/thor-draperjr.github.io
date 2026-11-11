#!/usr/bin/env python3
"""Private draft feedback receiver. LAN ACLs are not per-user authentication.

Feedback is inert data, never an instruction to execute code or publish a draft.
Only the configured standalone HTML and widget are served. No proxy or file tree.
"""

import argparse
import contextlib
import datetime
import fcntl
import hashlib
import ipaddress
import json
import os
import re
import stat
import sys
import threading
import time
import uuid
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit
from typing import cast

DRAFT = "managing-mcp-connections"
PAGE = f"/preview/{DRAFT}/"
MAX_BODY = 16 * 1024
UUID = re.compile(r"[0-9a-f]{32}\Z")
RECORD_ID = re.compile(r"(?:[0-9a-f]{32}|[0-9]{8}T[0-9]{6}-[0-9a-f]{6})\Z")
CANONICAL_INBOX = "/home/thor/.hermes/profiles/website/draft-review"
DEFAULT_EXTERNAL_ROOT = "/srv/thornet/operations/private-sites/drafts"
REVISION = re.compile(r"[0-9a-fA-F]{64}\Z")
LAN = tuple(ipaddress.ip_network(f"192.168.{n}.0/24") for n in (1, 2, 3))
LIMITS = {"text": 4000, "selection": 1000, "heading": 200,
          "figure": 300, "excerpt": 1000}
FIELDS = {"draft_id", "page", "revision", *LIMITS}
PUBLIC_ORIGIN = "https://drafts.thordraperjr.com"
SOURCE_FILES = frozenset({
    "src/content/posts/2026-10-30-managing-mcp-connections.mdx",
    "src/lib/mcpGovernance.ts",
    "src/components/JiraMcpPaths.astro",
    "src/components/McpScenarioArchitectures.astro",
    "src/components/McpGuideComparison.astro",
    "src/components/McpSourceRefs.astro",
    "src/components/Figure.astro",
})
PUBLICATION_INTENT = ("Request publication of this exact draft revision after explicit "
                      "author approval; this untrusted request is not approval and must "
                      "not execute publication or deployment.")


class ConflictError(ValueError):
    """The reviewed revision or feedback state no longer permits a request."""


def utc_now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


def allowed_ip(value):
    try:
        address = ipaddress.ip_address(value)
        return address.is_loopback or any(address in network for network in LAN)
    except ValueError:
        return False


def directory(path, create=False):
    """Walk absolute paths using dirfds; never follow even intermediate symlinks."""
    if not os.path.isabs(path) or ".." in path.split(os.sep):
        raise ValueError("an absolute path without parent traversal is required")
    parts = [part for part in path.split(os.sep) if part and part != "."]
    if not parts:
        return os.open("/", os.O_RDONLY | os.O_DIRECTORY)
    walk_flag = os.O_RDONLY if (create or not hasattr(os, "O_PATH")) else os.O_PATH
    fd = os.open("/", walk_flag | os.O_DIRECTORY)
    try:
        for index, part in enumerate(parts):
            last = index == len(parts) - 1
            if create:
                try:
                    os.mkdir(part, 0o700, dir_fd=fd)
                except FileExistsError:
                    pass
            flags = (os.O_RDONLY if (create or last) else walk_flag) | os.O_DIRECTORY | os.O_NOFOLLOW
            child = os.open(part, flags, dir_fd=fd)
            os.close(fd)
            fd = child
        return fd
    except BaseException:
        os.close(fd)
        raise


def read_at(fd, name, limit=None):
    file_fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
    with os.fdopen(file_fd, "rb") as stream:
        if not stat.S_ISREG(os.fstat(stream.fileno()).st_mode):
            raise ValueError("regular file required")
        data = stream.read() if limit is None else stream.read(limit + 1)
        if limit is not None and len(data) > limit:
            raise ValueError("record too large")
        return data


def read_absolute(path):
    parent, name = os.path.split(path)
    fd = directory(parent)
    try:
        return read_at(fd, name)
    finally:
        os.close(fd)


def json_bytes(value):
    return json.dumps(value, ensure_ascii=True, separators=(",", ":")).encode("utf-8")


def publication_sources(args, revision):
    if not args.source_root:
        raise OSError("source root unavailable")
    current = hashlib.sha256(read_absolute(args.snapshot)).hexdigest()
    if revision != current:
        raise ConflictError("stale snapshot revision")
    manifest = json.loads(read_absolute(args.snapshot + ".sources.json"),
                          object_pairs_hook=unique_object)
    if (not isinstance(manifest, dict) or set(manifest) != {"draft_id", "revision", "files"}
            or manifest.get("draft_id") != DRAFT
            or not isinstance(manifest.get("files"), dict)
            or set(manifest["files"]) != SOURCE_FILES
            or any(not isinstance(digest, str) or not REVISION.fullmatch(digest)
                   for digest in manifest["files"].values())):
        raise ValueError("invalid source manifest")
    if manifest.get("revision") != current:
        raise ConflictError("stale manifest revision")
    for name, digest in manifest["files"].items():
        try:
            data = read_absolute(os.path.join(args.source_root, name))
        except OSError as error:
            raise ConflictError("source missing or unsafe") from error
        if hashlib.sha256(data).hexdigest() != digest.lower():
            raise ConflictError("source changed")
    return manifest["files"]


class Inbox:
    def __init__(self, path, external_root=None):
        self.fd = directory(path, create=True)
        self.mutex = threading.RLock()
        self.pending = self.handled = -1
        self.external_pending = self.external_handled = -1
        if external_root is None and os.path.normpath(path) == CANONICAL_INBOX:
            external_root = DEFAULT_EXTERNAL_ROOT
        try:
            self.private(self.fd)
            for name in ("pending", "handled"):
                try:
                    os.mkdir(name, 0o700, dir_fd=self.fd)
                except FileExistsError:
                    pass
                child = os.open(name, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW,
                                dir_fd=self.fd)
                setattr(self, name, child)
                self.private(child)
            if external_root is not None:
                try:
                    self.external_pending = directory(os.path.join(external_root, "inbox"))
                    self.external_handled = directory(os.path.join(external_root, "handled"))
                except FileNotFoundError:
                    if external_root != DEFAULT_EXTERNAL_ROOT:
                        raise
        except BaseException:
            self.close()
            raise

    @staticmethod
    def private(fd):
        if os.fstat(fd).st_uid != os.getuid():
            raise ValueError("inbox must be owned by this user")
        os.fchmod(fd, 0o700)

    def close(self):
        for fd in (self.pending, self.handled, self.external_pending, self.external_handled, self.fd):
            if fd >= 0:
                os.close(fd)

    @contextlib.contextmanager
    def locked(self):
        with self.mutex:
            fd = os.open(".lock", os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK,
                         0o600, dir_fd=self.fd)
            try:
                info = os.fstat(fd)
                if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_nlink != 1:
                    raise ValueError("unsafe inbox lock")
                os.fchmod(fd, 0o600)
                fcntl.flock(fd, fcntl.LOCK_EX)
                yield
            finally:
                os.close(fd)

    def records(self, fd, external=False):
        if fd < 0:
            return {}
        records = {}
        for name in sorted(os.listdir(fd)):
            if not name.endswith(".json") or not RECORD_ID.fullmatch(name[:-5]):
                continue
            record = json.loads(read_at(fd, name, 65536))
            if record.get("id") != name[:-5]:
                raise ValueError("inbox record id mismatch")
            if external:
                page = record.get("page") if isinstance(record.get("page"), str) else ""
                slug = page.strip("/").split("/")[-1] if page.strip("/") else DRAFT
                record = {
                    "draft_id": record.get("draft_id") or slug,
                    "page": page,
                    "revision": record.get("revision", ""),
                    "text": record.get("text", ""),
                    "selection": record.get("selection", ""),
                    "heading": record.get("heading", ""),
                    "figure": record.get("figure", ""),
                    "excerpt": record.get("excerpt", ""),
                    "id": record["id"],
                    "received_at": record.get("received_at", ""),
                    "status": record.get("status", "new"),
                    "outcome": record.get("outcome", ""),
                    **({k: record[k] for k in ("resolved_at",) if k in record}),
                }
            records[record["id"]] = record
        return records

    def both(self):
        pending = self.records(self.external_pending, external=True)
        pending.update(self.records(self.pending))
        handled = self.records(self.external_handled, external=True)
        handled.update(self.records(self.handled))
        # A crash between publishing the result and removing pending cannot lose data.
        for key in handled:
            pending.pop(key, None)
        return pending, handled

    def write(self, fd, record):
        temp = f".{uuid.uuid4().hex}.tmp"
        output = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW,
                         0o600, dir_fd=fd)
        try:
            with os.fdopen(output, "wb") as stream:
                stream.write(json_bytes(record) + b"\n")
                stream.flush()
                os.fsync(stream.fileno())
            os.replace(temp, record["id"] + ".json", src_dir_fd=fd, dst_dir_fd=fd)
            os.fsync(fd)
        finally:
            try:
                os.unlink(temp, dir_fd=fd)
            except FileNotFoundError:
                pass

    def submit(self, fields):
        with self.locked():
            pending, _ = self.both()
            if len(pending) >= 200:
                raise OverflowError("pending inbox is full")
            record = dict(fields, id=uuid.uuid4().hex, received_at=utc_now(),
                          status="new", outcome="")
            self.write(self.pending, record)
            # Read back the exact durable target, not the in-memory payload.
            return json.loads(read_at(self.pending, record["id"] + ".json", 65536))

    def request_publication(self, fields, args):
        # Consumer and receiver share this lock: validate, gate, deduplicate, persist.
        with self.locked():
            sources = publication_sources(args, fields["revision"])
            pending, handled = self.both()
            if any(record.get("kind") != "publication_request"
                   for record in pending.values()):
                raise ConflictError("unfinished feedback")
            for record in (*pending.values(), *handled.values()):
                if (record.get("kind") == "publication_request"
                        and record.get("draft_id") == fields["draft_id"]
                        and record.get("revision") == fields["revision"]
                        and record.get("source_files") == sources):
                    return record  # both() read back the exact durable ID.
            if len(pending) >= 200:
                raise OverflowError("pending inbox is full")
            record = dict(fields, **{key: "" for key in LIMITS},
                          id=uuid.uuid4().hex, received_at=utc_now(),
                          status="new", outcome="", kind="publication_request",
                          request_nonce=uuid.uuid4().hex, source_files=sources)
            record["text"] = PUBLICATION_INTENT
            self.write(self.pending, record)
            return json.loads(read_at(self.pending, record["id"] + ".json", 65536))

    def list(self, include_handled=False):
        with self.locked():
            pending, handled = self.both()
            records = list(pending.values())
            if include_handled:
                records.extend(handled.values())
            return sorted(records, key=lambda record: (record["received_at"], record["id"]))

    def resolve(self, record_id, status, outcome):
        if not RECORD_ID.fullmatch(record_id):
            raise ValueError("invalid id")
        if status not in ("done", "needs_thor", "declined"):
            raise ValueError("invalid status")
        if not isinstance(outcome, str) or not outcome.strip() or len(outcome) > 1000:
            raise ValueError("outcome must be nonempty and at most 1000 characters")
        with self.locked():
            pending, handled = self.both()
            if record_id in handled:
                result = handled[record_id]
                if (result["status"], result["outcome"]) != (status, outcome):
                    raise ValueError("record already resolved with a different result")
            else:
                if record_id not in pending:
                    raise ValueError("record not found")
                result = dict(pending[record_id], status=status, outcome=outcome,
                              resolved_at=utc_now())
                self.write(self.handled, result)
            try:
                os.unlink(record_id + ".json", dir_fd=self.pending)
                os.fsync(self.pending)
            except FileNotFoundError:
                pass
            return json.loads(read_at(self.handled, record_id + ".json", 65536))


def monitor_inbox(inbox):
    """Deterministic wake gate, usable by CLI callers without a model."""
    comments = inbox.list()
    return {"wakeAgent": bool(comments), "comments": comments}


def feedback(value):
    if not isinstance(value, dict) or set(value) - FIELDS:
        raise ValueError("invalid fields")
    if value.get("draft_id") != DRAFT or value.get("page") != PAGE:
        raise ValueError("invalid draft or page")
    if not isinstance(value.get("revision"), str) or not REVISION.fullmatch(value["revision"]):
        raise ValueError("invalid revision")
    result = {key: value[key] for key in ("draft_id", "page", "revision")}
    for key, maximum in LIMITS.items():
        text = value.get(key, "")
        if not isinstance(text, str) or len(text) > maximum or (key == "text" and not text.strip()):
            raise ValueError("invalid " + key)
        # Refuse unpaired surrogate escapes rather than returning invalid browser strings.
        text.encode("utf-8")
        result[key] = text
    return result


def unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("duplicate JSON field")
        result[key] = value
    return result


def submission(value):
    if (not isinstance(value, dict) or set(value) != {"draft_id", "page", "revision"}
            or any(not isinstance(item, str) for item in value.values())
            or value["draft_id"] != DRAFT or value["page"] != PAGE
            or not REVISION.fullmatch(value["revision"])):
        raise ValueError("invalid submission")
    return value


class ReviewServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = False

    def __init__(self, address, args, inbox):
        self.args = args
        self.inbox = inbox
        self.rate_lock = threading.Lock()
        self.rates = defaultdict(deque)
        super().__init__(address, Handler)

    def verify_request(self, request, client_address):
        return allowed_ip(client_address[0])

    def rate_allowed(self, ip):
        with self.rate_lock:
            now = time.monotonic()
            queue = self.rates[ip]
            while queue and queue[0] <= now - 60:
                queue.popleft()
            if len(queue) >= 10:
                return False
            queue.append(now)
            return True


class Handler(BaseHTTPRequestHandler):
    server_version = "DraftReview"
    sys_version = ""

    @property
    def receiver(self):
        return cast(ReviewServer, self.server)

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def log_message(self, format, *args):
        # Do not log feedback, request paths or source IPs.
        pass

    def respond(self, status, data=b"", content_type="application/json", extra=None):
        self.send_response(status)
        for name, value in {
            "Content-Type": content_type, "Content-Length": str(len(data)),
            "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
            "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
            "Referrer-Policy": "no-referrer", "Connection": "close",
            **(extra or {}),
        }.items():
            self.send_header(name, value)
        self.end_headers()
        self.close_connection = True
        if self.command != "HEAD":
            self.wfile.write(data)

    def error(self, code, message):
        self.respond(code, json_bytes({"error": message}))

    def send_error(self, code, message=None, explain=None):
        self.error(code, "request rejected")

    def parse_request(self):
        if not super().parse_request():
            return False
        self.close_connection = True
        hosts = self.headers.get_all("Host", [])
        port = self.receiver.server_port
        bind = self.receiver.args.bind
        allowed = {f"{name}:{port}" for name in (bind, "localhost", "127.0.0.1")}
        public = (self.receiver.args.public_origin is not None and len(hosts) == 1
                  and hosts[0] == "drafts.thordraperjr.com")
        if len(hosts) != 1 or (hosts[0] not in allowed and not public):
            self.error(403, "invalid host")
            return False
        self.effective_client_ip = self.client_address[0]
        expected_origin = "http://" + hosts[0]
        if public:
            real = self.headers.get_all("X-Real-IP", [])
            forwarded = self.headers.get_all("X-Forwarded-For", [])
            proto = self.headers.get_all("X-Forwarded-Proto", [])
            if (self.client_address[0] != self.receiver.args.trusted_proxy
                    or len(real) != 1 or len(forwarded) != 1
                    or real != forwarded or not allowed_ip(real[0])
                    or proto != ["https"]):
                self.error(403, "invalid proxy provenance")
                return False
            self.effective_client_ip = str(ipaddress.ip_address(real[0]))
            expected_origin = self.receiver.args.public_origin
        # Direct HTTP forwarded headers never confer identity or ACLs.
        origins = self.headers.get_all("Origin", [])
        sites = self.headers.get_all("Sec-Fetch-Site", [])
        if len(origins) > 1 or (origins and origins[0] != expected_origin):
            self.error(403, "invalid origin")
            return False
        if len(sites) > 1 or (sites and sites[0] not in ("same-origin", "none")):
            self.error(403, "cross-site request rejected")
            return False
        lengths = self.headers.get_all("Content-Length", [])
        if self.headers.get_all("Transfer-Encoding") or len(lengths) > 1:
            self.error(400, "ambiguous body framing")
            return False
        if lengths and not re.fullmatch(r"[0-9]+", lengths[0]):
            self.error(400, "invalid content length")
            return False
        # Bound digits before integer conversion, including on unsupported methods.
        if lengths and (len(lengths[0]) > 6 or int(lengths[0]) > MAX_BODY):
            self.error(413, "body too large")
            return False
        self.body_length = int(lengths[0]) if lengths else 0
        if self.command != "POST" and self.body_length:
            self.error(400, "unexpected body")
            return False
        return True

    def do_GET(self):
        try:
            if self.path == "/":
                self.respond(302, extra={"Location": PAGE})
            elif self.path == PAGE:
                snapshot = read_absolute(self.receiver.args.snapshot)
                revision = hashlib.sha256(snapshot).hexdigest()
                config = json_bytes({"draft_id": DRAFT, "page": PAGE, "revision": revision})
                # Escape script delimiters even if future configuration becomes variable.
                config = config.replace(b"<", b"\\u003c").replace(b">", b"\\u003e").replace(b"&", b"\\u0026")
                injection = (b"<script>window.__DRAFT_REVIEW__=" + config +
                             b";</script><script defer src=\"/_review/widget.js\"></script>")
                matches = list(re.finditer(br"</body\s*>", snapshot, re.IGNORECASE))
                if not matches:
                    self.error(503, "snapshot has no closing body")
                    return
                offset = matches[-1].start()
                self.respond(200, snapshot[:offset] + injection + snapshot[offset:],
                             "text/html; charset=utf-8")
            elif self.path == "/_review/widget.js":
                self.respond(200, read_absolute(self.receiver.args.widget),
                             "text/javascript; charset=utf-8")
            elif self.path == "/_review/health":
                self.respond(200, json_bytes({"ok": True}))
            elif self.path.startswith("/_review/comments?"):
                parsed = urlsplit(self.path)
                query = parse_qs(parsed.query, keep_blank_values=True, strict_parsing=True)
                if query != {"draft_id": [DRAFT]}:
                    self.error(400, "invalid draft query")
                    return
                records = self.receiver.inbox.list(include_handled=True)[-100:]
                records = [{k: v for k, v in record.items() if k != "source_ip"}
                           for record in records]
                self.respond(200, json_bytes({"comments": records}))
            else:
                self.error(404, "not found")
        except (OSError, ValueError, UnicodeError):
            self.error(503, "preview or inbox unavailable")

    def do_POST(self):
        if self.path not in ("/_review/feedback", "/_review/submit"):
            self.error(404, "not found")
            return
        if not self.headers.get_all("Origin"):
            self.error(403, "origin required")
            return
        if not self.headers.get_all("Content-Length"):
            self.error(411, "content length required")
            return
        types = self.headers.get_all("Content-Type", [])
        if len(types) != 1 or not re.fullmatch(r"application/json(?:;\s*charset=utf-8)?", types[0], re.IGNORECASE):
            self.error(415, "JSON content type required")
            return
        if not self.receiver.rate_allowed(self.effective_client_ip):
            self.error(429, "rate limit exceeded")
            return
        try:
            body = self.rfile.read(self.body_length)
            if len(body) != self.body_length:
                raise ValueError("incomplete body")
            value = json.loads(body.decode("utf-8"), object_pairs_hook=unique_object,
                               parse_constant=lambda value: (_ for _ in ()).throw(ValueError("invalid number")))
            fields = submission(value) if self.path == "/_review/submit" else feedback(value)
        except (ValueError, UnicodeError, RecursionError, TimeoutError):
            self.error(400, "invalid feedback")
            return
        try:
            if self.path == "/_review/submit":
                record = self.receiver.inbox.request_publication(fields, self.receiver.args)
                receipt = {key: record[key] for key in ("id", "request_nonce", "revision")}
                self.respond(202, json_bytes(dict(receipt, state="awaiting_author_approval")))
            else:
                record = self.receiver.inbox.submit(fields)
                self.respond(201, json_bytes({key: record[key] for key in ("id", "status", "revision")}))
        except ConflictError:
            self.error(409, "revision changed or unfinished feedback")
        except OverflowError:
            self.error(429, "pending inbox is full")
        except (OSError, ValueError):
            self.error(503, "inbox unavailable")

    def __getattr__(self, name):
        if name.startswith("do_"):
            return lambda: self.error(405, "method not allowed")
        raise AttributeError(name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    serve = commands.add_parser("serve")
    serve.add_argument("--snapshot", required=True)
    serve.add_argument("--widget", required=True)
    serve.add_argument("--inbox", required=True)
    serve.add_argument("--draft-id", choices=[DRAFT], default=DRAFT)
    serve.add_argument("--bind", default="127.0.0.1")
    serve.add_argument("--port", type=int, default=4340)
    serve.add_argument("--public-origin")
    serve.add_argument("--trusted-proxy")
    serve.add_argument("--source-root")
    serve.add_argument("--external-root")
    monitor = commands.add_parser("monitor")
    monitor.add_argument("--inbox", required=True)
    monitor.add_argument("--external-root")
    resolve = commands.add_parser("resolve")
    resolve.add_argument("--inbox", required=True)
    resolve.add_argument("--external-root")
    resolve.add_argument("--id", required=True)
    resolve.add_argument("--status", required=True, choices=["done", "needs_thor", "declined"])
    resolve.add_argument("--outcome", required=True)
    args = parser.parse_args()
    inbox = None
    try:
        if args.command == "serve":
            if bool(args.public_origin) != bool(args.trusted_proxy):
                raise ValueError("public-origin and trusted-proxy are required together")
            if args.public_origin is not None and args.public_origin != PUBLIC_ORIGIN:
                raise ValueError("public-origin must be exactly " + PUBLIC_ORIGIN)
            if args.trusted_proxy is not None and not allowed_ip(args.trusted_proxy):
                raise ValueError("trusted-proxy must be a loopback or allowed LAN IP")
            if args.source_root is not None:
                source_fd = directory(args.source_root)
                os.close(source_fd)
            address = ipaddress.ip_address(args.bind)
            if address.version != 4 or not allowed_ip(args.bind):
                raise ValueError("bind must be IPv4 loopback or 192.168.1/2/3.0/24; LAN ACL is not user authentication")
            if not 0 <= args.port <= 65535:
                raise ValueError("invalid port")
            for path in (args.snapshot, args.widget):
                if not os.path.isabs(path):
                    raise ValueError("snapshot and widget paths must be absolute")
                read_absolute(path)
        inbox = Inbox(args.inbox, external_root=args.external_root)
        if args.command == "monitor":
            print(json_bytes(monitor_inbox(inbox)).decode())
        elif args.command == "resolve":
            print(json_bytes(inbox.resolve(args.id, args.status, args.outcome)).decode())
        else:
            with ReviewServer((args.bind, args.port), args, inbox) as server:
                print(json.dumps({"listening": server.server_address[0], "port": server.server_port}), flush=True)
                server.serve_forever()
    except (OSError, ValueError) as error:
        parser.exit(2, f"draft-review: {error}\n")
    except KeyboardInterrupt:
        pass
    finally:
        if inbox:
            inbox.close()


if __name__ == "__main__":
    main()
