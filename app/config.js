// Edit these, then reload the dashboard.
var CONFIG = {
  // Where the TV reads its data (built on GitHub every 30 min). null = use the Mac server.
  dataUrl: "https://raw.githubusercontent.com/Ezzyro/tv-home/main/data/data.json",
  // Optional Mac server (local preview + error beacons) (used when the page is installed as a TV app).
  server: "http://192.168.1.22:8787",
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
  // Subscriber goal shown on the YouTube panel.
  subGoal: 1000,
  // Mac studio status line (render running or finished, disk almost full). null = off.
  studioUrl: "https://studio-status.tgte-home.workers.dev/studio",
  // Launcher dock, in order. appId = Samsung Tizen app id.
  // wide = the logo already spells the name, so it stands alone.
  // Order = number keys 1-5. JioHotstar is not on the TV; Apple TV has its place.
  apps: [
    { name: "Netflix",     logo: "netflix",    appId: "3201907018807", color: "#e50914" },
    { name: "Prime Video", logo: "primevideo", appId: "3201910019365", color: "#1a98ff", onLight: "#0a6fd0", wide: true },
    { name: "Apple TV",    logo: "appletv",    appId: "3201807016597", color: "#f2f0ee", onLight: "#15110d", wide: true },
    { name: "YouTube",     logo: "youtube",    appId: "111299001912",  color: "#ff0033" },
    { name: "Spotify",     logo: "spotify",    appId: "3201606009684", color: "#1ed760", onLight: "#12a144" }
  ]
};
