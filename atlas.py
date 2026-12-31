#!/usr/bin/env python3
"""Eval Atlas. A submission is independent of the list of published revisions."""
from html import escape, unescape
from html.parser import HTMLParser
import argparse
import hashlib
import base64
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / "collection.json"
SITE = ROOT / "site"
FORMATS = {".html", ".js", ".css", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".svg", ".mp4",
           ".gif", ".webm", ".woff", ".woff2", ".vtt", ".json", ".mp3", ".wav", ".pdf", ".ico"}

def require(test, message):
    if not test:
        raise ValueError(message)

def slug(value):
    require(isinstance(value, str) and re.fullmatch(r"[a-z][a-z0-9-]{0,63}", value)
            and value not in {"home", "research", "papers", "constructor"},
            "Choose a unique lowercase paper ID, e.g. motion-bench. Reserved ID or invalid name: " + str(value))
    return value

def git(*args):
    p = subprocess.run(["git", *args], cwd=ROOT, capture_output=True)
    require(p.returncode == 0, p.stderr.decode(errors="replace").strip() or "Git command failed")
    return p.stdout

def read_json(raw):
    def pairs(items):
        out = {}
        for k, v in items:
            require(k not in out, "Duplicate JSON field: " + k)
            out[k] = v
        return out
    return json.loads(raw, object_pairs_hook=pairs)

def examples():
    # Built-in demonstrations are explicitly selected by the site maintainer.
    ids = (SITE / "examples.txt").read_text().split()
    keys = [slug(s) for s in ids]
    require(len(set(keys)) == len(keys), "Duplicate built-in example")
    return keys

def manifest():
    data = read_json(MANIFEST.read_bytes())
    require(isinstance(data, dict), "collection.json must be an object")
    demos = examples()
    for key, revision in data.items():
        slug(key)
        require(key not in demos, "Duplicate project in site/examples.txt and collection.json: " + key)
        require(isinstance(revision, str) and re.fullmatch("[a-f0-9]{40}|[a-f0-9]{64}", revision),
                "Invalid commit for " + key)
    return data

def paper(key, revision=None):
    """Read the author's HTML document and only the files used by that page."""
    prefix = "papers/" + slug(key) + "/"
    def obtain(name, optional=False):
        path = prefix + name
        if revision:
            entry = git("ls-tree", revision, "--", path)
            if optional and not entry:
                return b""
            require(entry.startswith((b"100644 blob ", b"100755 blob ")), "Missing or non-regular file: " + path)
            return git("show", "--no-textconv", revision + ":" + path)
        f = ROOT / path
        if optional and not f.exists() and not f.is_symlink():
            return b""
        require(f.is_file() and f.resolve() == f, "Missing file or symlink: " + path)
        return f.read_bytes()

    assets = {}
    def resource(url):
        url = url.strip()
        if not url or url.startswith(("#", "https://", "mailto:", "data:")):
            return url
        if url.startswith("./"):
            url = url[2:]
        path = urlsplit(url).path
        require(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_./-]*", path)
                and all(s and not s.startswith(".") for s in path.split("/"))
                and PurePosixPath(path).suffix.lower() in FORMATS
                and path.lower() not in ("paper.json", "index.html", "page.js", "style.css"),
                key + ": invalid media path " + url)
        if prefix + path not in assets:
            assets[prefix + path] = obtain(path)
        return prefix + url

    class Page(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=False)
            self.meta, self.body, self.title = {}, [], []
            self.in_title = self.in_body = False

        def handle_starttag(self, tag, attrs):
            data = dict(attrs)
            if tag == "title":
                self.in_title = True
            if tag == "body":
                self.in_body = True
                return
            if tag == "meta" and "name" in data:
                name, value = data["name"], data.get("content") or ""
                if name == "asset":
                    resource(value)
                else:
                    self.meta[name] = value
            if tag == "script":
                require(data.get("src") in ("page.js", "./page.js"), key + ": put page code in page.js")
                return
            if tag == "style":
                raise ValueError(key + ": put page styles in style.css")
            if self.in_body:
                fields = []
                for k, v in attrs:
                    if k in ("src", "poster", "href") and v:
                        v = resource(v)
                    fields.append(k if v is None else k + '="' + escape(v, quote=True) + '"')
                self.body.append("<" + tag + (" " if fields else "") + " ".join(fields) + ">")

        def handle_endtag(self, tag):
            if tag == "title":
                self.in_title = False
            if tag == "body":
                self.in_body = False
            elif self.in_body and tag != "script":
                self.body.append("</" + tag + ">")

        def handle_data(self, text):
            if self.in_title:
                self.title.append(text)
            if self.in_body:
                self.body.append(text)

        def handle_entityref(self, name):
            self.handle_data("&" + name + ";")

        def handle_charref(self, name):
            self.handle_data("&#" + name + ";")

    page = Page()
    page.feed(obtain("index.html").decode("utf-8-sig"))
    page.close()
    meta = page.meta
    name = unescape("".join(page.title)).strip() or key
    body = "".join(page.body).strip()
    require(body, key + ": provide a non-empty HTML body")
    year = meta.get("year", "")
    require(not year or re.fullmatch(r"[0-9]{4}", year), key + ": expected four-digit year")
    def pair(field, default):
        field_text = meta.get(field) or default
        return [meta.get(field + "-zh") or field_text, field_text]
    css = obtain("style.css", True).decode("utf-8")
    css = re.sub(r"""url\(\s*['"]?([^'")]+?)['"]?\s*\)""",
                 lambda m: 'url("' + resource(m[1]) + '")', css)
    row = dict(id=key, name=name, title=pair("subtitle", name), year=year,
               venue=meta.get("venue", "").strip(),
               affiliations=pair("affiliations", ""), shortAffiliations=pair("affiliations-short", ""),
               topic=pair("topic", "Research"), kind=meta.get("theme", ""),
               author=meta.get("author", ""), paperTitle=meta.get("citation_title", name),
               html=body, css=css, script=obtain("page.js", True).decode("utf-8"))
    for field, dest in [("cover", "cover"), ("teaser", "video")]:
        if meta.get(field):
            row[dest] = resource(meta[field])
    return row, assets

