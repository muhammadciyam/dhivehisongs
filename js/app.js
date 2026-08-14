import { supabase, supabaseUrl, supabaseKey } from "./supabaseClient.js";

/* =========================================================
   Audiophile — data
   ========================================================= */
// All songs are loaded live from Supabase (loadSongsFromDB); there is
// no hardcoded demo catalog. Home-page ordering (new songs, new
// albums, most played) is computed from real fields on these rows —
// see newReleaseIds(), newAlbumItems(), mostPlayedIds() below.
const SONGS = [];

const GENRES = [
  { name:"Rock",       icon:"guitar",     c1:"#a855f7", c2:"#ec4899" },
  { name:"Electronic", icon:"headphones", c1:"#22d3ee", c2:"#3b82f6" },
  { name:"Hip Hop",    icon:"mic",        c1:"#f472b6", c2:"#a855f7" },
  { name:"Chill",      icon:"wave",       c1:"#38bdf8", c2:"#818cf8" },
  { name:"Podcasts",   icon:"podcast",    c1:"#a78bfa", c2:"#f472b6" },
  { name:"Pop",        icon:"star",       c1:"#fb923c", c2:"#f43f5e" },
  { name:"Jazz",       icon:"note",       c1:"#facc15", c2:"#fb7185" },
  { name:"R&B",        icon:"heart",      c1:"#34d399", c2:"#60a5fa" },
];

const SCALES = { major:[0,2,4,7,9,12,16], minor:[0,3,5,7,10,12,15], pent:[0,3,5,7,10,12] };

const ICON = {
  heart:      '<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.35-9.5-8.8C.7 8.7 2.3 5 6 5c2 0 3.3 1 4 2.2C10.7 6 12 5 14 5c3.7 0 5.3 3.7 3.5 7.2C19 16.65 12 21 12 21Z"/></svg>',
  guitar:     '<svg viewBox="0 0 24 24"><circle cx="9" cy="15" r="6"/><path d="M13 11 20 4M17 3l2 2M15 5l2 2"/></svg>',
  headphones: '<svg viewBox="0 0 24 24"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="1.5"/><rect x="17" y="14" width="4" height="7" rx="1.5"/></svg>',
  mic:        '<svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/></svg>',
  wave:       '<svg viewBox="0 0 24 24"><path d="M2 12h2l2-7 3 14 3-11 3 8 2-4h4"/></svg>',
  podcast:    '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M8 12a4 4 0 0 1 8 0M5 12a7 7 0 0 1 14 0M12 16v5"/></svg>',
  star:       '<svg viewBox="0 0 24 24"><path d="m12 3 2.6 5.9 6.4.6-4.8 4.3 1.4 6.2L12 16.9 6.4 20l1.4-6.2L3 9.5l6.4-.6z"/></svg>',
  note:       '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
  play:       '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  eye:        '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>',
  playlistAdd: '<svg viewBox="0 0 24 24"><path d="M4 6h9M4 12h9M4 18h6"/><path d="M17 14v6M14 17h6"/></svg>',
  checkmark:  '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>',
  share:      '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.3"/><circle cx="18" cy="6.5" r="2.3"/><circle cx="18" cy="17.5" r="2.3"/><path d="m8 10.8 7.7-3.5M8 13.2l7.7 3.5"/></svg>',
  edit:       '<svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  trash:      '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
};

/* =========================================================
   Share
   ========================================================= */
// Brand-recognizable glyphs, drawn to match this app's own minimal
// line-icon style rather than pasted-in official logo art.
const SHARE_ICON = {
  facebook:  '<path d="M22 12a10 10 0 1 0-11.5 9.9v-7H7.9V12h2.6V9.8c0-2.6 1.5-4 3.9-4 1.1 0 2.3.2 2.3.2v2.5h-1.3c-1.3 0-1.7.8-1.7 1.6V12h2.9l-.5 2.9h-2.4v7A10 10 0 0 0 22 12Z" fill="currentColor" stroke="none"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none"/>',
  whatsapp:  '<path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Z"/><path d="M8.4 8.2c.2-.4.4-.5.6-.5h.5c.2 0 .4 0 .5.4.2.5.6 1.6.6 1.7.1.1.1.3 0 .4-.1.2-.2.3-.3.4-.1.1-.3.3-.4.4-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.5 1.5.3.1.5.1.6-.1.2-.2.7-.8.9-1.1.2-.2.4-.2.6-.1l1.5.7c.2.1.4.2.4.3.1.2.1.9-.2 1.6-.3.8-1.6 1.4-2.2 1.5-.6.1-1.3.2-4.2-1-3.5-1.4-5.6-4.9-5.8-5.1-.2-.2-1.3-1.7-1.3-3.3 0-1.6.8-2.3 1.1-2.7Z" fill="currentColor" stroke="none"/>',
  telegram:  '<path d="m21.5 2.5-19 8 6.5 2.8 2.8 6.5Z"/><path d="M21.5 2.5 10.8 13.2"/>',
  viber:     '<path d="M12 2a10 10 0 0 0-8 16l-1 4 4.2-1.1A10 10 0 1 0 12 2Z"/><path d="M9 9.3c0-.6.5-1.1 1-1.1h1c.3 0 .5.2.6.5l.5 1.3c.1.3 0 .6-.2.8l-.6.6c.4.9 1.3 1.8 2.2 2.2l.6-.6c.2-.2.5-.3.8-.2l1.3.5c.3.1.5.3.5.6v1c0 .6-.5 1.1-1 1.1-3.3 0-6-2.9-6-6.6Z" fill="currentColor" stroke="none"/>',
  snapchat:  '<path d="M12 3.2c-2.9 0-4.3 2.2-4.3 4.8 0 .9.1 1.7.2 2.3-.6.4-1.3.6-1.8.6-.4 0-.6.4-.4.7.4.8 1.2 1.2 1.9 1.5-.1.5-.5 1-1.2 1.4-.3.1-.4.5-.1.7.8.7 2.1 1 3.1 1 .2.5.8 1.2 2.6 1.2s2.4-.7 2.6-1.2c1-.1 2.2-.3 3.1-1 .3-.2.2-.6-.1-.7-.7-.4-1.1-.9-1.2-1.4.7-.3 1.5-.7 1.9-1.5.2-.4 0-.7-.4-.7-.5 0-1.2-.2-1.8-.6.1-.6.2-1.4.2-2.3 0-2.6-1.4-4.8-4.3-4.8Z" fill="currentColor" stroke="none"/>',
  messenger: '<path d="M12 3a9 8 0 0 0-9 8c0 2.5 1.2 4.7 3.2 6.2V21l3-1.6c.9.3 1.8.4 2.8.4a9 8 0 0 0 9-8 9 8 0 0 0-9-8Z"/><path d="m7.8 13.4 3-3.4L14 12.4l3-3.4"/>',
  x:         '<path d="M4 4l16 16M20 4 4 20"/>',
  email:     '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
};

const SHARE_NETWORKS = [
  { id: "facebook",  label: "Facebook",  bg: "#1877F2" },
  { id: "instagram", label: "Instagram", bg: "linear-gradient(135deg,#f9ce34,#ee2a7b,#6228d7)" },
  { id: "whatsapp",  label: "WhatsApp",  bg: "#25D366" },
  { id: "telegram",  label: "Telegram",  bg: "#229ED9" },
  { id: "viber",     label: "Viber",     bg: "#7360F2" },
  { id: "snapchat",  label: "Snapchat",  bg: "#FFFC00", dark: true },
  { id: "messenger", label: "Messenger", bg: "linear-gradient(135deg,#00B2FF,#006AFF)" },
  { id: "x",         label: "X",         bg: "#0a0a0a" },
  { id: "email",     label: "Email",     bg: "var(--bg-elevated-2)", neutral: true },
];

function shareUrlFor(song) {
  return `${location.origin}${location.pathname}?song=${song.id}`;
}
function shareTextFor(song) {
  return `${song.title} — ${song.artist} on Audiophile`;
}
function shareIntentFor(networkId, song) {
  const url = shareUrlFor(song), text = shareTextFor(song);
  switch (networkId) {
    case "facebook":  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    case "x":         return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    case "whatsapp":  return `https://wa.me/?text=${encodeURIComponent(text + " " + url)}`;
    case "telegram":  return `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    // Viber/Messenger have no generic web-share endpoint — these are app
    // URI schemes, so they only do anything on a device with the app installed.
    case "viber":     return `viber://forward?text=${encodeURIComponent(text + " " + url)}`;
    case "messenger": return `fb-messenger://share/?link=${encodeURIComponent(url)}`;
    case "snapchat":  return `https://www.snapchat.com/scan?attachmentUrl=${encodeURIComponent(url)}`;
    case "email":     return `mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(text + "\n" + url)}`;
    default:          return url;
  }
}

function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopyToClipboard(text));
  } else {
    fallbackCopyToClipboard(text);
  }
}
function fallbackCopyToClipboard(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch { /* clipboard unavailable */ }
  ta.remove();
}

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById("toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

let sharePopover = null;
let shareSong = null;

function renderShareGrid(song) {
  const wrap = document.getElementById("shareGrid");
  const tiles = SHARE_NETWORKS.map(n => `
    <button type="button" class="share-option" data-network="${n.id}" style="--share-bg:${n.bg}">
      <span class="share-option-icon${n.dark ? " dark" : ""}${n.neutral ? " neutral" : ""}"><svg viewBox="0 0 24 24">${SHARE_ICON[n.id]}</svg></span>
      <span>${n.label}</span>
    </button>`).join("");
  const nativeTile = navigator.share ? `
    <button type="button" class="share-option" data-network="more" style="--share-bg:var(--grad-brand)">
      <span class="share-option-icon">${ICON.share}</span>
      <span>More</span>
    </button>` : "";
  wrap.innerHTML = tiles + nativeTile;
  wrap.querySelectorAll(".share-option").forEach(btn => {
    btn.addEventListener("click", () => handleShareClick(btn.dataset.network, song));
  });
}

function handleShareClick(networkId, song) {
  if (networkId === "instagram") {
    // Instagram has no web endpoint that accepts an arbitrary link —
    // sharing there only happens inside their app, so the honest move
    // is to hand the user a link to paste themselves.
    copyToClipboard(shareUrlFor(song));
    showToast("Link copied — paste it into your Instagram story or DM.");
    closeSharePopover();
    return;
  }
  if (networkId === "more" && navigator.share) {
    navigator.share({ title: song.title, text: shareTextFor(song), url: shareUrlFor(song) }).catch(() => {});
    closeSharePopover();
    return;
  }
  window.open(shareIntentFor(networkId, song), "_blank", "noopener,noreferrer,width=600,height=650");
  closeSharePopover();
}

function toggleSharePopover(anchor, song) {
  if (sharePopover.classList.contains("open") && state.sharePopoverAnchor === anchor) closeSharePopover();
  else openSharePopover(anchor, song);
}
function openSharePopover(anchor, song) {
  shareSong = song;
  document.getElementById("sharePopoverTitle").textContent = `Share "${song.title}"`;
  renderShareGrid(song);
  sharePopover.classList.add("open");
  state.sharePopoverAnchor = anchor;
  positionSharePopover(anchor);
}
function closeSharePopover() {
  sharePopover.classList.remove("open");
  state.sharePopoverAnchor = null;
}
function positionSharePopover(anchor) {
  const inner = sharePopover.querySelector(".share-popover-inner");
  const rect = anchor.getBoundingClientRect();
  const popW = inner.offsetWidth || 290;
  const popH = inner.offsetHeight || 230;
  let left = rect.right - popW;
  left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));
  let top = rect.bottom + 10;
  if (top + popH > window.innerHeight - 12) top = Math.max(12, rect.top - popH - 10);
  sharePopover.style.left = left + "px";
  sharePopover.style.top = top + "px";
}

function bindShare() {
  sharePopover = document.getElementById("sharePopover");
  document.getElementById("shareCopyLinkBtn").addEventListener("click", () => {
    if (!shareSong) return;
    copyToClipboard(shareUrlFor(shareSong));
    showToast("Link copied to clipboard.");
    closeSharePopover();
  });
  document.addEventListener("click", (e) => {
    if (!sharePopover.classList.contains("open")) return;
    if (sharePopover.contains(e.target)) return;
    if (state.sharePopoverAnchor && state.sharePopoverAnchor.contains(e.target)) return;
    closeSharePopover();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSharePopover(); });
  window.addEventListener("resize", () => { if (state.sharePopoverAnchor) positionSharePopover(state.sharePopoverAnchor); });
}

function handleSharedSongLink() {
  const id = Number(new URLSearchParams(location.search).get("song"));
  if (!id) return;
  history.replaceState(null, "", location.pathname);
  const song = songById(id);
  if (!song) return;
  playQueue([id], 0);
  showToast(`Playing "${song.title}" from a shared link.`);
}
const PLAY_PATH  = '<path d="M8 5v14l11-7z"/>';
const PAUSE_PATH = '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>';

/* Each theme is a (kind, cfg) pair. The kind picks which generic renderer
   draws it; cfg tweaks that renderer's shape/density/glow/envelope so themes
   sharing a kind still look distinct. Colors always come from the playing
   song's own gradient (c1/c2), not a fixed palette, to stay on-brand. */
const VIS_THEMES = [
  "Bars", "Wave", "Mirror", "Radial", "Glow", "Particles",
  "Scope Scribble", "Glow Pillars", "Spectrum Spikes", "Ribbon Twist",
  "Amber Equalizer", "Mesh Wave", "Emerald Bars", "Pastel Mesh",
  "Heartbeat", "Pulse Line", "Rainbow Peaks", "Aurora Blend",
  "Cyan Glow Bars", "Sunset Envelope", "Crimson Jagged", "LED Meter",
  "Blue Hill", "Ocean Bars", "Bowtie Violet", "Teal Waves",
];

const VIS_THEME_KIND = {
  "Bars": "bars", "Wave": "line", "Mirror": "bars", "Radial": "radial", "Glow": "pulse", "Particles": "particles",
  "Scope Scribble": "scribble", "Glow Pillars": "bars", "Spectrum Spikes": "bars", "Ribbon Twist": "mesh",
  "Amber Equalizer": "bars", "Mesh Wave": "mesh", "Emerald Bars": "bars", "Pastel Mesh": "mesh",
  "Heartbeat": "line", "Pulse Line": "line", "Rainbow Peaks": "peaks", "Aurora Blend": "peaks",
  "Cyan Glow Bars": "bars", "Sunset Envelope": "bars", "Crimson Jagged": "line", "LED Meter": "bars",
  "Blue Hill": "hill", "Ocean Bars": "bars", "Bowtie Violet": "bars", "Teal Waves": "peaks",
};

const VIS_THEME_CFG = {
  "Bars":             { mirrored: false, density: 8, gapRatio: 0.25 },
  "Mirror":           { mirrored: true, density: 7, gapRatio: 0.5 },
  "Glow Pillars":      { mirrored: false, density: 10, gapRatio: 0.7, pill: true, glow: true },
  "Spectrum Spikes":   { mirrored: true, density: 5.5, gapRatio: 0.3 },
  "Amber Equalizer":   { mirrored: true, density: 7, gapRatio: 0.55 },
  "Emerald Bars":      { mirrored: true, density: 5, gapRatio: 0.25 },
  "Cyan Glow Bars":    { mirrored: true, density: 9, gapRatio: 0.65, pill: true, glow: true },
  "Sunset Envelope":   { mirrored: true, density: 8, gapRatio: 0.5, envelope: "sine" },
  "LED Meter":         { mirrored: false, density: 5, gapRatio: 0.4 },
  "Ocean Bars":        { mirrored: true, density: 9, gapRatio: 0.15 },
  "Bowtie Violet":     { mirrored: true, density: 8, gapRatio: 0.5, envelope: "bowtie" },

  "Wave":              { jagged: false },
  "Heartbeat":         { jagged: true, chaotic: false, glow: true },
  "Pulse Line":        { jagged: false, thin: true },
  "Crimson Jagged":    { jagged: true, chaotic: true, glow: true },

  "Ribbon Twist":      { strands: 3 },
  "Mesh Wave":         { strands: 4 },
  "Pastel Mesh":       { strands: 5 },

  "Scope Scribble":    { lines: 3 },

  "Blue Hill":         {},

  "Rainbow Peaks":     { layers: 3 },
  "Aurora Blend":      { layers: 4 },
  "Teal Waves":        { layers: 3 },
};

