// Opus lists — one tiny Cloudflare Worker.
//   POST /alexa/<ALEXA_PATH>   Alexa custom skill "Opus" (add / read / tick off / clear)
//   GET  /list                 the TV reads both lists   (header  X-Key: <TV_KEY>)
//   POST /toggle {list,id}     the TV ticks an item off or back on
//   POST /clear  {list?}       the TV clears the ticked items
//   GET  /cmd                  the Mac dashboard picks up queued commands ("move this to my laptop")
// All state lives in one Durable Object, so a write is visible to the TV instantly.
import { DurableObject } from "cloudflare:workers";

const LISTS = ["shopping", "tasks"];
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, X-Key", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });

export class Lists extends DurableObject {
  async load() { return (await this.ctx.storage.get("db")) || { rev: 0, shopping: [], tasks: [] }; }
  async save(db) { db.rev++; await this.ctx.storage.put("db", db); return db; }
  async add(list, texts) {
    const db = await this.load(), added = [];
    for (let t of texts) {
      t = t.trim().replace(/\s+/g, " ").slice(0, 80);
      if (!t) continue;
      t = t.charAt(0).toUpperCase() + t.slice(1);
      const same = db[list].find((x) => x.t.toLowerCase() === t.toLowerCase());
      if (same) { same.done = false; same.at = Date.now(); }
      else db[list].unshift({ id: crypto.randomUUID().slice(0, 8), t, done: false, at: Date.now() });
      added.push(t);
    }
    db[list] = db[list].slice(0, 40);
    await this.save(db);
    return added;
  }
  async toggle(list, id, done) {
    const db = await this.load(), it = db[list].find((x) => x.id === id);
    if (!it) return null;
    it.done = done == null ? !it.done : !!done; it.at = Date.now();
    await this.save(db); return it;
  }
  async doneByName(text) {
    const db = await this.load(), q = text.toLowerCase().trim();
    for (const l of LISTS) {
      const it = db[l].find((x) => !x.done && (x.t.toLowerCase() === q || x.t.toLowerCase().includes(q) || q.includes(x.t.toLowerCase())));
      if (it) { it.done = true; it.at = Date.now(); await this.save(db); return { list: l, t: it.t }; }
    }
    return null;
  }
  async clear(list) {
    const db = await this.load(); let n = 0;
    for (const l of list ? [list] : LISTS) { const before = db[l].length; db[l] = db[l].filter((x) => !x.done); n += before - db[l].length; }
    if (n) await this.save(db);
    return n;
  }
  async read() { return this.load(); }
  async pushCmd(c) {
    const q = ((await this.ctx.storage.get("cmds")) || []).filter((x) => Date.now() - x.at < 60000);
    q.push({ id: crypto.randomUUID().slice(0, 8), at: Date.now(), ...c });
    await this.ctx.storage.put("cmds", q.slice(-5));
  }
  async takeCmds() {
    const q = ((await this.ctx.storage.get("cmds")) || []).filter((x) => Date.now() - x.at < 60000);
    if (q.length || (await this.ctx.storage.get("cmds"))) await this.ctx.storage.put("cmds", []);
    return q;
  }
}

// ---- Alexa ----
const say = (text, end = true, reprompt) => ({
  version: "1.0",
  response: {
    outputSpeech: { type: "PlainText", text },
    ...(reprompt ? { reprompt: { outputSpeech: { type: "PlainText", text: reprompt } } } : {}),
    shouldEndSession: end,
  },
});
// "milk, bread and eggs" / "doodh aur bread" → ["milk", "bread", "eggs"]
const split = (s) => (s || "").split(/\s*,\s*|\s+(?:and|aur|also|plus|n)\s+/i).map((x) => x.replace(/^(some|a|an|the|to)\s+/i, "")).filter(Boolean);
const slot = (req, n) => req.request.intent?.slots?.[n]?.value || "";
const speakList = (arr) => arr.length <= 1 ? arr.join("") : arr.slice(0, -1).join(", ") + " and " + arr[arr.length - 1];
const listOf = (v) => /task|to ?do|kaam|work/i.test(v || "") ? "tasks" : "shopping";

