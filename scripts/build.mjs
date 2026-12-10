// Builds data/data.json for the TV: YouTube channel stats (+ today's change)
// and the morning research (data/ideas.json) with a photo for each idea.
// Runs every 30 min in GitHub Actions, or locally: node scripts/build.mjs
// Needs no keys. Optional settings come from .env (never committed).
import { readFile, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA = path.join(ROOT, "data");

// .env → process.env (local runs only; .env is in .gitignore)
const envFile = path.join(ROOT, ".env");
if (existsSync(envFile)) for (const line of readFileSync(envFile, "utf8").split("\n")) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}

const YT_HANDLES = (process.env.YT_HANDLES || "@TheGuyThatExplainsstuff").split(",").map((s) => s.trim()).filter(Boolean);
const UA = { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36", "Accept-Language": "en" };
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

async function get(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(r.status + " " + url);
  return r.text();
}
const unesc = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? unesc(m[1]).trim() : ""; };
const num = (t) => { if (!t) return null; const m = t.replace(/,/g, "").match(/([0-9.]+)\s*([KM]?)/);
  return m ? Math.round(parseFloat(m[1]) * (m[2] === "M" ? 1e6 : m[2] === "K" ? 1e3 : 1)) : null; };
const readJson = async (f, d) => { try { return JSON.parse(await readFile(f, "utf8")); } catch { return d; } };

async function channel(handle, history) {
  const page = await get("https://www.youtube.com/" + handle + "/about");
  const subs = num((page.match(/([0-9.,]+[KM]?) subscribers/) || [])[1]);
  const views = num((page.match(/"viewCountText":"([^"]+)"/) || [])[1]);
  const videos = num((page.match(/"videoCountText":"([^"]+)"/) || [])[1]);
  if (subs == null) throw new Error("no subscriber count on page");
  const channelId = (page.match(/"externalId":"(UC[^"]+)"/) || [])[1];
  const day = today();
  const h = (history[handle] = history[handle] || {});
  if (!h[day]) h[day] = { subs, views };                 // first reading of the day
  const base = h[day];
  // last 14 days of first-of-day readings, for the sparkline
  const spark = Object.keys(h).sort().slice(-14).map((d) => ({ d, subs: h[d].subs, views: h[d].views }));
  return { handle, subs, views, videos, spark, latest: channelId ? await latest(channelId) : null,
    subsToday: subs - base.subs, viewsToday: views != null && base.views != null ? views - base.views : null };
}

// Newest upload + the 6 before it, from the channel's public RSS feed (no key needed).
async function latest(channelId) {
  try {
    const xml = await get("https://www.youtube.com/feeds/videos.xml?channel_id=" + channelId);
    const es = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 7).map((m) => {
      const e = m[1], v = (e.match(/<media:statistics views="(\d+)"/) || [])[1];
      return { id: tag(e, "yt:videoId"), title: tag(e, "title"), published: tag(e, "published"), views: v ? +v : null };
    });
    if (!es.length) return null;
    return { ...es[0], recent: es.map(({ id, published, views }) => ({ id, published, views })) };
  } catch (err) { console.log("latest", err.message); return null; }
}

// One news photo per idea, found from its imageQuery (Bing News RSS).
async function photo(q) {
  const xml = await get("https://www.bing.com/news/search?q=" + encodeURIComponent(q) + "&format=rss&mkt=en-IN");
  for (const [, it] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const img = tag(it, "News:Image");
    if (img) return img.replace(/^http:/, "https:") + "&w=900&h=1200&c=7&rs=1&p=0";
  }
  return null;
}

const old = await readJson(path.join(DATA, "data.json"), {});
const history = await readJson(path.join(DATA, "history.json"), {});
const ideas = await readJson(path.join(DATA, "ideas.json"), null);

const youtube = [];
for (const handle of YT_HANDLES) {
  try { youtube.push(await channel(handle, history)); }
  catch (e) {
    console.log("youtube", handle, e.message);
    const prev = (old.youtube || []).find((y) => y.handle === handle);
    if (prev) youtube.push(prev);                         // keep the last good numbers
  }
}
// keep 60 days of history
for (const h of Object.values(history)) for (const d of Object.keys(h).sort().slice(0, -60)) delete h[d];

if (ideas) {
  const oldImg = {};
  for (const k of ["myth", "tech"]) for (const i of (old.ideas && old.ideas[k]) || []) if (i.image) oldImg[i.imageQuery] = i.image;
  for (const k of ["myth", "tech"]) for (const i of ideas[k] || []) {
    if (i.image || !i.imageQuery) continue;
    i.image = oldImg[i.imageQuery] || null;
    if (!i.image) try { i.image = await photo(i.imageQuery); } catch (e) { console.log("photo", i.imageQuery, e.message); }
  }
}

const out = { updated: Math.floor(Date.now() / 1000), youtube, ideas };
await writeFile(path.join(DATA, "history.json"), JSON.stringify(history, null, 1) + "\n");
await writeFile(path.join(DATA, "data.json"), JSON.stringify(out, null, 1) + "\n");
console.log("built", youtube.map((y) => `${y.handle} ${y.subs} subs`).join(", "), "·", ideas ? "ideas ok" : "no ideas");