const VIS_KIND_ICON = {
  bars:      '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="14" width="3" height="7" rx="1"/><rect x="8" y="8" width="3" height="13" rx="1"/><rect x="13" y="11" width="3" height="10" rx="1"/><rect x="18" y="5" width="3" height="16" rx="1"/></svg>',
  line:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h4l2-7 3 14 2-9 2 5h7"/></svg>',
  radial:    '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="4" r="1.4"/><circle cx="19.5" cy="8" r="1.4"/><circle cx="19.5" cy="16" r="1.4"/><circle cx="12" cy="20" r="1.4"/><circle cx="4.5" cy="16" r="1.4"/><circle cx="4.5" cy="8" r="1.4"/></svg>',
  pulse:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9" opacity="0.35"/><circle cx="12" cy="12" r="5.5" opacity="0.7"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/></svg>',
  particles: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="6" r="1.4"/><circle cx="12" cy="4" r="1.6"/><circle cx="18" cy="7" r="1.3"/><circle cx="7" cy="13" r="1.5"/><circle cx="15" cy="13" r="1.7"/><circle cx="20" cy="16" r="1.3"/><circle cx="10" cy="19" r="1.4"/></svg>',
  scribble:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 9c1.5-3 2.5 3 4 0s2.5-3 4 0 2.5 3 4 0 2.5-3 4 0 2.5 3 3.5 0"/><path d="M2 15c1.5-3 2.5 3 4 0s2.5-3 4 0 2.5 3 4 0 2.5-3 4 0 2.5 3 3.5 0" opacity="0.5"/></svg>',
  mesh:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 9c3-4 5-4 8 0s5 4 8 0"/><path d="M2 15c3-4 5-4 8 0s5 4 8 0" opacity="0.5"/></svg>',
  hill:      '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 19c3-8 5-12 7-12s3 6 5 6 2-9 4-9 3 9 4 9H2z"/></svg>',
  peaks:     '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 19 7 9l4 6 3-4 3 5 3-3 2 4z" opacity="0.85"/></svg>',
};

/* =========================================================
   State
   ========================================================= */
const state = {
  view: "home",
  queue: [],
  currentIndex: 0,
  isPlaying: false,
  elapsed: 0,
  duration: 0,
  shuffle: false,
  repeat: false,
  seeking: false,
  liked: new Set(JSON.parse(localStorage.getItem("audiophile_liked") || "[]")),
  ctx: null,
  analyser: null,
  analyserData: null,
  analyserTimeData: null,
  synthTimer: null,
  synthMaster: null,
  synthNodes: [],
  tickTimer: null,
  detailSongIds: [],
  visTheme: Number(localStorage.getItem("audiophile_vis_theme")) || 0,
  volume: localStorage.getItem("audiophile_volume") != null ? Number(localStorage.getItem("audiophile_volume")) : 1,
  eqBass: JSON.parse(localStorage.getItem("audiophile_eq") || "null")?.bass ?? 0,
  eqMid: JSON.parse(localStorage.getItem("audiophile_eq") || "null")?.mid ?? 0,
  eqTreble: JSON.parse(localStorage.getItem("audiophile_eq") || "null")?.treble ?? 0,
  eqBassNode: null,
  eqMidNode: null,
  eqTrebleNode: null,
  realAudioSource: null,
  volumePopoverAnchor: null,
  isAdmin: false,
  userId: null,
  userPlaylists: [],
  artistBios: new Map(),
  artistPhotos: new Map(),
  artistNames: [],
  dbAlbums: [],
  pendingAddSongId: null,
};

/* =========================================================
   Helpers
   ========================================================= */
function songById(id) { return SONGS.find(s => s.id === id); }
function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
// Abbreviates large stat counts for display, e.g. 1234 -> "1.2K", 1234567 -> "1.2M".
function fmtCount(n) {
  n = Math.max(0, Number(n) || 0);
  if (n < 1000) return String(n);
  if (n < 1_000_000) return (n / 1000).toFixed(n < 10_000 ? 1 : 0) + "K";
  return (n / 1_000_000).toFixed(n < 10_000_000 ? 1 : 0) + "M";
}
function hexToRgba(hex, a) {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0,2),16), g = parseInt(h.substring(2,4),16), b = parseInt(h.substring(4,6),16);
  return `rgba(${r},${g},${b},${a})`;
}
function mixHex(hexA, hexB, t) {
  const a = hexA.replace("#", ""), b = hexB.replace("#", "");
  const ar = parseInt(a.substring(0,2),16), ag = parseInt(a.substring(2,4),16), ab = parseInt(a.substring(4,6),16);
  const br = parseInt(b.substring(0,2),16), bg = parseInt(b.substring(2,4),16), bb = parseInt(b.substring(4,6),16);
  const r = Math.round(ar + (br - ar) * t), g = Math.round(ag + (bg - ag) * t), bl = Math.round(ab + (bb - ab) * t);
  return `#${r.toString(16).padStart(2,"0")}${g.toString(16).padStart(2,"0")}${bl.toString(16).padStart(2,"0")}`;
}
function gradientCSS(c1, c2) {
  return `radial-gradient(circle at 25% 20%, rgba(255,255,255,0.35), transparent 45%), linear-gradient(135deg, ${c1}, ${c2})`;
}
// Real uploaded photo when one exists, falling back to the generated
// gradient otherwise — used for every album/artist art tile.
function artCSS(url, c1, c2) {
  return url
    ? `background-image:url('${url.replace(/'/g, "%27")}');background-size:cover;background-position:center;background-color:${c1}`
    : `background:${gradientCSS(c1, c2)}`;
}
function eqHTML() { return '<div class="eq"><span></span><span></span><span></span></div>'; }
function saveLiked() { localStorage.setItem("audiophile_liked", JSON.stringify([...state.liked])); }

/* =========================================================
   Track list rendering
   ========================================================= */
function trackStatsInnerHTML(song) {
  return `<span class="stat stat-plays" title="Plays">${ICON.play}${fmtCount(song.playCount)}</span>
    <span class="stat stat-likes" title="Likes">${ICON.heart}${fmtCount(song.likeCount)}</span>
    <span class="stat stat-views" title="Views">${ICON.eye}${fmtCount(song.viewCount)}</span>`;
}
function trackStatsHTML(song) {
  return `<span class="track-stats" data-stats="${song.id}">${trackStatsInnerHTML(song)}</span>`;
}
// Live-updates the stats line wherever the song's row is currently
// rendered, without a full list re-render (a song can appear in
// several lists — home, library, search — at once).
function refreshTrackStats(song) {
  document.querySelectorAll(`[data-stats="${song.id}"]`).forEach(el => {
    el.innerHTML = trackStatsInnerHTML(song);
  });
}

function trackRowHTML(song, compact) {
  const liked = state.liked.has(song.id);
  const album = (state.dbAlbums || []).find(a => a.id === song.albumId);
  const photo = state.artistPhotos.get(song.artist);
  return `<div class="track-row" data-song="${song.id}">
    <div class="track-art" style="${artCSS(album?.cover_url || photo, song.c1, song.c2)}"></div>
    <div class="track-info">
      <p class="track-title">${song.title}</p>
      <p class="track-artist">${song.artist}</p>
      ${compact ? "" : trackStatsHTML(song)}
    </div>
    <span class="track-dur">${fmtTime(song.dur)}</span>
    ${compact ? "" : `
      <button class="add-playlist-btn" data-add-playlist="${song.id}" aria-label="Add to playlist" title="Add to playlist">${ICON.playlistAdd}</button>
      <button class="share-btn" data-share="${song.id}" aria-label="Share" title="Share">${ICON.share}</button>
      <button class="like-btn ${liked ? "liked" : ""}" data-like="${song.id}">${ICON.heart}</button>
    `}
  </div>`;
}

function renderTrackList(container, songIds, opts = {}) {
  const { compact = false, mode = "queue" } = opts;
  container.classList.toggle("compact", !!compact);
  if (!songIds.length) {
    container.innerHTML = '<p class="empty-state">No songs yet.</p>';
    return;
  }
  container.innerHTML = songIds.map(id => trackRowHTML(songById(id), compact)).join("");
  if (!compact) songIds.forEach(id => { const song = songById(id); if (song) registerView(song); });
  container.querySelectorAll(".track-row").forEach((row, idx) => {
    row.addEventListener("click", () => {
      const id = Number(row.dataset.song);
      if (mode === "jump") playIndexInQueue(state.queue.indexOf(id));
      else playQueue(songIds, idx);
    });
  });
  if (!compact) {
    container.querySelectorAll(".like-btn").forEach(btn => {
      btn.addEventListener("click", (e) => { e.stopPropagation(); toggleLike(Number(btn.dataset.like)); });
    });
    container.querySelectorAll(".add-playlist-btn").forEach(btn => {
      btn.addEventListener("click", (e) => { e.stopPropagation(); openAddToPlaylist(Number(btn.dataset.addPlaylist)); });
    });
    container.querySelectorAll(".share-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const song = songById(Number(btn.dataset.share));
        if (song) toggleSharePopover(btn, song);
      });
    });
  }
  refreshPlayingHighlights();
}

function refreshPlayingHighlights() {
  const id = state.queue[state.currentIndex];
  document.querySelectorAll(".track-row").forEach(row => {
    const match = Number(row.dataset.song) === id;
    row.classList.toggle("playing", match);
    const art = row.querySelector(".track-art");
    const existingEq = art ? art.querySelector(".eq") : null;
    if (match && state.isPlaying) {
      if (art && !existingEq) art.insertAdjacentHTML("beforeend", eqHTML());
    } else if (existingEq) {
      existingEq.remove();
    }
  });
}

function refreshLikeButtons() {
  document.querySelectorAll(".like-btn").forEach(btn => {
    btn.classList.toggle("liked", state.liked.has(Number(btn.dataset.like)));
  });
  updateFullLikeIcon();
}

function toggleLike(id) {
  const nowLiked = !state.liked.has(id);
  if (nowLiked) state.liked.add(id); else state.liked.delete(id);
  saveLiked();
  refreshLikeButtons();
  if (state.view === "library") renderLibrary();
  renderSidePlaylists();

  const song = songById(id);
  if (song) {
    song.likeCount = Math.max(0, (song.likeCount || 0) + (nowLiked ? 1 : -1));
    refreshTrackStats(song);
    supabase.rpc(nowLiked ? "increment_like_count" : "decrement_like_count", { song_id: id })
      .then(({ error }) => { if (error) console.warn("Like count update skipped:", error.message); });
  }
}

/* =========================================================
   Collection cards (albums / playlists)
   ========================================================= */
function cardHTML(c) {
  return `<div class="pl-card" data-card-id="${c.id}">
    <div class="pl-art" style="${artCSS(c.art, c.c1, c.c2)}">
      <span class="pl-play">${ICON.play}</span>
    </div>
    <p class="pl-name">${c.name}</p>
    <p class="pl-sub">${c.sub}</p>
  </div>`;
}
// items: array of {id, name, sub, c1, c2, songIds, kicker?} objects
// already rendered into `container` via cardHTML — binds open + play.
function bindCardRow(container, items, kicker) {
  container.querySelectorAll("[data-card-id]").forEach(el => {
    const item = items.find(x => String(x.id) === el.dataset.cardId);
    if (!item) return;
    el.addEventListener("click", () => openDetail(item, item.kicker || kicker));
    const playBtn = el.querySelector(".pl-play");
    if (playBtn) {
      playBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        playQueue(item.songIds, 0);
      });
    }
  });
}

/* =========================================================
   Detail overlay (playlist / mix / album / artist / liked)
   ========================================================= */
function openDetail(idOrItem, kickerOverride) {
  const item = idOrItem === "liked"
    ? { name: "Liked Songs", sub: `${state.liked.size} songs`, c1: "#f472b6", c2: "#8b5cf6", songIds: [...state.liked] }
    : idOrItem;
  const kicker = idOrItem === "liked" ? "Playlist" : (kickerOverride || "Playlist");
  if (!item) return;
  state.detailSongIds = item.songIds;
  document.getElementById("detailArt").setAttribute("style", artCSS(item.art, item.c1, item.c2));
  document.getElementById("detailKicker").textContent = kicker;
  document.getElementById("detailTitle").textContent = item.name;
  document.getElementById("detailSub").textContent = item.sub || `${item.songIds.length} songs`;
  renderTrackList(document.getElementById("detailTracks"), item.songIds);
  document.getElementById("detailOverlay").classList.add("open");
}
function closeDetail() { document.getElementById("detailOverlay").classList.remove("open"); }

/* =========================================================
   View: Home — real algorithmic sections
   ========================================================= */
// Newest songs first, by actual upload time.
function newReleaseIds() {
  return SONGS.slice()
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 10)
    .map(s => s.id);
}

