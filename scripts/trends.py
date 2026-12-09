#!/usr/bin/env python3
"""Pull what is trending right now, for The Guy That Explains trend scans.

Usage:
  python3 trends.py google                 # Google daily search trends, India
  python3 trends.py x                      # X (Twitter) trending list, India, last ~24 h
  python3 trends.py yt "mahabharat"        # Shorts on a topic, rising ones by views per day
  python3 trends.py suggest "karna"        # what people type on YouTube + Google after a word
  python3 trends.py all                    # google + x, then flags anything on-niche

Options: --geo IN (google), --days 30 (yt), --n 15. Needs yt-dlp for `yt`.
Standard library otherwise.
"""
import argparse
import concurrent.futures as cf
import html
import json
import re
import subprocess
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/130 Safari/537.36")

# Words that mark a trend as close to the channel's niche.
NICHE = re.compile(
    r"(krishna|krishn|ram\b|rama|ramayan|mahabharat|shiv|shiva|mahadev|hanuman|"
    r"ganesh|ganpati|durga|devi|kali|lakshmi|vishnu|brahma|karna|arjun|bhishma|"
    r"draupadi|sita|ravan|gita|geeta|veda|vedic|upanishad|purana|sanatan|hindu|"
    r"dharma|mandir|temple|ayodhya|kashi|varanasi|vrindavan|mathura|kumbh|"
    r"ekadashi|purnima|amavasya|navratri|diwali|holi|janmashtami|chhath|"
    r"gopashtami|shivratri|puja|aarti|bhajan|sant|guru|baba|maharaj|acharya|"
    r"shankaracharya|rambhadracharya|premanand|yoga|mantra|om\b|jai shri|"
    r"संत|राम|कृष्ण|शिव|हनुमान|गणेश|देवी|माता|पूजा|व्रत|धर्म|सनातन|मंदिर|"
    r"गोपाष्टमी|एकादशी|पूर्णिमा|अमावस्या|आचार्य|महाराज|जयंती)",
    re.I,
)