async function alexa(req, env, store) {
  if (env.SKILL_ID && req.session?.application?.applicationId !== env.SKILL_ID) return json({ error: "wrong skill" }, 403);
  const ts = Date.parse(req.request?.timestamp || "");
  if (!ts || Math.abs(Date.now() - ts) > 150000) return json({ error: "stale" }, 400);
  const type = req.request.type;
  if (type === "LaunchRequest") return json(say("Opus here. Say add milk, or add a task, and it goes on your TV.", false, "What should I add?"));
  if (type === "SessionEndedRequest") return json({ version: "1.0", response: {} });
  if (type !== "IntentRequest") return json(say("Okay."));
  const name = req.request.intent.name;
  switch (name) {
    case "AddShoppingIntent": {
      const added = await store.add("shopping", split(slot(req, "item")));
      return json(added.length ? say(`Added ${speakList(added)} to your shopping list.`) : say("What should I add?", false, "Say, add milk."));
    }
    case "AddTaskIntent": {
      const t = slot(req, "task").replace(/^(to|that i|i need to|i have to)\s+/i, "");
      const added = await store.add("tasks", [t]);
      return json(added.length ? say(`Task added: ${added[0]}.`) : say("What's the task?", false, "Say, add a task, call the bank."));
    }
    case "ReadListIntent": {
      const l = listOf(slot(req, "list")), db = await store.read(), open = db[l].filter((x) => !x.done).map((x) => x.t);
      const label = l === "tasks" ? "tasks" : "shopping list";
      if (!open.length) return json(say(`Your ${label} is empty.`));
      return json(say(`You have ${open.length} on your ${label}: ${speakList(open.slice(0, 10))}${open.length > 10 ? ", and more on the TV" : ""}.`));
    }
    case "MarkDoneIntent": {
      const r = await store.doneByName(slot(req, "item"));
      return json(say(r ? `Ticked off ${r.t}.` : `I couldn't find ${slot(req, "item") || "that"} on your lists.`));
    }
    case "ClearDoneIntent": {
      const n = await store.clear();
      return json(say(n ? `Cleared ${n} finished item${n > 1 ? "s" : ""}.` : "Nothing to clear."));
    }
    case "MoveToLaptopIntent": {
      const off = /off|band|bandh/i.test(slot(req, "tvoff"));
      await store.pushCmd({ do: "handoff", tvOff: off });
      return json(say(off ? "Okay, moving it to your laptop and turning the TV off." : "Okay, moving it to your laptop."));
    }
    case "AMAZON.HelpIntent":
      return json(say("You can say: add milk and bread. Add a task, edit the script. What's on my shopping list. Or, I bought milk.", false, "What would you like?"));
    case "AMAZON.FallbackIntent":
      return json(say("Sorry, I didn't get that. Try: add milk, or add a task.", false, "What should I add?"));
    default:
      return json(say("Okay."));
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), store = env.STORE.get(env.STORE.idFromName("home"));
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (request.method === "POST" && env.ALEXA_PATH && url.pathname === "/alexa/" + env.ALEXA_PATH) {
      let body; try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
      return alexa(body, env, store);
    }
    // everything below is for the TV only
    const key = request.headers.get("X-Key") || url.searchParams.get("k");
    if (!env.TV_KEY || key !== env.TV_KEY) return json({ error: "no" }, 401);
    if (request.method === "GET" && url.pathname === "/list") return json(await store.read());
    if (request.method === "GET" && url.pathname === "/cmd") return json({ cmds: await store.takeCmds() });
    if (request.method === "POST") {
      let b = {}; try { b = await request.json(); } catch {}
      if (url.pathname === "/toggle" && LISTS.includes(b.list)) return json({ item: await store.toggle(b.list, b.id, b.done), db: await store.read() });
      if (url.pathname === "/clear") return json({ cleared: await store.clear(LISTS.includes(b.list) ? b.list : null), db: await store.read() });
      if (url.pathname === "/add" && LISTS.includes(b.list)) return json({ added: await store.add(b.list, [String(b.t || "")]), db: await store.read() });
    }
    return json({ error: "not found" }, 404);
  },
};