// Most-played first (real play_count from the DB), newest as tiebreaker
// so freshly uploaded songs with no plays yet still sort deterministically.
function mostPlayedIds() {
  return SONGS.slice()
    .sort((a, b) => (b.playCount || 0) - (a.playCount || 0) || (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 10)
    .map(s => s.id);
}

// Newest albums first (real created_at from the DB), each carrying its
// actual songs — no album is shown until it has at least one song.
function newAlbumItems() {
  return (state.dbAlbums || [])
    .map(a => ({
      id: a.id, name: a.title, sub: a.artist, c1: a.c1, c2: a.c2, art: a.cover_url, kicker: "Album",
      songIds: SONGS.filter(s => s.albumId === a.id).map(s => s.id),
    }))
    .filter(a => a.songIds.length)
    .slice(0, 12);
}

function renderHome() {
  const albums = newAlbumItems();
  const albumsRow = document.getElementById("trendingRow");
  albumsRow.innerHTML = albums.length
    ? albums.map(cardHTML).join("")
    : '<p class="empty-state">No albums yet.</p>';
  bindCardRow(albumsRow, albums);

  renderTrackList(document.getElementById("madeForYouRow"), mostPlayedIds());
  const newest = newReleaseIds();
  renderTrackList(document.getElementById("newReleasesList"), newest);

  renderHeroAlbumStack(albums);
}

/* Decorative-but-clickable hero album stack: cycles real album covers
   through 3 visible slots (plus hidden understudies) so it's always
   moving, and clicking a tile opens that album — no text anywhere,
   the covers speak for themselves. */
let heroStackTimer = null;
function renderHeroAlbumStack(albums) {
  const el = document.getElementById("heroAlbumStack");
  if (!el) return;
  clearInterval(heroStackTimer);
  el.querySelectorAll(".stack-tile").forEach(t => t.remove());

  const picks = albums.slice(0, 5);
  if (!picks.length) return;

  const badge = el.querySelector(".stack-eq-badge");
  const slots = ["0", "1", "2", "hidden", "hidden"];
  const tiles = picks.map((a, i) => {
    const btn = document.createElement("button");
    btn.className = "stack-tile";
    btn.type = "button";
    btn.dataset.slot = slots[i];
    btn.setAttribute("style", artCSS(a.art, a.c1, a.c2));
    btn.setAttribute("aria-label", `Open album ${a.name}`);
    btn.innerHTML = `<span class="stack-tile-play">${ICON.play}</span>`;
    btn.addEventListener("click", () => openDetail(a, "Album"));
    el.insertBefore(btn, badge);
    return btn;
  });

  if (tiles.length > 1) {
    let order = tiles.map((_, i) => i);
    heroStackTimer = setInterval(() => {
      order.push(order.shift());
      order.forEach((tileIdx, slotIdx) => {
        tiles[tileIdx].dataset.slot = slots[slotIdx] || "hidden";
      });
    }, 3200);
  }
}

/* =========================================================
   View: Search
   ========================================================= */
function renderGenreGrid() {
  const grid = document.getElementById("genreGrid");
  grid.innerHTML = GENRES.map(g => `
    <div class="genre-card" data-genre="${g.name}" style="--card-border:${g.c1}; background:linear-gradient(160deg, ${hexToRgba(g.c1,0.3)}, ${hexToRgba(g.c2,0.12)})">
      <span class="label">${g.name}</span>
      <span class="icon-bg" style="color:${g.c2}">${ICON[g.icon]}</span>
    </div>`).join("");
  grid.querySelectorAll(".genre-card").forEach(el => {
    el.addEventListener("click", () => {
      document.getElementById("searchInput").value = el.dataset.genre;
      doSearch(el.dataset.genre);
    });
  });
}

function doSearch(raw) {
  const query = raw.trim().toLowerCase();
  const results = document.getElementById("searchResults");
  const browseWrap = document.getElementById("browseAllWrap");
  if (!query) {
    results.innerHTML = "";
    browseWrap.style.display = "block";
    return;
  }
  browseWrap.style.display = "none";
  const genreMatch = GENRES.find(g => g.name.toLowerCase() === query);
  if (genreMatch && genreMatch.name === "Podcasts") {
    results.innerHTML = '<p class="empty-state">Podcasts are coming soon to Audiophile.</p>';
    return;
  }
  const matches = genreMatch
    ? SONGS.filter(s => s.genre === genreMatch.name)
    : SONGS.filter(s => s.title.toLowerCase().includes(query) || s.artist.toLowerCase().includes(query));
  if (!matches.length) {
    results.innerHTML = '<p class="empty-state">No results found.</p>';
    return;
  }
  renderTrackList(results, matches.map(s => s.id));
}

/* =========================================================
   View: Library
   ========================================================= */
function renderLibrary() {
  const playlistsPanel = document.getElementById("panel-playlists");
  const likedHTML = `<div class="lib-item" data-collection="liked">
    <div class="lib-art liked-heart">${ICON.heart}</div>
    <div><p class="lib-title">Liked Songs</p><p class="lib-sub">${state.liked.size} songs</p></div>
  </div>`;
  const myPlaylists = (state.userPlaylists || []).map(p => `<div class="lib-item" data-user-playlist="${p.id}">
    <div class="lib-art" style="background:${gradientCSS(p.c1, p.c2)}"></div>
    <div><p class="lib-title">${p.name}</p><p class="lib-sub">Your playlist</p></div>
  </div>`).join("");
  playlistsPanel.innerHTML = likedHTML + myPlaylists;
  playlistsPanel.querySelectorAll("[data-collection]").forEach(el => {
    el.addEventListener("click", () => openDetail(el.dataset.collection));
  });
  playlistsPanel.querySelectorAll("[data-user-playlist]").forEach(el => {
    el.addEventListener("click", () => {
      const playlist = state.userPlaylists.find(p => p.id === Number(el.dataset.userPlaylist));
      if (playlist) openUserPlaylistDetail(playlist);
    });
  });

  const artistsPanel = document.getElementById("panel-artists");
  const artists = [...new Set(SONGS.map(s => s.artist))];
  artistsPanel.innerHTML = artists.map(name => {
    const rep = SONGS.find(s => s.artist === name);
    const bio = state.artistBios.get(name);
    const photo = state.artistPhotos.get(name);
    return `<div class="lib-item" data-artist="${name}">
      <div class="lib-art round" style="${artCSS(photo, rep.c1, rep.c2)};display:flex;align-items:center;justify-content:center;font-weight:700;">${photo ? "" : name[0]}</div>
      <div><p class="lib-title">${name}</p><p class="lib-sub">${bio ? bio : "Artist"}</p></div>
    </div>`;
  }).join("");
  artistsPanel.querySelectorAll("[data-artist]").forEach(el => {
    el.addEventListener("click", () => {
      const name = el.dataset.artist;
      const rep = SONGS.find(s => s.artist === name);
      const songIds = SONGS.filter(s => s.artist === name).map(s => s.id);
      const bio = state.artistBios.get(name);
      const photo = state.artistPhotos.get(name);
      openDetail({ name, sub: bio || "Artist", c1: rep.c1, c2: rep.c2, art: photo, songIds }, "Artist");
    });
  });

  const albumsPanel = document.getElementById("panel-albums");
  const dbAlbums = (state.dbAlbums || [])
    .map(a => ({ ...a, songIds: SONGS.filter(s => s.albumId === a.id).map(s => s.id) }))
    .filter(a => a.songIds.length);
  albumsPanel.innerHTML = dbAlbums.length
    ? dbAlbums.map(a => `<div class="lib-item" data-db-album="${a.id}">
        <div class="lib-art" style="${artCSS(a.cover_url, a.c1, a.c2)}"></div>
        <div><p class="lib-title">${a.title}</p><p class="lib-sub">${a.artist}</p></div>
      </div>`).join("")
    : '<p class="empty-state">No albums yet.</p>';
  albumsPanel.querySelectorAll("[data-db-album]").forEach(el => {
    el.addEventListener("click", () => {
      const a = dbAlbums.find(x => x.id === Number(el.dataset.dbAlbum));
      if (a) openDetail({ name: a.title, sub: a.artist, c1: a.c1, c2: a.c2, art: a.cover_url, songIds: a.songIds }, "Album");
    });
  });
}

function renderSidePlaylists() {
  const wrap = document.getElementById("sidePlaylists");
  const likedHTML = `<button class="side-pl-item" data-collection="liked">
    <span class="side-pl-art liked-heart" style="display:flex;align-items:center;justify-content:center;">${ICON.heart}</span>
    Liked Songs
  </button>`;
  const myPlaylistsHTML = (state.userPlaylists || []).map(p => `
    <button class="side-pl-item" data-user-playlist="${p.id}">
      <span class="side-pl-art" style="background:${gradientCSS(p.c1, p.c2)}"></span>
      ${p.name}
    </button>`).join("");
  wrap.innerHTML = likedHTML + myPlaylistsHTML;
  wrap.querySelectorAll("[data-collection]").forEach(el => {
    el.addEventListener("click", () => openDetail(el.dataset.collection));
  });
  wrap.querySelectorAll("[data-user-playlist]").forEach(el => {
    el.addEventListener("click", () => {
      const playlist = state.userPlaylists.find(p => p.id === Number(el.dataset.userPlaylist));
      if (playlist) openUserPlaylistDetail(playlist);
    });
  });
}

/* =========================================================
   Navigation
   ========================================================= */
function positionBottomNavIndicator() {
  const links = [...document.querySelectorAll(".bottom-nav .bnav-link")].filter(b => !b.hidden);
  const indicator = document.querySelector(".bnav-indicator");
  const idx = links.findIndex(b => b.classList.contains("active"));
  if (!indicator) return;
  indicator.style.width = `${100 / links.length}%`;
  if (idx > -1) indicator.style.transform = `translateX(${idx * 100}%)`;
}

function setView(view) {
  if (view === "admin" && !state.isAdmin) view = "home";
  state.view = view;
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById("view-" + view).classList.add("active");
  document.querySelectorAll("[data-nav] [data-view]").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  document.getElementById("topbarTitle").textContent = view.charAt(0).toUpperCase() + view.slice(1);
  positionBottomNavIndicator();
  if (view === "library") renderLibrary();
  if (view === "admin") { renderManageSongs(); renderManageAlbums(); }
  window.scrollTo({ top: 0 });
}

/* =========================================================
   Audio engine (synthesized playback — no external files)
   ========================================================= */
function ensureAudioCtx() {
  if (!state.ctx) {
    state.ctx = new (window.AudioContext || window.webkitAudioContext)();
    state.analyser = state.ctx.createAnalyser();
    state.analyser.fftSize = 256;
    state.analyser.smoothingTimeConstant = 0.82;
    state.analyserData = new Uint8Array(state.analyser.frequencyBinCount);
    state.analyserTimeData = new Uint8Array(state.analyser.fftSize);

    // Bass/mid/treble filter chain, adjustable live from the volume
    // popover — sits between the analyser and the speakers so it
    // shapes both synthesized demo playback and real uploaded audio.
    state.eqBassNode = state.ctx.createBiquadFilter();
    state.eqBassNode.type = "lowshelf";
    state.eqBassNode.frequency.value = 200;
    state.eqBassNode.gain.value = state.eqBass;

    state.eqMidNode = state.ctx.createBiquadFilter();
    state.eqMidNode.type = "peaking";
    state.eqMidNode.frequency.value = 1000;
    state.eqMidNode.Q.value = 1;
    state.eqMidNode.gain.value = state.eqMid;

    state.eqTrebleNode = state.ctx.createBiquadFilter();
    state.eqTrebleNode.type = "highshelf";
    state.eqTrebleNode.frequency.value = 3000;
    state.eqTrebleNode.gain.value = state.eqTreble;

    state.analyser.connect(state.eqBassNode);
    state.eqBassNode.connect(state.eqMidNode);
    state.eqMidNode.connect(state.eqTrebleNode);
    state.eqTrebleNode.connect(state.ctx.destination);
  }
  if (state.ctx.state === "suspended") state.ctx.resume();
}
function noteFreq(root, semis) { return root * Math.pow(2, semis / 12); }

// Routes the real <audio> element through the Web Audio graph (once)
// so the equalizer and the visualizer both work for uploaded songs,
// not just the synthesized demo catalog.
function ensureRealAudioRouting() {
  if (state.realAudioSource) return;
  ensureAudioCtx();
  const el = document.getElementById("realAudioEl");
  state.realAudioSource = state.ctx.createMediaElementSource(el);
  state.realAudioSource.connect(state.analyser);
}

function playRealAudio(song) {
  ensureAudioCtx();
  ensureRealAudioRouting();
  const el = document.getElementById("realAudioEl");
  el.volume = state.volume;
  if (el.src !== song.audioUrl) {
    // Pause explicitly before swapping src: on some browsers a pending
    // play() from the previous track can otherwise race the new load
    // and silently reject, leaving nothing audible.
    el.pause();
    el.src = song.audioUrl;
    el.currentTime = state.elapsed || 0;
  } else if (Math.abs(el.currentTime - (state.elapsed || 0)) > 0.5) {
    el.currentTime = state.elapsed || 0;
  }
  el.play().catch(err => console.warn("Playback failed:", err));
}

function startSynth(song) {
  if (song.audioUrl) { playRealAudio(song); return; }
  ensureAudioCtx();
  const ctx = state.ctx;
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(state.analyser);
  master.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.6);
  state.synthMaster = master;

  const drone = ctx.createOscillator();
  drone.type = "sine";
  drone.frequency.value = song.root / 2;
  const droneGain = ctx.createGain();
  droneGain.gain.value = 0.5;
  drone.connect(droneGain).connect(master);
  drone.start();
  state.synthNodes = [drone];

  const scale = SCALES[song.scale];
  state.synthTimer = setInterval(() => {
    const semis = scale[Math.floor(Math.random() * scale.length)];
    const freq = noteFreq(song.root, semis + (Math.random() < 0.3 ? 12 : 0));
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0;
    osc.connect(g).connect(master);
    const t = ctx.currentTime;
    g.gain.linearRampToValueAtTime(0.45, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.start(t);
    osc.stop(t + 0.55);
  }, 420);
}

function stopSynth() {
  const realAudio = document.getElementById("realAudioEl");
  if (realAudio && !realAudio.paused) realAudio.pause();
  if (state.synthTimer) { clearInterval(state.synthTimer); state.synthTimer = null; }
  if (state.synthMaster && state.ctx) {
    const m = state.synthMaster, ctx = state.ctx, t = ctx.currentTime;
    try {
      m.gain.cancelScheduledValues(t);
      m.gain.setValueAtTime(m.gain.value, t);
      m.gain.linearRampToValueAtTime(0, t + 0.25);
    } catch (e) {}
  }
  (state.synthNodes || []).forEach(n => { try { n.stop(state.ctx.currentTime + 0.3); } catch (e) {} });
  state.synthNodes = [];
  state.synthMaster = null;
}

/* =========================================================
   Visualizer (canvas, theme-switchable)
   ========================================================= */
let fullVisCanvas, fullVisCtx, miniVisCanvas, miniVisCtx, visThemeBtn, miniVisBtn, visPopover;
let visParticles = null;
let visRadialRotation = 0;
let stripParticles = null;

function setupVisualizer() {
  fullVisCanvas = document.getElementById("fullVisCanvas");
  fullVisCtx = fullVisCanvas.getContext("2d");
  miniVisCanvas = document.getElementById("miniWaveCanvas");
  miniVisCtx = miniVisCanvas.getContext("2d");
  visThemeBtn = document.getElementById("visThemeBtn");
  miniVisBtn = document.getElementById("miniVisBtn");
  visPopover = document.getElementById("visPopover");

  visThemeBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleVisPopover(visThemeBtn); });
  miniVisBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleVisPopover(miniVisBtn); });
  document.addEventListener("click", (e) => {
    if (!visPopover.classList.contains("open")) return;
    if (visPopover.contains(e.target)) return;
    if (state.visPopoverAnchor && state.visPopoverAnchor.contains(e.target)) return;
    closeVisPopover();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeVisPopover(); });
  window.addEventListener("resize", () => { if (state.visPopoverAnchor) positionVisPopover(state.visPopoverAnchor); });

  updateVisThemeLabel();
  sizeVisCanvases();
  window.addEventListener("resize", sizeVisCanvases);
  requestAnimationFrame(visLoop);
}

function updateVolumeIcon() {
  const path = state.volume <= 0
    ? '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M17 9l6 6M23 9l-6 6"/>'
    : state.volume < 0.5
      ? '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>'
      : '<path d="M11 5 6 9H2v6h4l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>';
  ["miniVolumeIcon", "fullVolumeIcon"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = path;
  });
}

function setupVolumeControl() {
  const miniBtn = document.getElementById("miniVolumeBtn");
  const fullBtn = document.getElementById("fullVolumeBtn");
  const popover = document.getElementById("volumePopover");
  const slider = document.getElementById("volumeSlider");
  const valueLabel = document.getElementById("volumeValue");
  const bass = document.getElementById("eqBass");
  const mid = document.getElementById("eqMid");
  const treble = document.getElementById("eqTreble");
  const resetBtn = document.getElementById("eqResetBtn");

  slider.value = Math.round(state.volume * 100);
  valueLabel.textContent = slider.value + "%";
  bass.value = state.eqBass;
  mid.value = state.eqMid;
  treble.value = state.eqTreble;
  document.getElementById("realAudioEl").volume = state.volume;
  updateVolumeIcon();

  function applyVolume() {
    document.getElementById("realAudioEl").volume = state.volume;
    valueLabel.textContent = Math.round(state.volume * 100) + "%";
    updateVolumeIcon();
    localStorage.setItem("audiophile_volume", state.volume);
  }
  function applyEq() {
    if (state.eqBassNode) state.eqBassNode.gain.value = state.eqBass;
    if (state.eqMidNode) state.eqMidNode.gain.value = state.eqMid;
    if (state.eqTrebleNode) state.eqTrebleNode.gain.value = state.eqTreble;
    localStorage.setItem("audiophile_eq", JSON.stringify({ bass: state.eqBass, mid: state.eqMid, treble: state.eqTreble }));
  }

  slider.addEventListener("input", () => {
    state.volume = Number(slider.value) / 100;
    applyVolume();
  });
  bass.addEventListener("input", () => { state.eqBass = Number(bass.value); applyEq(); });
  mid.addEventListener("input", () => { state.eqMid = Number(mid.value); applyEq(); });
  treble.addEventListener("input", () => { state.eqTreble = Number(treble.value); applyEq(); });
  resetBtn.addEventListener("click", () => {
    state.eqBass = 0; state.eqMid = 0; state.eqTreble = 0;
    bass.value = 0; mid.value = 0; treble.value = 0;
    applyEq();
  });

  function toggle(anchor) {
    if (popover.classList.contains("open") && state.volumePopoverAnchor === anchor) close();
    else open(anchor);
  }
  function open(anchor) {
    popover.classList.add("open");
    state.volumePopoverAnchor = anchor;
    position(anchor);
  }
  function close() {
    popover.classList.remove("open");
    state.volumePopoverAnchor = null;
  }
  function position(anchor) {
    const inner = popover.querySelector(".volume-popover-inner");
    const rect = anchor.getBoundingClientRect();
    const popW = inner.offsetWidth || 240;
    const popH = inner.offsetHeight || 240;
    let left = rect.right - popW;
    left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));
    let top = rect.top - popH - 10;
    if (top < 12) top = Math.min(rect.bottom + 10, window.innerHeight - popH - 12);
    popover.style.left = left + "px";
    popover.style.top = top + "px";
  }

  if (miniBtn) miniBtn.addEventListener("click", (e) => { e.stopPropagation(); toggle(miniBtn); });
  if (fullBtn) fullBtn.addEventListener("click", (e) => { e.stopPropagation(); toggle(fullBtn); });
  document.addEventListener("click", (e) => {
    if (!popover.classList.contains("open")) return;
    if (popover.contains(e.target)) return;
    if (state.volumePopoverAnchor && state.volumePopoverAnchor.contains(e.target)) return;
    close();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  window.addEventListener("resize", () => { if (state.volumePopoverAnchor) position(state.volumePopoverAnchor); });
}

function sizeVisCanvases() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const artSize = document.getElementById("fullArt").getBoundingClientRect().width || 300;
  const haloSize = Math.round(artSize * 1.55);
  fullVisCanvas.style.width = haloSize + "px";
  fullVisCanvas.style.height = haloSize + "px";
  fullVisCanvas.width = haloSize * dpr;
  fullVisCanvas.height = haloSize * dpr;
  fullVisCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rect = miniVisCanvas.getBoundingClientRect();
  const mw = rect.width || 300, mh = rect.height || 38;
  miniVisCanvas.width = mw * dpr;
  miniVisCanvas.height = mh * dpr;
  miniVisCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  stripParticles = null;
}

function selectVisTheme(index) {
  state.visTheme = index;
  localStorage.setItem("audiophile_vis_theme", state.visTheme);
  updateVisThemeLabel();
  renderVisOptions();
  closeVisPopover();
}
function updateVisThemeLabel() {
  const label = "Visualizer: " + VIS_THEMES[state.visTheme];
  if (visThemeBtn) visThemeBtn.title = label;
  if (miniVisBtn) miniVisBtn.title = label;
}

function renderVisOptions() {
  const wrap = document.getElementById("visOptions");
  wrap.innerHTML = VIS_THEMES.map((name, i) => `
    <button type="button" class="vis-option${i === state.visTheme ? " active" : ""}" data-vis-index="${i}">
      <span class="vis-option-icon">${VIS_KIND_ICON[VIS_THEME_KIND[name]]}</span>
      <span>${name}</span>
    </button>
  `).join("");
  wrap.querySelectorAll(".vis-option").forEach(btn => {
    btn.addEventListener("click", () => selectVisTheme(Number(btn.dataset.visIndex)));
  });
}

function toggleVisPopover(anchor) {
  if (visPopover.classList.contains("open") && state.visPopoverAnchor === anchor) closeVisPopover();
  else openVisPopover(anchor);
}
function openVisPopover(anchor) {
  renderVisOptions();
  visPopover.classList.add("open");
  state.visPopoverAnchor = anchor;
  positionVisPopover(anchor);
}
function closeVisPopover() {
  visPopover.classList.remove("open");
  state.visPopoverAnchor = null;
}
function positionVisPopover(anchor) {
  const inner = visPopover.querySelector(".vis-popover-inner");
  const rect = anchor.getBoundingClientRect();
  const popW = inner.offsetWidth || 230;
  const popH = inner.offsetHeight || 260;
  let left = rect.right - popW;
  left = Math.max(12, Math.min(left, window.innerWidth - popW - 12));
  let top = rect.top - popH - 10;
  if (top < 12) top = Math.min(rect.bottom + 10, window.innerHeight - popH - 12);
  visPopover.style.left = left + "px";
  visPopover.style.top = top + "px";
}

