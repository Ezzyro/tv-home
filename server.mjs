// TV Dashboard data server. Serves ./app, /data.json (news, market, channel
// stats, plan) and /log (beacons from the TV page). Listens on 0.0.0.0:8787.
import http from "node:http";
import { readFile, appendFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const APP = path.join(ROOT, "app");
const PORT = 8787;
const REFRESH = 15 * 60 * 1000;
const UA = { "User-Agent": "Mozilla/5.0 (Macintosh) TVDashboard/1.0", "Accept-Language": "en" };

const YT_HANDLES = [["Mythology", "@TheGuyThatExplainsstuff"]];
const NEWS = {
  tech: "https://www.bing.com/news/search?q=AI+technology&format=rss&mkt=en-IN",
  hindu: "https://www.bing.com/news/search?q=Hindu+temple+festival&format=rss&mkt=en-IN",
};
const MARKET = [["NIFTY 50", "^NSEI"], ["SENSEX", "^BSESN"], ["USD/INR", "INR=X"], ["GOLD", "GC=F"]];

const state = { updated: null, news: {}, market: [], youtube: [], plan: [] };
const stamp = () => new Date().toTimeString().slice(0, 8);

async function get(url) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(r.status + " " + url);
  return r.text();
}
const unesc = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const tag = (xml, t) => { const m = xml.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? unesc(m[1]).trim() : ""; };

async function fetchNews(url, n = 8) {
  const xml = await get(url);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    let img = tag(it, "News:Image");
    if (img) img = img.replace(/^http:/, "https:") + "&w=900&h=1200&c=7&rs=1&p=0";
    return { title: tag(it, "title"), source: tag(it, "News:Source"), image: img || null };
  });
  // stories with a picture first
  return items.filter((i) => i.image).concat(items.filter((i) => !i.image)).slice(0, n);
}

async function fetchMarket() {
  const out = [];
  for (const [name, sym] of MARKET) {
    try {
      const d = JSON.parse(await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=1d`));
      const m = d.chart.result[0].meta;
      const price = m.regularMarketPrice, prev = m.chartPreviousClose ?? m.previousClose;
      let pct = m.regularMarketChangePercent;
      if (pct == null && price && prev) pct = ((price - prev) / prev) * 100;
      out.push({ name, price, pct });
    } catch (e) { console.log("market", sym, e.message); }
  }
  return out;
}

const num = (t) => { if (!t) return null; const m = t.replace(/,/g, "").match(/([0-9.]+)\s*([KM]?)/);
  return m ? Math.round(parseFloat(m[1]) * (m[2] === "M" ? 1e6 : m[2] === "K" ? 1e3 : 1)) : null; };

async function fetchYouTube() {
  const out = [];
  for (const [label, handle] of YT_HANDLES) {
    try {
      const page = await get("https://www.youtube.com/" + handle + "/about");
      const subs = num((page.match(/([0-9.,]+[KM]?) subscribers/) || [])[1]);
      const views = num((page.match(/"viewCountText":"([^"]+)"/) || [])[1]);
      const videos = num((page.match(/"videoCountText":"([^"]+)"/) || [])[1]);
      const cid = page.match(/"(?:channelId|externalId)":"(UC[\w-]{22})"/);
      let latest = [];
      if (cid) {
        const feed = await get("https://www.youtube.com/feeds/videos.xml?channel_id=" + cid[1]);
        latest = [...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 5).map(([, e]) => {
          const v = e.match(/<media:statistics views="(\d+)"/);
          const id = e.match(/<yt:videoId>([^<]+)</);
          return { title: tag(e, "title"), views: v ? +v[1] : null, published: tag(e, "published"),
            image: id ? `https://i.ytimg.com/vi/${id[1]}/hqdefault.jpg` : null };
        });
      }
      out.push({ label, handle, subs, views, videos, latest, ...(await deltas(handle, { subs, views })) });
    } catch (e) { console.log("youtube", handle, e.message); }
  }
  return out;
}

// Daily history so the TV can show "+N today".
async function deltas(handle, now) {
  const file = path.join(ROOT, "stats-history.json");
  let h = {}; try { h = JSON.parse(await readFile(file, "utf8")); } catch {}
  const day = new Date().toLocaleDateString("en-CA");
  h[handle] = h[handle] || {};
  if (!h[handle][day] && now.subs != null) h[handle][day] = now;  // first reading of the day
  const days = Object.keys(h[handle]).sort();
  const base = h[handle][day];
  const yesterday = days.filter((d) => d < day).pop();
  await writeFile(file, JSON.stringify(h, null, 1));
  return {
    subsToday: base && now.subs != null ? now.subs - base.subs : null,
    viewsToday: base && now.views != null ? now.views - base.views : null,
    subsYesterday: yesterday && base ? base.subs - h[handle][yesterday].subs : null,
  };
}

// Morning research lives in ideas.json; find a photo for each idea once.
const imgCache = new Map();
async function imageFor(q) {
  if (!q) return null;
  if (imgCache.has(q)) return imgCache.get(q);
  let img = null;
  try { img = (await fetchNews("https://www.bing.com/news/search?q=" + encodeURIComponent(q) + "&format=rss&mkt=en-IN", 5))[0]?.image || null; }
  catch (e) { console.log("image", q, e.message); }
  imgCache.set(q, img);
  return img;
}
async function loadIdeas() {
  try {
    const d = JSON.parse(await readFile(path.join(ROOT, "ideas.json"), "utf8"));
    for (const k of ["myth", "tech"]) for (const i of d[k] || []) i.image = i.image || (await imageFor(i.imageQuery));
    return d;
  } catch (e) { console.log("ideas", e.message); return null; }
}

async function loadPlan() {
  try { return JSON.parse(await readFile(path.join(ROOT, "plan.json"), "utf8")); } catch { return []; }
}

async function refresh() {
  for (const [k, url] of Object.entries(NEWS)) {
    try { state.news[k] = await fetchNews(url); } catch (e) { console.log("news", k, e.message); }
  }
  const y = await fetchYouTube(); if (y.length) state.youtube = y;
  state.plan = await loadPlan();
  state.ideas = await loadIdeas();
  state.updated = Math.floor(Date.now() / 1000);
  console.log(stamp(), "data refreshed");
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml" };

http.createServer(async (req, res) => {
  const ip = req.socket.remoteAddress?.replace("::ffff:", "");
  console.log(stamp(), ip, req.method, req.url);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "no-store");
  const url = new URL(req.url, "http://x");
  if (req.method === "OPTIONS") { res.writeHead(204, { "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type" }); return res.end(); }
  if (url.pathname === "/data.json") {
    // Same file the TV reads from GitHub (built by scripts/build.mjs)
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(await readFile(path.join(ROOT, "data", "data.json")));
  }
  if (url.pathname === "/log" && req.method === "POST") {
    let body = ""; for await (const c of req) body += c;
    body = body.slice(0, 2000);
    console.log(stamp(), ip, "BEACON", body);
    await appendFile(path.join(ROOT, "tv.log"), `${new Date().toISOString()} ${ip} ${body}\n`);
    res.writeHead(204); return res.end();
  }
  const file = path.normalize(path.join(APP, url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname)));
  if (!file.startsWith(APP)) { res.writeHead(403); return res.end(); }
  try {
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream" });
    res.end(data);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(PORT, "0.0.0.0", () => console.log(`TV dashboard on http://0.0.0.0:${PORT}`));

// Data now comes from scripts/build.mjs (GitHub Actions); this server only serves files + beacons.
