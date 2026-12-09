# tv-home

A calm home screen for a Samsung Tizen TV: clock, weather, YouTube channel stats and
researched video ideas for two channels, plus an app bar that launches the streaming apps.

| Part | What it does |
|---|---|
| `app/` | The Tizen web app (plain HTML/CSS/JS, 1920×1080). `config.js` holds the settings. |
| `data/data.json` | What the TV reads (raw GitHub URL). Built by `scripts/build.mjs`. |
| `.github/workflows/stats.yml` | Rebuilds `data/data.json` every 30 min (channel stats + idea photos). No keys. |
| `research/MORNING.md` | Playbook a Claude cloud task follows at 7:00 AM IST to write `data/ideas.json`. |
| `scripts/` | `build.mjs` (data), `trends.py` + `tech_scan.py` (research scans), `install-tv.sh` (package + install on the TV). |
| `server.mjs` | Optional local preview server on :8787. |

Settings and any keys go in `.env` (copy `.env.example`). `.env` is git-ignored and never committed.
