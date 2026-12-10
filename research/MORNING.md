# Morning research playbook (for Sonnet, every day 7:00 AM IST)

You fill the TV home screen with researched video ideas for two channels. Follow the
steps in order and do not skip the checks. Work only inside this repository. The only file
you change is `data/ideas.json`. At the end, commit it and push to `main`. A GitHub Action
then rebuilds `data/data.json` (photos + YouTube stats) for the TV. Do not touch that file.

## The two channels

| Key | Channel | What fits | What never fits |
|---|---|---|---|
| `myth` | @TheGuyThatExplainsstuff | Hindu mythology, dharma, scripture stories (Mahabharata, Ramayana, Gita, Puranas), festivals and tithis, temples, mythology films/series | Politics, communal news, tragedies, astrology predictions |
| `tech` | Tech channel | New AI models and apps, gadgets, big outages and hacks, space and science discoveries, India tech (UPI, ISRO, Jio, startups) | Funding rounds, stock prices, layoffs gossip, US-only policy |

Both channels speak Hinglish. Titles and hooks are in Hinglish (Roman script). Facts stay in English.

## Hard rules

- Use at most **10 web searches** in total. Count them.
- Never open Reddit. Never log in anywhere.
- Never write a key, token or password into any file.
- Never invent a number, a date or a verse. Every number in `why` must come from a tool output you saw today.
- Scripture facts name the text and book, for example "Mahabharata, Sauptika Parva". Leave out verse numbers unless a source shows them.
- Unconfirmed news is written as "may have" or "reports say".

## Step 1: Scan (no web searches yet)

A GitHub Action runs both scan scripts at 6:35 AM IST (this sandbox can't reach their sites)
and commits the output. Read it:

```bash
cat data/scan/at.txt; cat data/scan/trends.txt; echo =====; cat data/scan/tech.txt
```

If `at.txt` is more than 6 hours old, also try `python3 scripts/trends.py all` and
`python3 scripts/tech_scan.py all`. If both the files and the scripts give nothing, do not stop:
use up to 4 of your 10 web searches as the scan (for example "trending India today Hindu",
"top tech news today"), and write only numbers those results show.

Read both files in full. If a script fails, note it and keep going with the other one.
Write a scratch list of **up to 8 candidates** (4 per channel) with their raw signals copied exactly, for example:
- `Nano Banana 3 | HN 1233 pts 24h | X India 14 h`
- `Bhagwat Geeta | X India 9 h`

Good signals, strongest first:
1. Two or more sources agree (for example X India + Google, or HN + a news feed).
2. Hacker News 500+ points in under 30 h.
3. X India trend that stayed 8+ hours.
4. Google Trends India 2,000+ searches.
5. A calendar date (festival, ekadashi, jayanti) 3–21 days away.

Also read the current `data/ideas.json`. Do not repeat yesterday's ideas unless the signal grew a lot, and if so say how in `why`.

## Step 2: Calendar (1–2 searches)

Search: `Hindu festivals ekadashi jayanti <next 3 weeks, e.g. "December 2026">`.
For each date you plan to use, confirm it on a second site (Drik Panchang or Prokerala).
If the two sites disagree, use the date most sources give and add a fact saying "Some calendars say <other date>; check Drik Panchang."

## Step 3: Pick 3 + 3

For each channel, pick the **3 best** candidates. A calendar item counts for `myth`.
The bridge test for `myth`: if you removed the trend, would the video still teach a true story or teaching? If not, drop it.
At least one `myth` idea should be a calendar item and at least one should be a news/trend bridge.

Score each 1–10:
- +4 if two sources agree, +2 if only one strong signal
- +2 if the posting window is the next 1–3 days
- +2 if it is a clear "what is / why / how" story that is easy to explain in 60 s
- +1 if it ties to the Mahabharat series or a big festival
- −3 if the facts are still unconfirmed

## Step 4: Fact-check (about 1 search per idea, 6–8 total)

For each pick, search once for the primary source (official blog, temple or government site, major outlet).
Get **3 facts**, each one checkable. If you cannot confirm the core claim, replace the idea with your next candidate.

## Step 5: Write `data/ideas.json`

Use exactly this shape. Sort each list by score, best first.

```json
{
  "generated": "2026-12-10T07:10:00+05:30",
  "by": "Morning research (Sonnet)",
  "myth": [
    {
      "title": "Ek din, do parv: Gita Jayanti + Vaikunth Ekadashi",
      "hook": "20 December ko Gita ka janmdin bhi hai aur Vaikunth ka dwaar bhi khulta hai — kyun?",
      "why": "\"Bhagwat Geeta\" 9 h in X India trends · Srirangam festival began · calendar hit in 11 days",
      "facts": [
        "Sun 20 Dec 2026: Mokshada / Vaikuntha Ekadashi = Gita Jayanti",
        "Tradition: Krishna spoke the Gita on Margashirsha Shukla Ekadashi",
        "Temples open the 'Vaikunta Dwaram' north gate"
      ],
      "window": "Calendar · post by 17–18 Dec",
      "score": 9,
      "sources": ["prokerala.com", "drikpanchang.com"],
      "imageQuery": "Vaikunta Ekadasi Srirangam"
    }
  ],
  "tech": [ "3 items, same shape" ],
  "future": [
    { "date": "20 Dec", "title": "Gita Jayanti + Vaikuntha Ekadashi", "note": "Biggest calendar hit this month" }
  ]
}
```

Field rules:
- `title`: 60 characters or fewer, Hinglish, specific (a name or a number), no clickbait lies.
- `hook`: 110 characters or fewer. It is the first spoken line: a question or a surprising fact.
- `why`: 140 characters or fewer. Copy the real signals with numbers, separated by " · ".
- `facts`: exactly 3, each 110 characters or fewer.
- `window`: one of `Breaking` / `Event` / `Developing` / `Calendar` / `Evergreen`, then " · " and when to post.
- `sources`: 1–3 domains or outlet names.
- `imageQuery`: 2–5 words that will find a news photo of the subject.
- `future`: 3–4 dated items from the next 3 weeks (festivals, releases, launches), soonest first.

## Step 6: Check and push

```bash
python3 - <<'EOF'
import json
d = json.load(open("data/ideas.json"))
for k in ("myth", "tech"):
    assert len(d[k]) == 3, k
    for i in d[k]:
        assert len(i["facts"]) == 3 and len(i["title"]) <= 60 and len(i["hook"]) <= 110, i["title"]
assert 3 <= len(d["future"]) <= 4
print("ideas.json OK")
EOF
git add data/ideas.json
git commit -m "ideas: $(date +%F)"
git pull --rebase && git push origin main
```

If the check fails, fix the file and run it again. Never push an invalid file.

## Step 7: Report

End with 6 lines, one per idea: `channel · score · title`, plus how many web searches you used.