def fetch(url, timeout=25):
    req = urllib.request.Request(url, headers={"User-Agent": UA,
                                               "Accept-Language": "en-IN,hi;q=0.8"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")


def mark(s):
    return "  <-- niche" if NICHE.search(s) else ""


# ---------------------------------------------------------------- Google
def google(geo="IN", n=20):
    xml = fetch(f"https://trends.google.com/trending/rss?geo={geo}")
    ns = {"ht": "https://trends.google.com/trending/rss"}
    root = ET.fromstring(xml)
    rows = []
    for it in root.iter("item"):
        title = it.findtext("title") or ""
        traffic = it.findtext("ht:approx_traffic", default="", namespaces=ns)
        date = it.findtext("pubDate") or ""
        news = [x.findtext("ht:news_item_title", default="", namespaces=ns)
                for x in it.findall("ht:news_item", ns)]
        rows.append((title, traffic, date, news[:2]))
    print(f"\n### Google daily search trends ({geo}) - {len(rows)} items")
    for title, traffic, date, news in rows[:n]:
        print(f"- {title}  [{traffic or '?'} searches]  {date[5:22]}{mark(title + ' ' + ' '.join(news))}")
        for h in news:
            if h:
                print(f"    news: {html.unescape(h)[:110]}")
    return [r[0] for r in rows]


# ---------------------------------------------------------------- X / Twitter
def x_trends(n=30):
    page = fetch("https://trends24.in/india/")
    # Each hourly block: <h3 class="title" data-timestamp=..>time</h3> then <ol> of trends.
    blocks = re.split(r'<h3 class="?title"?', page)[1:]
    if not blocks:
        sys.exit("trends24 layout changed; open https://trends24.in/india/ in the browser instead.")
    seen, score = {}, {}
    for i, b in enumerate(blocks[:24]):  # last ~24 hourly snapshots
        names = re.findall(r'class="?trend-link"?[^>]*>([^<]+)</a>', b)
        for rank, name in enumerate(names):
            name = html.unescape(name).strip()
            seen[name] = seen.get(name, 0) + 1
            score[name] = score.get(name, 0) + max(0, 50 - rank)
    latest = [html.unescape(x).strip() for x in
              re.findall(r'class="?trend-link"?[^>]*>([^<]+)</a>', blocks[0])]
    ranked = sorted(score, key=lambda k: -score[k])
    print(f"\n### X (Twitter) India - top now, and staying power over the last {min(24, len(blocks))} hourly lists")
    print("Right now: " + " | ".join(latest[:15]))
    print("Strongest over the day (hours in the list):")
    for name in ranked[:n]:
        print(f"- {name}  [{seen[name]} h]{mark(name)}")
    return ranked[:n]


# ---------------------------------------------------------------- YouTube
def _details(url):
    try:
        out = subprocess.run(["yt-dlp", "-j", "--skip-download", "--no-warnings", url],
                             capture_output=True, text=True, timeout=60).stdout
        d = json.loads(out)
        return {"url": url, "title": d.get("title"), "views": d.get("view_count") or 0,
                "likes": d.get("like_count"), "date": d.get("upload_date"),
                "dur": d.get("duration"), "ch": d.get("channel"),
                "subs": d.get("channel_follower_count"), "tags": d.get("tags") or []}
    except Exception:
        return None


def _flat(src, limit):
    try:
        out = subprocess.run(["yt-dlp", "--flat-playlist", "-J", "--playlist-end", str(limit), src],
                             capture_output=True, text=True, timeout=120).stdout
    except FileNotFoundError:
        sys.exit("yt-dlp missing: brew install yt-dlp")
    return (json.loads(out) or {}).get("entries", []) if out else []


def yt(query, days=30, n=15):
    """Shorts on a topic, ranked by views per day since upload (what is rising now)."""
    import datetime as dt
    tag = re.sub(r"\W+", "", query.lower())
    pool = {}
    # 1. The topic's Shorts hashtag feed: real Shorts, the ones YouTube is pushing.
    for e in _flat(f"https://www.youtube.com/hashtag/{tag}/shorts", 60):
        pool[e["url"]] = e.get("view_count") or 0
    # 2. A plain search, keeping only short videos.
    for e in _flat(f"ytsearch60:{query} shorts", 60):
        if (e.get("duration") or 999) <= 180:
            pool.setdefault(e["url"], e.get("view_count") or 0)
    urls = sorted(pool, key=lambda u: -pool[u])[: max(n * 2, 24)]
    with cf.ThreadPoolExecutor(8) as ex:
        rows = [r for r in ex.map(_details, urls) if r and r["date"]]
    today = dt.date.today()
    for r in rows:
        up = dt.datetime.strptime(r["date"], "%Y%m%d").date()
        r["age"] = max((today - up).days, 1)
        r["vpd"] = r["views"] / r["age"]
    recent = sorted([r for r in rows if r["age"] <= days], key=lambda r: -r["vpd"])
    older = sorted([r for r in rows if r["age"] > days], key=lambda r: -r["vpd"])

    def show(r):
        subs = f"{r['subs']:,}" if r["subs"] else "?"
        mult = f" | {r['views'] / r['subs']:.1f}x subs" if r["subs"] else ""
        print(f"- {r['vpd']:>10,.0f}/day | {r['views']:>11,} views | {r['age']} d old | "
              f"{r['dur'] or '?'} s | {r['ch']} ({subs} subs){mult}")
        print(f"    {(r['title'] or '')[:95]}  {r['url']}")

    print(f"\n### YouTube Shorts on '{query}': uploaded in the last {days} days, by views per day")
    for r in recent[:n]:
        show(r)
    if not recent:
        print("- none of the top Shorts are that new; the topic runs on evergreen hits")
    print(f"\n### Evergreen hits on '{query}' (older, still the most-watched)")
    for r in older[:6]:
        show(r)
    rows = recent + older
    tags = {}
    for r in rows:
        for t in r["tags"]:
            tags[t.lower()] = tags.get(t.lower(), 0) + 1
    common = [t for t, c in sorted(tags.items(), key=lambda kv: -kv[1]) if c > 1][:15]
    if common:
        print("Tags used by more than one: " + ", ".join(common))
    return rows


# ---------------------------------------------------------------- autocomplete
def suggest(word):
    print(f"\n### What people type after '{word}'")
    for label, ds in (("YouTube", "&ds=yt"), ("Google", "")):
        u = (f"https://suggestqueries.google.com/complete/search?client=firefox{ds}"
             f"&hl=hi&gl=IN&q={urllib.parse.quote(word)}")
        try:
            data = json.loads(fetch(u))
            print(f"{label}: " + " | ".join(data[1]))
        except Exception as e:
            print(f"{label}: failed ({e})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["google", "x", "yt", "suggest", "all"])
    ap.add_argument("query", nargs="?", default="")
    ap.add_argument("--geo", default="IN")
    ap.add_argument("--days", type=int, default=30, help="yt: how new counts as rising")
    ap.add_argument("--n", type=int, default=15)
    a = ap.parse_args()

    if a.cmd in ("yt", "suggest") and not a.query:
        sys.exit(f"{a.cmd} needs a topic, e.g. trends.py {a.cmd} \"mahabharat\"")
    if a.cmd == "google":
        google(a.geo, a.n)
    elif a.cmd == "x":
        x_trends(a.n)
    elif a.cmd == "yt":
        yt(a.query, a.days, a.n)
    elif a.cmd == "suggest":
        suggest(a.query)
    else:
        g = google(a.geo, 25)
        x = x_trends(30)
        hits = [t for t in g + x if NICHE.search(t)]
        print("\n### On-niche right now (check each before using)")
        print("\n".join(f"- {h}" for h in dict.fromkeys(hits)) or "- none flagged; read the lists for events to connect to")


if __name__ == "__main__":
    main()