function visLoop() {
  requestAnimationFrame(visLoop);
  const fullOpen = document.getElementById("fullPlayer").classList.contains("open");
  if (!state.isPlaying || !state.analyser) {
    fullVisCtx.clearRect(0, 0, fullVisCanvas.width, fullVisCanvas.height);
    miniVisCtx.clearRect(0, 0, miniVisCanvas.width, miniVisCanvas.height);
    return;
  }
  state.analyser.getByteFrequencyData(state.analyserData);
  state.analyser.getByteTimeDomainData(state.analyserTimeData);
  const song = currentSong();
  const c1 = song ? song.c1 : "#8b5cf6";
  const c2 = song ? song.c2 : "#ec4899";

  drawMiniStrip(c1, c2);
  if (fullOpen) drawFullTheme(c1, c2);
}

function drawMiniStrip(c1, c2) {
  const w = miniVisCanvas.clientWidth, h = miniVisCanvas.clientHeight;
  if (!w || !h) return;
  miniVisCtx.clearRect(0, 0, w, h);
  const name = VIS_THEMES[state.visTheme];
  const kind = VIS_THEME_KIND[name];
  const cfg = VIS_THEME_CFG[name] || {};
  if (kind === "line") drawStripLineCfg(w, h, c1, c2, cfg);
  else if (kind === "radial") drawStripRadialCfg(w, h, c1, c2, cfg);
  else if (kind === "pulse") drawStripPulseLineCfg(w, h, c1, c2, cfg);
  else if (kind === "particles") drawStripParticlesCfg(w, h, c1, c2, cfg);
  else if (kind === "mesh") drawStripMeshCfg(w, h, c1, c2, cfg);
  else if (kind === "scribble") drawStripScribbleCfg(w, h, c1, c2, cfg);
  else if (kind === "hill") drawStripHillCfg(w, h, c1, c2, cfg);
  else if (kind === "peaks") drawStripPeaksCfg(w, h, c1, c2, cfg);
  else drawStripBarsCfg(w, h, c1, c2, cfg);
}

/* ---- bars: covers Bars, Mirror, Glow Pillars, Spectrum Spikes, Amber
   Equalizer, Emerald Bars, Cyan Glow Bars, Sunset Envelope, LED Meter,
   Ocean Bars, Bowtie Violet — differentiated by cfg only. ---- */
function drawStripBarsCfg(w, h, c1, c2, cfg) {
  const data = state.analyserData;
  const bars = Math.max(16, Math.floor(w / (cfg.density || 8)));
  const barW = w / (bars * 1.6);
  const gap = barW * (cfg.gapRatio != null ? cfg.gapRatio : 0.5);
  const totalW = bars * barW + (bars - 1) * gap;
  let x = (w - totalW) / 2;
  const midY = h / 2;
  const grad = cfg.mirrored
    ? miniVisCtx.createLinearGradient(0, 0, w, 0)
    : miniVisCtx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0, cfg.mirrored ? c1 : hexToRgba(c1, 0.9));
  grad.addColorStop(1, cfg.mirrored ? c2 : hexToRgba(c2, 0.9));
  miniVisCtx.fillStyle = grad;
  if (cfg.glow) { miniVisCtx.shadowColor = hexToRgba(c2, 0.7); miniVisCtx.shadowBlur = 7; }
  const step = Math.floor(data.length / bars) || 1;
  for (let i = 0; i < bars; i++) {
    let v = data[i * step] / 255;
    if (cfg.envelope === "bowtie") { const t = i / (bars - 1 || 1); v *= 0.3 + Math.abs(t - 0.5) * 1.4; }
    else if (cfg.envelope === "sine") { const t = i / (bars - 1 || 1); v *= 0.35 + Math.sin(t * Math.PI) * 0.75; }
    if (cfg.mirrored) {
      const half = Math.max(1.5, v * (h / 2) * 0.95);
      fillBar(x, midY - half, barW, half * 2);
    } else {
      const barH = Math.max(2, v * h * 0.92);
      fillBar(x, h - barH, barW, barH);
    }
    x += barW + gap;
  }
  miniVisCtx.shadowBlur = 0;

  function fillBar(bx, by, bw, bh) {
    if (cfg.pill && bw >= 2) {
      const r = Math.min(bw / 2, bh / 2);
      miniVisCtx.beginPath();
      if (miniVisCtx.roundRect) miniVisCtx.roundRect(bx, by, bw, bh, r);
      else miniVisCtx.rect(bx, by, bw, bh);
      miniVisCtx.fill();
    } else {
      miniVisCtx.fillRect(bx, by, bw, bh);
    }
  }
}

/* ---- line: covers Wave, Heartbeat, Pulse Line, Crimson Jagged ---- */
function drawStripLineCfg(w, h, c1, c2, cfg) {
  const data = cfg.jagged ? state.analyserData : state.analyserTimeData;
  miniVisCtx.lineWidth = cfg.thin ? 1.6 : 2.2;
  const grad = miniVisCtx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  miniVisCtx.strokeStyle = grad;
  if (cfg.glow) { miniVisCtx.shadowColor = hexToRgba(c1, 0.85); miniVisCtx.shadowBlur = cfg.chaotic ? 10 : 7; }
  miniVisCtx.beginPath();
  const n = cfg.jagged ? Math.min(data.length, 48) : data.length;
  const sliceW = w / (n - 1 || 1);
  for (let i = 0; i < n; i++) {
    let v;
    if (cfg.jagged) {
      const idx = Math.floor((i / n) * data.length);
      v = (data[idx] / 255) * (cfg.chaotic ? 1.6 : 1.2) - 0.5;
    } else {
      v = data[i] / 128 - 1;
    }
    const x = i * sliceW;
    const y = h / 2 - v * h * 0.44;
    if (i === 0) miniVisCtx.moveTo(x, y); else miniVisCtx.lineTo(x, y);
  }
  miniVisCtx.stroke();
  miniVisCtx.shadowBlur = 0;
}

/* ---- radial: the original "Radial" theme's concentric strip pulse ---- */
function drawStripRadialCfg(w, h, c1, c2) {
  const data = state.analyserData;
  const cx = w / 2, cy = h / 2;
  let sum = 0;
  for (let i = 0; i < 32; i++) sum += data[i];
  const avg = sum / 32 / 255;
  const rings = 3;
  for (let r = 0; r < rings; r++) {
    const radius = h * 0.16 + r * h * 0.15 + avg * h * 0.3;
    miniVisCtx.strokeStyle = hexToRgba(r % 2 === 0 ? c1 : c2, 0.6 - r * 0.14);
    miniVisCtx.lineWidth = 1.6;
    miniVisCtx.beginPath();
    miniVisCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    miniVisCtx.stroke();
  }
}

/* ---- pulse: the original "Glow" theme's neon strip line ---- */
function drawStripPulseLineCfg(w, h, c1, c2) {
  const data = state.analyserTimeData;
  miniVisCtx.lineWidth = 2;
  miniVisCtx.strokeStyle = c2;
  miniVisCtx.shadowColor = hexToRgba(c1, 0.9);
  miniVisCtx.shadowBlur = 8;
  miniVisCtx.beginPath();
  const sliceW = w / data.length;
  let x = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i] / 128 - 1;
    const y = h / 2 + v * h * 0.46;
    if (i === 0) miniVisCtx.moveTo(x, y); else miniVisCtx.lineTo(x, y);
    x += sliceW;
  }
  miniVisCtx.stroke();
  miniVisCtx.shadowBlur = 0;
}

/* ---- particles: floating dots drifting along the strip ---- */
function ensureStripParticles(w) {
  if (stripParticles) return;
  stripParticles = [];
  const n = 18;
  for (let i = 0; i < n; i++) {
    stripParticles.push({
      x: Math.random() * w,
      speed: (0.3 + Math.random() * 0.4) * (Math.random() < 0.5 ? -1 : 1),
      size: 1.5 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2,
    });
  }
}
function drawStripParticlesCfg(w, h, c1, c2) {
  ensureStripParticles(w);
  const data = state.analyserData;
  stripParticles.forEach((p, i) => {
    const v = data[(i * 5) % data.length] / 255;
    p.x += p.speed;
    if (p.x > w + 5) p.x = -5;
    if (p.x < -5) p.x = w + 5;
    const y = h / 2 + Math.sin(p.x * 0.05 + p.phase) * (h * 0.32) * (0.3 + v);
    const size = p.size + v * 3;
    const color = i % 2 === 0 ? c1 : c2;
    const grad = miniVisCtx.createRadialGradient(p.x, y, 0, p.x, y, size * 2);
    grad.addColorStop(0, hexToRgba(color, 0.9));
    grad.addColorStop(1, hexToRgba(color, 0));
    miniVisCtx.fillStyle = grad;
    miniVisCtx.beginPath();
    miniVisCtx.arc(p.x, y, size * 2, 0, Math.PI * 2);
    miniVisCtx.fill();
  });
}

/* ---- mesh: covers Ribbon Twist, Mesh Wave, Pastel Mesh — layered
   overlapping sine strands, like a twisted 3D ribbon. ---- */
function drawStripMeshCfg(w, h, c1, c2, cfg) {
  const data = state.analyserTimeData;
  const strands = cfg.strands || 3;
  const sliceW = w / data.length;
  for (let s = 0; s < strands; s++) {
    const t = strands > 1 ? s / (strands - 1) : 0;
    const color = mixHex(c1, c2, t);
    miniVisCtx.strokeStyle = hexToRgba(color, 0.75 - s * 0.1);
    miniVisCtx.lineWidth = 1.5;
    miniVisCtx.beginPath();
    const phase = s * 0.8;
    const ampMul = 1 - s * 0.12;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] / 128 - 1) * ampMul;
      const y = h / 2 + Math.sin(i * 0.05 + phase) * h * 0.09 + v * h * 0.32;
      if (i === 0) miniVisCtx.moveTo(x, y); else miniVisCtx.lineTo(x, y);
      x += sliceW;
    }
    miniVisCtx.stroke();
  }
}

/* ---- scribble: tight overlapping oscilloscope-like loops ---- */
function drawStripScribbleCfg(w, h, c1, c2, cfg) {
  const data = state.analyserTimeData;
  const lines = cfg.lines || 3;
  const sliceW = w / data.length;
  for (let s = 0; s < lines; s++) {
    const t = lines > 1 ? s / (lines - 1) : 0;
    const color = mixHex(c1, c2, t);
    miniVisCtx.strokeStyle = hexToRgba(color, 0.8 - s * 0.15);
    miniVisCtx.lineWidth = 1.3;
    miniVisCtx.beginPath();
    const freq = 0.12 + s * 0.05;
    let x = 0;
    for (let i = 0; i < data.length; i++) {
      const v = data[i] / 128 - 1;
      const y = h / 2 + Math.sin(i * freq + s) * h * 0.22 + v * h * 0.22;
      if (i === 0) miniVisCtx.moveTo(x, y); else miniVisCtx.lineTo(x, y);
      x += sliceW;
    }
    miniVisCtx.stroke();
  }
}

/* ---- hill: a single smooth filled silhouette ---- */
function drawStripHillCfg(w, h, c1, c2) {
  const data = state.analyserData;
  const points = 28;
  const step = Math.floor(data.length / points) || 1;
  const grad = miniVisCtx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, hexToRgba(c1, 0.85));
  grad.addColorStop(1, hexToRgba(c2, 0.85));
  miniVisCtx.fillStyle = grad;
  const pts = [];
  for (let i = 0; i < points; i++) {
    const v = data[i * step] / 255;
    const x = (i / (points - 1)) * w;
    const y = h - Math.max(2, v * h * 0.85);
    pts.push([x, y]);
  }
  miniVisCtx.beginPath();
  miniVisCtx.moveTo(0, h);
  miniVisCtx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i][0] + pts[i + 1][0]) / 2;
    const midY = (pts[i][1] + pts[i + 1][1]) / 2;
    miniVisCtx.quadraticCurveTo(pts[i][0], pts[i][1], midX, midY);
  }
  miniVisCtx.lineTo(w, h);
  miniVisCtx.closePath();
  miniVisCtx.fill();
}

/* ---- peaks: covers Rainbow Peaks, Aurora Blend, Teal Waves — layered
   translucent mountain silhouettes ---- */
function drawStripPeaksCfg(w, h, c1, c2, cfg) {
  const data = state.analyserData;
  const layers = cfg.layers || 3;
  const points = 20;
  const step = Math.floor(data.length / points) || 1;
  for (let l = 0; l < layers; l++) {
    const t = layers > 1 ? l / (layers - 1) : 0;
    const color = mixHex(c1, c2, t);
    miniVisCtx.fillStyle = hexToRgba(color, 0.5 - l * 0.09);
    const scaleMul = 1 - l * 0.16;
    const yOffset = l * (h * 0.06);
    miniVisCtx.beginPath();
    miniVisCtx.moveTo(0, h);
    for (let i = 0; i < points; i++) {
      const idx = (i * step + l * 7) % data.length;
      const v = (data[idx] / 255) * scaleMul;
      const x = (i / (points - 1)) * w;
      const y = h - Math.max(2, v * h * 0.78) - yOffset;
      miniVisCtx.lineTo(x, y);
    }
    miniVisCtx.lineTo(w, h);
    miniVisCtx.closePath();
    miniVisCtx.fill();
  }
}

function drawFullTheme(c1, c2) {
  const name = VIS_THEMES[state.visTheme];
  const kind = VIS_THEME_KIND[name];
  const cfg = VIS_THEME_CFG[name] || {};
  const w = fullVisCanvas.clientWidth, h = fullVisCanvas.clientHeight;
  fullVisCtx.clearRect(0, 0, w, h);
  if (kind === "line") drawHaloLineCfg(w, h, c1, c2, cfg);
  else if (kind === "radial") drawHaloRadialCfg(w, h, c1, c2);
  else if (kind === "pulse") drawHaloPulseCfg(w, h, c1, c2, 1);
  else if (kind === "particles") drawHaloParticlesCfg(w, h, c1, c2);
  else if (kind === "mesh" || kind === "scribble") drawHaloRingsCfg(w, h, c1, c2, cfg.strands || cfg.lines || 3);
  else if (kind === "hill") drawHaloPulseCfg(w, h, c1, c2, 1);
  else if (kind === "peaks") drawHaloPulseCfg(w, h, c1, c2, cfg.layers || 2);
  else drawHaloBarsCfg(w, h, c1, c2, cfg);
}

/* ---- bars halo: mirrored themes get dual-direction radial ticks around
   a ring; non-mirrored themes get the classic overlaid equalizer bars. ---- */
function drawHaloBarsCfg(w, h, c1, c2, cfg) {
  const data = state.analyserData;
  const cx = w / 2, cy = h / 2;
  if (cfg.mirrored) {
    const bars = 48;
    const baseR = Math.min(w, h) * 0.26;
    fullVisCtx.lineWidth = 2.4;
    fullVisCtx.lineCap = "round";
    if (cfg.glow) { fullVisCtx.shadowColor = hexToRgba(c2, 0.6); fullVisCtx.shadowBlur = 8; }
    const step = Math.floor(data.length / bars) || 1;
    for (let i = 0; i < bars; i++) {
      const angle = (i / bars) * Math.PI * 2;
      let v = data[i * step] / 255;
      if (cfg.envelope === "bowtie") { const t = (i % (bars / 2)) / (bars / 2); v *= 0.3 + Math.abs(t - 0.5) * 1.4; }
      else if (cfg.envelope === "sine") { const t = i / bars; v *= 0.4 + Math.sin(t * Math.PI * 2) * 0.4 + 0.4; }
      const len = 6 + v * Math.min(w, h) * 0.16;
      const cosA = Math.cos(angle), sinA = Math.sin(angle);
      fullVisCtx.strokeStyle = hexToRgba(c1, 0.9);
      fullVisCtx.beginPath();
      fullVisCtx.moveTo(cx + cosA * baseR, cy + sinA * baseR);
      fullVisCtx.lineTo(cx + cosA * (baseR + len), cy + sinA * (baseR + len));
      fullVisCtx.stroke();
      fullVisCtx.strokeStyle = hexToRgba(c2, 0.9);
      fullVisCtx.beginPath();
      fullVisCtx.moveTo(cx + cosA * baseR, cy + sinA * baseR);
      fullVisCtx.lineTo(cx + cosA * (baseR - len), cy + sinA * (baseR - len));
      fullVisCtx.stroke();
    }
    fullVisCtx.shadowBlur = 0;
  } else {
    const bars = 40;
    const barW = (w * 0.92) / bars;
    const gap = barW * 0.25;
    let x = cx - (bars * (barW + gap)) / 2;
    const grad = fullVisCtx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, c1);
    grad.addColorStop(1, c2);
    fullVisCtx.fillStyle = grad;
    fullVisCtx.shadowColor = hexToRgba(c2, 0.6);
    fullVisCtx.shadowBlur = 10;
    const step = Math.floor(data.length / bars) || 1;
    for (let i = 0; i < bars; i++) {
      const v = data[i * step] / 255;
      const barH = Math.max(3, v * h * 0.42);
      fullVisCtx.fillRect(x, cy - barH, barW, barH * 2);
      x += barW + gap;
    }
    fullVisCtx.shadowBlur = 0;
  }
}

