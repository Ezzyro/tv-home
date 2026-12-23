(function () {
  // TV Home v13: one screen, no rail. Motion rules (animation-principles, premium-minimal limits): only transform + opacity
  // animate, slow-out arrivals, quick ease-in exits, no bounce or overshoot.
  var BASE = /^https?:/.test(location.protocol) ? "" : CONFIG.server;
  var Q = {};
  location.search.replace(/^\?/, "").split("&").forEach(function (kv) { if (kv) { var p = kv.split("="); Q[p[0]] = decodeURIComponent(p[1] || "1"); } });
  function $(id) { return document.getElementById(id); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  var stage = $("stage"), scale = 1;

  function beacon(msg) {
    try {
      var x = new XMLHttpRequest();
      x.open("POST", BASE + "/log", true);
      x.setRequestHeader("Content-Type", "text/plain");
      x.send(typeof msg === "string" ? msg : JSON.stringify(msg));
    } catch (e) {}
  }
  window.onerror = function (m, src, line) { beacon("ERROR " + m + " @" + line); };

  function fit() {
    scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = "scale(" + scale + ")";
  }
  window.addEventListener("resize", fit); fit();
  if (CONFIG.motion === "lite") stage.classList.add("lite");

  // ---- Living wallpaper: stars + embers (fixed seed, so the sky is the same every launch) ----
  var seed = 7;
  function R() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  (function () {
    var h = "", n = 0;
    while (n < 48) {
      var x = R() * 1920, y = R() * 640;
      var dark = y < 230 ? (x < 800 || x > 1120) : (x < 330 || x > 1600);
      if (!dark) continue;
      var s = R() < .25 ? 3 : 2;
      h += '<i class="st" style="left:' + x.toFixed(0) + "px;top:" + y.toFixed(0) + "px;width:" + s + "px;height:" + s +
        "px;animation-duration:" + (3 + R() * 5).toFixed(2) + "s;animation-delay:-" + (R() * 6).toFixed(2) + 's"></i>';
      n++;
    }
    $("stars").innerHTML = h; h = "";
    for (var i = 0; i < 26; i++) {
      h += '<i class="em" style="left:' + (700 + R() * 520).toFixed(0) + "px;top:" + (925 + R() * 60).toFixed(0) +
        "px;--dx:" + ((R() - .5) * 170).toFixed(0) + "px;--dy:-" + (300 + R() * 480).toFixed(0) +
        "px;animation-duration:" + (9 + R() * 8).toFixed(2) + "s;animation-delay:-" + (R() * 16).toFixed(2) + 's"></i>';
    }
    $("embers").innerHTML = h;
  })();

  // ---- Time of day: dawn / day / dusk / night tints cross-fade ----
  var skyNow = "";
  function sky(H) {
    if (Q.hour) H = +Q.hour;
    var t = H >= 5 && H < 8 ? "dawn" : H >= 8 && H < 16 ? "day" : H >= 16 && H < 19 ? "dusk" : "night";
    if (t === skyNow) return;
    if (skyNow) stage.classList.remove("t-" + skyNow);
    stage.classList.add("t-" + t); skyNow = t;
  }

  // ---- Weather you can see ----
  var wxNow = "";
  function wxFx(code, isDay) {
    var k = code >= 95 ? "storm" : code >= 51 ? "rain" : code === 45 || code === 48 ? "fog" : code === 3 ? "cloudy" : code === 2 ? "partly" : "clear";
    if (Q.wx) k = Q.wx;
    if (k === wxNow) return; wxNow = k;
    var h = "", i;
    if (k === "rain" || k === "storm") for (i = 0; i < 64; i++) {
      h += '<i class="drop" style="left:' + (-120 + R() * 2160).toFixed(0) + "px;opacity:" + (.14 + R() * .22).toFixed(2) +
        ";animation-duration:" + (.65 + R() * .45).toFixed(2) + "s;animation-delay:-" + R().toFixed(2) + 's"></i>';
    }
    var hz = { partly: 1, cloudy: 3, fog: 4, rain: 2, storm: 3 }[k] || 0;
    for (i = 0; i < hz; i++) {
      h += '<div class="haze" style="left:' + (-300 + R() * 1700).toFixed(0) + "px;top:" + (-150 + R() * 700).toFixed(0) +
        "px;width:" + (1100 + R() * 500).toFixed(0) + "px;height:" + (500 + R() * 250).toFixed(0) + "px;opacity:" + (k === "fog" ? 1 : .7) +
        ";animation-duration:" + (70 + R() * 50).toFixed(0) + "s;animation-delay:-" + (R() * 60).toFixed(0) + 's"></div>';
    }
    if (k === "storm") h += '<div class="flash"></div>';
    if (k === "clear" && isDay) h += '<div class="sunleak"></div>';
    $("wx").innerHTML = h;
  }

  // ---- Icons ----
  var I = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    partly: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.6M3.6 4.6l1.1 1.1M2.5 9h1.6M14.4 4.6l-1.1 1.1"/><path d="M9 20h8.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.4 1.2A2.9 2.9 0 0 0 9 20z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z"/><path d="m9 18-1 3m5-3-1 3m5-3-1 3"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 9h16M3 13h18M5 17h14"/></svg>',
    storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z"/><path d="m12 15-2 4h4l-2 4"/></svg>'
  };
  function wIcon(code) {
    if (code === 0 || code === 1) return I.sun;
    if (code === 2) return I.partly;
    if (code === 45 || code === 48) return I.fog;
    if (code >= 95) return I.storm;
    if (code >= 51) return I.rain;
    return I.cloud;
  }
  var WTXT = {0:"Clear",1:"Mostly clear",2:"Partly cloudy",3:"Cloudy",45:"Foggy",48:"Foggy",
    51:"Light drizzle",53:"Drizzle",55:"Drizzle",61:"Light rain",63:"Raining",65:"Heavy rain",
    80:"Showers",81:"Showers",82:"Heavy showers",95:"Thunderstorm"};

  // ---- Rolling digits: only the characters that changed roll up ----
  function chr(c) { return c === " " ? "&nbsp;" : esc(c); }
  function roll(el, str) {
    if (el._s === str) return;
    if (el._s == null || el._s.length !== str.length) {
      el.innerHTML = str.split("").map(function (c) { return '<span class="dg"><i>' + chr(c) + "</i></span>"; }).join("");
      el._s = str; return;
    }
    for (var i = 0; i < str.length; i++) if (str.charAt(i) !== el._s.charAt(i)) (function (slot, c) {
      var old = slot.firstChild, nx = document.createElement("i");
      while (slot.children.length > 1) slot.removeChild(slot.lastChild);
      nx.className = "nx"; nx.innerHTML = chr(c); slot.appendChild(nx);
      void nx.offsetWidth;
      old.className = "gone"; nx.style.transition = "transform .7s cubic-bezier(.22,1,.36,1) .08s, opacity .55s cubic-bezier(.22,1,.36,1) .08s";
      nx.style.transform = "translate3d(0,0,0)"; nx.style.opacity = "1";
      setTimeout(function () { if (old.parentNode === slot) slot.removeChild(old); nx.className = ""; nx.removeAttribute("style"); }, 850);
    })(el.children[i], str.charAt(i));
    el._s = str;
  }

  // ---- Clock, greeting, sky ----
  var DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  var greetNow = "", dayNow = "";
  function greeting() {
    var H = Q.hour ? +Q.hour : new Date().getHours();
    return (H < 5 ? "Good night" : H < 12 ? "Good morning" : H < 17 ? "Good afternoon" : "Good evening") + (CONFIG.name ? ", " + CONFIG.name : "");
  }
  function tick() {
    var d = new Date(), H = d.getHours(), t = Q.clock || ((H % 12 || 12) + ":" + pad(d.getMinutes()));   // ?clock=12:58 previews the widest time
    roll($("clock"), t); roll($("aClock"), t);
    $("ampm").textContent = H < 12 ? "am" : "pm";
    var g = greeting();
    if (g !== greetNow) { $("greet").textContent = g; greetNow = g; }
    var ds = DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()];
    if (ds !== dayNow) { $("date").textContent = ds; $("aDate").textContent = ds; dayNow = ds; renderAll(); }
    sky(H);
  }
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }

  // ---- Weather (direct from open-meteo): now, tonight, rain, in one line ----
  var wxData = null;
  function weather() {
    var c = CONFIG.city; if (!c || c.lat == null) return;
    var x = new XMLHttpRequest();
    x.open("GET", "https://api.open-meteo.com/v1/forecast?latitude=" + c.lat + "&longitude=" + c.lon +
      "&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2");
    x.onload = function () {
      try {
        var w = JSON.parse(x.responseText), n = w.current, dl = w.daily; wxData = w;
        $("weather").innerHTML = wIcon(n.weather_code) + "<b>" + Math.round(n.temperature_2m) + "°</b>" + (WTXT[n.weather_code] || "") +
          "<span>High " + Math.round(dl.temperature_2m_max[0]) + "°, low " + Math.round(dl.temperature_2m_min[0]) + "°</span>" +
          (dl.precipitation_probability_max[0] >= 20 ? "<span>Rain " + dl.precipitation_probability_max[0] + "%</span>" : "");
        wxFx(n.weather_code, n.is_day === 1);
      } catch (e) { beacon("weather " + e.message); }
    };
    x.onerror = function () { if (Q.wx) wxFx(0, true); };
    x.send();
  }

  function fmt(n) {
    if (n == null) return "–";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "K";
    return "" + n;
  }

  // ---- App dock. Number keys 1-5 open them directly. ----
  var apps = CONFIG.apps || [];
  $("dock").innerHTML = apps.map(function (a) {
    return '<div class="app fx' + (a.wide ? " wide" : "") + '" data-c="' + a.color + '" data-l="' + (a.onLight || a.color) + '">' +
      (window.LOGOS && LOGOS[a.logo] ? '<svg viewBox="0 0 24 24" fill="' + a.color + '"><path d="' + LOGOS[a.logo] + '"/></svg>' : "") + (a.wide ? "" : "<span>" + esc(a.name) + "</span>") + "</div>";
  }).join("");

  // ---- Data helpers ----
  var data = null, CH = { myth: "Mythology", tech: "Tech" };
  var saved = [];                                             // only on this TV, never in the public repo
  try { saved = JSON.parse(localStorage.getItem("saved") || "[]"); } catch (e) {}
  function isSaved(n) { for (var i = 0; i < saved.length; i++) if (saved[i].title === n.title) return i; return -1; }
  function yts() { return (data && data.youtube) || []; }
  function yt0() { return yts()[0]; }
  function ideasDay() { return ((data && data.ideas && data.ideas.generated) || "").slice(0, 10); }
  // What to do about an idea, without the category in front: "Calendar · post today, 23 Dec" → "Post today, 23 Dec"
  function windowText(n) { var s = String(n.window || "").split("·").pop().trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  // Both channels in one list, the most urgent strong idea first. Urgency only counts on the day it was written.
  function ideaList() {
    var out = [], fresh = ideasDay() === today();
    ["myth", "tech"].forEach(function (k) {
      ((data && data.ideas && data.ideas[k]) || []).forEach(function (n, i) {
        var w = String(n.window || ""), u = !fresh ? 0 : /\btoday\b/i.test(w) ? 4 : /breaking|now|1-2 days|tomorrow/i.test(w) ? 2 : 0;
        out.push({ key: k, n: n, rank: (+n.score || 0) + u - i * .01 });
      });
    });
    return out.sort(function (a, b) { return b.rank - a.rank; });
  }
  // The ideas page also lists saved ideas that are no longer in today's research
  function pageList() {
    var l = ideaList(), t = {}; l.forEach(function (x) { t[x.n.title] = 1; });
    return l.concat(saved.filter(function (s) { return !t[s.title]; }).map(function (s) { return { key: s.key, n: s, old: true }; }));
  }
  var MON = "JanFebMarAprMayJunJulAugSepOctNovDec";
  function events() {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    return ((data && data.ideas && data.ideas.future) || []).map(function (f) {
      var m = /(\d{1,2})\s+([A-Za-z]{3})/.exec(f.date || ""), mi = m ? MON.indexOf(m[2].charAt(0).toUpperCase() + m[2].slice(1, 3).toLowerCase()) / 3 : -1;
      if (mi < 0) return null;
      var d = new Date(now.getFullYear(), mi, +m[1]);
      if (d - now < -180 * 864e5) d = new Date(now.getFullYear() + 1, mi, +m[1]);
      return { f: f, days: Math.round((d - now) / 864e5) };
    }).filter(function (e) { return e && e.days >= 0; }).sort(function (a, b) { return a.days - b.days; });
  }
  function inDays(n) { return n === 0 ? "Today" : n === 1 ? "Tomorrow" : "In " + n + " days"; }
  function ago(iso) {
    if (!iso) return "";
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
    if (s < 86400) return Math.round(s / 3600) + " h ago";
    var d = Math.round(s / 86400); return d === 1 ? "yesterday" : d + " days ago";
  }
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  // ---- Opus lists: Alexa ("Alexa, tell Opus to add milk") → Cloudflare Worker → this card ----
  // window.LISTS = { url, key } comes from secrets.js, written by install-tv.sh from .env (never in git).
  var LS = window.LISTS || (Q.lists ? { demo: true } : null), L = null, lsRev = -1, lf = { c: 0, i: 0 };
  var LNAME = { shopping: "Shopping", tasks: "To do" }, LKEYS = ["tasks", "shopping"];
  function demoDb() {
    var n = Date.now(), m = function (t, d, a) { return { id: t.replace(/\W/g, "").toLowerCase(), t: t, done: !!d, at: n - (a || 0) }; };
    return { rev: 1, shopping: [m("Milk"), m("Bread", 0, 9e5), m("Eggs (12)", 0, 2e6), m("Tulsi tea", 0, 3e6), m("Atta 5 kg", 1, 5e6)],
             tasks: [m("Edit Mahabharat Part 5 script"), m("Call the bank about the card", 0, 7e5), m("Record VO for Reel 24", 0, 4e6), m("Pay electricity bill", 1, 9e6)] };
  }
  function lsReq(method, path, body, cb) {
    if (LS.demo) { if (!L) L = demoDb(); if (cb) cb(L); return; }
    var x = new XMLHttpRequest();
    x.open(method, LS.url.replace(/\/$/, "") + path); x.timeout = 12000;
    x.setRequestHeader("X-Key", LS.key);
    if (body) x.setRequestHeader("Content-Type", "application/json");
    x.onload = function () { try { var r = JSON.parse(x.responseText); if (x.status === 200 && cb) cb(r.db || r); } catch (e) {} };
    x.send(body ? JSON.stringify(body) : null);
  }
  function openOf(l) { return (L && L[l] || []).filter(function (x) { return !x.done; }); }
  function lsItem(x, max) {
    return '<li data-id="' + esc(x.id) + '"' + (x.done ? ' class="done"' : "") + '><i class="ck"></i><span>' + esc(x.t) + "</span></li>";
  }
  // New rows rise in; everything else stays still.
  function riseNew(root, seen) {
    var li = root.querySelectorAll("li[data-id]"), fresh = [];
    for (var i = 0; i < li.length; i++) if (seen && !seen[li[i].getAttribute("data-id")]) fresh.push(li[i]);
    if (fresh.length) enter(fresh, 60, 90);
  }
  function idsIn(root) { var o = {}, li = root ? root.querySelectorAll("li[data-id]") : []; for (var i = 0; i < li.length; i++) o[li[i].getAttribute("data-id")] = 1; return o; }
  function paintLists() { renderTodo(); if (open === "lists") paintListsPage(true); }
  // full page: two columns, ↑↓ pick, ← → switch list, OK ticks, hold OK clears ticked
  function lsCol(l, ci) {
    var all = lsRows(ci);
    return '<div class="lc"><div class="lck">' + LNAME[l] + "<b>" + openOf(l).length + '</b></div><div class="lcv"><ul>' +
      all.map(lsItem).join("") + (all.length ? "" : '<li class="emp"><span>Empty. Say “Alexa, tell Opus to add ' + (ci ? "milk" : "a task") + "”</span></li>") + "</ul></div></div>";
  }
  function paintListsPage(keep) {
    var box = wrap.querySelector(".lcs"), seen = keep && box ? idsIn(box) : null, h = lsCol(LKEYS[0], 0) + lsCol(LKEYS[1], 1);
    if (box && keep) { box.innerHTML = h; riseNew(box, seen); }
    else wrap.innerHTML = '<div class="pt">Lists</div><div class="lcs">' + h + "</div>" + help([["OK", "Tick off"], ["Hold OK", "Clear ticked"], ["← →", "Switch list"], ["Back", "Home"]]);
    lsFocus();
  }
  function lsFocus() {
    var rows = lsRows(lf.c); lf.i = Math.max(0, Math.min(lf.i, rows.length - 1));
    var cols = wrap.querySelectorAll(".lc");
    for (var c = 0; c < cols.length; c++) {
      cols[c].classList.toggle("on", c === lf.c);
      var li = cols[c].querySelectorAll("li[data-id]");
      for (var i = 0; i < li.length; i++) li[i].classList.toggle("f", c === lf.c && i === lf.i);
      if (c === lf.c) keepInView(cols[c].querySelector("ul"), li[lf.i]);
    }
  }
  function gotLists(db, quiet) {
    if (!db || db.rev == null) return;
    if (db.rev === lsRev && L) return;
    var before = L, fresh = [];
    if (before && !quiet) LKEYS.forEach(function (l) {
      var had = {}; (before[l] || []).forEach(function (x) { if (!x.done) had[x.id] = 1; });
      (db[l] || []).forEach(function (x) { if (!x.done && !had[x.id]) fresh.push(x.t); });
    });
    L = db; lsRev = db.rev;
    try { localStorage.setItem("lists", JSON.stringify(db)); } catch (e) {}
    paintLists();
    if (fresh.length) toast("Opus added <b>" + esc(fresh.slice(0, 3).join(", ")) + "</b>" + (fresh.length > 3 ? " +" + (fresh.length - 3) : ""), 3600);
  }
  function pollLists() { if (LS) lsReq("GET", "/list", null, function (db) { gotLists(db); }); }
  function lsRows(ci) { var all = (L && L[LKEYS[ci]]) || []; return all.filter(function (x) { return !x.done; }).concat(all.filter(function (x) { return x.done; })); }
  function lsToggle() {
    var it = lsRows(lf.c)[lf.i]; if (!it) return;
    it.done = !it.done; it.at = Date.now();
    var el = $("detail").querySelector('.lc li[data-id="' + it.id + '"]'); if (el) el.classList.toggle("done", it.done);
    renderTodo();
    lsReq("POST", "/toggle", { list: LKEYS[lf.c], id: it.id, done: it.done }, function (db) { lsRev = -1; L = null; gotLists(db, true); });
  }
  function lsClear() {
    var n = 0; LKEYS.forEach(function (l) { n += ((L && L[l]) || []).filter(function (x) { return x.done; }).length; });
    if (!n) return toast("Nothing ticked yet");
    if (LS.demo) { LKEYS.forEach(function (l) { L[l] = L[l].filter(function (x) { return !x.done; }); }); L.rev++; lsRev = -1; var d = L; L = null; gotLists(d, true); }
    else lsReq("POST", "/clear", {}, function (db) { lsRev = -1; L = null; gotLists(db, true); });
    toast("Cleared <b>" + n + "</b> ticked item" + (n > 1 ? "s" : ""));
  }
  function lsKey(c) {
    var rows = lsRows(lf.c).length;
    if (c === 38) lf.i = Math.max(0, lf.i - 1);
    else if (c === 40) lf.i = Math.min(rows - 1, lf.i + 1);
    else if (c === 37 || c === 39) { lf.c = c === 39 ? 1 : 0; lf.i = Math.min(lf.i, lsRows(lf.c).length - 1); }
    else return;
    lsFocus(); tickSound();
  }

  // ---- Home panels ----
  function setHtml(el, h) { if (el._h === h) return; el._h = h; el.innerHTML = h; }     // same content: leave the DOM alone
  function renderChip() {
    var e = events()[0]; $("chip").classList.toggle("has", !!e);
    if (e) setHtml($("chip"), "<b>" + inDays(e.days) + '</b><span class="clamp1">' + esc(e.f.title) + "</span>");
  }
  function renderPost() {
    var l = ideaList(), p = l[0], h = '<div class="ph"><span>Post next</span>';
    if (!p) h += '</div><div class="empty">' + (data ? "No ideas in this morning’s research." : "Loading ideas…") + "</div>";
    else {
      var old = ideasDay() !== today();
      h += "<b>" + esc(old ? "Researched " + dayName(ideasDay()) : windowText(p.n)) + '</b></div><h2 class="clamp2">' + esc(p.n.title) + '</h2><p class="clamp2">' + esc(p.n.hook) + "</p>" +
        '<div class="foot"><span>' + CH[p.key] + " channel, " + esc(p.n.score) + "/10" + (isSaved(p.n) >= 0 ? ", saved" : "") + "</span>" + (l.length > 1 ? "<span>" + (l.length - 1) + " more ideas</span>" : "") + "</div>";
    }
    setHtml($("pPost"), h);
  }
  function dayName(iso) { var p = iso.split("-"); return p.length === 3 ? +p[2] + " " + MONTHS[+p[1] - 1].slice(0, 3) : "earlier"; }
  function renderTodo() {
    var el = $("pTodo"), h;
    if (!LS) h = '<div class="ph"><span>To do</span></div><div class="empty">Lists are not connected in this preview.</div>';
    else if (!L) h = '<div class="ph"><span>To do</span></div><div class="empty">Loading your lists…</div>';
    else {
      var t = openOf("tasks"), s = openOf("shopping"), names = s.slice(0, 5).map(function (x) { return esc(x.t); }).join(", ");
      h = '<div class="ph"><span>To do</span>' + (t.length ? "<b>" + t.length + "</b>" : "") + "</div>" +
        (t.length ? '<ul class="td">' + t.slice(0, 3).map(function (x) { return lsItem(x); }).join("") + "</ul>"
          : '<div class="empty">Nothing pending. Say “Alexa, tell Opus to add a task”.</div>') +
        '<div class="shop"><div class="clamp2"><b>Shopping</b>' + (s.length ? names + (s.length > 5 ? " +" + (s.length - 5) : "") : "nothing to buy") + "</div></div>";
    }
    var seen = el._h ? idsIn(el) : null, was = el._h; setHtml(el, h);
    if (seen && was !== h) riseNew(el, seen);
  }
  function week(y) {                                          // subscribers gained in the last 7 days
    var s = (y && y.spark) || []; if (s.length < 2 || y.subs == null) return null;
    return y.subs - s[Math.max(0, s.length - 8)].subs;
  }
  function views(n) { return fmt(n) + (n === 1 ? " view" : " views"); }
  function goalBar(y) { var g = CONFIG.subGoal || 1000; return '<div class="goal"><i style="width:' + Math.max(1.5, Math.min(100, y.subs / g * 100)).toFixed(1) + '%"></i></div>'; }
  function renderChan() {
    var y = yt0(), g = CONFIG.subGoal || 1000, h = '<div class="ph"><span>YouTube</span>';
    if (!y) h += '</div><div class="empty">Loading channel numbers…</div>';
    else {
      var w = week(y), lt = y.latest;
      h += w > 0 ? "<b>+" + w + " this week</b></div>" : "</div>";
      h += '<div class="subs">' + fmt(y.subs) + "<small>of " + (g >= 1000 ? g / 1000 + ",000" : g) + " subs</small></div>" + goalBar(y);
      if (lt) h += '<div class="newest"><div class="clamp1">' + esc(lt.title) + "</div><div>" + views(lt.views) + ", " + esc(ago(lt.published)) + "</div></div>";
      if (yts()[1]) h += '<div class="foot"><span>Tech channel</span><span>' + fmt(yts()[1].subs) + (yts()[1].subs === 1 ? " sub" : " subs") + "</span></div>";
    }
    setHtml($("pChan"), h);
  }
  function renderAll() {
    renderChip(); renderPost(); renderTodo(); renderChan();
    if (yt0()) milestone(yt0().subs);
    if (frow === 0 && !$("chip").classList.contains("has")) frow = 1;
    paintFocus(true);
  }

  // ---- Mac studio line: only speaks when a render runs, one just finished, or the disk is almost full ----
  function studio() {
    if (!CONFIG.studioUrl || document.hidden) return;
    var x = new XMLHttpRequest(); x.open("GET", CONFIG.studioUrl + "?t=" + Date.now()); x.timeout = 12000;
    x.onload = function () { try { showStudio(JSON.parse(x.responseText)); } catch (e) {} };
    x.onerror = x.ontimeout = function () { $("studio").classList.remove("on"); };
    x.send();
  }
  function showStudio(s) {
    var out = [], r = s.render || {}, fresh = Date.now() - s.pushedAt < 20 * 60e3;       // older = the Mac is asleep
    if (fresh && r.status && r.progress < 1 && !r.finished && !r.error) out.push("<div>Rendering " + Math.round(r.progress * 100) + '%</div><div class="clamp1">' + esc(r.comp) + "</div>");
    else if (r.error && r.finished && Date.now() - r.finished < 12 * 36e5) out.push('<div class="warn">Render ' + esc(r.comp) + " failed</div>");
    else if (r.status === "done" && Date.now() - r.finished < 12 * 36e5) out.push("<div>" + esc(r.comp) + " rendered " + ago(new Date(r.finished).toISOString()) + "</div>");
    if (fresh && s.disk && s.disk.freeGB < 10) out.push('<div class="warn">Mac disk: ' + Math.round(s.disk.freeGB) + " GB left</div>");
    if (out.length) $("studio").innerHTML = out.join("");
    $("studio").classList.toggle("on", !!out.length);
  }

  // Staged entrance: each element rises and fades in, one after another.
  function enter(els, start, step) {
    for (var i = 0; i < els.length; i++) (function (el, d) {
      el.classList.add("pre");
      void el.offsetWidth;
      setTimeout(function () { el.classList.remove("pre"); }, d);
    })(els[i], start + i * (step || 120));
  }
  function rectOf(el) {
    var b = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: (b.left - s.left) / scale, y: (b.top - s.top) / scale, w: b.width / scale, h: b.height / scale };
  }
  function toRect(p, r) { p.style.transform = "translate3d(" + r.x.toFixed(1) + "px," + r.y.toFixed(1) + "px,0) scale3d(" + (r.w / 1920).toFixed(4) + "," + (r.h / 1080).toFixed(4) + ",1)"; }
  // ---- Full pages: ideas, lists, YouTube, dates. The panel you pressed grows into the page. ----
  var open = null, from = null, wrap = $("detail").querySelector(".wrap"), pi = 0;
  function help(a) { return '<div class="help">' + a.map(function (p) { return "<span><b>" + p[0] + "</b>" + p[1] + "</span>"; }).join("") + "</div>"; }
  function toRect(p, r) { p.style.transform = "translate3d(" + r.x.toFixed(1) + "px," + r.y.toFixed(1) + "px,0) scale3d(" + (r.w / 1920).toFixed(4) + "," + (r.h / 1080).toFixed(4) + ",1)"; }
  // Slide a list so the focused row stays inside its window
  function keepInView(ul, li) {
    if (!ul || !li) return;
    var H = ul.parentNode.clientHeight, y = ul._y || 0, t = li.offsetTop, b = t + li.offsetHeight;
    if (t - y < 0) y = t; else if (b - y > H) y = b - H;
    if (li === ul.firstElementChild) y = 0;
    ul._y = y; ul.style.transform = "translate3d(0," + -y + "px,0)";
  }
  function ideaRow(x, i) {
    return '<li class="row fx" data-i="' + i + '"><div class="t clamp2">' + esc(x.n.title) + '</div><div class="s clamp1">' + CH[x.key] + ", " + esc(x.n.score) + "/10" +
      (x.old ? "" : isSaved(x.n) >= 0 ? ", saved" : "") + "</div></li>";
  }
  function ideaRes(x) {
    var n = x.n;
    if (!n.hook) return '<div class="w">' + CH[x.key] + " channel</div><h2>" + esc(n.title) + '</h2><div class="h">Saved earlier. Its research was not kept.</div>';
    return '<div class="w">' + esc(windowText(n)) + '</div><h2 class="clamp2">' + esc(n.title) + '</h2><div class="h">' + esc(n.hook) + "</div><ul>" +
      (n.facts || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul><div class="y">Why now: ' + esc(n.why) + "<br>Sources: " + esc((n.sources || []).join(", ")) + "</div>";
  }
  function paintIdeas() {
    var l = pageList(), h = "", sep = false; pi = Math.max(0, Math.min(pi, l.length - 1));
    l.forEach(function (x, i) { if (x.old && !sep) { h += '<li class="sep">Saved earlier</li>'; sep = true; } h += ideaRow(x, i); });
    wrap.innerHTML = '<div class="pt">Ideas for your channels</div><div class="idx"><ul class="rows">' + h + '</ul></div><div class="res"></div>' +
      help([["↑ ↓", "Next idea"], ["OK", "Save to your to-do list, or remove"], ["Back", "Home"]]);
    focusIdea(true);
  }
  function focusIdea(still) {
    var l = pageList(), rows = wrap.querySelectorAll(".row"), r = wrap.querySelector(".res");
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle("focus", i === pi);
    keepInView(wrap.querySelector(".rows"), rows[pi]);
    if (!l[pi]) return;
    r.innerHTML = ideaRes(l[pi]);
    if (!still) { r.classList.add("pre"); void r.offsetWidth; r.classList.remove("pre"); }
  }
  // YouTube page: both channels on the left, every recent upload on the right (OK plays it)
  function uploads() {
    var out = [];
    yts().forEach(function (y, c) { ((y.latest && y.latest.recent) || []).forEach(function (v, i) {
      out.push({ id: v.id, title: v.title || (i === 0 ? y.latest.title : "Upload"), views: v.views, published: v.published, c: c });
    }); });
    return out.sort(function (a, b) { return a.published < b.published ? 1 : -1; }).slice(0, 7);
  }
  function chHtml(y, small) {
    var w = week(y);
    return '<div class="ch' + (small ? " small" : "") + '"><div class="n">' + esc(y.handle) + '</div><div class="subs">' + fmt(y.subs) + "<small>" + (y.subs === 1 ? "subscriber" : "subscribers") + "</small></div>" +
      (small ? "" : goalBar(y)) + '<div class="g">' + (small ? "" : fmt(Math.max(0, (CONFIG.subGoal || 1000) - y.subs)) + " to go" + (w > 0 ? ", +" + w + " this week" : "") + "<br>") +
      views(y.views) + (y.viewsToday > 0 ? ", +" + fmt(y.viewsToday) + " today" : "") + "<br>" + fmt(y.videos) + " videos</div></div>";
  }
  function paintChan() {
    var u = uploads(), mx = 1, v = []; u.forEach(function (x) { mx = Math.max(mx, x.views || 0); if (x.views != null) v.push(x.views); });
    pi = Math.max(0, Math.min(pi, u.length - 1));
    wrap.innerHTML = '<div class="pt">YouTube</div><div class="chs">' + yts().slice(0, 2).map(function (y, i) { return chHtml(y, i > 0); }).join("") + "</div>" +
      '<div class="ups"><div class="cap">Latest uploads' + (v.length > 2 ? ", typical " + views(Math.round(median(v))) : "") + '</div><ul class="rows">' + u.map(function (x) {
        return '<li class="row fx"><div class="t"><div class="clamp1">' + esc(x.title) + "</div><i>" + (yts().length > 1 ? (x.c ? "Tech, " : "Mythology, ") : "") + esc(ago(x.published)) + '</i></div><div class="bar"><i style="width:' +
          Math.max(2, (x.views || 0) / mx * 100).toFixed(1) + '%"></i></div><div class="v">' + fmt(x.views) + "</div></li>";
      }).join("") + "</ul></div>" + help([["OK", "Play on the TV"], ["↑ ↓", "Choose a video"], ["Back", "Home"]]);
    focusRow();
  }
  function focusRow() { var r = wrap.querySelectorAll(".row"); for (var i = 0; i < r.length; i++) r[i].classList.toggle("focus", i === pi); }
  function paintDates() {
    wrap.innerHTML = '<div class="pt">Coming up</div><ul class="dts">' + (events().slice(0, 6).map(function (e) {
      return '<li><div class="d' + (e.days === 0 ? " now" : "") + '">' + inDays(e.days) + '</div><div class="t">' + esc(e.f.title) + "<i>" + esc(e.f.date + (e.f.note ? ". " + e.f.note : "")) + "</i></div></li>";
    }).join("") || '<li><div class="t">No dates in this morning’s research.</div></li>') + "</ul>" + help([["Back", "Home"]]);
  }
  function showPage(k, el) {
    if (k === "lists" && !LS) return toast("Lists are not connected");
    if (k !== "lists" && !data) return toast("Still loading");
    var d = $("detail"), p = d.querySelector(".panel"), was = open;
    open = k; if (was) { d.classList.remove("show"); void d.offsetWidth; }
    if (k === "lists") { lf = { c: openOf("tasks").length || !openOf("shopping").length ? 0 : 1, i: 0 }; paintListsPage(); }
    else if (k === "ideas") paintIdeas(); else if (k === "channel") { pi = 0; paintChan(); } else paintDates();
    if (!was) {
      from = el; p.className = "panel"; p.style.opacity = ".7"; toRect(p, rectOf(el));
      d.classList.add("on"); void p.offsetWidth;
      p.className = "panel go"; p.style.transform = "translate3d(0,0,0)"; p.style.opacity = "1";
    }
    d.classList.add("show");
  }
  function closePage() {
    var d = $("detail"), p = d.querySelector(".panel");
    d.classList.remove("show"); p.className = "panel back"; if (from) toRect(p, rectOf(from)); p.style.opacity = "0";
    open = null; renderPost();
    setTimeout(function () { if (!open) d.classList.remove("on"); }, 380);
  }
  function openIdeas(key) {
    var l = pageList(); pi = 0;
    if (key) for (var i = 0; i < l.length; i++) if (l[i].key === key) { pi = i; break; }
    showPage("ideas", $("pPost"));
  }
  function toggleSave(x) {
    if (!x) return;
    var i = isSaved(x.n);
    if (i >= 0) { saved.splice(i, 1); toast("Removed from saved"); }
    else {
      var n = x.n; saved.unshift({ key: x.key, title: n.title, score: n.score, hook: n.hook, why: n.why, facts: n.facts, window: n.window, sources: n.sources }); saved = saved.slice(0, 12);
      if (LS && !LS.demo) {                                   // the idea also lands in the Opus to-do list
        lsReq("POST", "/add", { list: "tasks", t: "Idea: " + n.title }, function (db) { lsRev = -1; gotLists(db, true); });
        toast("Saved and added to your to-do list", 3200);
      } else toast("Saved");
    }
    localStorage.setItem("saved", JSON.stringify(saved));
    if (open === "ideas") paintIdeas(); renderPost();
  }

  // ---- Toast + milestone sweep ----
  var toastT;
  function toast(html, ms) {
    var t = $("toast"); t.innerHTML = html; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("on"); }, ms || 2600);
  }
  var MILES = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
  function milestone(subs) {
    var m = 0; MILES.forEach(function (x) { if (subs >= x) m = x; });
    var st = localStorage.getItem("mile");
    if (Q.milestone) st = "0", m = m || 100;
    if (st == null) { localStorage.setItem("mile", m); return; }        // first run: don't celebrate old milestones
    if (m > +st) {
      localStorage.setItem("mile", m); localStorage.setItem("mileDay", today());
      setTimeout(function () {
        var s = $("sweep"); s.classList.remove("go"); void s.offsetWidth; s.classList.add("go");
        toast("New milestone · <b>" + fmt(m) + " subscribers</b>", 8000);
      }, 2200);
    }
  }

  function load() {
    var x = new XMLHttpRequest();
    x.open("GET", (Q.data || CONFIG.dataUrl || BASE + "/data.json") + "?t=" + Date.now());
    x.timeout = 15000;
    x.onload = function () {
      try {
        var d = JSON.parse(x.responseText); if (!d || !d.youtube) return;
        data = d; localStorage.setItem("dash", x.responseText); renderAll();
      } catch (e) {}
    };
    x.send();
  }

  // ---- Idle: after 2 quiet minutes (or Blue) the camera pulls back to the whole Vishwaroop ----
  var amb = false, idleT;
  function verse() { var S = window.SHLOKAS || [], d = new Date(); return S.length ? S[Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5) % S.length] : null; }
  function enterAmbient() {
    if (amb) return;
    if (open) closePage();
    var s = verse();
    if (s) $("shloka").innerHTML = '<div class="sa">' + s.sa.map(esc).join("<br>") + '</div><div class="m">' + esc(s.m) + '</div><div class="r">Bhagavad Gita ' + esc(s.ref) + "</div>";
    amb = true; stage.classList.add("amb"); skyT(0, 0);
  }
  function exitAmbient() { amb = false; stage.classList.remove("amb"); paintFocus(true); }
  function wake() { clearTimeout(idleT); idleT = setTimeout(enterAmbient, (CONFIG.ambientAfter || 120) * 1000); }

  // ---- Morning Brief: the day in three sentences, on the first open of the day (and on key 9) ----
  var briefOn = false, briefT;
  function briefHtml() {
    var p = [], w = wxData, t = LS && L ? openOf("tasks") : null, i = ideaList()[0], e = events()[0], s = verse();
    if (w) p.push("<b>" + Math.round(w.current.temperature_2m) + "° and " + (WTXT[w.current.weather_code] || "calm").toLowerCase() + "</b> now, high of " + Math.round(w.daily.temperature_2m_max[0]) + "°." +
      (w.daily.precipitation_probability_max[0] >= 30 ? " " + w.daily.precipitation_probability_max[0] + "% chance of rain." : ""));
    if (t) p.push(t.length ? "<b>" + t.length + (t.length === 1 ? " task" : " tasks") + "</b> to do, starting with " + esc(t[0].t) + "." : "<b>Nothing pending</b> on your to-do list.");
    if (i) p.push("Post next: <b>" + esc(i.n.title) + "</b>");
    else if (e) p.push("<b>" + esc(e.f.title) + "</b> " + inDays(e.days).toLowerCase() + ".");
    return '<h1 class="b b1">' + esc(greeting()) + "</h1>" + p.map(function (x, k) { return '<p class="b b' + (k + 2) + '">' + x + "</p>"; }).join("") +
      (s ? '<div class="gita b b5">' + esc(s.m) + "<i>Bhagavad Gita " + esc(s.ref) + "</i></div>" : "") + '<div class="bar"><i></i></div>';
  }
  function showBrief() {
    if (open) closePage();
    var b = $("brief"); b.innerHTML = briefHtml(); b.className = "";
    void b.offsetWidth; b.className = "on"; briefOn = true; stage.classList.add("brf");
    setTimeout(function () { if (briefOn) b.classList.add("run"); }, 60);
    clearTimeout(briefT); briefT = setTimeout(hideBrief, 14500);
    try { localStorage.setItem("briefDay", today()); } catch (e) {}
  }
  function hideBrief() { if (!briefOn) return; briefOn = false; clearTimeout(briefT); $("brief").className = ""; stage.classList.remove("brf"); wake(); }
  function maybeBrief() {
    if (Q.keys || Q.nobrief || (!Q.brief && localStorage.getItem("briefDay") === today())) return;
    var tries = 0;
    (function wait() { if (amb || open) return; if ((data && wxData && (!LS || L)) || ++tries > 12) showBrief(); else setTimeout(wait, 500); })();
  }

  // ---- Optional soft tick on focus moves (CONFIG.tickSound) ----
  var ac = null;
  function tickSound() {
    if (!CONFIG.tickSound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      o.frequency.value = 1900; g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.0001, t + .04);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + .05);
    } catch (e) {}
  }

  // ---- Remote focus: row 0 = festival line, row 1 = apps, row 2 = panels ----
  var PAN = ["pPost", "pTodo", "pChan"], frow = 1, fcol = 0;
  (function () { var l = localStorage.getItem("lastApp"); apps.forEach(function (a, i) { if (a.name === l) fcol = i; }); })();   // start on the app used last
  function rowEls(r) { return r === 0 ? [$("chip")] : r === 1 ? [].slice.call($("dock").children) : PAN.map($); }
  function focusEl() { return rowEls(frow)[fcol]; }
  function paintFocus(quiet) {
    for (var r = 0; r < 3; r++) rowEls(r).forEach(function (el, i) { el.classList.toggle("focus", r === frow && i === fcol); });
    rowEls(1).forEach(function (el) { var s = el.querySelector("svg"); if (s) s.setAttribute("fill", el.getAttribute(el.classList.contains("focus") ? "data-l" : "data-c")); });
    if (!amb) skyT((2 - fcol) * 3, frow * -5);
    if (!quiet) tickSound();
  }
  function moveRow(dir) {
    var r = frow + dir; if (r === 0 && !$("chip").classList.contains("has")) return;
    if (r < 0 || r > 2) return;
    var a = rectOf(focusEl()), x = a.x + a.w / 2, best = 0, bd = 1e9;                   // land on what sits above or below
    rowEls(r).forEach(function (el, i) { var b = rectOf(el), d = x < b.x ? b.x - x : x > b.x + b.w ? x - b.x - b.w : 0; if (d < bd) { bd = d; best = i; } });
    frow = r; fcol = best; paintFocus();
  }
  function skyT(x, y) { $("sky").style.transform = "translate3d(" + x + "px," + y + "px,0)"; }
  function launchApp(a) {
    if (!a) return;
    if (!a.appId) { toast(esc(a.name) + " isn't installed on the TV yet"); beacon("no appId for " + a.name); return; }
    leftAt = Date.now();
    try { localStorage.setItem("lastApp", a.name); } catch (e) {}
    try { tizen.application.launch(a.appId, null, function (e) { beacon("launch fail " + a.name + " " + e.message); }); }
    catch (e) { beacon("launch (not on TV) " + a.name); }
  }
  // OK on an upload plays that video, not just the YouTube home (idea: couch-tv's deep links).
  // 1) DIAL, the cast call phones use (the TV may refuse it from an app: it wants Origin youtube.com),
  // 2) Samsung's app control with a PAYLOAD, the way its Universal Guide opens a title, 3) plain launch.
  function playVideo(id) {
    var yt = apps.filter(function (a) { return a.name === "YouTube"; })[0];
    if (!id || !yt || !yt.appId) return launchApp(yt);
    leftAt = Date.now();
    var body = "v=" + id;
    dialYT(body, function (ok, how) {
      beacon("latest dial " + how);
      if (ok) return;
      try {
        var data = [new tizen.ApplicationControlData("PAYLOAD", [JSON.stringify({ values: body })])];
        var ctl = new tizen.ApplicationControl("http://samsung.com/appcontrol/operation/eden_resume", null, null, null, data);
        tizen.application.launchAppControl(ctl, yt.appId,
          function () { beacon("latest appcontrol ok " + id); },
          function (e) { beacon("latest appcontrol fail " + (e && e.message)); launchApp(yt); });
      } catch (e) { beacon("latest appcontrol err " + e); launchApp(yt); }
    });
  }
  function dialYT(body, done) {
    var hosts = ["127.0.0.1"];
    try { var ip = webapis.network.getIp(); if (ip) hosts.push(ip); } catch (e) {}
    (function next(i, why) {
      if (i >= hosts.length) return done(false, why || "no host");
      var x = new XMLHttpRequest();
      try { x.open("POST", "http://" + hosts[i] + ":8080/ws/apps/YouTube"); } catch (e) { return next(i + 1, "open " + e); }
      x.timeout = 2500;
      x.setRequestHeader("Content-Type", "text/plain; charset=utf-8");
      x.onload = function () { if (x.status === 200 || x.status === 201) done(true, hosts[i] + " " + x.status); else next(i + 1, hosts[i] + " " + x.status); };
      x.onerror = function () { next(i + 1, hosts[i] + " error"); };
      x.ontimeout = function () { next(i + 1, hosts[i] + " timeout"); };
      x.send(body);
    })(0);
  }
  function shortOk() {
    if (open === "lists") return lsToggle();
    if (open === "ideas") return toggleSave(pageList()[pi]);
    if (open === "channel") { var u = uploads()[pi]; return u && playVideo(u.id); }
    if (open) return closePage();
    if (frow === 0) return showPage("dates", $("chip"));
    if (frow === 1) return launchApp(apps[fcol]);
    if (fcol === 0) return openIdeas();
    showPage(fcol === 1 ? "lists" : "channel", focusEl());
  }
  function longOk() {
    if (open === "lists") return lsClear();
    if (!open && frow === 2 && fcol === 0) return toggleSave(ideaList()[0]);
    shortOk();
  }
  function pageKey(c) {
    if (open === "lists") return lsKey(c);
    var n = open === "ideas" ? pageList().length : open === "channel" ? uploads().length : 0, d = c === 38 || c === 37 ? -1 : c === 40 || c === 39 ? 1 : 0;
    var t = Math.max(0, Math.min(n - 1, pi + d)); if (!d || !n || t === pi) return;
    pi = t; if (open === "ideas") focusIdea(); else focusRow(); tickSound();
  }
  // OK: short press acts on release; a hold (key repeats) saves the idea or clears ticked items.
  var okT = null, okRep = 0, okHeld = false, swallow = false;
  document.addEventListener("keydown", function (e) {
    var c = e.keyCode, back = c === 10009 || c === 27;
    wake();
    if (amb) { if (c === 13) swallow = true; exitAmbient(); return; }
    if (briefOn) { if (c === 13) swallow = true; hideBrief(); return; }
    if (c === 57) return showBrief();                            // 9 → Morning Brief
    if (c === 13) {
      if (okHeld || e.repeat) { okRep++; return; }
      okHeld = true; okRep = 0;
      okT = setTimeout(function () { okT = null; if (okRep > 0) longOk(); else { okHeld = false; shortOk(); } }, 800);
      return;
    }
    if (c === 403) return openIdeas("myth");                     // Red
    if (c === 404) return openIdeas("tech");                     // Green
    if (c === 405) return showPage("dates", $("chip"));          // Yellow
    if (c === 406) return enterAmbient();                        // Blue
    if (c >= 49 && c <= 56) return launchApp(apps[c - 49]);      // 1-5 → apps
    if (c === 48) return open === "lists" ? null : showPage("lists", $("pTodo"));          // 0 → lists
    if (open) return back ? closePage() : pageKey(c);
    if (c === 37 || c === 39) {
      var t = Math.max(0, Math.min(rowEls(frow).length - 1, fcol + (c === 39 ? 1 : -1))); if (t === fcol) return;
      fcol = t; paintFocus();
    }
    else if (c === 38) moveRow(-1);
    else if (c === 40) moveRow(1);
    else if (back) { leftAt = Date.now() + 1e9; try { tizen.application.getCurrentApplication().exit(); } catch (x) {} }
  });
  document.addEventListener("keyup", function (e) {
    if (e.keyCode !== 13) return;
    if (swallow) { swallow = false; okHeld = false; return; }
    if (!okHeld) return;
    okHeld = false;
    if (okT) { clearTimeout(okT); okT = null; shortOk(); }
  });
  // Mouse (preview only): a click acts like moving there and pressing OK
  document.addEventListener("click", function (e) {
    wake(); if (amb) return exitAmbient(); if (briefOn) return hideBrief();
    if (open) return;
    for (var r = 0; r < 3; r++) rowEls(r).forEach(function (el, i) { if (!open && el.contains(e.target)) { frow = r; fcol = i; paintFocus(); shortOk(); } });
  });
  try {
    ["ColorF0Red", "ColorF1Green", "ColorF2Yellow", "ColorF3Blue", "0", "1", "2", "3", "4", "5", "9"].forEach(function (k) {
      try { tizen.tvinputdevice.registerKey(k); } catch (e) {}
    });
  } catch (e) {}

  // ---- Opening: the sky fades up, then header, apps, panels ----
  var leftAt = 0;
  try { var cached = localStorage.getItem("dash"); if (cached && !Q.data) data = JSON.parse(cached); } catch (e) {}
  if (LS && !LS.demo) { try { var lc = localStorage.getItem("lists"); if (lc) gotLists(JSON.parse(lc), true); } catch (e) {} }
  tick(); setInterval(tick, 1000);                               // the first tick also renders the panels
  weather(); setInterval(weather, 30 * 60 * 1000);
  enter([$("head")], 250); enter($("dock").children, 400, 50); enter(PAN.map($), 650, 90);
  requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.remove("booting"); }); });
  if (LS) {
    if (LS.demo) setTimeout(function () { gotLists(Q.lists === "empty" ? { rev: 1, shopping: [], tasks: [] } : demoDb(), true); }, 400);
    else { pollLists(); setInterval(function () { if (!document.hidden) pollLists(); }, 15000); }
  }
  load(); setInterval(load, 10 * 60 * 1000);
  if (Q.studio) showStudio({ pushedAt: Date.now(), disk: { freeGB: 40 }, render: { status: "rendering", comp: "Reel 31", progress: .62 } });
  else { setTimeout(studio, 1500); setInterval(studio, 60 * 1000); }
  setTimeout(function () { location.reload(); }, 4 * 60 * 60 * 1000);
  wake();
  if (Q.amb) setTimeout(enterAmbient, 1500); else setTimeout(maybeBrief, 1400);
  // preview helper: ?keys=40,39,13 presses remote keys after the entrance
  if (Q.keys) Q.keys.split(",").forEach(function (c, i) {
    setTimeout(function () {
      document.dispatchEvent(new KeyboardEvent("keydown", { keyCode: +c, bubbles: true }));
      document.dispatchEvent(new KeyboardEvent("keyup", { keyCode: +c, bubbles: true }));
    }, 2600 + i * 350);
  });

  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { beacon("visible"); load(); studio(); return; }
    beacon("hidden: " + (Date.now() - leftAt < 6000 ? "our-launch" : "home"));
  });
  try { webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF); } catch (e) {}
  setTimeout(function () { beacon({ ok: "rendered", v: 13, lists: !!LS, hidden: document.hidden, vis: document.visibilityState, w: window.innerWidth, h: window.innerHeight }); }, 3000);
  // Measure real frame rate on the TV twice (at 9 s and 25 s; the first can land in Samsung's own
  // launch animation) and keep the better one; drop to lite motion only if both are slow.
  var bestFps = 0;
  function measure(final) {
    var n = 0, t0 = performance.now();
    (function f() {
      n++;
      if (performance.now() - t0 < 5000) requestAnimationFrame(f);
      else {
        bestFps = Math.max(bestFps, Math.round(n * 1000 / (performance.now() - t0)));
        if (final) {
          stage.classList.toggle("lite", CONFIG.motion === "lite" || (bestFps < 40 && CONFIG.motion !== "full"));
          beacon({ fps: bestFps, lite: stage.classList.contains("lite") });
        }
      }
    })();
  }
  setTimeout(function () { measure(false); }, 9000);
  setTimeout(function () { measure(true); }, 25000);
})();