def collect(chosen, draft):
    rows, assets, scripts = [], {}, []
    demos = examples()
    for key in dict.fromkeys(([draft] if draft else []) + list(chosen) + demos):
        row, files = paper(key, None if key == draft else chosen.get(key))
        if key == draft:
            row["private"] = True
        row["external"] = key in demos
        script = row.pop("script")
        if script.strip():
            scripts.append("pages.set(" + json.dumps(key) + ", function(root, api){\n" + script + "\nif (typeof mount === 'function') return mount(root, api);\n});")
        rows.append(row)
        assets.update(files)
    return rows, assets, scripts


def bundle(code, kind):
    exe = os.environ.get("ESBUILD") or shutil.which("esbuild")
    require(exe, "Release needs esbuild on PATH or ESBUILD pointing to its binary. Preview only needs Python.")
    cmd = [exe, "--minify", "--target=es2020", "--charset=utf8", "--legal-comments=none", "--loader=" + kind]
    if kind == "js":
        cmd.append("--format=iife")
    return subprocess.run(cmd, input=code, text=True, check=True, capture_output=True).stdout.strip()

def build(chosen, draft=None, release=False):
    rows, files, experiments = collect(chosen, draft)
    def read(name):
        return (SITE / name).read_text(encoding="utf-8")
    html, css = read("index.html"), read("style.css")
    records = json.dumps(rows, ensure_ascii=False).replace("<", r"\u003c")
    scripts = ["const projects=" + records + ";", "const pages=new Map();",
               read("experiments.js"), read("news.js"), read("optics.js"), *experiments, read("app.js")]
    js = "\n;\n".join(scripts)
    if release:
        js, css = bundle(js, "js"), bundle(css, "css")
    js = re.sub(r"</script", lambda _: r"<\/script", js, flags=re.I)
    mark = base64.b64encode((SITE / "mark.svg").read_bytes()).decode()
    html = html.replace("./mark.svg", "data:image/svg+xml;base64," + mark)
    html = html.replace('<link rel="stylesheet" href="./style.css">', "<style>" + css + "</style>")
    html = html.replace("</body>", "<script>" + js + "</script></body>")
    files["index.html"] = html.encode()
    # Always use a fresh output directory. Old drafts cannot survive a new build.
    destination = ROOT / ("dist" if release else "_preview")
    require(not destination.is_symlink(), "Output directory cannot be a symlink")
    tracking = ROOT / (".atlas-" + destination.name + ".json")
    require(not tracking.is_symlink(), "Unsafe output metadata path")
    if destination.exists():
        require(tracking.is_file() and destination.is_dir(), "Move the existing " + destination.name + " aside before building")
        old = read_json(tracking.read_bytes())
        for f in destination.rglob("*"):
            require(not f.is_symlink(), "Symlink found in generated output")
            if not f.is_dir():
                require(f.is_file() and old.get(f.relative_to(destination).as_posix()) == hashlib.sha256(f.read_bytes()).hexdigest(),
                        "Output has manual changes. Move it aside before building: " + str(f))
    with tempfile.TemporaryDirectory(prefix=".atlas-", dir=ROOT) as scratch:
        new = Path(scratch) / "site"
        for path, data in sorted(files.items()):
            target = new / path
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(data)
        if destination.exists():
            destination.rename(Path(scratch) / "old")
        new.rename(destination)
        tracking.write_text(json.dumps({p: hashlib.sha256(data).hexdigest() for p, data in files.items()}), encoding="utf-8")
    print("Selected projects:", ", ".join(r["id"] for r in rows) or "(none)")
    print("Open", (destination / "index.html").as_uri() + ("#/" + draft if draft else ""))
    print("Generated", len(files), "files. Nothing was pushed to GitHub.")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["check", "preview", "insert", "list", "release"])
    parser.add_argument("id", nargs="?", help="folder name under papers/")
    args = parser.parse_args()
    chosen = manifest()
    key = slug(args.id) if args.id else None
    if args.action in ("check", "insert"):
        require(key, "Enter one paper ID")
    if args.action == "check":
        record, assets = paper(key)
        print("OK:", record["name"], *sorted(assets), sep="\n")
    elif args.action == "preview":
        build(chosen, key)
    elif args.action == "insert":
        require(key not in examples(), "Built-in example already listed in site/examples.txt: " + key)
        revision = git("rev-parse", "--verify", "HEAD").decode().strip()
        original = paper(key)
        require(original == paper(key, revision), "Commit the paper and its assets before inserting it.")
        chosen[key] = revision
        tmp = ROOT / "collection.json.tmp"
        require(not MANIFEST.is_symlink() and not tmp.exists() and not tmp.is_symlink(), "Unexpected manifest path")
        tmp.write_text(json.dumps(chosen, indent=2) + "\n", encoding="utf-8")
        tmp.replace(MANIFEST)
        print(key, "selected at", revision[:12], "in collection.json. No deployment was made.")
    elif args.action == "list":
        for name, ref in chosen.items():
            print(name, ref[:12])
        print("Selected:", len(chosen))
    else:
        require(not key, "release takes no paper ID")
        build(chosen, release=True)

if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        sys.exit("Atlas: " + (exc.stderr if isinstance(exc, subprocess.CalledProcessError) and exc.stderr else str(exc)))
