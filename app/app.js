(function () {
  // TV Home v7. Motion rules (animation-principles, premium-minimal limits): only transform + opacity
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
    home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 2.5 11h2.5v9h5.5v-6h3v6H19v-9h2.5z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    partly: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="9" r="3.2"/><path d="M9 2.5v1.6M3.6 4.6l1.1 1.1M2.5 9h1.6M14.4 4.6l-1.1 1.1"/><path d="M9 20h8.5a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.4 1.2A2.9 2.9 0 0 0 9 20z"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z"/><path d="m9 18-1 3m5-3-1 3m5-3-1 3"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 9h16M3 13h18M5 17h14"/></svg>',
    storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z"/><path d="m12 15-2 4h4l-2 4"/></svg>',
    yt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg>'
  };
  function wIcon(code) {
    if (code === 0 || code === 1) return I.sun;
    if (code === 2) return I.partly;
    if (code === 45 || code === 48) return I.fog;
    if (code >= 95) return I.storm;
    if (code >= 51) return I.rain;
    return I.cloud;
  }
  var WTXT = {0:"Clear skies right now",1:"Mostly clear right now",2:"Partly cloudy right now",3:"Cloudy right now",45:"Foggy right now",48:"Foggy right now",
    51:"Light drizzle right now",53:"Drizzle right now",55:"Drizzle right now",61:"Light rain right now",63:"It's raining right now",65:"Heavy rain right now",
    80:"Showers right now",81:"Showers right now",82:"Heavy showers right now",95:"Thunderstorm right now"};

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
  function tick() {
    var d = new Date(), H = d.getHours(), h = H % 12 || 12, mm = pad(d.getMinutes());
    roll($("clock"), Q.clock || (h + ":" + mm));   // ?clock=12:58 previews the widest time
    $("ampm").textContent = H < 12 ? "AM" : "PM";
    roll($("aClock"), h + ":" + mm);
    var g = H < 5 ? "Good night" : H < 12 ? "Good morning" : H < 17 ? "Good afternoon" : "Good evening";
    if (g !== greetNow) { $("greet").textContent = g + ", " + (CONFIG.name || ""); greetNow = g; }
    var ds = DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()];
    if (ds !== dayNow) { $("date").textContent = ds; $("aDate").textContent = ds; dayNow = ds; renderCards(); }
    sky(H);
  }
  tick(); setInterval(tick, 1000);

  // ---- Weather (direct from open-meteo) ----
  var wxData = null;
  function weather() {
    var c = CONFIG.city;
    if (!c || c.lat == null) { $("weather").innerHTML = '<div class="wset">Weather: set your city in config.js</div>'; return; }
    var x = new XMLHttpRequest();
    x.open("GET", "https://api.open-meteo.com/v1/forecast?latitude=" + c.lat + "&longitude=" + c.lon +
      "&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=2");
    x.onload = function () {
      try {
        var w = wxData = JSON.parse(x.responseText), now = new Date(), h = '<div class="wnow"><div class="tiny">' +
          (c.name ? c.name + "  ·  " : "") + (WTXT[w.current.weather_code] || "Right now") + '</div><div class="temps">' + Math.round(w.current.temperature_2m) +
          '<sup>°</sup><span>' + Math.round(w.daily.temperature_2m_min[0]) + "<sup>°</sup></span></div></div>";
        var start = 0;
        for (var i = 0; i < w.hourly.time.length; i++) { if (new Date(w.hourly.time[i]) > now) { start = i + 1; break; } }
        for (var k = 0; k < 3; k++) {
          var j = start + k * 2, t = new Date(w.hourly.time[j]), hh = t.getHours();
          h += '<div class="hr">' + pad(hh % 12 || 12) + ":00 " + (hh < 12 ? "AM" : "PM") + wIcon(w.hourly.weather_code[j]) +
            "<b>" + Math.round(w.hourly.temperature_2m[j]) + "°</b></div>";
        }
        $("weather").innerHTML = h;
        wxFx(w.current.weather_code, w.current.is_day === 1);
      } catch (e) { beacon("weather " + e.message); }
    };
    x.onerror = function () { if (Q.wx) wxFx(0, true); };
    x.send();
  }
  weather(); setInterval(weather, 30 * 60 * 1000);

  function fmt(n) {
    if (n == null) return "–";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "K";
    return "" + n;
  }

  // ---- Navigation (apps). Number keys 1-5 open them directly. ----
  var apps = CONFIG.apps || [];
  var navItems = [{ name: "Home", icon: I.home, home: true }].concat(apps);
  $("nav").innerHTML = navItems.map(function (a, i) {
    return '<div class="nv' + (i === 0 ? " on" : "") + '">' + (a.icon || (a.name === "Spotify" ? I.music : I.play)) + "<span>" + esc(a.name) + "</span>" +
      (i ? '<span class="n">' + i + "</span>" : "") + "</div>";
  }).join("");

  // ---- Saved ideas (only on this TV, never in the public repo) ----
  var saved = [];
  try { saved = JSON.parse(localStorage.getItem("saved") || "[]"); } catch (e) {}
  function isSaved(n) { for (var i = 0; i < saved.length; i++) if (saved[i].title === n.title) return i; return -1; }

  // ---- Cards ----
  var data = null, ideaIdx = { myth: 0, tech: 0 }, LABEL = { myth: "Trending · Mythology", tech: "Trending · Tech" };
  function has(key) { return data && data.ideas && (data.ideas[key] || []).length; }
  function cur(key) { var l = data.ideas[key]; return l[ideaIdx[key] % l.length]; }
  var C = 113.1;
  function ideaBody(key) {
    var list = data.ideas[key], n = cur(key);
    return '<div class="in"><div class="k">' + esc(LABEL[key]) + " · " + (ideaIdx[key] % list.length + 1) + "/" + list.length + "</div>" +
      "<h2>" + esc(n.title) + "</h2><p>" + esc(n.hook) + "</p></div>" +
      '<div class="why"><div class="ring" data-s="' + esc(n.score) + '"><svg viewBox="0 0 40 40"><circle class="bg" cx="20" cy="20" r="18"/><circle class="fg" cx="20" cy="20" r="18"/></svg><span>' +
      esc(n.score) + "</span></div><span>" + esc(n.why) + "</span></div>" +
      '<div class="win">' + esc(n.window) + '</div><div class="star">★</div>';
  }
  var MON = "JanFebMarAprMayJunJulAugSepOctNovDec";
  function nextEvent() {
    var fut = (data.ideas && data.ideas.future) || [], now = new Date(); now.setHours(0, 0, 0, 0);
    var best = null;
    fut.forEach(function (f) {
      var m = /(\d{1,2})\s+([A-Za-z]{3})/.exec(f.date || ""); if (!m) return;
      var mi = MON.indexOf(m[2].charAt(0).toUpperCase() + m[2].slice(1, 3).toLowerCase()) / 3; if (mi < 0) return;
      var d = new Date(now.getFullYear(), mi, +m[1]);
      if (d - now < -180 * 864e5) d = new Date(now.getFullYear() + 1, mi, +m[1]);
      if (d >= now && (!best || d < best.d)) best = { d: d, f: f, days: Math.round((d - now) / 864e5) };
    });
    return best;
  }
  function ago(iso) {
    if (!iso) return "";
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
    if (s < 86400) return Math.round(s / 3600) + " h ago";
    var d = Math.round(s / 86400); return d === 1 ? "yesterday" : d + " days ago";
  }
  function yt0() { return data && (data.youtube || [])[0]; }
  function savedBody() {
    return '<div class="in"><div class="k"><b>★</b> Saved · ' + saved.length + '</div><ul class="sv">' + saved.slice(0, 5).map(function (s) {
      return "<li>" + esc(s.title) + "<i>" + (s.key === "tech" ? "Tech" : "Mythology") + " · score " + esc(s.score) + "</i></li>";
    }).join("") + '</ul></div><div class="lbl"><div>Hold OK on an idea to save or remove it</div></div>';
  }

  // ---- Opus lists: Alexa ("Alexa, tell Opus to add milk") → Cloudflare Worker → this card ----
  // window.LISTS = { url, key } comes from secrets.js, written by install-tv.sh from .env (never in git).
  var LS = window.LISTS || (Q.lists ? { demo: true } : null), L = null, lsRev = -1, lf = { c: 0, i: 0 };
  var LNAME = { shopping: "Shopping", tasks: "Tasks" }, LKEYS = ["shopping", "tasks"];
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
  function lsCardBody() {
    if (!L) return '<div class="in"><div class="k">Lists · Opus</div><p class="lsh">Connecting…</p></div>';
    var tot = openOf("shopping").length + openOf("tasks").length;
    var h = '<div class="in"><div class="k">Lists · <b>Opus</b></div>';
    if (!tot) return h + '<p class="lsh">All clear.<br>Say “Alexa, tell Opus to add milk”</p></div>';
    LKEYS.forEach(function (l, j) {
      var o = openOf(l), cap = j ? 3 : 4, more = o.length - cap;
      h += '<div class="lsg"><div class="lsk">' + LNAME[l] + "<b>" + o.length + "</b></div>" + (o.length ? '<ul class="ls">' + o.slice(0, cap).map(lsItem).join("") +
        "</ul>" + (more > 0 ? '<div class="lsm">+' + more + " more</div>" : "") : '<div class="lsm">Nothing here</div>') + "</div>";
    });
    return h + "</div>";
  }
  // New rows rise in; everything else stays still.
  function riseNew(root, seen) {
    var li = root.querySelectorAll("li[data-id]"), fresh = [];
    for (var i = 0; i < li.length; i++) if (seen && !seen[li[i].getAttribute("data-id")]) fresh.push(li[i]);
    if (fresh.length) enter(fresh, 60, 90);
  }
  function idsIn(root) { var o = {}, li = root ? root.querySelectorAll("li[data-id]") : []; for (var i = 0; i < li.length; i++) o[li[i].getAttribute("data-id")] = 1; return o; }
  function paintLists() {
    var c = document.querySelector(".card.ls .body");
    if (c) { var seen = idsIn(c); c.innerHTML = lsCardBody(); riseNew(c, seen); }
    if (open === "lists") paintListsDetail(true);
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
  // full-screen view: two columns, ↑↓ pick, ← → switch list, OK ticks, hold OK clears ticked
  function lsCol(l, ci) {
    var all = (L && L[l]) || [], o = all.filter(function (x) { return !x.done; }), d = all.filter(function (x) { return x.done; });
    return '<div class="lc' + (lf.c === ci ? " on" : "") + '"><div class="lck">' + LNAME[l] + "<b>" + o.length + "</b></div><ul>" +
      o.concat(d).map(lsItem).join("") + (all.length ? "" : '<li class="emp"><span>Empty. Say “Alexa, tell Opus to add …”</span></li>') + "</ul></div>";
  }
  function lsRows(ci) { var all = (L && L[LKEYS[ci]]) || []; return all.filter(function (x) { return !x.done; }).concat(all.filter(function (x) { return x.done; })); }
  function paintListsDetail(keep) {
    var w = $("detail").querySelector(".wrap"); if (!w) return;
    var dc = w.querySelector(".dc.lists"), seen = keep && dc ? idsIn(dc) : null;
    var h = '<div class="dk">Lists · Opus</div><div class="lcs">' + lsCol("shopping", 0) + lsCol("tasks", 1) + "</div>";
    if (dc && keep) { dc.innerHTML = h; riseNew(dc, seen); }
    else w.innerHTML = '<div class="dc lists">' + h + '</div><div class="dx">↑ ↓ pick  ·  ← → switch list  ·  OK tick off  ·  hold OK clear ticked  ·  Back close</div>';
    lsFocus();
  }
  function lsFocus() {
    var rows = lsRows(lf.c); lf.i = Math.max(0, Math.min(lf.i, rows.length - 1));
    var cols = $("detail").querySelectorAll(".lc");
    for (var c = 0; c < cols.length; c++) {
      cols[c].classList.toggle("on", c === lf.c);
      var li = cols[c].querySelectorAll("li[data-id]");
      for (var i = 0; i < li.length; i++) li[i].classList.toggle("f", c === lf.c && i === lf.i);
    }
  }
  function lsToggle() {
    var it = lsRows(lf.c)[lf.i]; if (!it) return;
    it.done = !it.done; it.at = Date.now();
    var el = $("detail").querySelector('.lc li[data-id="' + it.id + '"]'); if (el) el.classList.toggle("done", it.done);
    var c = document.querySelector(".card.ls .body"); if (c) c.innerHTML = lsCardBody();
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
  var built = "";
  function renderCards() {
    if (!data) return;
    var fut = (data.ideas && data.ideas.future) || [], ev = nextEvent(), yt = yt0(), lt = yt && yt.latest;
    var sig = JSON.stringify([data.ideas || null, lt && lt.id, ev && ev.days, saved.length ? 1 : 0]);
    if (sig === built) { updateLive(); return; }                  // same cards: leave the DOM (and any motion) alone
    var first = !built; built = sig;
    var h = LS ? '<div class="card ls"><div class="body">' + lsCardBody() + "</div></div>" : "";
    h += ["myth", "tech"].filter(has).map(function (k) {
      return '<div class="card idea ' + k + '"><div class="body">' + ideaBody(k) + "</div></div>";
    }).join("");
    if (ev) h += '<div class="card cd"><div class="body"><div class="in"><div class="k">Next festival · countdown</div><div class="big">' +
      (ev.days === 0 ? "Today" : ev.days === 1 ? "Kal" : ev.days + "<small>days</small>") + '</div></div><div class="lbl"><h3>' + esc(ev.f.title) +
      "</h3><div>" + esc(ev.f.date) + " · " + esc(ev.f.note) + "</div></div></div></div>";
    if (lt) h += '<div class="card up"><div class="body">' + upBody(lt) + "</div></div>";
    h += '<div class="card plan"><div class="body"><div class="in"><div class="k">Coming up</div><ul class="fut">' + fut.map(function (f) {
      return "<li><b>" + esc(f.date) + "</b><span>" + esc(f.title) + "<i>" + esc(f.note) + "</i></span></li>";
    }).join("") + "</ul></div></div></div>";
    if (saved.length) h += '<div class="card sv"><div class="body">' + savedBody() + "</div></div>";
    $("cards").innerHTML = h;
    if (first) enter($("cards").children, 1000, 120);
    var uc = document.querySelector(".card.up");
    if (uc) { var bb = uc.querySelectorAll(".bars i"); for (var q = 0; q < bb.length; q++) bb[q].style.transform = "scale3d(1,0,1)";
      setTimeout(function () { growBars(uc, true); }, first ? 1800 : 100); }
    if (row === 1) col = Math.min(col, $("cards").children.length - 1);
    paintFocus(true);
  }
  // Latest upload vs the 6 uploads before it: bars + "N× your recent median".
  function median(a) { a = a.slice().sort(function (x, y) { return x - y; }); var m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
  function upStats(lt) {
    var r = (lt.recent || []).filter(function (v) { return v.views != null; });
    if (r.length < 3 || lt.views == null) return null;
    var prev = r.slice(1).map(function (v) { return v.views; }), med = median(prev), ageD = (Date.now() - new Date(lt.published).getTime()) / 864e5;
    var rank = 1; prev.forEach(function (v) { if (v > lt.views) rank++; });
    var x = med ? lt.views / med : 0, line;
    if (ageD < 2) line = "Day " + Math.max(1, Math.ceil(ageD)) + " · still growing · recent median <b>" + fmt(Math.round(med)) + "</b>";
    else if (x >= 1.1) line = "<b>" + x.toFixed(1) + "×</b> your recent median (" + fmt(Math.round(med)) + ")";
    else line = "<b>#" + rank + "</b> of your last " + r.length + " · median " + fmt(Math.round(med));
    var mx = Math.max.apply(0, r.map(function (v) { return v.views; })) || 1;
    var bars = r.slice().reverse().map(function (v, i, a) {
      return '<i class="' + (i === a.length - 1 ? "me" : "") + '" data-h="' + Math.max(.04, v.views / mx).toFixed(3) + '"></i>';
    }).join("");
    return { line: line, bars: bars };
  }
  function upBody(lt) {
    var st = upStats(lt);
    return '<div class="in"><div class="k">Latest upload · ' + esc(ago(lt.published)) + "</div><h2>" + esc(lt.title) +
      '</h2></div><div class="lbl"><div class="vv"><b class="views">' + fmt(lt.views) + "</b> views</div>" +
      (st ? '<div class="vs">' + st.line + '</div><div class="bars">' + st.bars + "</div>" : '<div class="when">OK plays it on YouTube</div>') + "</div>";
  }
  function growBars(card, on) {
    var b = card.querySelectorAll(".bars i");
    for (var i = 0; i < b.length; i++) b[i].style.transform = "scale3d(1," + (on ? b[i].getAttribute("data-h") : 0) + ",1)";
  }
  function updateLive() {
    var lt = yt0() && yt0().latest, c = document.querySelector(".card.up");
    if (lt && c) { c.querySelector(".body").innerHTML = upBody(lt); growBars(c, true); }
    var s = document.querySelector(".card.sv .body"); if (s) s.innerHTML = savedBody();
  }
  // Staged entrance: each element rises and fades in, one after another.
  function enter(els, start, step) {
    for (var i = 0; i < els.length; i++) (function (el, d) {
      el.classList.add("pre");
      void el.offsetWidth;
      setTimeout(function () { el.classList.remove("pre"); }, d);
    })(els[i], start + i * (step || 120));
  }
  // Crossfade one idea card to its next idea: out (fast, ease-in) → swap → in (slow, ease-out).
  function swapCard(key, delay) {
    var card = document.querySelector(".card.idea." + key); if (!card) return;
    var body = card.querySelector(".body");
    setTimeout(function () {
      body.classList.add("out");
      setTimeout(function () {
        body.innerHTML = ideaBody(key);
        body.classList.remove("out"); body.classList.add("pre");
        void body.offsetWidth;
        body.classList.remove("pre");
        paintCard(card, card.classList.contains("focus"));
      }, 230);
    }, delay || 0);
  }
  // Score ring draws itself when the card is focused; star shows saved ideas.
  function paintCard(card, on) {
    var r = card.querySelector(".ring");
    if (r) r.querySelector(".fg").style.strokeDashoffset = on ? (C * (1 - Math.max(0, Math.min(10, +r.getAttribute("data-s") || 0)) / 10)).toFixed(1) : C;
    if (/idea/.test(card.className)) card.classList.toggle("saved", isSaved(cur(/tech/.test(card.className) ? "tech" : "myth")) >= 0);
  }

  // ---- Detail: the focused card grows into the full research page ----
  var open = null;
  function detailHtml(key) {
    var n = cur(key);
    return '<div class="dc"><div class="dk">' + (key === "myth" ? "Mythology channel" : "Tech channel") + " · score " + esc(n.score) + "/10 · " + esc(n.window) +
      (isSaved(n) >= 0 ? " · ★ saved" : "") + "</div>" +
      "<h2>" + esc(n.title) + '</h2><div class="dh">“' + esc(n.hook) + '”</div><div class="dw">Why now: ' + esc(n.why) + "</div><ul>" +
      (n.facts || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul><div class="ds">Sources: ' + esc((n.sources || []).join(" · ")) +
      '</div></div><div class="dx">OK or Back to close  ·  ← → next idea  ·  hold OK to save ★</div>';
  }
  function rectOf(el) {
    var b = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: (b.left - s.left) / scale, y: (b.top - s.top) / scale, w: b.width / scale, h: b.height / scale };
  }
  function toRect(p, r) { p.style.transform = "translate3d(" + r.x.toFixed(1) + "px," + r.y.toFixed(1) + "px,0) scale3d(" + (r.w / 1920).toFixed(4) + "," + (r.h / 1080).toFixed(4) + ",1)"; }
  function cardOf(key) { return document.querySelector(key === "lists" ? ".card.ls" : ".card.idea." + key); }
  function showDetail(key) {
    if (key !== "lists" && !has(key)) return;
    var d = $("detail"), p = d.querySelector(".panel"), card = cardOf(key);
    var w = d.querySelector(".wrap"); if (!w) { w = document.createElement("div"); w.className = "wrap"; d.appendChild(w); }
    open = key;
    if (key === "lists") { lf = { c: openOf("shopping").length || !openOf("tasks").length ? 0 : 1, i: 0 }; paintListsDetail(); }
    else w.innerHTML = detailHtml(key);
    p.className = "panel"; p.style.opacity = ".6";
    if (card) toRect(p, rectOf(card)); else p.style.transform = "scale3d(.9,.9,1)";
    d.classList.add("on"); void p.offsetWidth;
    p.className = "panel go"; p.style.transform = "translate3d(0,0,0)"; p.style.opacity = "1";
    d.classList.add("show");
  }
  function stepDetail(dir) {
    var list = data.ideas[open], w = $("detail").querySelector(".wrap"), dc = w.querySelector(".dc");
    ideaIdx[open] = (ideaIdx[open] + dir + list.length) % list.length;
    swapCard(open);
    dc.classList.add("out");
    setTimeout(function () {
      var x = document.createElement("div"); x.innerHTML = detailHtml(open);
      var nd = x.firstChild; nd.classList.add("pre", "swap");
      w.replaceChild(nd, dc); void nd.offsetWidth; nd.classList.remove("pre");
    }, 200);
  }
  function closeDetail() {
    var d = $("detail"), p = d.querySelector(".panel"), card = cardOf(open);
    d.classList.remove("show"); p.className = "panel back";
    if (card) toRect(p, rectOf(card)); p.style.opacity = "0";
    open = null;
    setTimeout(function () { if (!open) d.classList.remove("on"); }, 400);
  }

  // ---- Toast + milestone sweep ----
  var toastT;
  function toast(html, ms) {
    var t = $("toast"); t.innerHTML = html; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("on"); }, ms || 2600);
  }
  var MILES = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
  function today() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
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

  // ---- Stats: count up, "+N today" rises in, 14-day sparkline draws itself ----
  var shown = {};
  function countTo(el, from, to, dur, done) {
    var t0 = null;
    function f(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(from + (to - from) * e));
      if (p < 1) requestAnimationFrame(f); else { el.textContent = fmt(to); if (done) done(); }
    }
    requestAnimationFrame(f);
  }
  function sparkSvg(pts) {
    var v = pts.map(function (p) { return p.subs; }), mn = Math.min.apply(0, v), mx = Math.max.apply(0, v), n = v.length;
    var xy = v.map(function (s, i) { return [(i / (n - 1) * 150).toFixed(1), (32 - (mx === mn ? .5 : (s - mn) / (mx - mn)) * 28).toFixed(1)]; });
    var l = "M" + xy.map(function (p) { return p.join(","); }).join(" L");
    var last = xy[n - 1];
    return '<svg viewBox="0 0 150 34"><path class="a" d="' + l + ' L150,34 L0,34 Z"/><path class="l" d="' + l + '"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="3.5"/></svg>';
  }
  function renderInfo() {
    var yt = yt0(); if (!yt) return;
    var spark = yt.spark || [];
    if (Q.demo && spark.length < 2) spark = [96, 97, 97, 99, 100, 101, 103, 104, 104, 106, 107, 109, 110, yt.subs].map(function (s) { return { subs: s }; });
    function delta(n) { return n == null ? "" : '<em class="pre ' + (n > 0 ? "up" : n < 0 ? "down" : "flat") + '">' + (n > 0 ? "+" : "") + fmt(n) + " today</em>"; }
    var badge = localStorage.getItem("mileDay") === today() ? '<span class="badge">' + fmt(+localStorage.getItem("mile")) + " ★</span>" : "";
    var items = [["subs", "Subscribers", yt.subs, delta(yt.subsToday) + badge], ["views", "Total views", yt.views, delta(yt.viewsToday)], ["videos", "Videos", yt.videos, ""]];
    var sig = yt.handle + "|" + spark.length + "|" + badge;
    if ($("info")._sig !== sig) {
      $("info")._sig = sig;
      $("info").innerHTML = '<div class="who">' + I.yt + "<span>" + esc(yt.handle) + "</span>" +
        (spark.length >= 2 ? '<span class="sp">' + spark.length + " days" + sparkSvg(spark) + "</span>" : "") + "</div>" +
        items.map(function (m, i) {
          return (i ? '<div class="vr"></div>' : "") + '<div class="mk"><span class="tiny">' + m[1] + '</span><b><span data-k="' + m[0] + '">' + fmt(m[2]) + "</span>" + m[3] + "</b></div>";
        }).join("");
      var sp = $("info").querySelector(".sp");
      if (sp) {
        var l = sp.querySelector("path.l"), len = l.getTotalLength();
        l.style.strokeDasharray = len; l.style.strokeDashoffset = len;
        setTimeout(function () { l.style.strokeDashoffset = 0; sp.classList.add("drawn"); }, 1100);
      }
    }
    items.forEach(function (m) {
      var el = $("info").querySelector('[data-k="' + m[0] + '"]'); if (!el || m[2] == null) return;
      var from = shown[m[0]] == null ? Math.round(m[2] * .9) : shown[m[0]], first = shown[m[0]] == null;
      shown[m[0]] = m[2];
      if (from === m[2] && !first) return;
      el.textContent = fmt(from);
      setTimeout(function () {
        countTo(el, from, m[2], first ? 1600 : 1200, function () {
          var em = el.parentNode.querySelector("em.pre"); if (em) em.classList.remove("pre");
        });
      }, first ? 1000 : 0);
    });
    milestone(yt.subs);
  }

  // rotate the idea cards slowly (not while reading one, or in ambient mode)
  setInterval(function () { if (open || amb) return; ideaIdx.myth++; ideaIdx.tech++; swapCard("myth", 0); swapCard("tech", 140); }, 40000);

  function load() {
    var x = new XMLHttpRequest();
    x.open("GET", (Q.data || CONFIG.dataUrl || BASE + "/data.json") + "?t=" + Date.now());
    x.timeout = 15000;
    x.onload = function () {
      try {
        if (x.responseText === localStorage.getItem("dash") && built) return;   // nothing new: no re-render
        data = JSON.parse(x.responseText); localStorage.setItem("dash", x.responseText); renderCards(); renderInfo();
      } catch (e) {}
    };
    x.send();
  }

  // ---- Ambient "Frame" mode: after 2 idle minutes (or Blue) only the clock + today's shloka stay ----
  var amb = false, idleT;
  function shlokaHtml() {
    var L = window.SHLOKAS || []; if (!L.length) return "";
    var d = new Date(), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), s = L[doy % L.length];
    return '<div class="sa a a3">' + s.sa.map(esc).join("<br>") + '</div><div class="m a a4">' + esc(s.m) + '</div><div class="r a a5">Bhagavad Gita ' + esc(s.ref) + "</div>";
  }
  function enterAmbient() {
    if (amb) return;
    if (open) closeDetail();
    $("shloka").innerHTML = shlokaHtml();
    $("aClock").className = "roll a a1"; $("aDate").className = "a a2";
    amb = true; stage.classList.add("amb");
    skyT("translate3d(0,0,0)");
  }
  // ---- Morning Brief: one calm screen on the first open of the day (and on key 9) ----
  var briefOn = false, briefT;
  function bestIdea() {
    var all = [];
    ["myth", "tech"].forEach(function (k) { ((data && data.ideas && data.ideas[k]) || []).forEach(function (n) { all.push({ k: k, n: n }); }); });
    all.sort(function (a, b) { return (+b.n.score || 0) - (+a.n.score || 0); });
    return all[0];
  }
  function briefHtml() {
    var d = new Date(), H = d.getHours(), g = H < 5 ? "Good night" : H < 12 ? "Good morning" : H < 17 ? "Good afternoon" : "Good evening";
    var cols = [], w = wxData;
    if (w) cols.push('<div class="col"><div class="ck2">Weather · ' + esc((CONFIG.city && CONFIG.city.name) || "") + '</div><div class="big2">' +
      Math.round(w.current.temperature_2m) + "°<small>" + Math.round(w.daily.temperature_2m_min[0]) + "° – " + Math.round(w.daily.temperature_2m_max[0]) + "°</small></div>" +
      '<div class="s2">' + esc((WTXT[w.current.weather_code] || "").replace(" right now", "")) +
      (w.daily.precipitation_probability_max ? " · rain chance " + w.daily.precipitation_probability_max[0] + "%" : "") + "</div></div>");
    if (LS) { var t = openOf("tasks"); cols.push('<div class="col"><div class="ck2">Today’s tasks · ' + t.length + "</div>" +
      (t.length ? "<ul>" + t.slice(0, 3).map(function (x) { return "<li><span>" + esc(x.t) + "</span></li>"; }).join("") + "</ul>" : '<div class="s2">Nothing pending. Say “Alexa, tell Opus to add a task”.</div>') + "</div>"); }
    var bi = bestIdea();
    if (bi) cols.push('<div class="col"><div class="ck2">Best idea · ' + (bi.k === "tech" ? "Tech" : "Mythology") + " · " + esc(bi.n.score) + '/10</div><div class="t2">' +
      esc(bi.n.title) + '</div><div class="s2">' + esc(bi.n.window) + "</div></div>");
    var ev = data && nextEvent();
    if (ev) cols.push('<div class="col"><div class="ck2">Next festival</div><div class="big2">' + (ev.days === 0 ? "Today" : ev.days === 1 ? "Kal" : ev.days + "<small>days</small>") +
      '</div><div class="s2">' + esc(ev.f.title) + "</div></div>");
    var SL = window.SHLOKAS || [], doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), s = SL.length ? SL[doy % SL.length] : null;
    return '<div class="bk b b1">Aaj ka brief · ' + esc(DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()]) + "</div>" +
      '<h1 class="b b2">' + g + ", <em>" + esc(CONFIG.name || "") + ".</em></h1>" +
      '<div class="cols">' + cols.map(function (c, i) { return c.replace('class="col"', 'class="col b b' + (3 + Math.min(i, 2)) + '"'); }).join("") + "</div>" +
      (s ? '<div class="gita b b6">“' + esc(s.m) + "”<i>Bhagavad Gita " + esc(s.ref) + "</i></div>" : "") +
      '<div class="bar"><i></i></div><div class="hint">Any key to continue · 9 opens this again</div>';
  }
  function showBrief() {
    if (open) closeDetail();
    var b = $("brief"); b.innerHTML = briefHtml(); b.className = "";
    void b.offsetWidth; b.className = "on"; briefOn = true; stage.classList.add("brf");
    setTimeout(function () { if (briefOn) b.classList.add("run"); }, 60);
    clearTimeout(briefT); briefT = setTimeout(hideBrief, 14500);
    try { localStorage.setItem("briefDay", today()); } catch (e) {}
  }
  function hideBrief() { if (!briefOn) return; briefOn = false; clearTimeout(briefT); $("brief").className = ""; stage.classList.remove("brf"); wake(); }
  function maybeBrief() {
    if (Q.keys || (!Q.brief && localStorage.getItem("briefDay") === today())) return;
    var tries = 0;
    (function wait() { if ((data && (!LS || L)) || ++tries > 12) showBrief(); else setTimeout(wait, 500); })();
  }
  function exitAmbient() { amb = false; stage.classList.remove("amb"); paintFocus(); }
  function wake() { clearTimeout(idleT); idleT = setTimeout(enterAmbient, (CONFIG.ambientAfter || 120) * 1000); }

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

  // ---- Remote focus: row 0 = nav, row 1 = cards ----
  var row = 0, col = 1;
  function paintFocus(quiet) {
    var nv = $("nav").children, cd = $("cards").children, k;
    for (k = 0; k < nv.length; k++) nv[k].classList.toggle("focus", row === 0 && k === col);
    for (k = 0; k < cd.length; k++) {
      var on = row === 1 && k === col;
      cd[k].classList.toggle("focus", on); cd[k].classList.toggle("dimmed", row === 1 && !on);
      paintCard(cd[k], on);
    }
    $("cards").style.transform = "translate3d(" + (row === 1 ? -col * 500 : 0) + "px,0,0)";
    // parallax: the wallpaper drifts a little against the cards
    if (!amb) skyT(row === 1 ? "translate3d(" + (-col * 10 - 6) + "px,-4px,0)" : "translate3d(" + ((col - 3) * -3) + "px,0,0)");
    if (!quiet) tickSound();
  }
  // the wallpaper and Krishna's cut-out (#front) always move together
  function skyT(t) { $("sky").style.transform = t; $("front").style.transform = t; }
  function launchApp(a) {
    if (!a || a.home) return;
    if (!a.appId) { toast(esc(a.name) + " isn't installed on the TV yet"); beacon("no appId for " + a.name); return; }
    leftAt = Date.now();
    try { tizen.application.launch(a.appId, null, function (e) { beacon("launch fail " + a.name + " " + e.message); }); }
    catch (e) { beacon("launch (not on TV) " + a.name); }
  }
  // OK on Latest upload plays that video, not just the YouTube home (idea: couch-tv's deep links).
  // 1) DIAL, the cast call phones use (the TV may refuse it from an app: it wants Origin youtube.com),
  // 2) Samsung's app control with a PAYLOAD, the way its Universal Guide opens a title, 3) plain launch.
  function playLatest() {
    var yt = apps.filter(function (a) { return a.name === "YouTube"; })[0], lt = yt0() && yt0().latest;
    if (!lt || !lt.id || !yt || !yt.appId) return launchApp(yt);
    leftAt = Date.now();
    var body = "v=" + lt.id;
    dialYT(body, function (ok, how) {
      beacon("latest dial " + how);
      if (ok) return;
      try {
        var data = [new tizen.ApplicationControlData("PAYLOAD", [JSON.stringify({ values: body })])];
        var ctl = new tizen.ApplicationControl("http://samsung.com/appcontrol/operation/eden_resume", null, null, null, data);
        tizen.application.launchAppControl(ctl, yt.appId,
          function () { beacon("latest appcontrol ok " + lt.id); },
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
  function cardKey(c) { return /idea/.test(c.className) ? (/tech/.test(c.className) ? "tech" : "myth") : null; }
  function shortOk() {
    if (open === "lists") return lsToggle();
    if (open) return closeDetail();
    if (row === 0) return launchApp(navItems[col]);
    var c = $("cards").children[col]; if (!c) return;
    if (/ ls/.test(c.className)) return showDetail("lists");
    if (cardKey(c)) showDetail(cardKey(c));
    else if (/ up/.test(c.className)) playLatest();
  }
  function longOk() {
    if (open === "lists") return lsClear();
    var key = open || (row === 1 && $("cards").children[col] && cardKey($("cards").children[col]));
    if (!key) return shortOk();
    var n = cur(key), i = isSaved(n);
    if (i >= 0) { saved.splice(i, 1); toast("Removed from saved"); }
    else {
      saved.unshift({ key: key, title: n.title, score: n.score }); saved = saved.slice(0, 12);
      if (LS && !LS.demo) {                                   // the idea also lands in Opus Tasks
        lsReq("POST", "/add", { list: "tasks", t: "Idea: " + n.title }, function (db) { lsRev = -1; gotLists(db, true); });
        toast("<b>★ Saved</b> · added to Opus Tasks", 3200);
      } else toast("<b>★ Saved</b> · " + esc(n.title));
    }
    localStorage.setItem("saved", JSON.stringify(saved));
    var c = document.querySelector(".card.idea." + key); if (c) paintCard(c, c.classList.contains("focus"));
    renderCards();
  }
  function jump(sel) {
    if (open) closeDetail();
    var cd = $("cards").children;
    for (var i = 0; i < cd.length; i++) if (cd[i].matches(sel)) { row = 1; col = i; paintFocus(); return; }
  }
  // OK: short press acts on release, a hold (key repeats) saves the idea.
  var okT = null, okRep = 0, okHeld = false, swallow = false;
  document.addEventListener("keydown", function (e) {
    var c = e.keyCode;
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
    if (c === 403) return jump(".idea.myth");                    // Red
    if (c === 404) return jump(".idea.tech");                    // Green
    if (c === 405) return jump(".cd, .plan");                    // Yellow
    if (c === 406) return enterAmbient();                        // Blue
    if (c >= 49 && c <= 56) return launchApp(apps[c - 49]);      // 1-5 → apps
    if (c === 48) return open === "lists" ? null : (jump(".ls"), showDetail("lists"));   // 0 → lists
    if (open === "lists") { if (c === 10009 || c === 27) closeDetail(); else lsKey(c); return; }
    if (open) {
      if (c === 10009 || c === 27) closeDetail();
      else if (c === 39 || c === 37) stepDetail(c === 39 ? 1 : -1);
      return;
    }
    var max = row === 0 ? navItems.length : $("cards").children.length;
    if (c === 37) col = Math.max(0, col - 1);
    else if (c === 39) col = Math.min(max - 1, col + 1);
    else if (c === 38) { row = 0; col = Math.min(col, navItems.length - 1); }
    else if (c === 40) { if (row === 0) col = 0; row = 1; }
    else if (c === 10009) { leftAt = Date.now() + 1e9; try { tizen.application.getCurrentApplication().exit(); } catch (x) {} return; }
    else return;
    paintFocus();
  });
  document.addEventListener("keyup", function (e) {
    if (e.keyCode !== 13) return;
    if (swallow) { swallow = false; okHeld = false; return; }
    if (!okHeld) return;
    okHeld = false;
    if (okT) { clearTimeout(okT); okT = null; shortOk(); }
  });
  document.addEventListener("click", function () { wake(); if (amb) exitAmbient(); if (briefOn) hideBrief(); }, true);
  $("cards").onclick = function (e) {
    var t = e.target.closest(".card"); if (!t) return;
    row = 1; col = [].indexOf.call($("cards").children, t); paintFocus(); shortOk();
  };
  $("detail").onclick = function () { if (open) closeDetail(); };
  $("nav").onclick = function (e) {
    var t = e.target.closest(".nv"); if (!t) return;
    row = 0; col = [].indexOf.call($("nav").children, t); paintFocus(); shortOk();
  };
  try {
    ["ColorF0Red", "ColorF1Green", "ColorF2Yellow", "ColorF3Blue", "0", "1", "2", "3", "4", "5", "9"].forEach(function (k) {
      try { tizen.tvinputdevice.registerKey(k); } catch (e) {}
    });
  } catch (e) {}

  // ---- Opening: sky fades up, the rule draws, then nav, greeting, weather, stats, cards ----
  enter([$("rule")], 250);
  enter($("nav").children, 380, 45);
  // the big clock lives in #clkLayer (behind Krishna's arm); #clkSpace keeps its room in #hello
  function placeClk() {
    $("clkSpace").style.height = $("clkLayer").offsetHeight + "px";
    $("clkLayer").style.top = ($("hello").offsetTop + $("clkSpace").offsetTop) + "px";
  }
  placeClk(); setTimeout(placeClk, 1500); setTimeout(placeClk, 6000);
  enter([$("hello")], 560); enter([$("clkLayer")], 560); enter([$("weather")], 720); enter([$("info")], 840);
  requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.remove("booting"); }); });
  try { var cached = localStorage.getItem("dash"); if (cached && !Q.data) { data = JSON.parse(cached); renderCards(); renderInfo(); } } catch (e) {}
  if (LS) { try { var lc = localStorage.getItem("lists"); if (lc && !LS.demo) gotLists(JSON.parse(lc), true); } catch (e) {}
    if (LS.demo) setTimeout(function () { gotLists(demoDb(), true); }, 400);
    else { pollLists(); setInterval(function () { if (!document.hidden) pollLists(); }, 15000); } }
  load(); setInterval(load, 10 * 60 * 1000);
  setTimeout(function () { location.reload(); }, 4 * 60 * 60 * 1000);
  paintFocus(true); wake();
  if (Q.amb) setTimeout(enterAmbient, 1500);
  if (Q.nofg) $("front").style.visibility = "hidden";   // preview: compare without the cut-out
  else setTimeout(maybeBrief, 1400);
  // preview helper: ?keys=40,39,13 presses remote keys after the entrance
  if (Q.keys) Q.keys.split(",").forEach(function (c, i) {
    setTimeout(function () {
      document.dispatchEvent(new KeyboardEvent("keydown", { keyCode: +c, bubbles: true }));
      document.dispatchEvent(new KeyboardEvent("keyup", { keyCode: +c, bubbles: true }));
    }, 2600 + i * 350);
  });

  // ---- Home button → back to this app (CONFIG.homeBounce). Samsung won't let an app replace its home
  // screen, so when we're hidden by the remote's Home key we bring ourselves back to the front.
  // Escape hatch: press Home again within 4 s of a bounce → Samsung's own home stays.
  var leftAt = 0, bouncedAt = 0, SELF = "TGTEdash01.TVDashboard";
  function bounce(tag) {
    try { tizen.application.launch(SELF, function () { beacon("bounce ok " + tag); }, function (e) { beacon("bounce fail " + tag + " " + e.message); }); }
    catch (e) { beacon("bounce err " + tag + " " + e.message); }
  }
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) { beacon("visible"); return; }
    // the bounce relaunches the app fresh, so the last bounce time lives in localStorage
    var now = Date.now(); bouncedAt = +(localStorage.getItem("bouncedAt") || 0);
    var why = now - leftAt < 6000 ? "our-launch" : now - bouncedAt < 5000 ? "escape" : "home";
    beacon("hidden: " + why);
    if (CONFIG.homeBounce === false || why !== "home") return;
    bouncedAt = now; try { localStorage.setItem("bouncedAt", String(now)); } catch (e) {}
    bounce("now"); setTimeout(function () { bounce("400ms"); }, 400);
  });
  try { webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF); } catch (e) {}
  setTimeout(function () { beacon({ ok: "rendered", v: 10, lists: !!LS, hidden: document.hidden, vis: document.visibilityState, w: window.innerWidth, h: window.innerHeight }); }, 3000);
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
