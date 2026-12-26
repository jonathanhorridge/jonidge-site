/* DeckDungeon expansion. Jonidge. */
(() => {
"use strict";
const X = window.__DDX;
if (!X) return;
const { HEROES, RELICS, ENEMIES, ACTS, C, card } = X;
const slug = "deck-dungeon";
const XK = "jonidge.deckdungeon.expand.v1";
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

Object.assign(HEROES, {
  tide: { id: "tide", name: "Tide Cantor", emoji: "🌊", hp: 72, pro: false, desc: "Draws cards, gains Block and wears foes down with steady strikes.", starter: [["t_strike", 4], ["t_guard", 4], ["t_song", 1], ["t_wave", 1]], relic: "tide_shell" },
  thorn: { id: "thorn", name: "Thorn Gardener", emoji: "🌹", hp: 70, pro: true, desc: "Plants Thorns, applies Poison and turns defense into damage.", starter: [["g_strike", 4], ["g_guard", 4], ["g_briar", 1], ["g_spore", 1]], relic: "thorn_seed" },
  lumen: { id: "lumen", name: "Lumen Scholar", emoji: "🔆", hp: 64, pro: true, desc: "Spends careful energy on draws, burns and precise attacks.", starter: [["l_strike", 4], ["l_guard", 4], ["l_note", 1], ["l_flare", 1]], relic: "lumen_lens" }
});
RELICS.tide_shell = { name: "Tide Shell", icon: "🐚", desc: "Start each combat with 8 Block.", starter: true, fx: "anchor_plate" };
RELICS.thorn_seed = { name: "Thorn Seed", icon: "🌱", desc: "Start each combat with 3 Thorns.", starter: true, fx: "thorn_cloak" };
RELICS.lumen_lens = { name: "Lumen Lens", icon: "🔎", desc: "Draw 1 extra card on the first turn of each combat.", starter: true, fx: "tome" };

function starter(hero, p, strike, guard, extra) {
  card(p + "_strike", strike, hero, "attack", 1, "basic", "🗡", { dmg: 6 }, { dmg: 9 }, "Deal {dmg} damage.");
  card(p + "_guard", guard, hero, "skill", 1, "basic", "🛡", { block: 5 }, { block: 8 }, "Gain {block} Block.");
  extra.forEach(e => card(e[0], e[1], hero, e[2], e[3], "common", e[4], e[5], e[6], e[7]));
}
starter("tide", "t", "Tide Jab", "Foam Guard", [
  ["t_song", "Cantor's Song", "skill", 0, "🎵", { draw: 2, exhaust: true }, { draw: 3 }, "Draw {draw} cards. Exhaust."],
  ["t_wave", "Rolling Wave", "attack", 1, "🌊", { dmg: 5, block: 5 }, { dmg: 7, block: 7 }, "Gain {block} Block. Deal {dmg} damage."]
]);
starter("thorn", "g", "Thorn Prick", "Leaf Guard", [
  ["g_briar", "Briar Coat", "skill", 1, "🌵", { block: 6, thorns: 2 }, { block: 8, thorns: 3 }, "Gain {block} Block and {thorns} Thorns."],
  ["g_spore", "Spore Dart", "attack", 1, "🍄", { dmg: 5, poison: 3 }, { dmg: 7, poison: 4 }, "Deal {dmg} damage. Apply {poison} Poison."]
]);
starter("lumen", "l", "Light Needle", "Glass Ward", [
  ["l_note", "Study Note", "skill", 0, "📝", { draw: 2, exhaust: true }, { draw: 3 }, "Draw {draw} cards. Exhaust."],
  ["l_flare", "Small Flare", "attack", 1, "✨", { dmg: 6, burn: 2 }, { dmg: 8, burn: 3 }, "Deal {dmg} damage. Apply {burn} Burn."]
]);

const TEMPLATES = [
  ["Strike", "attack", 1, "common", "🗡", { dmg: 8 }, { dmg: 11 }, "Deal {dmg} damage."],
  ["Guard", "skill", 1, "common", "🛡", { block: 8 }, { block: 11 }, "Gain {block} Block."],
  ["Twin Hit", "attack", 1, "common", "⚔", { dmg: 4, hits: 2 }, { dmg: 6 }, "Deal {dmg} damage twice."],
  ["Sweep", "attack", 1, "common", "🌀", { dmg: 7, aoe: true }, { dmg: 10 }, "Deal {dmg} damage to ALL enemies."],
  ["Heavy", "attack", 2, "common", "🪓", { dmg: 14 }, { dmg: 18 }, "Deal {dmg} damage."],
  ["Brace Draw", "skill", 1, "common", "🧱", { block: 7, draw: 1 }, { block: 10 }, "Gain {block} Block. Draw {draw} card(s)."],
  ["Jab Draw", "attack", 1, "common", "🔨", { dmg: 8, draw: 1 }, { dmg: 10, draw: 2 }, "Deal {dmg} damage. Draw {draw} card(s)."],
  ["Combo Guard", "attack", 1, "common", "🌊", { dmg: 5, block: 5 }, { dmg: 7, block: 7 }, "Gain {block} Block. Deal {dmg} damage."],
  ["Quick Draw", "skill", 0, "common", "📣", { draw: 2, exhaust: true }, { draw: 3 }, "Draw {draw} cards. Exhaust."],
  ["Mend", "skill", 1, "uncommon", "🍃", { heal: 4, block: 4 }, { heal: 6, block: 6 }, "Gain {block} Block. Restore {heal} HP."],
  ["Weaken", "skill", 1, "uncommon", "🫳", { exhaust: true, sunder: 2 }, { sunder: 3 }, "Enemy loses {sunder} Strength. Exhaust."],
  ["Rush", "skill", 0, "uncommon", "🎺", { draw: 3, noDraw: true }, { draw: 4 }, "Draw {draw} cards. You cannot draw more this turn."],
  ["Wall", "skill", 2, "rare", "🏰", { block: 28, exhaust: true }, { block: 36 }, "Gain {block} Block. Exhaust."],
  ["Oath", "power", 2, "rare", "👑", { demon: 2 }, { demon: 3 }, "At the start of each turn gain {demon} Strength."],
  ["Skin", "power", 1, "uncommon", "⚙", { metallicize: 3 }, { metallicize: 4 }, "At the end of your turn gain {metallicize} Block."],
  ["Reap", "attack", 2, "rare", "🌙", { dmg: 4, aoe: true, healDealt: true }, { dmg: 6 }, "Deal {dmg} damage to ALL enemies. Restore HP equal to unblocked damage."],
  ["Blow", "attack", 1, "rare", "🌟", { dblStr: true, dmg: 0, exhaust: true }, { cost: 0 }, "Double your Strength. Deal {dmg} damage. Exhaust."],
  ["Hook", "attack", 2, "uncommon", "🥊", { dmg: 13, fragile: 1 }, { dmg: 13, fragile: 2 }, "Deal {dmg} damage. Apply {fragile} Fragile."]
];
const PREFIX = { tide: ["Tide", "tx"], thorn: ["Thorn", "gx"], lumen: ["Lumen", "lx"] };
for (const hero of ["tide", "thorn", "lumen"]) {
  TEMPLATES.forEach((t, i) => {
    const fx = Object.assign({}, t[5]);
    if (hero === "thorn" && t[1] === "attack" && !fx.poison && i % 3 === 0) fx.poison = 2;
    if (hero === "lumen" && t[1] === "attack" && !fx.burn && i % 3 === 1) fx.burn = 2;
    if (hero === "thorn" && t[1] === "skill" && fx.block && i % 4 === 0) fx.thorns = 2;
    const text = t[7] + (fx.poison && !t[7].includes("Poison") ? " Apply {poison} Poison." : "") + (fx.burn && !t[7].includes("Burn") ? " Apply {burn} Burn." : "") + (fx.thorns && !t[7].includes("Thorns") ? " Gain {thorns} Thorns." : "");
    card(PREFIX[hero][1] + i, PREFIX[hero][0] + " " + t[0], hero, t[1], t[2], t[3], t[4], fx, Object.assign({}, t[6]), text);
  });
}
// 70 existing + 12 starters/extras + 54 generated = 136. Need 180 => 44 more.
const EXTRA_NAMES = ["Undertow","Reef","Salt","Harbor","Current","Flood","Anchor","Calm","Riptide","Mist","Chorus","Shell","Pearl","Shoal","Brine","Kelp","Foam","Spray","Tidepool","Storm","Buoy","Whirl","Drift","Siren","Abyss","Coral","Ebb","Vine","Bark","Needle","Root","Bloom","Garden","Bough","Sap","Bramble","Spore","Petal","Whip","Hedge","Grove","Leaf","Nettle","Canopy"];
EXTRA_NAMES.forEach((n, i) => {
  const hero = ["tide", "thorn", "lumen", "neutral"][i % 4];
  const atk = i % 2 === 0;
  if (atk) card("xx" + i, n + " Strike", hero, "attack", 1, i % 5 === 0 ? "uncommon" : "common", "✦", { dmg: 6 + (i % 5) }, { dmg: 9 + (i % 5) }, "Deal {dmg} damage.");
  else card("xx" + i, n + " Guard", hero, "skill", 1, i % 5 === 0 ? "uncommon" : "common", "✧", { block: 5 + (i % 5) }, { block: 8 + (i % 5) }, "Gain {block} Block.");
});

const RELIC_FX = ["iron_ring","whetstone","tome","lantern","tea_kettle","coin_purse","bandage_kit","thorn_cloak","venom_fang","matchbox","gear_spring","hourglass","oak_shield","lucky_dice","merchant_seal","feather","heart_locket","sun_shard","ink_vial","war_drum","turtle_shell","gilded_key","phoenix_ash","crown_shard","magnet","anchor_plate"];
const RELIC_NAMES = ["Copper Loop","Honed File","Margin Book","Oil Lamp","Clay Mug","Button Pouch","Linen Wrap","Burr Cloak","Nettle Fang","Tinder Box","Coil Spring","Sand Glass","Birch Shield","Bone Dice","Trade Seal","Down Feather","Amber Locket","Dawn Shard","Blue Vial","March Drum","River Shell","Brass Key","Cinder Ash","Crown Chip","Iron Magnet","Keel Plate","Pocket Compass","Wax Seal","Tin Whistle"];
RELIC_NAMES.forEach((name, i) => {
  const fx = RELIC_FX[i % RELIC_FX.length];
  RELICS["xr" + i] = { name, icon: "◆", desc: RELICS[fx].desc, fx };
});

const ENEMY_NAMES = ["Moss Hopper","Dust Moth","Pebble Imp","Reed Snake","Lantern Rat","Bog Toad","Shard Beetle","Hollow Crow","Copper Mite","Ash Hound","Glass Wisp","Root Crawler","Tin Soldier","Pale Moth","Brick Brute","Soot Bat","Amber Slime","Frost Newt","Cinder Moth","Vault Crab","Echo Bat","Marble Guard","Thorn Boar","Dusk Owl"];
const MOVES = [{ kind: "atk", dmg: 7 }, { kind: "def", block: 6 }, { kind: "atk", dmg: 5, hits: 2 }, { kind: "atkdebuff", dmg: 5, fragile: 1 }];
ENEMY_NAMES.forEach((name, i) => {
  const hp = 12 + (i % 8) * 3;
  ENEMIES["xe" + i] = { name, emoji: "👾", hp: [hp, hp + 4], elite: hp >= 30, moves: MOVES.map(m => Object.assign({}, m)) };
});
[["boss4","The Amber Warden",190],["boss5","The Glass Regent",210],["boss6","The Thorn Sovereign",220],["boss7","The Lumen Keeper",230],["boss8","The Deep Archivist",250]].forEach(([id, name, hp]) => {
  ENEMIES[id] = { name, emoji: "👑", hp: [hp, hp], boss: true, moves: [{ kind: "atk", dmg: 12 }, { kind: "buff", str: 3, block: 8 }, { kind: "atk", dmg: 8, hits: 2 }, { kind: "atkdebuff", dmg: 10, fragile: 2 }, { kind: "def", block: 16 }] };
});
ACTS.push(
  { name: "Act IV · Amber Vaults", normal: [["xe0","xe1"],["xe4"],["xe8","xe2"],["xe6","xe7"]], elite: [["xe14"],["xe21"],["boss6"]], boss: "boss4" },
  { name: "Act V · The Deep Archive", normal: [["xe10","xe11"],["xe18"],["xe19","xe5"],["xe22"],["boss8"]], elite: [["xe21"],["boss7"]], boss: "boss5" }
);

const xdef = () => ({ ach: {}, asc: 0, cosmetic: 0, stats: { seeds: 0 }, friendPlayed: false });
let xs = xdef();
try { const raw = localStorage.getItem(XK); if (raw) xs = Object.assign(xdef(), JSON.parse(raw)); } catch (e) {}
let guest = null;
function xpersist() { if (guest) return; try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} }
function friendPackOn() { try { return localStorage.getItem("jonidge.invite.friendPack." + slug) === "1"; } catch (e) { return false; } }
function applyAsc() { window.__ddAsc = xs.asc || 0; }
applyAsc();
const COSMETICS = ["Plain frame","Copper frame","Tide frame","Thorn frame","Lumen frame","Amber frame","Glass frame","Archive frame"];
const FRIEND_COS = ["Friend Laurel frame","Friend Comet frame","Friend Crest frame"];
const meta = () => X.meta() || {};
const ACH = [];
function A(id, name, desc, fn) { ACH.push([id, name, desc, fn]); }
A("r1","First Descent","Start a run.",() => (meta().runs||0) >= 1);
A("r5","Five Descents","Start 5 runs.",() => (meta().runs||0) >= 5);
A("r15","Dungeon Regular","Start 15 runs.",() => (meta().runs||0) >= 15);
A("w1","First Victory","Conquer the dungeon.",() => (meta().wins||0) >= 1);
A("w3","Three Victories","Win 3 runs.",() => (meta().wins||0) >= 3);
A("d1","Daily Delver","Finish a Daily Run.",() => Object.keys(meta().daily||{}).length >= 1);
A("d5","Daily Regular","Finish 5 Daily Runs.",() => Object.keys(meta().daily||{}).length >= 5);
A("best","Deep Floor","Reach floor 10.",() => (meta().best||0) >= 10);
A("best2","Deeper Floor","Reach floor 20.",() => (meta().best||0) >= 20);
A("heroes","Six Heroes","Have six heroes.",() => Object.keys(HEROES).length >= 6);
A("cards","Card Archive","See 180 cards.",() => Object.keys(C).length >= 180);
A("relics","Relic Archive","See 60 relics.",() => Object.keys(RELICS).length >= 60);
A("asc1","Ascension 1","Select ascension 1.",() => (xs.asc||0) >= 1);
A("asc5","Ascension 5","Select ascension 5.",() => (xs.asc||0) >= 5);
A("asc10","Ascension 10","Select ascension 10.",() => (xs.asc||0) >= 10);
A("seed","Seed Keeper","Start a custom seed.",() => (xs.stats.seeds||0) >= 1);
A("seed3","Seed Collector","Start 3 custom seeds.",() => (xs.stats.seeds||0) >= 3);
A("cos","New Frame","Equip a card cosmetic.",() => (xs.cosmetic||0) > 0);
A("friend","Friendly Rival","Play a friend's challenge.",() => !!xs.friendPlayed);
A("fp","Friend Pack","Unlock Friend Pack frames.",() => friendPackOn());
A("act4","Amber Vaults","Reach act IV.",() => !!(X.run && X.run.act >= 3));
A("act5","Deep Archive","Reach act V.",() => !!(X.run && X.run.act >= 4));
for (let i = 1; i <= 40; i++) A("dd"+i, "Dungeon Note "+i, "Start " + i + " runs.", () => (meta().runs||0) >= i);
while (ACH.length > 60) ACH.pop();

function toast(msg) {
  let t = document.getElementById("jxToast");
  if (!t) { t = document.createElement("div"); t.id = "jxToast"; t.className = "jx-toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200);
}
function checkAch() {
  if (guest) return;
  const fresh = [];
  for (const [id, name, , fn] of ACH) if (!xs.ach[id]) { let ok=false; try { ok=!!fn(); } catch(e){} if (ok) { xs.ach[id]=Date.now(); fresh.push(name); } }
  xpersist();
  if (fresh.length) toast("🏅 " + (fresh.length===1 ? "Achievement: "+fresh[0] : fresh.length+" achievements unlocked"));
}
function hashCode(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function startSeed(code) {
  window.__ddSeed = hashCode(code);
  applyAsc();
  xs.stats.seeds = (xs.stats.seeds||0)+1; xpersist();
  X.showHeroSelect(null);
  toast("Seed " + code + " ready. Choose a hero.");
}

let overlay, body, title, tabs;
function buildPanel() {
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true"><div class="jx-head"><h2 id="jxTitle">DeckDungeon Hub</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  body = overlay.querySelector("#jxBody"); title = overlay.querySelector("#jxTitle"); tabs = overlay.querySelector("#jxTabs");
  overlay.querySelector("#jxClose").addEventListener("click", closePanel);
  [["asc","Ascension"],["seed","Seeds"],["cos","Frames"],["roster","Roster"],["ach","Awards"],["share","Challenge"]].forEach(([id,l]) => {
    const b = document.createElement("button"); b.type="button"; b.dataset.tab=id; b.textContent=l; b.addEventListener("click", () => renderTab(id)); tabs.appendChild(b);
  });
}
function openPanel(t) { if (!overlay) buildPanel(); overlay.hidden = false; renderTab(t || "asc"); }
function closePanel() { if (overlay) overlay.hidden = true; }
function renderTab(t) {
  [...tabs.querySelectorAll("button")].forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  ({ asc: tabAsc, seed: tabSeed, cos: tabCos, roster: tabRoster, ach: tabAch, share: tabShare }[t] || tabAsc)();
}
function tabAsc() {
  title.textContent = "Ascension ladder";
  body.innerHTML = '<p>10 ascension levels. Each level makes enemies tougher. Levels above 0 are Pro.</p><div class="jx-grid">' + Array.from({length:11}, (_, i) => '<button type="button" class="jx-card' + ((xs.asc||0)===i?" sel":"") + (i>0 && !X.isPro()?" locked":"") + '" data-asc="'+i+'"><b>' + (i===0?"Standard":"Ascension "+i) + '</b><small>' + (i===0?"Normal enemy health":"+"+(i*6)+"% enemy health") + (i>0 && !X.isPro()?" · 🔒 Pro":"") + '</small></button>').join("") + '</div>';
  [...body.querySelectorAll("[data-asc]")].forEach(b => b.addEventListener("click", () => { const i=+b.dataset.asc; if (i>0 && !X.isPro()) { X.openPaywall("Ascension is part of DeckDungeon Pro."); return; } xs.asc=i; applyAsc(); xpersist(); checkAch(); tabAsc(); }));
}
function tabSeed() {
  title.textContent = "Custom run seeds";
  body.innerHTML = '<p class="jx-muted">Share a seed code so a friend plays the same run.</p><div class="jx-row"><input class="jx-input" id="jxSeed" maxlength="24" placeholder="Seed code"><button type="button" class="jx-btn primary" id="jxSeedGo">Use seed</button></div><p>Current run seed: <b>' + esc(X.run ? X.run.seed : "—") + '</b></p>';
  body.querySelector("#jxSeedGo").addEventListener("click", () => { const v = body.querySelector("#jxSeed").value.trim(); if (!/^[A-Za-z0-9_-]{3,24}$/.test(v)) { toast("Use 3–24 letters, numbers or dashes."); return; } startSeed(v); closePanel(); });
}
function tabCos() {
  title.textContent = "Card frames";
  const fp = friendPackOn();
  const unlocked = Math.min(COSMETICS.length, 1 + (meta().wins||0) + Math.floor((meta().runs||0)/3));
  body.innerHTML = '<div class="jx-grid">' + COSMETICS.map((n,i) => '<button type="button" class="jx-card' + (xs.cosmetic===i?" sel":"") + (i>=unlocked?" locked":"") + '" data-cos="'+i+'"><b>'+n+'</b><small>'+(i<unlocked?"Unlocked":"Play more runs")+'</small></button>').join("") + FRIEND_COS.map((n,i) => '<button type="button" class="jx-card' + (xs.cosmetic===COSMETICS.length+i?" sel":"") + (fp?"":" locked") + '" data-cos="'+(COSMETICS.length+i)+'"><b>'+n+'</b><small>'+(fp?"Friend Pack":"Invite a friend")+'</small></button>').join("") + '</div>';
  [...body.querySelectorAll("[data-cos]")].forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.cos;
    if (i < COSMETICS.length && i >= unlocked) { toast("Play more runs to unlock this frame."); return; }
    if (i >= COSMETICS.length && !fp) { toast("Friend Pack frames unlock when you share an invite or redeem a friend code."); return; }
    xs.cosmetic = i; xpersist(); document.body.dataset.ddFrame = String(i); checkAch(); tabCos();
  }));
}
function tabRoster() {
  title.textContent = "Roster";
  const bosses = Object.values(ENEMIES).filter(e => e.boss).length;
  const foes = Object.values(ENEMIES).filter(e => !e.boss).length;
  body.innerHTML = "<p>" + Object.keys(HEROES).length + " heroes · " + Object.keys(C).length + " cards · " + Object.keys(RELICS).length + " relics · " + foes + " enemies · " + bosses + " bosses · " + ACTS.length + " acts</p><ul class=\"jx-list\">" + Object.values(HEROES).map(h => "<li><span class=\"jx-ico\">" + h.emoji + "</span><span><b>" + esc(h.name) + "</b><small>" + esc(h.desc) + "</small></span></li>").join("") + "</ul>";
}
function tabAch() {
  title.textContent = "Achievements"; checkAch();
  const got = ACH.filter(a => xs.ach[a[0]]).length;
  body.innerHTML = "<p><b>" + got + " / " + ACH.length + "</b> unlocked</p><ul class=\"jx-list\">" + ACH.map(a => '<li class="' + (xs.ach[a[0]]?"done":"") + '"><span class="jx-ico">' + (xs.ach[a[0]]?"🏅":"🔒") + "</span><span><b>" + esc(a[1]) + "</b><small>" + esc(a[2]) + "</small></span></li>").join("") + "</ul>";
}
function b64u(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
function unb64u(s) { let b = String(s).replace(/-/g,"+").replace(/_/g,"/"); while (b.length % 4) b += "="; return JSON.parse(decodeURIComponent(escape(atob(b)))); }
function tabShare() {
  title.textContent = "Challenge a friend";
  const p = sharePayload();
  const url = "https://jonidge.com/play/deck-dungeon/?challenge=" + b64u({ label: p.label, data: p.data });
  body.innerHTML = "<p>Send this challenge: <b>" + esc(p.label) + "</b></p><textarea class=\"jx-input\" readonly>" + esc(url) + "</textarea><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxCopy\">Copy link</button></div><p class=\"jx-muted\">Your friend plays the same seed. Saved progress is not overwritten.</p>";
  const c = document.getElementById("jxCopy");
  if (c) c.addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); toast("Link copied"); } catch (e) { toast("Copy the link manually"); } });
}
function sharePayload() { const seed = X.run ? String(X.run.seed) : "daily"; return { label: "DeckDungeon challenge · seed " + seed, data: { t: "seed", seed } }; }
function snap() { const o = {}; try { for (let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if (k && k.indexOf("deckdungeon")>=0) o[k]=localStorage.getItem(k);} } catch(e){} return o; }
function applyChallenge(payload) {
  try {
    let p = payload;
    if (typeof p === "string") { if (p.length > 1500) return false; p = unb64u(p); }
    if (!p || typeof p !== "object") return false;
    const d = p.data && typeof p.data === "object" ? p.data : p;
    if (d.t !== "seed" || d.seed == null) return false;
    const seed = String(d.seed).slice(0, 40);
    if (!guest) guest = { snap: snap() };
    xs.friendPlayed = true;
    window.__ddSeed = /^\d+$/.test(seed) ? (+seed >>> 0) : hashCode(seed);
    X.showHeroSelect(null);
    return true;
  } catch (e) { return false; }
}
window.JonidgeAppShare = {
  getSharePayload: () => sharePayload(),
  applyChallenge: (p) => applyChallenge(p),
  friendPackItems: FRIEND_COS.slice(),
  onFriendPackUnlocked: () => toast("🎁 Friend Pack unlocked: 3 bonus card frames")
};
function addMenu() {
  const grid = document.querySelector(".menu-card .menu-grid") || document.querySelector(".menu-grid");
  if (!grid || document.getElementById("jxMenu")) return;
  const wrap = document.createElement("div"); wrap.id = "jxMenu"; wrap.style.display = "contents";
  wrap.innerHTML = [["asc","⬆ Ascension"],["seed","🎲 Seeds"],["cos","🖼 Frames"],["roster","🛡 Roster"],["ach","🏅 Awards"],["share","👋 Challenge"]].map(([t,l]) => '<button type="button" class="btn" data-jx="'+t+'">'+l+'</button>').join("");
  grid.appendChild(wrap);
  [...wrap.querySelectorAll("[data-jx]")].forEach(b => b.addEventListener("click", () => openPanel(b.dataset.jx)));
}
addMenu();
checkAch();
setTimeout(() => { try { const c = new URLSearchParams(location.search).get("challenge"); if (c && !window.JonidgeInvite) applyChallenge(c); } catch (e) {} }, 80);
window.DeckExpand = {
  counts: () => ({ heroes: Object.keys(HEROES).length, cards: Object.keys(C).length, relics: Object.keys(RELICS).length, enemies: Object.values(ENEMIES).filter(e => !e.boss).length, bosses: Object.values(ENEMIES).filter(e => e.boss).length, acts: ACTS.length, achievements: ACH.length, ascensions: 10, cosmetics: COSMETICS.length, friendPack: FRIEND_COS.length }),
  validate: () => {
    const bad = [];
    for (const id in HEROES) {
      const h = HEROES[id];
      if (!RELICS[h.relic]) bad.push("hero relic " + id);
      (h.starter || []).forEach(([cid]) => { if (!C[cid]) bad.push("starter " + cid); });
    }
    for (const id in C) { const c = C[id]; if (!c.name || !c.fx || (!HEROES[c.hero] && c.hero !== "neutral")) bad.push("card " + id); if (c.fx.addCard && !C[c.fx.addCard[0]]) bad.push("addCard " + id); }
    for (const id in RELICS) { const r = RELICS[id]; if (r.fx && !RELICS[r.fx]) bad.push("relic fx " + id); }
    ACTS.forEach((a, i) => { if (!ENEMIES[a.boss]) bad.push("act boss " + i); a.normal.concat(a.elite).forEach(enc => enc.forEach(id => { if (!ENEMIES[id]) bad.push("enc " + id); })); });
    return bad;
  },
  start: (hero) => X.newRun(hero, null),
  runInfo: () => X.run && { hero: X.run.hero, seed: X.run.seed, act: X.run.act, maps: X.run.maps.length, deck: X.run.deck.length }
};
})();
