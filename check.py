"""Compares site.toml with what is live and lists what is new, missing or stale.

Read-only: it changes no file and publishes nothing. Run: python3 check.py
Exit code: 0 nothing to do, 1 something to look at, 2 a check could not run.
Log lines go to stderr and start with "site check:". The report goes to stdout.
It reads site.toml and the CV's dates, never template.html, so it holds no contact details.
"""
import re, subprocess, sys, time, tomllib, urllib.error, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from pathlib import Path

NUMBER_DAYS, FACT_DAYS = 30, 120
ROOT = Path(__file__).parent
DATE_ON_CV = re.compile(r"\d\d/\d{4}")
look, failed, by_hand = [], [], []


def log(message):
    print("site check:", message, file=sys.stderr)


def fetch(operation, url):
    """Returns (status, body). Status 0 means no answer."""
    start, status, body, error = time.monotonic(), 0, b"", ""
    try:
        request = urllib.request.Request(url, headers={"User-Agent": "PersonalSiteCheck/1.0"})
        with urllib.request.urlopen(request, timeout=20) as r:
            status, body = r.status, r.read()
    except urllib.error.HTTPError as e:
        status, error = e.code, type(e).__name__
    except Exception as e:
        error = f"{type(e).__name__}: {e}"
    ms = round((time.monotonic() - start) * 1000)
    log(f"{operation} {url}: {'failed: ' + error if error else 'ok'} (HTTP {status or 'none'}) {ms} ms")
    return status, body


def same(url):
    return url.split("?source=")[0].rstrip("/")


def probe(url):
    """The address to test. These sites answer 200 for pages that don't exist, or refuse scripts, so ask their public API."""
    if "youtube.com/watch" in url or "youtube.com/shorts/" in url:
        return "https://www.youtube.com/oembed?format=json&url=" + urllib.parse.quote(url, safe="")
    if m := re.fullmatch(r"https://pypi\.org/project/([^/]+)/?", url):
        return f"https://pypi.org/pypi/{m[1]}/json"
    if m := re.fullmatch(r"https://www\.npmjs\.com/package/(.+)", url):
        return f"https://registry.npmjs.org/{m[1]}"
    return url


def tidy(s):
    return " ".join((s or "").replace("’", "'").split())


def feed_items(body):
    root, atom = ET.fromstring(body), "{http://www.w3.org/2005/Atom}"
    items = [(tidy(i.findtext("title")), same(i.findtext("link")), i.findtext("pubDate")[5:16]) for i in root.iter("item")]
    items += [(tidy(i.findtext(atom + "title")), same(i.find(atom + "link").get("href")), i.findtext(atom + "published")[:10])
              for i in root.iter(atom + "entry")]
    return items


def check_writing(d, pool):
    listed = {}
    for p in d["writing"]:
        for u in [p["url"], *p.get("also", [])]:
            listed[same(u)] = p
    skip = {same(u) for u in d["left_out"]["pieces"]}
    seen = set()
    results = pool.map(lambda p: fetch("read feed", p["feed"]), d["places"])
    for place, (status, body) in zip(d["places"], results):
        try:
            if status != 200:
                raise ValueError(f"HTTP {status or 'none'}")
            items = feed_items(body)
        except Exception as e:
            log(f"parse feed {place['feed']}: failed: {type(e).__name__}: {e}")
            failed.append(f"Feed not read: {place['url']} ({e})")
            continue
        log(f"compare feed {place['url']}: {len(items)} pieces")
        seen |= {url for _, url, _ in items}
        for title, url, when in items:
            if url in skip:
                continue
            if url not in listed:
                look.append(f"NEW piece, not in the list: “{title}”, {when}, {url}")
            elif url == same(listed[url]["url"]) and title != tidy(listed[url]["title"]):
                look.append(f"CHANGED title: list has “{listed[url]['title']}”, live has “{title}”")
    return seen


