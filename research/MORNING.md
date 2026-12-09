# Morning research for the TV home screen

Run every day at 7:00 AM IST by a Claude cloud scheduled task. Goal: rewrite
`data/ideas.json` with fresh, researched video ideas for two channels, then
commit and push. A GitHub Action rebuilds `data/data.json` for the TV after the push.

Channels:
- **Mythology**, @TheGuyThatExplainsstuff: Hindu mythology, dharma and scripture explainers in Hinglish.
- **Tech**: latest tech, AI and modern science explained in Hinglish with motion graphics.

Budget: at most 10 web searches in total. Do not open Reddit, and do not log in anywhere.
No keys are needed; never write a key or token into any file.

## Steps

1. Scan (no searches yet):
   - `python3 scripts/trends.py all` (Google Trends India + X India, niche items flagged)
   - `python3 scripts/tech_scan.py all` (Hacker News, tech/science news feeds, arXiv)
   - Optional, only if `yt-dlp` installs cleanly with `pip install yt-dlp`: `python3 scripts/trends.py yt "<topic>"` on the top 2 mythology candidates.
2. Calendar: one web search for Hindu festivals, ekadashi and jayanti dates in the next 3 weeks from today. Cross-check every date with a second source (Drik Panchang or Prokerala). If sources disagree, say so in the facts.
3. Pick **3 mythology** and **3 tech** ideas. Prefer what two platforms agree on. Each needs an honest bridge (the video would still teach something true without the trend). Skip politics, tragedies and anything already in the previous `data/ideas.json` unless it has grown.
4. Fact-check each idea with 1–2 searches. Facts must be checkable; label unconfirmed news as "may have" / "reports say". Scripture claims must name the text (e.g. "Mahabharata, Sauptika Parva"), never invent verse numbers.
5. Write `data/ideas.json` with exactly this shape (keep it valid JSON; Hinglish titles and hooks, English facts):

```json
{
  "generated": "<ISO time with +05:30>",
  "by": "Morning research (cloud)",
  "myth": [ { "title": "", "hook": "", "why": "signals with real numbers", "facts": ["", "", ""],
              "window": "Breaking|Event|Developing|Calendar|Evergreen · when to post", "score": 1-10,
              "sources": ["domain or outlet"], "imageQuery": "short news search for a photo" } ],
  "tech": [ same shape ],
  "future": [ { "date": "20 Dec", "title": "", "note": "" } ]
}
```

   `future` = 3–4 dated calendar items and upcoming releases in the next 3 weeks, soonest first.
   Titles ≤ 60 characters, hooks ≤ 110, each fact ≤ 110, `why` ≤ 140. Sort each list by score, best first.
6. Validate: `python3 -c "import json;json.load(open('data/ideas.json'))"`.
7. Commit only `data/ideas.json` with the message `ideas: <date>` and push to `main`.
