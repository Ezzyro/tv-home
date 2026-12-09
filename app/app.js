(function () {
  var BASE = /^https?:/.test(location.protocol) ? "" : CONFIG.server;
  function $(id) { return document.getElementById(id); }
  function esc(s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }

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
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    $("stage").style.transform = "scale(" + s + ")";
  }
  window.addEventListener("resize", fit); fit();

  var img = new Image();
  img.onload = function () { $("wall").style.backgroundImage = "url(" + CONFIG.wallpaper + ")"; };
  img.src = CONFIG.wallpaper;

  // ---- Icons (thin line, currentColor) ----
  var I = {
    home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 2.5 11h2.5v9h5.5v-6h3v6H19v-9h2.5z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z"/><path d="m9 18-1 3m5-3-1 3m5-3-1 3"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 9h16M3 13h18M5 17h14"/></svg>',
    storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 15h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z"/><path d="m12 15-2 4h4l-2 4"/></svg>'
  };
  function wIcon(code) {
    if (code === 0 || code === 1) return I.sun;
    if (code === 45 || code === 48) return I.fog;
    if (code >= 95) return I.storm;
    if (code >= 51) return I.rain;
    return I.cloud;
  }
  var WTXT = {0:"Clear skies right now",1:"Mostly clear right now",2:"Partly cloudy right now",3:"Cloudy right now",45:"Foggy right now",48:"Foggy right now",
    51:"Light drizzle right now",53:"Drizzle right now",55:"Drizzle right now",61:"Light rain right now",63:"It's raining right now",65:"Heavy rain right now",
    80:"Showers right now",81:"Showers right now",82:"Heavy showers right now",95:"Thunderstorm right now"};

  // ---- Clock + greeting ----
  var DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  var MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  function tick() {
    var d = new Date(), H = d.getHours(), h = H % 12 || 12;
    $("clock").textContent = h + ":" + pad(d.getMinutes()) + " " + (H < 12 ? "AM" : "PM");
    var g = H < 5 ? "Good night" : H < 12 ? "Good morning" : H < 17 ? "Good afternoon" : "Good evening";
    $("greet").innerHTML = g + ",<br>" + esc(CONFIG.name || "");
    $("date").textContent = DAYS[d.getDay()] + ", " + d.getDate() + " " + MONTHS[d.getMonth()];
  }
  tick(); setInterval(tick, 5000);

  // ---- Weather (direct from open-meteo) ----
  function weather() {
    var c = CONFIG.city;
    if (!c || c.lat == null) { $("weather").innerHTML = '<div class="wset">Weather: set your city in config.js</div>'; return; }
    var x = new XMLHttpRequest();
    x.open("GET", "https://api.open-meteo.com/v1/forecast?latitude=" + c.lat + "&longitude=" + c.lon +
      "&current=temperature_2m,weather_code&hourly=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=2");
    x.onload = function () {
      try {
        var w = JSON.parse(x.responseText), now = new Date(), h = '<div class="wnow"><div class="tiny">' +
          (c.name ? c.name + "  ·  " : "") + (WTXT[w.current.weather_code] || "Right now") + '</div><div class="temps">' + Math.round(w.current.temperature_2m) +
          '<sup>°</sup><span>' + Math.round(w.daily.temperature_2m_min[0]) + "<sup>°</sup></span></div></div>";
        // next three slots, 2 hours apart
        var start = 0;
        for (var i = 0; i < w.hourly.time.length; i++) { if (new Date(w.hourly.time[i]) > now) { start = i + 1; break; } }
        for (var k = 0; k < 3; k++) {
          var j = start + k * 2, t = new Date(w.hourly.time[j]), hh = t.getHours();
          h += '<div class="hr">' + pad(hh % 12 || 12) + ":00 " + (hh < 12 ? "AM" : "PM") + wIcon(w.hourly.weather_code[j]) +
            "<b>" + Math.round(w.hourly.temperature_2m[j]) + "°</b></div>";
        }
        $("weather").innerHTML = h;
      } catch (e) { beacon("weather " + e.message); }
    };
    x.send();
  }
  weather(); setInterval(weather, 30 * 60 * 1000);

  function fmt(n) {
    if (n == null) return "–";
    if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + "K";
    return "" + n;
  }

  // ---- Navigation (apps) ----
  var apps = CONFIG.apps || [];
  var navItems = [{ name: "Home", icon: I.home, home: true }].concat(apps);
  $("nav").innerHTML = navItems.map(function (a, i) {
    return '<div class="nv' + (i === 0 ? " on" : "") + '">' + (a.icon || (a.name === "Spotify" ? I.music : I.play)) + "<span>" + esc(a.name) + "</span></div>";
  }).join("");

  // ---- Cards ----
  // Motion rules (animation-principles, premium-minimal limits): only transform + opacity
  // animate (GPU, no repaints), slow-out easing, no bounce or overshoot, content swaps
  // crossfade with a small rise, and the second card follows 140 ms behind the first.
  var data = null, ideaIdx = { myth: 0, tech: 0 }, LABEL = { myth: "Trending · Mythology", tech: "Trending · Tech" };
  function ideaBody(key) {
    var list = (data.ideas && data.ideas[key]) || [], n = list[ideaIdx[key] % list.length];
    return '<div class="in"><div class="k">' + esc(LABEL[key]) + " · " + (ideaIdx[key] % list.length + 1) + "/" + list.length + "</div>" +
      "<h2>" + esc(n.title) + "</h2><p>" + esc(n.hook) + "</p></div>" +
      '<div class="why"><span class="score">' + esc(n.score) + "</span><span>" + esc(n.why) + "</span></div>" +
      '<div class="win">' + esc(n.window) + "</div>";
  }
  function has(key) { return data && data.ideas && (data.ideas[key] || []).length; }
  var built = "";
  function renderCards() {
    if (!data) return;
    var fut = (data.ideas && data.ideas.future) || [];
    var h = ["myth", "tech"].filter(has).map(function (k) {
      return '<div class="card idea ' + k + '"><div class="body">' + ideaBody(k) + "</div></div>";
    }).join("");
    h += '<div class="card plan"><div class="body"><div class="in"><div class="k">Coming up</div><ul class="fut">' + fut.map(function (f) {
      return "<li><b>" + esc(f.date) + "</b><span>" + esc(f.title) + "<i>" + esc(f.note) + "</i></span></li>";
    }).join("") + "</ul></div></div></div>";
    var sig = JSON.stringify(data.ideas || null);
    if (sig === built) return;                     // same ideas: leave the DOM (and any motion) alone
    var first = !built; built = sig;
    $("cards").innerHTML = h;
    if (first) enter($("cards").children, 260);
    paintFocus();
  }
  // Staged entrance: each element rises 14px and fades in, one after another.
  function enter(els, start) {
    for (var i = 0; i < els.length; i++) (function (el, d) {
      el.classList.add("pre");
      void el.offsetWidth;
      setTimeout(function () { el.classList.remove("pre"); }, d);
    })(els[i], start + i * 120);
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
      }, 230);
    }, delay || 0);
  }
  // Full research for one idea
  var open = null;
  function detailHtml(key) {
    var n = data.ideas[key][ideaIdx[key] % data.ideas[key].length];
    return '<div class="dc"><div class="dk">' + (key === "myth" ? "Mythology channel" : "Tech channel") + " · score " + esc(n.score) + "/10 · " + esc(n.window) + "</div>" +
      "<h2>" + esc(n.title) + '</h2><div class="dh">“' + esc(n.hook) + '”</div><div class="dw">Why now: ' + esc(n.why) + "</div><ul>" +
      (n.facts || []).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul><div class="ds">Sources: ' + esc((n.sources || []).join(" · ")) +
      '</div></div><div class="dx">OK or Back to close  ·  ← → next idea</div>';
  }
  function showDetail(key) {
    if (!has(key)) return;
    var d = $("detail");
    d.innerHTML = detailHtml(key);
    open = key; d.classList.remove("on"); void d.offsetWidth; d.classList.add("on");
  }
  function stepDetail(dir) {
    var list = data.ideas[open], d = $("detail"), dc = d.querySelector(".dc");
    ideaIdx[open] = (ideaIdx[open] + dir + list.length) % list.length;
    swapCard(open);
    dc.classList.add("out");
    setTimeout(function () {
      var x = document.createElement("div"); x.innerHTML = detailHtml(open);
      var nd = x.firstChild; nd.classList.add("pre");
      d.replaceChild(nd, dc); void nd.offsetWidth; nd.classList.remove("pre");
    }, 200);
  }
  function closeDetail() { $("detail").classList.remove("on"); open = null; }
  function renderInfo() {
    if (!data) return;
    var yt = (data.youtube || [])[0]; if (!yt) return;
    function delta(n) { return n == null ? "" : '<em class="' + (n > 0 ? "up" : n < 0 ? "down" : "flat") + '">' + (n > 0 ? "+" : "") + fmt(n) + " today</em>"; }
    var items = [
      ["Subscribers", yt.subs, delta(yt.subsToday)],
      ["Total views", yt.views, delta(yt.viewsToday)],
      ["Videos", yt.videos, ""]
    ];
    $("info").innerHTML = '<div class="who"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg><span>' +
      esc(yt.handle) + "</span></div>" + items.map(function (m) {
        return (m[0] === "Subscribers" ? "" : '<div class="vr"></div>') + '<div class="mk"><span class="tiny">' + m[0] + "</span><b>" + fmt(m[1]) + m[2] + "</b></div>";
      }).join("");
  }
  function ago(iso) {
    if (!iso) return "";
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + " min ago";
    if (s < 86400) return Math.round(s / 3600) + " h ago";
    var d = Math.round(s / 86400); return d === 1 ? "yesterday" : d + " days ago";
  }
  // rotate the idea cards slowly
  setInterval(function () { if (open) return; ideaIdx.myth++; ideaIdx.tech++; swapCard("myth", 0); swapCard("tech", 140); }, 40000);

  function load() {
    var x = new XMLHttpRequest();
    x.open("GET", (CONFIG.dataUrl || BASE + "/data.json") + "?t=" + Date.now());
    x.timeout = 15000;
    x.onload = function () {
      try {
        if (x.responseText === localStorage.getItem("dash") && built) return;   // nothing new: no re-render
        data = JSON.parse(x.responseText); localStorage.setItem("dash", x.responseText); renderCards(); renderInfo();
      } catch (e) {}
    };
    x.send();
  }
  try { var c = localStorage.getItem("dash"); if (c) { data = JSON.parse(c); renderCards(); renderInfo(); } } catch (e) {}
  load(); setInterval(load, 10 * 60 * 1000);
  setTimeout(function () { location.reload(); }, 4 * 60 * 60 * 1000);

  // ---- Remote focus: row 0 = nav, row 1 = cards ----
  var row = 0, col = 1;
  function paintFocus() {
    var nv = $("nav").children, cd = $("cards").children, k;
    for (k = 0; k < nv.length; k++) nv[k].className = "nv" + (k === 0 ? " on" : "") + (row === 0 && k === col ? " focus" : "");
    for (k = 0; k < cd.length; k++) cd[k].className = cd[k].className.replace(/ focus/g, "") + (row === 1 && k === col ? " focus" : "");
    $("cards").style.transform = "translate3d(" + (row === 1 ? -col * 500 : 0) + "px,0,0)";
  }
  function launchApp(a) {
    if (!a || a.home) return;
    if (!a.appId) { beacon("no appId for " + a.name); return; }
    try { tizen.application.launch(a.appId, null, function (e) { beacon("launch fail " + a.name + " " + e.message); }); }
    catch (e) { beacon("launch (not on TV) " + a.name); }
  }
  function activate() {
    if (row === 0) return launchApp(navItems[col]);
    var c = $("cards").children[col]; if (!c) return;
    if (/idea/.test(c.className)) showDetail(/tech/.test(c.className) ? "tech" : "myth");
  }
  document.addEventListener("keydown", function (e) {
    if (open) {
      if (e.keyCode === 13 || e.keyCode === 10009 || e.keyCode === 27) closeDetail();
      else if (e.keyCode === 39 || e.keyCode === 37) stepDetail(e.keyCode === 39 ? 1 : -1);
      return;
    }
    var max = row === 0 ? navItems.length : $("cards").children.length;
    if (e.keyCode === 37) col = Math.max(0, col - 1);
    else if (e.keyCode === 39) col = Math.min(max - 1, col + 1);
    else if (e.keyCode === 38) { row = 0; col = Math.min(col, navItems.length - 1); }
    else if (e.keyCode === 40) { if (row === 0) col = 0; row = 1; }
    else if (e.keyCode === 13) activate();
    else if (e.keyCode === 10009) { try { tizen.application.getCurrentApplication().exit(); } catch (x) {} return; }
    paintFocus();
  });
  $("cards").onclick = function (e) {
    var t = e.target.closest(".card"); if (!t) return;
    row = 1; col = [].indexOf.call($("cards").children, t); paintFocus(); activate();
  };
  $("detail").onclick = closeDetail;
  $("nav").onclick = function (e) {
    var t = e.target.closest(".nv"); if (!t) return;
    row = 0; col = [].indexOf.call($("nav").children, t); paintFocus(); activate();
  };
  // Page entrance: greeting, then weather + stats (cards stage themselves when data arrives)
  enter([$("hello"), $("weather"), $("info")], 60);
  paintFocus();

  try { webapis.appcommon.setScreenSaver(webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF); } catch (e) {}
  setTimeout(function () { beacon({ ok: "rendered", v: 2, w: window.innerWidth, h: window.innerHeight }); }, 3000);
})();