/* ---- line halo: a chord across the circle, jagged or smooth ---- */
function drawHaloLineCfg(w, h, c1, c2, cfg) {
  const data = cfg.jagged ? state.analyserData : state.analyserTimeData;
  fullVisCtx.lineWidth = cfg.thin ? 2 : 3;
  const grad = fullVisCtx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  fullVisCtx.strokeStyle = grad;
  fullVisCtx.shadowColor = hexToRgba(c1, 0.7);
  fullVisCtx.shadowBlur = cfg.chaotic ? 18 : 14;
  fullVisCtx.beginPath();
  const n = cfg.jagged ? Math.min(data.length, 64) : data.length;
  const sliceW = w / (n - 1 || 1);
  for (let i = 0; i < n; i++) {
    let v;
    if (cfg.jagged) {
      const idx = Math.floor((i / n) * data.length);
      v = (data[idx] / 255) * (cfg.chaotic ? 1.6 : 1.2) - 0.5;
    } else {
      v = data[i] / 128 - 1;
    }
    const x = i * sliceW;
    const y = h / 2 - v * h * 0.42;
    if (i === 0) fullVisCtx.moveTo(x, y); else fullVisCtx.lineTo(x, y);
  }
  fullVisCtx.stroke();
  fullVisCtx.shadowBlur = 0;
}

/* ---- radial halo: the original "Radial" rotating tick marks ---- */
function drawHaloRadialCfg(w, h, c1, c2) {
  const data = state.analyserData;
  const cx = w / 2, cy = h / 2;
  const baseR = Math.min(w, h) * 0.30;
  const bars = 64;
  visRadialRotation += 0.003;
  const grad = fullVisCtx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  fullVisCtx.strokeStyle = grad;
  fullVisCtx.lineWidth = 3;
  fullVisCtx.lineCap = "round";
  fullVisCtx.shadowColor = hexToRgba(c2, 0.6);
  fullVisCtx.shadowBlur = 8;
  const step = Math.floor(data.length / bars);
  for (let i = 0; i < bars; i++) {
    const angle = (i / bars) * Math.PI * 2 + visRadialRotation;
    const v = data[i * step] / 255;
    const len = 8 + v * Math.min(w, h) * 0.22;
    const cosA = Math.cos(angle), sinA = Math.sin(angle);
    fullVisCtx.beginPath();
    fullVisCtx.moveTo(cx + cosA * baseR, cy + sinA * baseR);
    fullVisCtx.lineTo(cx + cosA * (baseR + len), cy + sinA * (baseR + len));
    fullVisCtx.stroke();
  }
  fullVisCtx.shadowBlur = 0;
}

/* ---- pulse halo: a pulsing glow ring; ringCount>1 reused for hill/peaks ---- */
function drawHaloPulseCfg(w, h, c1, c2, ringCount) {
  const data = state.analyserData;
  const cx = w / 2, cy = h / 2;
  let sum = 0;
  for (let i = 0; i < 32; i++) sum += data[i];
  const avg = sum / 32 / 255;
  for (let r = 0; r < ringCount; r++) {
    const radius = Math.min(w, h) * (0.28 + r * 0.05 + avg * 0.14);
    const col = r % 2 === 0 ? c1 : c2;
    const grad = fullVisCtx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius);
    grad.addColorStop(0, hexToRgba(col, 0));
    grad.addColorStop(0.85, hexToRgba(col, 0.5 - r * 0.1));
    grad.addColorStop(1, hexToRgba(col, 0));
    fullVisCtx.fillStyle = grad;
    fullVisCtx.beginPath();
    fullVisCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    fullVisCtx.fill();
  }
  const r = Math.min(w, h) * (0.28 + avg * 0.14);
  fullVisCtx.strokeStyle = hexToRgba(c2, 0.85);
  fullVisCtx.lineWidth = 2;
  fullVisCtx.shadowColor = hexToRgba(c1, 0.8);
  fullVisCtx.shadowBlur = 16;
  fullVisCtx.beginPath();
  fullVisCtx.arc(cx, cy, r, 0, Math.PI * 2);
  fullVisCtx.stroke();
  fullVisCtx.shadowBlur = 0;
}

/* ---- rings halo: rotating dashed rings, used for mesh/scribble themes ---- */
function drawHaloRingsCfg(w, h, c1, c2, count) {
  const cx = w / 2, cy = h / 2;
  const data = state.analyserData;
  visRadialRotation += 0.004;
  for (let s = 0; s < count; s++) {
    const t = count > 1 ? s / (count - 1) : 0;
    const color = mixHex(c1, c2, t);
    let sum = 0;
    const off = s * 9;
    for (let i = 0; i < 16; i++) sum += data[(off + i) % data.length];
    const avg = sum / 16 / 255;
    const radius = Math.min(w, h) * (0.22 + s * 0.06 + avg * 0.08);
    fullVisCtx.strokeStyle = hexToRgba(color, 0.55 - s * 0.1);
    fullVisCtx.lineWidth = 1.6;
    fullVisCtx.setLineDash([6, 10]);
    fullVisCtx.lineDashOffset = visRadialRotation * 40 * (s % 2 === 0 ? 1 : -1);
    fullVisCtx.beginPath();
    fullVisCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    fullVisCtx.stroke();
  }
  fullVisCtx.setLineDash([]);
}

/* ---- particles halo: floating orbs orbiting the art ---- */
function ensureVisParticles() {
  if (visParticles) return;
  visParticles = [];
  const n = 36;
  for (let i = 0; i < n; i++) {
    visParticles.push({
      angle: (i / n) * Math.PI * 2,
      speed: 0.002 + Math.random() * 0.004,
      dist: 0.34 + Math.random() * 0.28,
      size: 2 + Math.random() * 3,
    });
  }
}
function drawHaloParticlesCfg(w, h, c1, c2) {
  ensureVisParticles();
  const data = state.analyserData;
  const cx = w / 2, cy = h / 2;
  const minDim = Math.min(w, h);
  visParticles.forEach((p, i) => {
    p.angle += p.speed;
    const v = data[(i * 3) % data.length] / 255;
    const r = minDim * (p.dist + v * 0.12);
    const x = cx + Math.cos(p.angle) * r;
    const y = cy + Math.sin(p.angle) * r;
    const size = p.size + v * 6;
    const color = i % 2 === 0 ? c1 : c2;
    const grad = fullVisCtx.createRadialGradient(x, y, 0, x, y, size * 2);
    grad.addColorStop(0, hexToRgba(color, 0.9));
    grad.addColorStop(1, hexToRgba(color, 0));
    fullVisCtx.fillStyle = grad;
    fullVisCtx.beginPath();
    fullVisCtx.arc(x, y, size * 2, 0, Math.PI * 2);
    fullVisCtx.fill();
  });
}

/* =========================================================
   Player logic
   ========================================================= */
function currentSong() { return state.queue.length ? songById(state.queue[state.currentIndex]) : null; }

function playQueue(ids, startIndex = 0) {
  if (!ids || !ids.length) return;
  stopSynth();
  stopTicker();
  state.queue = ids.slice();
  state.currentIndex = startIndex;
  loadCurrent();
  play();
}

function loadCurrent() {
  const song = currentSong();
  if (!song) return;
  state.duration = song.dur;
  state.elapsed = 0;
  updateNowPlayingUI(song);
  updateProgressUI();
  renderUpNext();
  registerPlay(song);
}

// Counts a play the moment a track becomes current (matches how "Most
// Played" is expected to behave: each track load counts once, resuming
// from pause does not). Optimistic locally so ranking updates instantly;
// the RPC bumps the real column so it persists and is visible to everyone.
function registerPlay(song) {
  song.playCount = (song.playCount || 0) + 1;
  supabase.rpc("increment_play_count", { song_id: song.id })
    .then(({ error }) => { if (error) console.warn("Play count update skipped:", error.message); });
  refreshTrackStats(song);
}

// A "view" is a song being displayed in a list (home/library/search/etc),
// counted at most once per song per browser session (sessionStorage-backed)
// so scrolling a list back into view or re-rendering doesn't inflate it.
const VIEWED_SESSION_KEY = "audiophile_viewed_session";
function loadViewedSession() {
  try { return new Set(JSON.parse(sessionStorage.getItem(VIEWED_SESSION_KEY) || "[]")); }
  catch { return new Set(); }
}
state.viewedThisSession = loadViewedSession();

function registerView(song) {
  if (state.viewedThisSession.has(song.id)) return;
  state.viewedThisSession.add(song.id);
  sessionStorage.setItem(VIEWED_SESSION_KEY, JSON.stringify([...state.viewedThisSession]));
  song.viewCount = (song.viewCount || 0) + 1;
  supabase.rpc("increment_view_count", { song_id: song.id })
    .then(({ error }) => { if (error) console.warn("View count update skipped:", error.message); });
  refreshTrackStats(song);
}

function updateNowPlayingUI(song) {
  const album = (state.dbAlbums || []).find(a => a.id === song.albumId);
  const photo = state.artistPhotos.get(song.artist);
  const artStyle = artCSS(album?.cover_url || photo, song.c1, song.c2);
  document.getElementById("miniArt").setAttribute("style", artStyle);
  document.getElementById("miniTitle").textContent = song.title;
  document.getElementById("miniArtist").textContent = song.artist;
  document.getElementById("fullArt").setAttribute("style", artStyle);
  document.getElementById("fullTitle").textContent = song.title;
  document.getElementById("fullArtist").textContent = song.artist;
  document.getElementById("timeTotal").textContent = "-" + fmtTime(song.dur);
  document.getElementById("miniPlayer").classList.remove("hidden");
  updateFullLikeIcon();
  refreshPlayingHighlights();
  updateMediaSessionMetadata(song);
}

/* =========================================================
   Media Session — lock-screen / notification playback controls
   ========================================================= */
// Renders each song's gradient as a small PNG so lock-screen /
// notification-shade artwork isn't blank. Cached per song since it's
// pure function of c1/c2 and gets requested again on every metadata
// update (track progress, like, etc. all funnel through here).
const artworkCache = new Map();
function artworkDataUrl(song) {
  const key = `${song.c1}|${song.c2}`;
  if (artworkCache.has(key)) return artworkCache.get(key);
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, song.c1);
  grad.addColorStop(1, song.c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const url = canvas.toDataURL("image/png");
  artworkCache.set(key, url);
  return url;
}

function updateMediaSessionMetadata(song) {
  if (!("mediaSession" in navigator)) return;
  const artwork = artworkDataUrl(song);
  navigator.mediaSession.metadata = new MediaMetadata({
    title: song.title,
    artist: song.artist,
    album: siteSettings?.site_name || "Audiophile",
    artwork: [
      { src: artwork, sizes: "512x512", type: "image/png" },
    ],
  });
}

// Registered once at startup — wires the OS/lock-screen/notification
// media controls (play, pause, previous, next) straight to the same
// functions the on-screen buttons use.
function setupMediaSession() {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.setActionHandler("play", () => { if (!state.isPlaying) play(); });
  navigator.mediaSession.setActionHandler("pause", () => { if (state.isPlaying) pause(); });
  navigator.mediaSession.setActionHandler("previoustrack", prevTrack);
  navigator.mediaSession.setActionHandler("nexttrack", nextTrack);
  // Some browsers (mobile Chrome/Safari) show a scrubber on the lock
  // screen driven by this rather than the play/pause state alone.
  try {
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (details.seekTime == null) return;
      state.elapsed = details.seekTime;
      const song = currentSong();
      if (song?.audioUrl) document.getElementById("realAudioEl").currentTime = details.seekTime;
      updateProgressUI();
    });
  } catch { /* seekto isn't supported everywhere */ }
}

function updateMediaSessionPlaybackState() {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.playbackState = state.isPlaying ? "playing" : "paused";
}

function updateMediaSessionPosition() {
  if (!("mediaSession" in navigator) || !navigator.mediaSession.setPositionState) return;
  if (!state.duration || !Number.isFinite(state.duration)) return;
  try {
    navigator.mediaSession.setPositionState({
      duration: state.duration,
      playbackRate: 1,
      position: Math.min(state.elapsed, state.duration),
    });
  } catch { /* throws if called with stale/out-of-range values mid-track-change */ }
}

// Mobile browsers can suspend the shared AudioContext when the tab is
// backgrounded/locked to save power; resume it the moment the page is
// visible again so playback (routed through Web Audio for the EQ/
// visualizer) doesn't come back silent.
function bindBackgroundPlaybackResume() {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && state.isPlaying && state.ctx?.state === "suspended") {
      state.ctx.resume();
    }
  });
}

function updateFullLikeIcon() {
  const song = currentSong();
  const btn = document.getElementById("likeBtn");
  if (!song) { btn.classList.remove("liked"); return; }
  btn.classList.toggle("liked", state.liked.has(song.id));
  const path = document.querySelector("#likeIcon path");
  if (path) {
    if (state.liked.has(song.id)) { path.style.fill = "var(--pink)"; path.style.stroke = "var(--pink)"; }
    else { path.style.fill = "none"; path.style.stroke = "currentColor"; }
  }
}

function updatePlayButtons() {
  const html = state.isPlaying ? PAUSE_PATH : PLAY_PATH;
  document.querySelector("#miniPlay svg").innerHTML = html;
  document.getElementById("fullPlayIcon").innerHTML = html;
}

function updateProgressUI() {
  const pct = state.duration ? (state.elapsed / state.duration) * 100 : 0;
  document.getElementById("miniProgressFill").style.width = pct + "%";
  document.getElementById("progressFill").style.width = pct + "%";
  document.getElementById("progressHandle").style.left = pct + "%";
  document.getElementById("timeElapsed").textContent = fmtTime(state.elapsed);
  document.getElementById("timeTotal").textContent = "-" + fmtTime(Math.max(0, state.duration - state.elapsed));
  updateMediaSessionPosition();
}

function startTicker() {
  stopTicker();
  state.tickTimer = setInterval(() => {
    if (state.seeking) return;
    const song = currentSong();
    if (song && song.audioUrl) {
      state.elapsed = document.getElementById("realAudioEl").currentTime || 0;
    } else {
      state.elapsed += 0.25;
      if (state.elapsed >= state.duration) {
        if (state.repeat) { state.elapsed = 0; }
        else { nextTrack(); return; }
      }
    }
    updateProgressUI();
  }, 250);
}
function stopTicker() { if (state.tickTimer) { clearInterval(state.tickTimer); state.tickTimer = null; } }

function play() {
  const song = currentSong();
  if (!song) return;
  state.isPlaying = true;
  startSynth(song);
  startTicker();
  updatePlayButtons();
  refreshPlayingHighlights();
  updateMediaSessionPlaybackState();
}
function pause() {
  state.isPlaying = false;
  stopSynth();
  stopTicker();
  updatePlayButtons();
  refreshPlayingHighlights();
  updateMediaSessionPlaybackState();
}
function togglePlay() { if (!state.queue.length) return; state.isPlaying ? pause() : play(); }

function goTo(index) {
  stopSynth();
  state.currentIndex = index;
  loadCurrent();
  if (state.isPlaying) startSynth(currentSong());
}

function nextTrack() {
  if (!state.queue.length) return;
  let idx;
  if (state.shuffle && state.queue.length > 1) {
    do { idx = Math.floor(Math.random() * state.queue.length); } while (idx === state.currentIndex);
  } else {
    idx = (state.currentIndex + 1) % state.queue.length;
  }
  goTo(idx);
}
function prevTrack() {
  if (!state.queue.length) return;
  if (state.elapsed > 3) {
    state.elapsed = 0;
    const song = currentSong();
    if (song && song.audioUrl) document.getElementById("realAudioEl").currentTime = 0;
    updateProgressUI();
    return;
  }
  const idx = (state.currentIndex - 1 + state.queue.length) % state.queue.length;
  goTo(idx);
}
function playIndexInQueue(idx) {
  if (idx < 0) return;
  const wasPlaying = state.isPlaying;
  state.isPlaying = true;
  goTo(idx);
  if (!wasPlaying) startTicker();
  updatePlayButtons();
}

function renderUpNext() {
  const rest = state.queue.filter((id, i) => i !== state.currentIndex);
  renderTrackList(document.getElementById("upNextList"), rest, { compact: true, mode: "jump" });
}

/* =========================================================
   Full player + seeking
   ========================================================= */
function openFullPlayer() {
  if (!state.queue.length) return;
  document.getElementById("fullPlayer").classList.add("open");
  renderUpNext();
  sizeVisCanvases();
}
function closeFullPlayer() { document.getElementById("fullPlayer").classList.remove("open"); }

/* Apple Music-style drag handle: grab it to swipe the sheet down and dismiss */
function bindSwipeToDismiss() {
  const sheet = document.getElementById("fullPlayer");
  const handle = document.querySelector(".full-player-handle");
  if (!handle) return;
  let startY = 0, deltaY = 0, dragging = false;

  function onMove(e) {
    if (!dragging) return;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    deltaY = Math.max(0, y - startY);
    sheet.style.transform = `translateY(${deltaY}px)`;
  }
  function onUp() {
    if (!dragging) return;
    dragging = false;
    sheet.style.transition = "";
    sheet.style.transform = "";
    if (deltaY > 120) closeFullPlayer();
    deltaY = 0;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
  }
  handle.addEventListener("pointerdown", (e) => {
    dragging = true;
    startY = e.clientY;
    deltaY = 0;
    sheet.style.transition = "none";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  });
}

