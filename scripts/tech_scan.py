#!/usr/bin/env python3
"""Tech Desk scanner: Hacker News, arXiv and tech/science news feeds, standard library only.

  python3 tech_scan.py hn                     # HN front page, ranked by points
  python3 tech_scan.py hn "neuralink" --days 7  # HN stories on a topic, last N days
  python3 tech_scan.py arxiv "room temperature superconductor" --n 5
  python3 tech_scan.py news                   # latest headlines from all feeds
  python3 tech_scan.py news "spacex"          # only headlines matching a word
  python3 tech_scan.py all                    # hn + news
"""
import argparse, json, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

UA = {"User-Agent": "tech-desk-scanner/1.0"}
FEEDS = {
    "ScienceDaily": "https://www.sciencedaily.com/rss/top/science.xml",
    "ScienceDaily Tech": "https://www.sciencedaily.com/rss/top/technology.xml",
    "Ars Technica": "https://feeds.arstechnica.com/arstechnica/index",
    "The Verge": "https://www.theverge.com/rss/index.xml",
    "TechCrunch": "https://techcrunch.com/feed/",
    "NASA": "https://www.nasa.gov/news-release/feed/",
    "Space.com": "https://www.space.com/feeds/all",
    "Phys.org": "https://phys.org/rss-feed/",
    "MIT Tech Review": "https://www.technologyreview.com/feed/",
    "Gadgets360 (India)": "https://feeds.feedburner.com/gadgets360-latest",
    "Inc42 (India)": "https://inc42.com/feed/",
    "PIB Science (India)": "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3",
}

def fetch(url, timeout=20):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()

def age(ts):
    h = (time.time() - ts) / 3600
    return f"{h:.0f}h" if h < 48 else f"{h/24:.0f}d"

def hn(query, days, n):
    if query:
        since = int(time.time() - days * 86400)
        url = ("https://hn.algolia.com/api/v1/search?tags=story&hitsPerPage=50&query="
               + urllib.parse.quote(query) + f"&numericFilters=created_at_i>{since}")
    else:
        url = "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=40"
    hits = json.loads(fetch(url))["hits"]
    hits.sort(key=lambda h: h.get("points") or 0, reverse=True)
    print(f"### Hacker News {'— ' + query if query else 'front page'} (points · comments · age)")
    for h in hits[:n]:
        print(f"{h.get('points') or 0:>5} pts {h.get('num_comments') or 0:>4} c {age(h['created_at_i']):>4}  "
              f"{h['title']}\n      {h.get('url') or ''}  https://news.ycombinator.com/item?id={h['objectID']}")

def arxiv(query, n):
    url = ("https://export.arxiv.org/api/query?sortBy=submittedDate&sortOrder=descending&max_results="
           f"{n}&search_query=all:" + urllib.parse.quote(query))
    ns = {"a": "http://www.w3.org/2005/Atom"}
    root = ET.fromstring(fetch(url, 40))
    print(f"### arXiv newest — {query}  (preprints: NOT peer reviewed)")
    for e in root.findall("a:entry", ns):
        t = " ".join(e.find("a:title", ns).text.split())
        d = e.find("a:published", ns).text[:10]
        link = e.find("a:id", ns).text
        s = " ".join(e.find("a:summary", ns).text.split())[:300]
        print(f"{d}  {t}\n      {link}\n      {s}…")

def news(word, n):
    pat = re.compile(r"\b" + re.escape(word) + r"\b", re.I) if word else None
    rows, failed = [], []
    for name, url in FEEDS.items():
        try:
            root = ET.fromstring(fetch(url))
        except Exception:
            failed.append(name); continue
        items = root.findall(".//item") or root.findall(".//{http://www.w3.org/2005/Atom}entry")
        for it in items[:25]:
            g = lambda tag: (it.findtext(tag) or it.findtext("{http://www.w3.org/2005/Atom}" + tag) or "").strip()
            title = " ".join(g("title").split())
            link = g("link") or (it.find("{http://www.w3.org/2005/Atom}link").get("href")
                                 if it.find("{http://www.w3.org/2005/Atom}link") is not None else "")
            ds = g("pubDate") or g("published") or g("updated")
            try:
                ts = parsedate_to_datetime(ds).timestamp()
            except Exception:
                try:
                    from datetime import datetime
                    ts = datetime.fromisoformat(ds.replace("Z", "+00:00")).timestamp()
                except Exception:
                    ts = 0
            if pat and not pat.search(title):
                continue
            rows.append((ts, name, title, link))
    rows.sort(reverse=True)
    seen, uniq = set(), []
    for r in rows:
        k = r[2].lower()[:60]
        if k not in seen:
            seen.add(k); uniq.append(r)
    rows = uniq
    print(f"### News feeds{' — ' + word if word else ''} (newest first)")
    for ts, name, title, link in rows[:n]:
        print(f"{age(ts) if ts else '?':>4}  [{name}] {title}\n      {link}")
    if failed:
        print("(feeds that failed: " + ", ".join(failed) + ")")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["hn", "arxiv", "news", "all"])
    ap.add_argument("query", nargs="?", default="")
    ap.add_argument("--days", type=int, default=7)
    ap.add_argument("--n", type=int, default=20)
    a = ap.parse_args()
    if a.cmd == "arxiv" and not a.query:
        sys.exit("arxiv needs a query")
    if a.cmd in ("hn", "all"):
        hn(a.query, a.days, a.n); print()
    if a.cmd in ("news", "all"):
        news(a.query, a.n if a.cmd == "news" else 30)
    if a.cmd == "arxiv":
        arxiv(a.query, a.n)

if __name__ == "__main__":
    main()
