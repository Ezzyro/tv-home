// Edit these, then reload the dashboard.
var CONFIG = {
  // Where the TV reads its data (built on GitHub every 30 min). null = use the Mac server.
  dataUrl: "https://raw.githubusercontent.com/Ezzyro/tv-home/main/data/data.json",
  // Optional Mac server (local preview + error beacons) (used when the page is installed as a TV app).
  server: "http://192.168.1.16:8787",
  // Name in the greeting.
  name: "Rohit",
  // Weather city. Set lat/lon to show weather (null = hidden).
  city: { name: "Bengaluru", lat: 12.97, lon: 77.59 },
  // Wallpaper image inside the app folder. Missing file = calm dark gradient.
  wallpaper: "wallpaper.jpg",
  // Ambient "Frame" mode (big clock + today's Gita shloka) after this many idle seconds. Blue key = now.
  ambientAfter: 120,
  // Soft tick sound when focus moves.
  tickSound: false,
  // "auto" = full motion, drops to lite if the TV measures < 40 fps. "lite" or "full" to force.
  motion: "auto",
  // Remote Home key brings you back here (press Home twice quickly for Samsung's own home).
  homeBounce: false,
  // Launcher dock, in order. appId = Samsung Tizen app id.
  apps: [
    { name: "Netflix",     appId: "3201907018807", color: "#e50914" },
    { name: "Prime Video", appId: "3201910019365", color: "#1a98ff" },
    { name: "JioHotstar",  appId: null,            color: "#2f6bff" },
    { name: "YouTube",     appId: "111299001912",  color: "#ff3b30" },
    { name: "Spotify",     appId: "3201606009684", color: "#1ed760" }
  ]
};