function seekFromEvent(e) {
  const rect = document.getElementById("progressTrack").getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  let pct = (clientX - rect.left) / rect.width;
  pct = Math.min(1, Math.max(0, pct));
  state.elapsed = pct * state.duration;
  const song = currentSong();
  if (song && song.audioUrl) document.getElementById("realAudioEl").currentTime = state.elapsed;
  updateProgressUI();
}

function bindRealAudio() {
  document.getElementById("realAudioEl").addEventListener("ended", () => {
    const song = currentSong();
    if (!song || !song.audioUrl) return;
    if (state.repeat) {
      const el = document.getElementById("realAudioEl");
      el.currentTime = 0;
      el.play().catch(() => {});
      state.elapsed = 0;
    } else {
      nextTrack();
    }
  });
}

/* =========================================================
   Theme (light/dark toggle, available after login)
   ========================================================= */
const SUN_PATH = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
const MOON_PATH = '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>';

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem("audiophile_theme", theme);
  const path = theme === "dark" ? MOON_PATH : SUN_PATH;
  ["themeIconDesktop", "themeIconMobile"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = path;
  });
}
function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  applyTheme(current === "dark" ? "light" : "dark");
}
function bindThemeToggle() {
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
  document.getElementById("themeToggleDesktop").addEventListener("click", toggleTheme);
  document.getElementById("themeToggleMobile").addEventListener("click", toggleTheme);
}

/* =========================================================
   Login (Supabase Auth — email + password)
   ========================================================= */
let authMode = "signin"; // "signin" | "signup"

function userFromAuthUser(authUser) {
  if (!authUser) return null;
  return {
    id: authUser.id,
    email: authUser.email,
    name: authUser.user_metadata?.name || authUser.email,
    isAdmin: authUser.app_metadata?.role === "admin",
  };
}
function setAdminNavVisibility(isAdmin) {
  document.getElementById("adminNavSidebar").hidden = !isAdmin;
  document.getElementById("adminNavBottom").hidden = !isAdmin;
  positionBottomNavIndicator();
  // A non-admin who was on the admin page (e.g. an admin's session expired,
  // or someone forced setView("admin") from the console) gets bounced out.
  if (!isAdmin && state.view === "admin") setView("home");
}
function applyUserToUI(user) {
  const initial = (user.name || user.email || "?").trim().charAt(0).toUpperCase() || "?";
  document.getElementById("profileName").textContent = user.name || user.email;
  document.getElementById("profileAvatar").textContent = initial;
  document.getElementById("adminBadge").hidden = !user.isAdmin;
  const btn = document.getElementById("logoutBtn");
  btn.textContent = "Log out";
  btn.dataset.mode = "logout";

  state.isAdmin = !!user.isAdmin;
  setAdminNavVisibility(state.isAdmin);
  document.getElementById("loginBtnSidebar").hidden = true;
  document.getElementById("loginBtnMobile").hidden = true;

  const userChanged = state.userId !== user.id;
  state.userId = user.id;
  document.getElementById("newPlaylistBtn").hidden = false;
  if (userChanged) {
    loadUserPlaylists();
    loadArtistBios();
  }
}
function applyGuestToUI() {
  document.getElementById("profileName").textContent = "Guest";
  document.getElementById("profileAvatar").textContent = "G";
  document.getElementById("adminBadge").hidden = true;
  const btn = document.getElementById("logoutBtn");
  btn.textContent = "Sign in";
  btn.dataset.mode = "signin";

  state.isAdmin = false;
  setAdminNavVisibility(false);
  document.getElementById("loginBtnSidebar").hidden = false;
  document.getElementById("loginBtnMobile").hidden = false;

  state.userId = null;
  state.userPlaylists = [];
  document.getElementById("newPlaylistBtn").hidden = true;
  if (state.view === "library") renderLibrary();
}
function showApp() {
  document.getElementById("loginScreen").classList.remove("open");
}
function showLogin() {
  document.getElementById("loginScreen").classList.add("open");
}
function showLoginError(message) {
  const el = document.getElementById("loginError");
  el.textContent = message;
  el.hidden = !message;
}
function setAuthMode(mode) {
  authMode = mode;
  const isSignUp = mode === "signup";
  document.getElementById("loginHeading").textContent = isSignUp ? "Create your account" : "Welcome back";
  document.getElementById("loginSub").textContent = isSignUp ? "Sign up to start listening." : "Sign in to start listening.";
  document.getElementById("loginNameField").hidden = !isSignUp;
  document.getElementById("loginName").required = isSignUp;
  document.getElementById("loginSubmitBtn").textContent = isSignUp ? "Sign up" : "Sign in";
  document.getElementById("loginToggleText").textContent = isSignUp ? "Already have an account?" : "Don't have an account?";
  document.getElementById("loginToggleBtn").textContent = isSignUp ? "Sign in" : "Sign up";
  showLoginError("");
}
function bindLogin() {
  applyGuestToUI();
  document.getElementById("loginToggleBtn").addEventListener("click", () => {
    setAuthMode(authMode === "signup" ? "signin" : "signup");
  });
  document.getElementById("closeLoginBtn").addEventListener("click", showApp);
  document.getElementById("loginScreen").addEventListener("click", (e) => {
    if (e.target.id === "loginScreen") showApp();
  });
  [document.getElementById("loginBtnSidebar"), document.getElementById("loginBtnMobile")].forEach(btn => {
    btn.addEventListener("click", () => { setAuthMode("signin"); showLogin(); });
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.getElementById("loginScreen").classList.contains("open")) showApp();
  });
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("loginName").value.trim();
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    if (!email || !password) return;
    showLoginError("");
    const submitBtn = document.getElementById("loginSubmitBtn");
    submitBtn.disabled = true;
    try {
      if (authMode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password, options: { data: { name } },
        });
        if (error) { showLoginError(error.message); return; }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) { showLoginError(error.message); return; }
      }
    } finally {
      submitBtn.disabled = false;
    }
  });
  document.getElementById("logoutBtn").addEventListener("click", () => {
    if (document.getElementById("logoutBtn").dataset.mode === "signin") showLogin();
    else supabase.auth.signOut();
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    const user = userFromAuthUser(session?.user);
    if (user) { applyUserToUI(user); showApp(); } else { applyGuestToUI(); }
  });
}

/* =========================================================
   Upload Song (admin only — persisted via Supabase Storage + DB)
   ========================================================= */
const UPLOAD_PALETTE = [
  ["#8b5cf6", "#ec4899"], ["#22d3ee", "#3b82f6"], ["#f59e0b", "#ef4444"],
  ["#34d399", "#6366f1"], ["#f472b6", "#a855f7"],
];
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20MB safety cap
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB safety cap for cover/singer photos

// Uploads an artist/album photo to the public "covers" bucket and
// returns its public URL, or null if there was nothing to upload.
async function uploadCoverImage(folder, file) {
  if (!file) return { url: null, error: null };
  const path = `${folder}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
  const { error } = await supabase.storage.from("covers").upload(path, file, { cacheControl: "3600" });
  if (error) { console.warn("Photo upload skipped:", error.message); return { url: null, error: error.message }; }
  return { url: supabase.storage.from("covers").getPublicUrl(path).data.publicUrl, error: null };
}

function openUpload() {
  if (!state.isAdmin) return;
  document.getElementById("uploadError").hidden = true;
  document.getElementById("uploadSuccess").hidden = true;
  document.getElementById("uploadProgressRow").hidden = true;
  document.getElementById("uploadForm").reset();
  renderUploadFileList([]);
  document.getElementById("uploadArtistPhotoPreview").hidden = true;
  document.getElementById("uploadAlbumCoverPreview").hidden = true;
  document.getElementById("uploadOverlay").classList.add("open");
}
function closeUpload() { document.getElementById("uploadOverlay").classList.remove("open"); }

// supabase-js's storage upload() runs on fetch, which has no upload-progress
// event in the browser — so we hit the Storage REST endpoint directly via
// XMLHttpRequest to get real byte-level progress during the upload.
async function uploadFileWithProgress(path, file, onProgress) {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token || supabaseKey;
  const url = `${supabaseUrl}/storage/v1/object/songs/${path}`;
  const form = new FormData();
  form.append("cacheControl", "3600");
  form.append("", file);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url, true);
    xhr.setRequestHeader("apikey", supabaseKey);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve();
      } else {
        let message = "Upload failed. Please try again.";
        try { message = JSON.parse(xhr.responseText).message || message; } catch { /* non-JSON error body */ }
        reject(new Error(message));
      }
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(form);
  });
}

// Used when multiple files are uploaded in one batch: each song's title
// comes from its filename rather than the (single) title field.
function titleFromFilename(name) {
  return name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ").trim();
}

// Reads a file's duration via a throwaway <audio> probe. Never hangs
// forever: some browsers/codecs never fire loadedmetadata (or report
// Infinity for it), so this always resolves within ~4s with a fallback.
function probeDuration(file) {
  return new Promise((resolve) => {
    const probeUrl = URL.createObjectURL(file);
    const probe = new Audio();
    probe.preload = "metadata";
    probe.src = probeUrl;
    let settled = false;
    const finish = (rawDuration) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(probeUrl);
      resolve(Number.isFinite(rawDuration) && rawDuration > 0 ? Math.round(rawDuration) : 180);
    };
    probe.addEventListener("loadedmetadata", () => finish(probe.duration));
    probe.addEventListener("error", () => finish(NaN));
    setTimeout(() => finish(NaN), 4000);
  });
}

function songFromRow(row) {
  return {
    id: row.id, title: row.title, artist: row.artist, dur: row.duration,
    genre: row.genre, c1: row.c1, c2: row.c2, audioUrl: row.audio_url,
    albumId: row.album_id || null,
    createdAt: row.created_at ? Date.parse(row.created_at) : Date.now(),
    playCount: row.play_count || 0,
    likeCount: row.like_count || 0,
    viewCount: row.view_count || 0,
  };
}

function addSongToCatalog(song) {
  if (SONGS.some(s => s.id === song.id)) return;
  SONGS.push(song);
}

async function loadSongsFromDB() {
  const { data, error } = await supabase
    .from("songs")
    .select("*")
    .order("created_at", { ascending: false });
  if (!error && data && data.length) {
    data.forEach(row => addSongToCatalog(songFromRow(row)));
    renderHome();
    if (state.view === "library") renderLibrary();
    if (state.view === "admin") renderManageSongs();
    renderSidePlaylists();
  }
  // Runs after the DB catalog is in, so a shared link to an uploaded
  // song can actually be found by id.
  handleSharedSongLink();
}

/* =========================================================
   Artists (bios) + Albums (grouping) — public, read for everyone
   ========================================================= */
async function loadArtistBios() {
  const { data, error } = await supabase.from("artists").select("name, bio, photo_url");
  if (error || !data) return;
  state.artistBios = new Map(data.filter(a => a.bio).map(a => [a.name, a.bio]));
  state.artistPhotos = new Map(data.filter(a => a.photo_url).map(a => [a.name, a.photo_url]));
  state.artistNames = data.map(a => a.name);
  if (state.view === "library") renderLibrary();
  if (state.view === "admin") renderManageSongs();
  renderHome();
  renderUploadDatalists();
}

async function loadDBAlbums() {
  const { data, error } = await supabase
    .from("albums")
    .select("*")
    .order("created_at", { ascending: false });
  state.dbAlbums = error ? [] : (data || []);
  renderHome();
  if (state.view === "library") renderLibrary();
  if (state.view === "admin") renderManageAlbums();
  renderUploadDatalists();
}

/* =========================================================
   Duplicate prevention (songs / albums / artists)
   ========================================================= */
// Reuses an existing artist's exact casing instead of creating a
// near-duplicate row like "nova ray" next to "Nova Ray".
function resolveArtistName(input) {
  const trimmed = input.trim();
  const match = state.artistNames.find(n => n.toLowerCase() === trimmed.toLowerCase());
  return match || trimmed;
}
function findExistingAlbum(title, artist, excludeId = null) {
  const t = title.trim().toLowerCase(), a = artist.trim().toLowerCase();
  return (state.dbAlbums || []).find(x =>
    x.id !== excludeId && x.title.toLowerCase() === t && x.artist.toLowerCase() === a) || null;
}
function findExistingSong(title, artist, excludeId = null) {
  const t = title.trim().toLowerCase(), a = artist.trim().toLowerCase();
  return SONGS.find(s =>
    s.id !== excludeId && s.title.toLowerCase() === t && s.artist.toLowerCase() === a) || null;
}
// Postgres unique_violation — the DB-level backstop behind the
// client-side checks above, in case of a race between two admins.
function isDuplicateError(error) { return error?.code === "23505"; }

function renderUploadDatalists() {
  const artistList = document.getElementById("artistDatalist");
  const albumList = document.getElementById("albumDatalist");
  if (artistList) artistList.innerHTML = state.artistNames.map(n => `<option value="${n}">`).join("");
  if (albumList) albumList.innerHTML = (state.dbAlbums || []).map(a => `<option value="${a.title}">`).join("");
}

/* =========================================================
   User playlists — private per signed-in user
   ========================================================= */
async function loadUserPlaylists() {
  if (!state.userId) return;
  const { data, error } = await supabase
    .from("playlists")
    .select("*")
    .eq("user_id", state.userId)
    .order("created_at", { ascending: false });
  state.userPlaylists = error ? [] : (data || []);
  if (state.view === "library") renderLibrary();
  renderSidePlaylists();
}

async function createPlaylist(name) {
  const [c1, c2] = UPLOAD_PALETTE[Math.floor(Math.random() * UPLOAD_PALETTE.length)];
  const { data, error } = await supabase
    .from("playlists")
    .insert({ user_id: state.userId, name, c1, c2 })
    .select()
    .single();
  if (error) throw error;
  state.userPlaylists.unshift(data);
  if (state.view === "library") renderLibrary();
  renderSidePlaylists();
  return data;
}

async function openUserPlaylistDetail(playlist) {
  const { data, error } = await supabase
    .from("playlist_songs")
    .select("song_id")
    .eq("playlist_id", playlist.id)
    .order("added_at", { ascending: false });
  const songIds = error ? [] : data.map(r => r.song_id).filter(id => songById(id));
  openDetail({ name: playlist.name, sub: `${songIds.length} song${songIds.length === 1 ? "" : "s"}`, c1: playlist.c1, c2: playlist.c2, songIds }, "Playlist");
}

async function addSongToPlaylist(playlistId, songId) {
  const { error } = await supabase
    .from("playlist_songs")
    .upsert({ playlist_id: playlistId, song_id: songId }, { onConflict: "playlist_id,song_id" });
  if (error) throw error;
}

function openAddToPlaylist(songId) {
  if (!state.userId) { setAuthMode("signin"); showLogin(); return; }
  state.pendingAddSongId = songId;
  const song = songById(songId);
  document.getElementById("addToPlaylistSongTitle").textContent = song ? song.title : "Song";
  renderPlaylistPicker();
  document.getElementById("addToPlaylistOverlay").classList.add("open");
}

function renderPlaylistPicker() {
  const list = document.getElementById("playlistPickerList");
  if (!state.userPlaylists.length) {
    list.innerHTML = '<p class="empty-state">No playlists yet — create one below.</p>';
    return;
  }
  list.innerHTML = state.userPlaylists.map(p => `
    <button class="playlist-picker-item" data-playlist-id="${p.id}">
      <span class="lib-art" style="background:${gradientCSS(p.c1, p.c2)}"></span>
      <span class="lib-title">${p.name}</span>
      <span class="picker-check">${ICON.checkmark}</span>
    </button>`).join("");
  list.querySelectorAll("[data-playlist-id]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const playlistId = Number(btn.dataset.playlistId);
      btn.disabled = true;
      try {
        await addSongToPlaylist(playlistId, state.pendingAddSongId);
        btn.classList.add("has-song");
      } catch (err) {
        console.error("Add to playlist failed:", err);
      } finally {
        btn.disabled = false;
      }
    });
  });
}

function bindNewPlaylist() {
  const overlay = document.getElementById("newPlaylistOverlay");
  const open = () => { document.getElementById("newPlaylistError").hidden = true; overlay.classList.add("open"); };
  const close = () => overlay.classList.remove("open");

  document.getElementById("newPlaylistBtn").addEventListener("click", open);
  document.getElementById("playlistPickerNewBtn").addEventListener("click", () => {
    document.getElementById("addToPlaylistOverlay").classList.remove("open");
    open();
  });
  document.getElementById("closeNewPlaylist").addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target.id === "newPlaylistOverlay") close(); });

  document.getElementById("newPlaylistForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById("newPlaylistName");
    const name = nameInput.value.trim();
    const errEl = document.getElementById("newPlaylistError");
    errEl.hidden = true;
    if (!name) return;
    const submitBtn = document.getElementById("newPlaylistSubmitBtn");
    submitBtn.disabled = true;
    try {
      const playlist = await createPlaylist(name);
      nameInput.value = "";
      close();
      // If this playlist was created from the add-to-playlist picker, finish that flow.
      if (state.pendingAddSongId != null) {
        await addSongToPlaylist(playlist.id, state.pendingAddSongId);
        state.pendingAddSongId = null;
      }
    } catch (err) {
      errEl.textContent = err?.message || "Couldn't create that playlist.";
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });
}

function bindAddToPlaylist() {
  const overlay = document.getElementById("addToPlaylistOverlay");
  document.getElementById("closeAddToPlaylist").addEventListener("click", () => overlay.classList.remove("open"));
  overlay.addEventListener("click", (e) => { if (e.target.id === "addToPlaylistOverlay") overlay.classList.remove("open"); });
}

function renderUploadFileList(files) {
  const list = document.getElementById("uploadFileList");
  if (files.length <= 1) { list.hidden = true; list.innerHTML = ""; return; }
  list.hidden = false;
  list.innerHTML = files.map(f => `<li><span>${titleFromFilename(f.name)}</span><span class="file-status">queued</span></li>`).join("");
}

function bindPhotoPreview(inputId, previewId) {
  document.getElementById(inputId).addEventListener("change", (e) => {
    const file = e.target.files[0];
    const preview = document.getElementById(previewId);
    if (!file) { preview.hidden = true; preview.src = ""; return; }
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
  });
}

function bindUpload() {
  const genreSelect = document.getElementById("uploadGenre");
  genreSelect.innerHTML = GENRES.filter(g => g.name !== "Podcasts")
    .map(g => `<option value="${g.name}">${g.name}</option>`).join("");

  document.getElementById("uploadSongBtn").addEventListener("click", openUpload);
  document.getElementById("closeUpload").addEventListener("click", closeUpload);
  document.getElementById("uploadOverlay").addEventListener("click", (e) => {
    if (e.target.id === "uploadOverlay") closeUpload();
  });
  document.getElementById("uploadFile").addEventListener("change", (e) => {
    renderUploadFileList([...e.target.files]);
  });
  bindPhotoPreview("uploadArtistPhoto", "uploadArtistPhotoPreview");
  bindPhotoPreview("uploadAlbumCover", "uploadAlbumCoverPreview");

  document.getElementById("uploadForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("uploadError");
    errEl.hidden = true;
    const titleInput = document.getElementById("uploadTitle").value.trim();
    const artistInput = document.getElementById("uploadArtist").value.trim();
    const genre = document.getElementById("uploadGenre").value;
    const albumTitle = document.getElementById("uploadAlbum").value.trim();
    const files = [...document.getElementById("uploadFile").files];
    const artistPhotoFile = document.getElementById("uploadArtistPhoto").files[0] || null;
    const albumCoverFile = document.getElementById("uploadAlbumCover").files[0] || null;

    if (!artistInput || !files.length) {
      errEl.textContent = !files.length ? "Please choose at least one audio file." : "Artist is required.";
      errEl.hidden = false;
      return;
    }
    if (files.length === 1 && !titleInput) {
      errEl.textContent = "Song title is required.";
      errEl.hidden = false;
      return;
    }
    const oversize = files.find(f => f.size > MAX_UPLOAD_BYTES);
    if (oversize) {
      errEl.textContent = `"${oversize.name}" is too large (20MB max).`;
      errEl.hidden = false;
      return;
    }
    const oversizeImage = [artistPhotoFile, albumCoverFile].find(f => f && f.size > MAX_IMAGE_BYTES);
    if (oversizeImage) {
      errEl.textContent = `"${oversizeImage.name}" is too large (5MB max for photos).`;
      errEl.hidden = false;
      return;
    }

    const artist = resolveArtistName(artistInput);
    const submitBtn = document.getElementById("uploadSubmitBtn");
    const progressRow = document.getElementById("uploadProgressRow");
    const progressFill = document.getElementById("uploadProgressFill");
    const progressPct = document.getElementById("uploadProgressPct");
    const successEl = document.getElementById("uploadSuccess");
    const rows = document.getElementById("uploadFileList").querySelectorAll("li");
    successEl.hidden = true;
    progressFill.style.width = "0%";
    progressPct.textContent = "0%";
    progressRow.hidden = false;
    submitBtn.disabled = true;

    const setRowStatus = (i, cls, text) => {
      const row = rows[i];
      if (!row) return;
      row.className = cls;
      row.querySelector(".file-status").textContent = text;
    };

    if (artistPhotoFile || albumCoverFile) submitBtn.textContent = "Uploading photos…";
    const [artistPhotoResult, albumCoverResult] = await Promise.all([
      uploadCoverImage("artists", artistPhotoFile),
      uploadCoverImage("albums", albumCoverFile),
    ]);
    const artistPhotoUrl = artistPhotoResult.url;
    const albumCoverUrl = albumCoverResult.url;
    const photoWarning = artistPhotoResult.error || albumCoverResult.error
      ? "Song uploaded, but the photo couldn't be saved (photo storage isn't set up yet)."
      : null;

    // Resolve (or create) the one shared album for the whole batch — not
    // once per file, so uploading 5 tracks for the same album doesn't
    // create 5 duplicate album rows.
    let albumId = null;
    if (albumTitle) {
      const existing = findExistingAlbum(albumTitle, artist);
      if (existing) {
        albumId = existing.id;
        if (albumCoverUrl) {
          const { data: updated } = await supabase
            .from("albums").update({ cover_url: albumCoverUrl }).eq("id", albumId).select().single();
          if (updated) {
            const idx = state.dbAlbums.findIndex(a => a.id === albumId);
            if (idx > -1) state.dbAlbums[idx] = updated;
          }
        }
      } else {
        const [ac1, ac2] = UPLOAD_PALETTE[Math.floor(Math.random() * UPLOAD_PALETTE.length)];
        const { data: albumRow, error: albumError } = await supabase
          .from("albums").insert({ title: albumTitle, artist, c1: ac1, c2: ac2, cover_url: albumCoverUrl }).select().single();
        if (!albumError) {
          albumId = albumRow.id;
          state.dbAlbums.unshift(albumRow);
        } else if (isDuplicateError(albumError)) {
          // Lost a race with another admin inserting the same album —
          // pick up their row instead of failing the whole batch.
          await loadDBAlbums();
          const raced = findExistingAlbum(albumTitle, artist);
          albumId = raced ? raced.id : null;
        } else {
          console.warn("Album creation skipped:", albumError.message);
        }
      }
    }

    // Keep the artists table in sync so artist pages have a real row to
    // attach a bio (and now photo) to; ignore failures (e.g. RLS on a
    // non-admin retry) since this is a nice-to-have, not required for
    // the upload itself.
    supabase.from("artists")
      .upsert({ name: artist, ...(artistPhotoUrl ? { photo_url: artistPhotoUrl } : {}) }, { onConflict: "name" })
      .then(({ error }) => {
        if (error) console.warn("Artist upsert skipped:", error.message);
        else if (artistPhotoUrl) state.artistPhotos.set(artist, artistPhotoUrl);
      });

    let uploaded = 0, skipped = 0, failed = 0, lastSongId = null;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const title = files.length === 1 ? titleInput : titleFromFilename(file.name);
      submitBtn.textContent = files.length === 1 ? "Uploading… 0%" : `Uploading ${i + 1} of ${files.length}…`;

      if (findExistingSong(title, artist)) {
        setRowStatus(i, "skipped", "already exists");
        skipped++;
        continue;
      }

      try {
        const dur = await probeDuration(file);
        const path = `${Date.now()}_${i}_${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
        await uploadFileWithProgress(path, file, (pct) => {
          progressFill.style.width = pct + "%";
          progressPct.textContent = pct + "%";
          if (files.length === 1) submitBtn.textContent = `Uploading… ${pct}%`;
          setRowStatus(i, "", `${pct}%`);
        });

        const { data: { publicUrl } } = supabase.storage.from("songs").getPublicUrl(path);
        const [c1, c2] = UPLOAD_PALETTE[Math.floor(Math.random() * UPLOAD_PALETTE.length)];

        const { data: row, error: insertError } = await supabase
          .from("songs")
          .insert({ title, artist, genre, duration: dur, c1, c2, audio_url: publicUrl, album_id: albumId })
          .select()
          .single();
        if (insertError) {
          if (isDuplicateError(insertError)) {
            setRowStatus(i, "skipped", "already exists");
            skipped++;
            supabase.storage.from("songs").remove([path]).then(() => {});
            continue;
          }
          throw insertError;
        }

        const song = songFromRow(row);
        addSongToCatalog(song);
        lastSongId = song.id;
        uploaded++;
        setRowStatus(i, "done", "done");
      } catch (err) {
        console.error("Upload failed:", file.name, err);
        setRowStatus(i, "failed", "failed");
        failed++;
      }
    }

    renderHome();
    if (state.view === "library") renderLibrary();
    if (state.view === "admin") renderManageSongs();
    renderSidePlaylists();
    renderUploadDatalists();
    if (lastSongId != null) playQueue([lastSongId], 0);

    progressRow.hidden = true;
    submitBtn.disabled = false;
    submitBtn.textContent = "Upload & Play";

    if (!uploaded && !skipped) {
      errEl.textContent = failed ? "Upload failed. Please try again." : "No files were uploaded.";
      errEl.hidden = false;
      return;
    }

    const parts = [`${uploaded} uploaded`];
    if (skipped) parts.push(`${skipped} skipped (already exist)`);
    if (failed) parts.push(`${failed} failed`);
    successEl.textContent = parts.join(", ") + "." + (photoWarning ? ` ${photoWarning}` : "");
    successEl.hidden = false;

    setTimeout(() => {
      document.getElementById("uploadForm").reset();
      renderUploadFileList([]);
      successEl.hidden = true;
      closeUpload();
    }, 1800);
  });
}