def check_links(d, pool, seen):
    """seen = pieces already found in a live feed, which need no second look."""
    rows = [r for r in d["projects"] + d["writing"] + d["places"] if r.get("url")]
    urls = {r["url"] for r in rows} | {u for p in d["writing"] for u in p.get("also", [])}
    for u in sorted(u for u in urls if u.startswith("/")):
        ok = (ROOT / f"public{u}").is_file()
        log(f"find file {u}: {'ok' if ok else 'failed: not in public/'}")
        if not ok:
            look.append(f"DEAD link: {u} is not in public/")
    web = sorted(u for u in urls if u.startswith("http") and same(u) not in seen)
    for u, (status, _) in zip(web, pool.map(lambda u: fetch("open link", probe(u)), web)):
        if status in (404, 410) or (status == 400 and probe(u) != u):
            look.append(f"DEAD link: {u} (HTTP {status})")
        elif status != 200:
            by_hand.append(f"{u} (HTTP {status or 'none'})")


def check_cv(d):
    pdf = ROOT / "public/documents/Tanya.pdf"
    try:
        run = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True, timeout=30, check=True)
    except Exception as e:
        log(f"read CV: failed: {type(e).__name__}: {e}")
        failed.append(f"CV not read ({type(e).__name__}); this check needs pdftotext")
        return
    lines = [tidy(l) for l in run.stdout.splitlines()]
    log(f"read CV: ok, {len(lines)} lines")
    rows = [r for r in d["work"] + d["projects"] + d["education"] + hidden(d) if r.get("cv")]
    for r in rows:
        line = next((l for l in lines if r["cv"] in l), None)
        if line is None:
            look.append(f"CV: “{r['title']}” is in site.toml, but “{r['cv']}” is not in the CV")
        elif r["cv_dates"] not in line:
            look.append(f"CV: dates differ for “{r['title']}”: list has {r['cv_dates']}, CV line is “{line}”")
        if not set(re.findall(r"\d{4}", r["when"])) <= set(re.findall(r"\d{4}", r["cv_dates"])):
            look.append(f"DATES: “{r['title']}” shows “{r['when']}” but its CV dates are {r['cv_dates']}")
    known = [r["cv"] for r in rows] + d["left_out"]["cv_lines"]
    for l in lines:
        if DATE_ON_CV.search(l) and not any(k in l for k in known):
            look.append(f"CV line not on the site: “{l}”")
    whole = " ".join(lines)
    for n in d["numbers"]:
        if n["cv"] not in whole:
            look.append(f"NUMBER: list has “{n['cv']}”, not found in the CV")


def check_ages(d):
    for n in d["numbers"]:
        age = (date.today() - n["checked"]).days
        log(f"age of number {n['name']}: {age} days")
        if age > NUMBER_DAYS:
            look.append(f"STALE number: {n['name']}, last checked {n['checked']} ({age} days ago)")
    for r in [d["intro"]] + d["projects"] + d["writing"] + d["work"] + d["education"] + hidden(d):
        age = (date.today() - r["checked"]).days
        if age > FACT_DAYS:
            look.append(f"STALE: “{r.get('title', 'Introduction')}”, last checked {r['checked']} ({age} days ago)")


def hidden(d):
    """Facts kept in site.toml but not shown. Their CV lines and age are checked, their links are not."""
    return d.get("hidden_projects", []) + d.get("awards", [])


def main():
    d = tomllib.loads((ROOT / "site.toml").read_text())
    with ThreadPoolExecutor(6) as pool:
        check_links(d, pool, check_writing(d, pool))
    check_cv(d)
    check_ages(d)
    print(f"Site check, {date.today()}")
    for heading, rows in (("To look at", look), ("Could not check", failed), ("Open by hand (no normal answer to an automated check)", by_hand)):
        print(f"\n{heading}: {len(rows) or 'none'}")
        for r in rows:
            print(" -", r)
    return 2 if failed else 1 if look else 0


if __name__ == "__main__":
    sys.exit(main())