/* =========================================================
   Manage Songs & Albums (admin only — edit/delete, everywhere)
   ========================================================= */
function dbSongs() { return SONGS; }

function manageSongRowHTML(song) {
  const album = (state.dbAlbums || []).find(a => a.id === song.albumId);
  const photo = state.artistPhotos.get(song.artist);
  return `<div class="manage-item">
    <div class="manage-art" style="${artCSS(album?.cover_url || photo, song.c1, song.c2)}"></div>
    <div>
      <p class="manage-title">${song.title}</p>
      <p class="manage-sub">${song.artist}${album ? " · " + album.title : ""}</p>
    </div>
    <button class="manage-edit-btn" data-edit-song="${song.id}" aria-label="Edit song" title="Edit">${ICON.edit}</button>
    <button class="manage-delete-btn" data-delete-song="${song.id}" aria-label="Delete song" title="Delete">${ICON.trash}</button>
  </div>`;
}

function renderManageSongs() {
  const list = document.getElementById("manageSongsList");
  if (!list) return;
  const songs = dbSongs();
  if (!songs.length) { list.innerHTML = '<p class="empty-state">No uploaded songs yet.</p>'; return; }
  list.innerHTML = songs.map(manageSongRowHTML).join("");
  list.querySelectorAll("[data-edit-song]").forEach(btn => {
    btn.addEventListener("click", () => openEditSong(Number(btn.dataset.editSong)));
  });
  list.querySelectorAll("[data-delete-song]").forEach(btn => {
    btn.addEventListener("click", () => confirmDeleteSong(Number(btn.dataset.deleteSong)));
  });
}

function manageAlbumRowHTML(album) {
  return `<div class="manage-item">
    <div class="manage-art" style="${artCSS(album.cover_url, album.c1, album.c2)}"></div>
    <div>
      <p class="manage-title">${album.title}</p>
      <p class="manage-sub">${album.artist}</p>
    </div>
    <button class="manage-edit-btn" data-edit-album="${album.id}" aria-label="Edit album" title="Edit">${ICON.edit}</button>
    <button class="manage-delete-btn" data-delete-album="${album.id}" aria-label="Delete album" title="Delete">${ICON.trash}</button>
  </div>`;
}

function renderManageAlbums() {
  const list = document.getElementById("manageAlbumsList");
  if (!list) return;
  const albums = state.dbAlbums || [];
  if (!albums.length) { list.innerHTML = '<p class="empty-state">No albums yet.</p>'; return; }
  list.innerHTML = albums.map(manageAlbumRowHTML).join("");
  list.querySelectorAll("[data-edit-album]").forEach(btn => {
    btn.addEventListener("click", () => openEditAlbum(Number(btn.dataset.editAlbum)));
  });
  list.querySelectorAll("[data-delete-album]").forEach(btn => {
    btn.addEventListener("click", () => confirmDeleteAlbum(Number(btn.dataset.deleteAlbum)));
  });
}

function removeSongFromCatalog(id) {
  if (currentSong()?.id === id) pause();
  const idx = SONGS.findIndex(s => s.id === id);
  if (idx > -1) SONGS.splice(idx, 1);
  const qIdx = state.queue.indexOf(id);
  if (qIdx > -1) {
    state.queue.splice(qIdx, 1);
    if (state.currentIndex > qIdx) state.currentIndex--;
  }
  state.liked.delete(id);
}

// getPublicUrl() (used at upload time) always shapes the URL as
// `.../object/public/songs/<path>` — reverse that to get the Storage
// object path back out so the file can be removed too.
function storagePathFromAudioUrl(url) {
  const marker = "/object/public/songs/";
  const i = url.indexOf(marker);
  return i > -1 ? url.slice(i + marker.length) : null;
}

async function confirmDeleteSong(id) {
  const song = songById(id);
  if (!song) return;
  if (!confirm(`Delete "${song.title}" by ${song.artist}? This can't be undone.`)) return;
  try {
    const { error } = await supabase.from("songs").delete().eq("id", id);
    if (error) throw error;
    const path = storagePathFromAudioUrl(song.audioUrl || "");
    if (path) {
      supabase.storage.from("songs").remove([path])
        .then(({ error: se }) => { if (se) console.warn("Storage cleanup skipped:", se.message); });
    }
    removeSongFromCatalog(id);
    saveLiked();
    renderManageSongs();
    renderHome();
    if (state.view === "library") renderLibrary();
    renderSidePlaylists();
  } catch (err) {
    console.error("Delete song failed:", err);
    alert(err?.message || "Could not delete song. Please try again.");
  }
}

async function confirmDeleteAlbum(id) {
  const album = (state.dbAlbums || []).find(a => a.id === id);
  if (!album) return;
  if (!confirm(`Delete the album "${album.title}"? Its songs stay in the catalog, unlinked.`)) return;
  try {
    const { error } = await supabase.from("albums").delete().eq("id", id);
    if (error) throw error;
    state.dbAlbums = state.dbAlbums.filter(a => a.id !== id);
    SONGS.forEach(s => { if (s.albumId === id) s.albumId = null; });
    renderHome();
    renderManageAlbums();
    renderManageSongs();
    if (state.view === "library") renderLibrary();
  } catch (err) {
    console.error("Delete album failed:", err);
    alert(err?.message || "Could not delete album. Please try again.");
  }
}

function openEditSong(id) {
  const song = songById(id);
  if (!song) return;
  document.getElementById("editSongError").hidden = true;
  document.getElementById("editSongSuccess").hidden = true;
  document.getElementById("editSongForm").dataset.songId = id;
  document.getElementById("editSongTitle").value = song.title;
  document.getElementById("editSongArtist").value = song.artist;
  document.getElementById("editSongGenre").value = song.genre;
  const album = (state.dbAlbums || []).find(a => a.id === song.albumId);
  document.getElementById("editSongAlbum").value = album ? album.title : "";
  document.getElementById("editSongArtistPhoto").value = "";
  document.getElementById("editSongAlbumCover").value = "";
  const artistPhotoPreview = document.getElementById("editSongArtistPhotoPreview");
  const photo = state.artistPhotos.get(song.artist);
  if (photo) { artistPhotoPreview.src = photo; artistPhotoPreview.hidden = false; }
  else artistPhotoPreview.hidden = true;
  const albumCoverPreview = document.getElementById("editSongAlbumCoverPreview");
  if (album?.cover_url) { albumCoverPreview.src = album.cover_url; albumCoverPreview.hidden = false; }
  else albumCoverPreview.hidden = true;
  document.getElementById("editSongOverlay").classList.add("open");
}
function closeEditSong() { document.getElementById("editSongOverlay").classList.remove("open"); }

function openEditAlbum(id) {
  const album = (state.dbAlbums || []).find(a => a.id === id);
  if (!album) return;
  document.getElementById("editAlbumError").hidden = true;
  document.getElementById("editAlbumSuccess").hidden = true;
  document.getElementById("editAlbumForm").dataset.albumId = id;
  document.getElementById("editAlbumTitle").value = album.title;
  document.getElementById("editAlbumArtist").value = album.artist;
  document.getElementById("editAlbumCover").value = "";
  const preview = document.getElementById("editAlbumCoverPreview");
  if (album.cover_url) {
    preview.src = album.cover_url;
    preview.hidden = false;
  } else {
    preview.hidden = true;
  }
  document.getElementById("editAlbumOverlay").classList.add("open");
}
function closeEditAlbum() { document.getElementById("editAlbumOverlay").classList.remove("open"); }

function bindManage() {
  const genreSelect = document.getElementById("editSongGenre");
  genreSelect.innerHTML = GENRES.filter(g => g.name !== "Podcasts")
    .map(g => `<option value="${g.name}">${g.name}</option>`).join("");

  document.getElementById("closeEditSong").addEventListener("click", closeEditSong);
  document.getElementById("editSongOverlay").addEventListener("click", (e) => {
    if (e.target.id === "editSongOverlay") closeEditSong();
  });
  document.getElementById("closeEditAlbum").addEventListener("click", closeEditAlbum);
  document.getElementById("editAlbumOverlay").addEventListener("click", (e) => {
    if (e.target.id === "editAlbumOverlay") closeEditAlbum();
  });
  bindPhotoPreview("editAlbumCover", "editAlbumCoverPreview");
  bindPhotoPreview("editSongArtistPhoto", "editSongArtistPhotoPreview");
  bindPhotoPreview("editSongAlbumCover", "editSongAlbumCoverPreview");

  document.getElementById("editSongForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = Number(e.target.dataset.songId);
    const song = songById(id);
    if (!song) return;
    const errEl = document.getElementById("editSongError");
    const successEl = document.getElementById("editSongSuccess");
    errEl.hidden = true; successEl.hidden = true;
    const title = document.getElementById("editSongTitle").value.trim();
    const artist = resolveArtistName(document.getElementById("editSongArtist").value.trim());
    const genre = document.getElementById("editSongGenre").value;
    const albumTitle = document.getElementById("editSongAlbum").value.trim();
    if (!title || !artist) {
      errEl.textContent = "Song title and artist are both required.";
      errEl.hidden = false;
      return;
    }
    if (findExistingSong(title, artist, id)) {
      errEl.textContent = "A song with this title and artist already exists.";
      errEl.hidden = false;
      return;
    }
    const artistPhotoFile = document.getElementById("editSongArtistPhoto").files[0] || null;
    const albumCoverFile = document.getElementById("editSongAlbumCover").files[0] || null;
    const oversizeImage = [artistPhotoFile, albumCoverFile].find(f => f && f.size > MAX_IMAGE_BYTES);
    if (oversizeImage) {
      errEl.textContent = `"${oversizeImage.name}" is too large (5MB max for photos).`;
      errEl.hidden = false;
      return;
    }
    const submitBtn = document.getElementById("editSongSubmitBtn");
    submitBtn.disabled = true;
    try {
      const { url: artistPhotoUrl, error: artistPhotoError } = await uploadCoverImage("artists", artistPhotoFile);
      const { url: albumCoverUrl, error: albumCoverError } = await uploadCoverImage("albums", albumCoverFile);
      const photoWarning = artistPhotoError || albumCoverError
        ? " (A photo couldn't be saved — photo storage isn't set up yet.)"
        : "";

      let albumId = song.albumId || null;
      const currentAlbum = albumId ? (state.dbAlbums || []).find(a => a.id === albumId) : null;
      if (!albumTitle) {
        albumId = null;
      } else if (!currentAlbum || currentAlbum.title.toLowerCase() !== albumTitle.toLowerCase() || currentAlbum.artist.toLowerCase() !== artist.toLowerCase()) {
        const match = findExistingAlbum(albumTitle, artist);
        if (match) {
          albumId = match.id;
          if (albumCoverUrl) {
            const { data: updated } = await supabase
              .from("albums").update({ cover_url: albumCoverUrl }).eq("id", albumId).select().single();
            if (updated) {
              const idx = state.dbAlbums.findIndex(a => a.id === albumId);
              if (idx > -1) state.dbAlbums[idx] = updated;
            }
          }
        } else {
          const [c1, c2] = UPLOAD_PALETTE[Math.floor(Math.random() * UPLOAD_PALETTE.length)];
          const { data: albumRow, error: albumError } = await supabase
            .from("albums").insert({ title: albumTitle, artist, c1, c2, cover_url: albumCoverUrl }).select().single();
          if (albumError) throw albumError;
          albumId = albumRow.id;
          state.dbAlbums.unshift(albumRow);
        }
      } else if (albumCoverUrl) {
        const { data: updated } = await supabase
          .from("albums").update({ cover_url: albumCoverUrl }).eq("id", albumId).select().single();
        if (updated) {
          const idx = state.dbAlbums.findIndex(a => a.id === albumId);
          if (idx > -1) state.dbAlbums[idx] = updated;
        }
      }

      supabase.from("artists")
        .upsert({ name: artist, ...(artistPhotoUrl ? { photo_url: artistPhotoUrl } : {}) }, { onConflict: "name" })
        .then(({ error }) => {
          if (error) console.warn("Artist upsert skipped:", error.message);
          else if (artistPhotoUrl) state.artistPhotos.set(artist, artistPhotoUrl);
        });

      const { data: row, error } = await supabase
        .from("songs")
        .update({ title, artist, genre, album_id: albumId })
        .eq("id", id)
        .select()
        .single();
      if (error) {
        throw isDuplicateError(error) ? new Error("A song with this title and artist already exists.") : error;
      }

      Object.assign(song, songFromRow(row));
      if (currentSong()?.id === id) updateNowPlayingUI(song);
      await loadDBAlbums();
      renderManageSongs();
      renderHome();
      if (state.view === "library") renderLibrary();
      renderSidePlaylists();

      successEl.textContent = "Saved." + photoWarning;
      successEl.hidden = false;
      setTimeout(closeEditSong, 900);
    } catch (err) {
      console.error("Edit song failed:", err);
      errEl.textContent = err?.message || "Could not save changes. Please try again.";
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });

  document.getElementById("editAlbumForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = Number(e.target.dataset.albumId);
    const errEl = document.getElementById("editAlbumError");
    const successEl = document.getElementById("editAlbumSuccess");
    errEl.hidden = true; successEl.hidden = true;
    const title = document.getElementById("editAlbumTitle").value.trim();
    const artist = resolveArtistName(document.getElementById("editAlbumArtist").value.trim());
    if (!title || !artist) {
      errEl.textContent = "Album title and artist are both required.";
      errEl.hidden = false;
      return;
    }
    if (findExistingAlbum(title, artist, id)) {
      errEl.textContent = "An album with this title and artist already exists.";
      errEl.hidden = false;
      return;
    }
    const coverFile = document.getElementById("editAlbumCover").files[0] || null;
    if (coverFile && coverFile.size > MAX_IMAGE_BYTES) {
      errEl.textContent = "Cover photo is too large (5MB max).";
      errEl.hidden = false;
      return;
    }
    const submitBtn = document.getElementById("editAlbumSubmitBtn");
    submitBtn.disabled = true;
    try {
      const { url: coverUrl, error: coverError } = await uploadCoverImage("albums", coverFile);
      const { data, error } = await supabase
        .from("albums").update({ title, artist, ...(coverUrl ? { cover_url: coverUrl } : {}) }).eq("id", id).select().single();
      if (error) {
        throw isDuplicateError(error) ? new Error("An album with this title and artist already exists.") : error;
      }
      const idx = state.dbAlbums.findIndex(a => a.id === id);
      if (idx > -1) state.dbAlbums[idx] = data;
      renderUploadDatalists();
      renderHome();
      renderManageAlbums();
      renderManageSongs();
      if (state.view === "library") renderLibrary();
      successEl.textContent = "Saved." + (coverError ? " (Photo couldn't be saved — photo storage isn't set up yet.)" : "");
      successEl.hidden = false;
      setTimeout(closeEditAlbum, 900);
    } catch (err) {
      console.error("Edit album failed:", err);
      errEl.textContent = err?.message || "Could not save changes. Please try again.";
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });
}

/* =========================================================
   Site Settings (admin only — persisted via Supabase)
   ========================================================= */
const DEFAULT_SITE_SETTINGS = {
  site_name: "Audiophile",
  hero_title: "Your World, Amplified.",
  hero_subtitle: "Millions of songs. Free.",
  stat1_value: "10M+", stat1_label: "Songs",
  stat2_value: "500K", stat2_label: "Playlists",
  stat3_value: "Zero", stat3_label: "Ads",
};
let siteSettings = { ...DEFAULT_SITE_SETTINGS };

function applySiteSettingsToUI(s) {
  document.querySelectorAll(".brand-name").forEach(el => el.textContent = s.site_name);
  document.getElementById("heroTitleText").textContent = s.hero_title;
  document.getElementById("heroSubText").textContent = s.hero_subtitle;
  document.getElementById("heroStat1Value").textContent = s.stat1_value;
  document.getElementById("heroStat1Label").textContent = s.stat1_label;
  document.getElementById("heroStat2Value").textContent = s.stat2_value;
  document.getElementById("heroStat2Label").textContent = s.stat2_label;
  document.getElementById("heroStat3Value").textContent = s.stat3_value;
  document.getElementById("heroStat3Label").textContent = s.stat3_label;
}

function fillSiteSettingsForm(s) {
  document.getElementById("settingSiteName").value = s.site_name;
  document.getElementById("settingHeroTitle").value = s.hero_title;
  document.getElementById("settingHeroSub").value = s.hero_subtitle;
  document.getElementById("settingStat1Value").value = s.stat1_value;
  document.getElementById("settingStat1Label").value = s.stat1_label;
  document.getElementById("settingStat2Value").value = s.stat2_value;
  document.getElementById("settingStat2Label").value = s.stat2_label;
  document.getElementById("settingStat3Value").value = s.stat3_value;
  document.getElementById("settingStat3Label").value = s.stat3_label;
}

async function loadSiteSettings() {
  const { data, error } = await supabase.from("site_settings").select("*").eq("id", 1).single();
  if (error || !data) return;
  siteSettings = data;
  applySiteSettingsToUI(siteSettings);
  fillSiteSettingsForm(siteSettings);
}

function bindSiteSettingsForm() {
  fillSiteSettingsForm(siteSettings);
  document.getElementById("siteSettingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("settingsError");
    const successEl = document.getElementById("settingsSuccess");
    errEl.hidden = true;
    successEl.hidden = true;
    const updated = {
      site_name: document.getElementById("settingSiteName").value.trim(),
      hero_title: document.getElementById("settingHeroTitle").value.trim(),
      hero_subtitle: document.getElementById("settingHeroSub").value.trim(),
      stat1_value: document.getElementById("settingStat1Value").value.trim(),
      stat1_label: document.getElementById("settingStat1Label").value.trim(),
      stat2_value: document.getElementById("settingStat2Value").value.trim(),
      stat2_label: document.getElementById("settingStat2Label").value.trim(),
      stat3_value: document.getElementById("settingStat3Value").value.trim(),
      stat3_label: document.getElementById("settingStat3Label").value.trim(),
    };
    const submitBtn = document.getElementById("settingsSubmitBtn");
    submitBtn.disabled = true;
    try {
      const { data, error } = await supabase
        .from("site_settings")
        .update(updated)
        .eq("id", 1)
        .select()
        .single();
      if (error) throw error;
      siteSettings = data;
      applySiteSettingsToUI(siteSettings);
      successEl.textContent = "Settings saved.";
      successEl.hidden = false;
    } catch (err) {
      errEl.textContent = err?.message || "Could not save settings. Please try again.";
      errEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
    }
  });
}

/* =========================================================
   Event bindings
   ========================================================= */
function bindNav() {
  document.querySelectorAll("[data-nav] [data-view]").forEach(btn => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  document.querySelector(".upgrade-cta").addEventListener("click", () => setView("premium"));
  document.getElementById("profileBtn").addEventListener("click", () => setView("library"));
  document.getElementById("heroPlayBtn").addEventListener("click", () => {
    const ids = mostPlayedIds().length ? mostPlayedIds() : newReleaseIds();
    if (ids.length) playQueue(ids, 0);
  });
}

function bindSearch() {
  document.getElementById("searchInput").addEventListener("input", (e) => doSearch(e.target.value));
}

function positionLibraryTabIndicator() {
  const tabs = [...document.querySelectorAll('.tabs[data-tabs="library"] .tab')];
  const indicator = document.querySelector('.tabs[data-tabs="library"] .tab-indicator');
  const idx = tabs.findIndex(t => t.classList.contains("active"));
  if (indicator && idx > -1) indicator.style.transform = `translateX(${idx * 100}%)`;
}

function bindLibraryTabs() {
  document.querySelectorAll('.tabs[data-tabs="library"] .tab').forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll('.tabs[data-tabs="library"] .tab').forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      document.getElementById("panel-" + tab.dataset.tab).classList.add("active");
      positionLibraryTabIndicator();
    });
  });
  positionLibraryTabIndicator();
}

function bindDetailOverlay() {
  document.getElementById("closeDetail").addEventListener("click", closeDetail);
  document.getElementById("detailOverlay").addEventListener("click", (e) => {
    if (e.target.id === "detailOverlay") closeDetail();
  });
  document.getElementById("detailPlayAll").addEventListener("click", () => {
    playQueue(state.detailSongIds, 0);
    closeDetail();
  });
}

// Floating, draggable mini player: drag it anywhere on screen (position
// persists across reloads), tap it to open the full player, tap the X
// to collapse it to a small bubble, tap the bubble to bring it back.
function bindMiniPlayerDrag() {
  const player = document.getElementById("miniPlayer");
  const inner = document.getElementById("miniInner");
  const STORAGE_KEY = "audiophile_player_pos";

  function clamp(x, y) {
    const rect = player.getBoundingClientRect();
    const maxX = Math.max(4, window.innerWidth - rect.width - 4);
    const maxY = Math.max(4, window.innerHeight - rect.height - 4);
    return { x: Math.min(Math.max(x, 4), maxX), y: Math.min(Math.max(y, 4), maxY) };
  }
  function applyPosition(x, y) {
    player.classList.add("floating");
    player.style.left = x + "px";
    player.style.top = y + "px";
  }

  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  if (saved) {
    const { x, y } = clamp(saved.x, saved.y);
    applyPosition(x, y);
  }

  let dragging = false, moved = false, startX = 0, startY = 0, originX = 0, originY = 0, pointerId = null;

  inner.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".icon-btn")) return;
    dragging = true;
    moved = false;
    pointerId = e.pointerId;
    startX = e.clientX; startY = e.clientY;
    const rect = player.getBoundingClientRect();
    originX = rect.left; originY = rect.top;
    inner.setPointerCapture(pointerId);
  });

  inner.addEventListener("pointermove", (e) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) > 6) {
      moved = true;
      player.classList.add("dragging");
    }
    if (!moved) return;
    const { x, y } = clamp(originX + dx, originY + dy);
    applyPosition(x, y);
  });

  function endDrag(e) {
    if (!dragging || e.pointerId !== pointerId) return;
    dragging = false;
    player.classList.remove("dragging");
    if (moved) {
      const rect = player.getBoundingClientRect();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ x: rect.left, y: rect.top }));
    } else if (player.classList.contains("collapsed")) {
      player.classList.remove("collapsed");
      if (player.classList.contains("floating")) {
        const rect = player.getBoundingClientRect();
        applyPosition(...Object.values(clamp(rect.left, rect.top)));
      }
    } else {
      openFullPlayer();
    }
  }
  inner.addEventListener("pointerup", endDrag);
  inner.addEventListener("pointercancel", endDrag);

  window.addEventListener("resize", () => {
    if (!player.classList.contains("floating")) return;
    const rect = player.getBoundingClientRect();
    applyPosition(...Object.values(clamp(rect.left, rect.top)));
  });

  document.getElementById("miniCloseBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    player.classList.add("collapsed");
  });
}

function bindPlayerControls() {
  bindMiniPlayerDrag();
  document.getElementById("miniPlay").addEventListener("click", togglePlay);
  document.getElementById("miniPrev").addEventListener("click", prevTrack);
  document.getElementById("miniNext").addEventListener("click", nextTrack);

  document.getElementById("fullPlay").addEventListener("click", togglePlay);
  document.getElementById("fullPrev").addEventListener("click", prevTrack);
  document.getElementById("fullNext").addEventListener("click", nextTrack);
  document.getElementById("collapsePlayer").addEventListener("click", closeFullPlayer);
  document.getElementById("likeBtn").addEventListener("click", () => {
    const song = currentSong();
    if (song) toggleLike(song.id);
  });

  const shuffleBtn = document.getElementById("shuffleBtn");
  shuffleBtn.addEventListener("click", () => {
    state.shuffle = !state.shuffle;
    shuffleBtn.classList.toggle("active", state.shuffle);
  });
  const repeatBtn = document.getElementById("repeatBtn");
  repeatBtn.addEventListener("click", () => {
    state.repeat = !state.repeat;
    repeatBtn.classList.toggle("active", state.repeat);
  });

  const track = document.getElementById("progressTrack");
  track.addEventListener("pointerdown", (e) => { state.seeking = true; seekFromEvent(e); });
  window.addEventListener("pointermove", (e) => { if (state.seeking) seekFromEvent(e); });
  window.addEventListener("pointerup", () => { state.seeking = false; });

  bindSwipeToDismiss();
}

/* =========================================================
   Init
   ========================================================= */
function init() {
  // bindLogin() must run first: it's what reveals the Log In button, and a
  // later step throwing shouldn't be able to leave it stuck hidden.
  const steps = [
    bindLogin,
    bindThemeToggle, renderHome, renderGenreGrid, renderLibrary, renderSidePlaylists,
    bindNav, bindSearch, bindLibraryTabs, bindDetailOverlay, bindPlayerControls,
    setupVisualizer, setupVolumeControl, bindUpload, bindManage, bindSiteSettingsForm, bindRealAudio, positionBottomNavIndicator,
    bindNewPlaylist, bindAddToPlaylist, bindShare,
    setupMediaSession, bindBackgroundPlaybackResume,
    loadSongsFromDB, loadSiteSettings, loadArtistBios, loadDBAlbums,
  ];
  for (const step of steps) {
    try { step(); } catch (err) { console.error(`init: ${step.name} failed`, err); }
  }
}
init();
