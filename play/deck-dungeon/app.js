/* DeckDungeon — Jonidge. Self-contained card-battler roguelike. */
(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- storage ---------------- */
const KEY = "jonidge.deckdungeon.v1";
const RUN_KEY = "jonidge.deckdungeon.run";
const PRO_KEY = "jonidge.deckdungeon.proPreview";
const DEFAULTS = () => ({ sound: true, fast: false, runs: 0, wins: 0, best: 0, daily: {} });
let meta = DEFAULTS();
try { const raw = JSON.parse(localStorage.getItem(KEY) || "null"); if (raw && typeof raw === "object") meta = Object.assign(DEFAULTS(), raw); } catch (e) { /* ignore */ }
function persistMeta() { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch (e) { /* ignore */ } }
let proPreview = false;
try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) { /* ignore */ }
const isPro = () => proPreview;

/* ---------------- rng ---------------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// run RNG state persisted so reloads keep the same sequence
function rnd() { run.rngState = (run.rngState + 0x6D2B79F5) | 0; let t = run.rngState; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

/* ---------------- cards ----------------
   fx fields (numbers unless noted):
   dmg, hits, block, draw, energy, str, dex(block bonus passive), poison, burn, fragile, vulnEnemy(fragile on enemy),
   weak(enemy deals less) -> skipped, heal, aoe(bool), allEnemies poison etc, exhaust(bool), exhaustRandom, gain: ember,
   combo (bonus dmg per combo), perStrike, thorns, metallicize, demon (strength each turn), burnAll, poisonAll,
   addCard: [id, n, where], costReduceNext, doubleBlock, bodyblock (deal block as dmg), healOnKill, strIfKill,
   loseHp, upgrade random in hand, retain block
*/
const C = {};
function card(id, name, hero, type, cost, rarity, art, fx, up, text) { C[id] = { id, name, hero, type, cost, rarity, art, fx, up: up || {}, text }; }

// ---- Bastion Knight (22) ----
card("k_strike", "Sword Strike", "knight", "attack", 1, "basic", "🗡", { dmg: 6 }, { dmg: 9 }, "Deal {dmg} damage.");
card("k_guard", "Guard", "knight", "skill", 1, "basic", "🛡", { block: 5 }, { block: 8 }, "Gain {block} Block.");
card("k_bash", "Shield Bash", "knight", "attack", 2, "basic", "🛡", { dmg: 8, fragile: 2 }, { dmg: 10, fragile: 3 }, "Deal {dmg} damage. Apply {fragile} Fragile.");
card("k_cleave", "Sweeping Arc", "knight", "attack", 1, "common", "🌀", { dmg: 8, aoe: true }, { dmg: 11 }, "Deal {dmg} damage to ALL enemies.");
card("k_brace", "Brace", "knight", "skill", 1, "common", "🧱", { block: 8 }, { block: 11 }, "Gain {block} Block.");
card("k_heavy", "Heavy Cleave", "knight", "attack", 2, "common", "🪓", { dmg: 14 }, { dmg: 18 }, "Deal {dmg} damage.");
card("k_twin", "Double Slash", "knight", "attack", 1, "common", "⚔", { dmg: 4, hits: 2 }, { dmg: 6 }, "Deal {dmg} damage twice.");
card("k_pommel", "Hilt Strike", "knight", "attack", 1, "common", "🔨", { dmg: 9, draw: 1 }, { dmg: 10, draw: 2 }, "Deal {dmg} damage. Draw {draw} card(s).");
card("k_ironwave", "Steel Sweep", "knight", "attack", 1, "common", "🌊", { dmg: 5, block: 5 }, { dmg: 7, block: 7 }, "Gain {block} Block. Deal {dmg} damage.");
card("k_shrug", "Guarded Breath", "knight", "skill", 1, "common", "🤷", { block: 8, draw: 1 }, { block: 11 }, "Gain {block} Block. Draw {draw} card(s).");
card("k_body", "Shield Slam", "knight", "attack", 1, "common", "💥", { bodyblock: true }, { cost: 0 }, "Deal damage equal to your Block.");
card("k_anger", "Rising Fury", "knight", "attack", 0, "common", "😡", { dmg: 6, addCard: ["k_anger", 1, "discard"] }, { dmg: 8 }, "Deal {dmg} damage. Add a copy of this card to your discard pile.");
card("k_uppercut", "Rising Hook", "knight", "attack", 2, "uncommon", "🥊", { dmg: 13, fragile: 1 }, { dmg: 13, fragile: 2 }, "Deal {dmg} damage. Apply {fragile} Fragile.");
card("k_flame", "Forge Brand", "knight", "attack", 1, "uncommon", "🔥", { dmg: 8, burn: 2 }, { dmg: 10, burn: 3 }, "Deal {dmg} damage. Apply {burn} Burn.");
card("k_secondwind", "Rallying Breath", "knight", "skill", 1, "uncommon", "🍃", { exhaustNonAttack: true, blockPer: 5 }, { blockPer: 7 }, "Exhaust all non-Attack cards in hand. Gain {blockPer} Block each.");
card("k_disarm", "Weaken Grip", "knight", "skill", 1, "uncommon", "🫳", { exhaust: true, sunder: 2 }, { sunder: 3 }, "Enemy loses {sunder} Strength. Exhaust.", "enemy");
card("k_bloodlet", "Focused Rush", "knight", "skill", 0, "uncommon", "🎺", { draw: 3, noDraw: true }, { draw: 4 }, "Draw {draw} cards. You cannot draw more this turn.");
card("k_impervious", "Fortress Wall", "knight", "skill", 2, "rare", "🏰", { block: 30, exhaust: true }, { block: 40 }, "Gain {block} Block. Exhaust.");
card("k_demon", "Knight's Oath", "knight", "power", 2, "rare", "👑", { demon: 2 }, { demon: 3 }, "At the start of each turn gain {demon} Strength.");
card("k_metallic", "Steel Skin", "knight", "power", 1, "uncommon", "⚙", { metallicize: 3 }, { metallicize: 4 }, "At the end of your turn gain {metallicize} Block.");
card("k_reaper", "Reaper Arc", "knight", "attack", 2, "rare", "🌙", { dmg: 4, aoe: true, healDealt: true }, { dmg: 6 }, "Deal {dmg} damage to ALL enemies. Restore HP equal to unblocked damage.");
card("k_limit", "Heroic Blow", "knight", "attack", 1, "rare", "🌟", { dblStr: true, dmg: 0, exhaust: true }, { cost: 0 }, "Double your Strength. Deal {dmg} damage. Exhaust.");
card("k_battlecry", "Rally Call", "knight", "skill", 0, "common", "📣", { draw: 2, exhaust: true }, { draw: 3 }, "Draw {draw} cards. Exhaust.");

// ---- Ember Weaver (21) ----
card("e_bolt", "Ember Bolt", "ember", "attack", 1, "basic", "🔥", { dmg: 6 }, { dmg: 9 }, "Deal {dmg} damage.");
card("e_ward", "Cinder Ward", "ember", "skill", 1, "basic", "🛡", { block: 5 }, { block: 8 }, "Gain {block} Block.");
card("e_kindle", "Kindle", "ember", "skill", 1, "basic", "✨", { ember: 1, draw: 1 }, { ember: 2 }, "Gain {ember} Ember. Draw {draw} card(s).");
card("e_scorch", "Scorch", "ember", "attack", 1, "common", "🌡", { dmg: 5, burn: 3 }, { dmg: 7, burn: 4 }, "Deal {dmg} damage. Apply {burn} Burn.");
card("e_spray", "Cinder Spray", "ember", "attack", 1, "common", "🎇", { dmg: 4, aoe: true, burnAll: 1 }, { dmg: 6, burnAll: 2 }, "Deal {dmg} damage and apply {burnAll} Burn to ALL enemies.");
card("e_heat", "Heat Shield", "ember", "skill", 1, "common", "♨", { block: 7, burn: 1 }, { block: 9, burn: 2 }, "Gain {block} Block. Apply {burn} Burn.", "enemy");
card("e_spark", "Spark Chain", "ember", "skill", 0, "common", "⚡", { draw: 2, exhaust: true }, { draw: 3 }, "Draw {draw} cards. Exhaust.");
card("e_fan", "Fan the Flames", "ember", "skill", 1, "common", "🪭", { ember: 2 }, { ember: 3 }, "Gain {ember} Ember.");
card("e_warmglow", "Warm Glow", "ember", "skill", 1, "common", "🕯", { block: 6, draw: 1 }, { block: 9 }, "Gain {block} Block. Draw {draw} card(s).");
card("e_ashen", "Ashen Veil", "ember", "skill", 2, "uncommon", "🌫", { block: 12, draw: 1 }, { block: 16 }, "Gain {block} Block. Draw {draw} card(s).");
card("e_ignite", "Ignite", "ember", "skill", 1, "uncommon", "🧨", { burnDouble: true }, { cost: 0 }, "Double the enemy's Burn.", "enemy");
card("e_combust", "Combustion", "ember", "attack", 1, "uncommon", "💣", { dmgPerBurn: 2, dmg: 3 }, { dmgPerBurn: 3 }, "Deal {dmg} damage plus {dmgPerBurn} per Burn on the target.");
card("e_blaze", "Blaze", "ember", "attack", 2, "uncommon", "🔆", { dmg: 10, emberSpend: 4 }, { dmg: 10, emberSpend: 6 }, "Deal {dmg} damage plus {emberSpend} per Ember spent (spends all).");
card("e_smoke", "Smoke Screen", "ember", "skill", 1, "uncommon", "💨", { block: 5, fragile: 1 }, { block: 8, fragile: 1 }, "Gain {block} Block. Apply {fragile} Fragile.", "enemy");
card("e_flare", "Flare", "ember", "attack", 0, "common", "☄", { dmg: 4, ember: 1 }, { dmg: 6 }, "Deal {dmg} damage. Gain {ember} Ember.");
card("e_wildfire", "Wildfire", "ember", "power", 1, "uncommon", "🌲", { wildfire: 2 }, { wildfire: 3 }, "Whenever you apply Burn, apply {wildfire} more.");
card("e_pyre", "Pyre Pact", "ember", "power", 2, "rare", "🗼", { pyre: 1 }, { pyre: 2 }, "At the start of each turn gain {pyre} Ember and deal 3 damage to a random enemy.");
card("e_inferno", "Inferno", "ember", "attack", 3, "rare", "🌋", { dmg: 12, aoe: true, burnAll: 3 }, { dmg: 16, burnAll: 4 }, "Deal {dmg} damage and apply {burnAll} Burn to ALL enemies.");
card("e_sunburst", "Sunburst", "ember", "skill", 1, "rare", "☀", { ember: 3, exhaust: true }, { ember: 4 }, "Gain {ember} Ember. Exhaust.");
card("e_molten", "Molten Armor", "ember", "power", 1, "uncommon", "🪨", { metallicize: 3, thorns: 2 }, { metallicize: 4, thorns: 3 }, "Gain {metallicize} Block at end of turn and {thorns} Thorns.");
card("e_searing", "Searing Draw", "ember", "skill", 1, "common", "📜", { draw: 2, burnAll: 1 }, { draw: 3 }, "Draw {draw} cards. Apply {burnAll} Burn to ALL enemies.");

// ---- Clockwork Rogue (21) ----
card("r_cut", "Quick Cut", "rogue", "attack", 1, "basic", "🗡", { dmg: 6 }, { dmg: 9 }, "Deal {dmg} damage.");
card("r_step", "Sidestep", "rogue", "skill", 1, "basic", "👟", { block: 5 }, { block: 8 }, "Gain {block} Block.");
card("r_needle", "Venom Needle", "rogue", "skill", 1, "basic", "📍", { poison: 3 }, { poison: 5 }, "Apply {poison} Poison.", "enemy");
card("r_jab", "Combo Jab", "rogue", "attack", 0, "common", "👊", { dmg: 3, combo: 2 }, { dmg: 4, combo: 3 }, "Deal {dmg} damage plus {combo} per Combo.");
card("r_dart", "Gear Dart", "rogue", "attack", 0, "common", "⚙", { dmg: 3, draw: 1 }, { dmg: 5 }, "Deal {dmg} damage. Draw {draw} card(s).");
card("r_vanish", "Vanish", "rogue", "skill", 1, "common", "🌫", { block: 4, draw: 1 }, { block: 6, draw: 2 }, "Gain {block} Block. Draw {draw} card(s).");
card("r_toss", "Gear Toss", "rogue", "attack", 1, "common", "🔩", { dmg: 3, hits: 3 }, { dmg: 4 }, "Deal {dmg} damage 3 times.");
card("r_flurry", "Flurry", "rogue", "attack", 2, "uncommon", "🌪", { dmg: 3, hitsCombo: true }, { dmg: 4 }, "Deal {dmg} damage once per Combo this turn (at least once).");
card("r_vial", "Toxic Vial", "rogue", "skill", 1, "common", "🧪", { poisonAll: 2 }, { poisonAll: 4 }, "Apply {poisonAll} Poison to ALL enemies.");
card("r_windup", "Windup", "rogue", "skill", 0, "common", "🔑", { draw: 1, energy: 1, exhaust: true }, { draw: 2 }, "Gain {energy} Energy. Draw {draw} card(s). Exhaust.");
card("r_backstab", "Backstab", "rogue", "attack", 0, "uncommon", "🔪", { dmg: 8, exhaust: true }, { dmg: 11 }, "Deal {dmg} damage. Exhaust.");
card("r_tick", "Tick Tock", "rogue", "skill", 1, "common", "⏱", { draw: 2 }, { draw: 3 }, "Draw {draw} cards.");
card("r_exploit", "Exploit Opening", "rogue", "attack", 1, "uncommon", "🎯", { dmg: 6, bonusFragile: 6 }, { dmg: 8, bonusFragile: 9 }, "Deal {dmg} damage. If the target is Fragile, deal {bonusFragile} more.");
card("r_evasion", "Evasion", "rogue", "skill", 1, "common", "🤸", { block: 6, nextTurnBlock: 3 }, { block: 8, nextTurnBlock: 5 }, "Gain {block} Block. Gain {nextTurnBlock} Block next turn.");
card("r_venom", "Venom Edge", "rogue", "attack", 1, "common", "🐍", { dmg: 5, poison: 2 }, { dmg: 7, poison: 3 }, "Deal {dmg} damage. Apply {poison} Poison.");
card("r_overclock", "Overclock", "rogue", "power", 1, "uncommon", "⏩", { overclock: 1 }, { innate: true }, "The first card you play each turn is played twice.");
card("r_finish", "Grand Finale", "rogue", "attack", 2, "rare", "🎆", { dmg: 4, combo: 5 }, { dmg: 6, combo: 7 }, "Deal {dmg} damage plus {combo} per Combo.");
card("r_spring", "Spring Step", "rogue", "skill", 0, "uncommon", "🌀", { block: 3, combo: 0, blockCombo: 2 }, { blockCombo: 3 }, "Gain {block} Block plus {blockCombo} per Combo.");
card("r_sabotage", "Sabotage", "rogue", "skill", 1, "uncommon", "🧨", { fragile: 2, draw: 1 }, { fragile: 3 }, "Apply {fragile} Fragile. Draw {draw} card(s).", "enemy");
card("r_precision", "Precision", "rogue", "power", 1, "rare", "🎛", { precision: 1 }, { precision: 2 }, "Combo gives +{precision} extra damage on Combo cards.");
card("r_chain", "Chain Reaction", "rogue", "attack", 1, "uncommon", "🔗", { dmg: 7, drawPerCombo: true }, { dmg: 9 }, "Deal {dmg} damage. Draw 1 card for every 3 Combo.");
card("r_catalyst", "Catalyst Gear", "rogue", "skill", 1, "rare", "⚗", { poisonDouble: true, exhaust: true }, { cost: 0 }, "Double the enemy's Poison. Exhaust.", "enemy");
card("r_adrenaline", "Quick Hands", "rogue", "skill", 0, "rare", "🙌", { energy: 2, draw: 1, exhaust: true }, { energy: 2, draw: 2 }, "Gain {energy} Energy. Draw {draw} card(s). Exhaust.");

// ---- Neutral rewards (3) ----
card("n_ration", "Trail Ration", "neutral", "skill", 0, "uncommon", "🍞", { heal: 4, exhaust: true }, { heal: 7 }, "Restore {heal} HP. Exhaust.");
card("n_coin", "Lucky Coin", "neutral", "skill", 0, "common", "🪙", { gold: 8, exhaust: true }, { gold: 14 }, "Gain {gold} gold. Exhaust.");
card("n_surge", "Surge", "neutral", "skill", 0, "rare", "💫", { energy: 2, draw: 2, exhaust: true }, { energy: 3 }, "Gain {energy} Energy. Draw {draw} cards. Exhaust.");

const HEROES = {
  knight: { id: "knight", name: "Bastion Knight", emoji: "🛡", hp: 78, pro: false, desc: "Armor, Strength and heavy blows. Gains Block easily and punishes Fragile enemies.", starter: [["k_strike", 4], ["k_guard", 4], ["k_bash", 1], ["k_ironwave", 1]], relic: "anchor_plate" },
  ember: { id: "ember", name: "Ember Weaver", emoji: "🔥", hp: 68, pro: true, desc: "Stores Ember to fuel spells and stacks Burn that scorches enemies at the end of their turn.", starter: [["e_bolt", 4], ["e_ward", 4], ["e_kindle", 1], ["e_scorch", 1]], relic: "ember_core" },
  rogue: { id: "rogue", name: "Clockwork Rogue", emoji: "⚙", hp: 66, pro: true, desc: "Plays many cheap cards to build Combo, draws through the deck and wears foes down with Poison.", starter: [["r_cut", 4], ["r_step", 4], ["r_needle", 1], ["r_jab", 1]], relic: "pocket_watch" }
};

function cardVals(c, up) { const v = Object.assign({}, c.fx); if (up) { for (const k in c.up) { if (k === "cost") continue; v[k] = c.up[k]; } } return v; }
function cardCost(inst) { const c = C[inst.id]; if (inst.up && c.up.cost != null) return c.up.cost; return c.cost; }
function cardText(inst) {
  const c = C[inst.id]; const v = cardVals(c, inst.up);
  return c.text.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : (k === "draw" ? 1 : 0)));
}

/* ---------------- relics (27) ---------------- */
const RELICS = {
  anchor_plate: { name: "Anchor Plate", icon: "⚓", desc: "Start each combat with 8 Block.", starter: true },
  ember_core: { name: "Ember Core", icon: "🔶", desc: "Start each combat with 1 Ember.", starter: true },
  pocket_watch: { name: "Pocket Watch", icon: "⌚", desc: "At the end of your turn, if Combo is 3 or more, gain 3 Block.", starter: true },
  iron_ring: { name: "Iron Ring", icon: "💍", desc: "Gain 1 Strength at the start of each combat." },
  whetstone: { name: "Old Whetstone", icon: "🪨", desc: "Your first Attack each combat deals 4 extra damage." },
  tome: { name: "Scholar's Tome", icon: "📖", desc: "Draw 1 extra card on the first turn of each combat." },
  lantern: { name: "Brass Lantern", icon: "🏮", desc: "Gain 1 extra Energy on the first turn of each combat." },
  tea_kettle: { name: "Travel Kettle", icon: "🫖", desc: "Rest sites heal 10 extra HP." },
  coin_purse: { name: "Fat Coin Purse", icon: "👛", desc: "Gain 25% more gold from battles." },
  bandage_kit: { name: "Field Kit", icon: "🎒", desc: "Heal 6 HP after each combat victory." },
  thorn_cloak: { name: "Thorn Cloak", icon: "🌵", desc: "Start each combat with 3 Thorns." },
  venom_fang: { name: "Venom Fang", icon: "🦷", desc: "At the start of each combat apply 3 Poison to ALL enemies." },
  matchbox: { name: "Matchbox", icon: "🧨", desc: "At the start of each combat apply 3 Burn to ALL enemies." },
  gear_spring: { name: "Gear Spring", icon: "🌀", desc: "Start each turn with +1 Combo." },
  hourglass: { name: "Cracked Hourglass", icon: "⏳", desc: "Every 3rd turn, gain 1 extra Energy." },
  oak_shield: { name: "Oak Shield", icon: "🪵", desc: "Block is not fully removed at the start of your turn; keep up to 5." },
  lucky_dice: { name: "Lucky Dice", icon: "🎲", desc: "Elites drop an extra card reward choice." },
  merchant_seal: { name: "Merchant Seal", icon: "🏷", desc: "Shop prices are 25% lower." },
  feather: { name: "Swift Feather", icon: "🪶", desc: "Draw 6 cards each turn instead of 5." },
  heart_locket: { name: "Heart Locket", icon: "💛", desc: "Raise max HP by 10 and heal 10." },
  sun_shard: { name: "Sun Shard", icon: "🌞", desc: "Whenever you play a Power, gain 4 Block." },
  ink_vial: { name: "Ink Vial", icon: "🖋", desc: "Whenever you play a Skill, deal 2 damage to a random enemy." },
  war_drum: { name: "War Drum", icon: "🥁", desc: "Every 3 Attacks you play, gain 1 Strength." },
  turtle_shell: { name: "Turtle Shell", icon: "🐢", desc: "Start each combat with 12 Block, but draw 1 fewer card on turn 1." },
  gilded_key: { name: "Gilded Key", icon: "🗝", desc: "Treasure chests grant a relic and 40 gold." },
  phoenix_ash: { name: "Phoenix Ash", icon: "🐦", desc: "The first time you would be defeated, revive at 30% HP. Single use." },
  crown_shard: { name: "Crown Shard", icon: "👑", desc: "Bosses drop 2 relic choices instead of 1." },
  magnet: { name: "Card Magnet", icon: "🧲", desc: "Card rewards offer 4 choices instead of 3." }
};
const RELIC_POOL = Object.keys(RELICS).filter(k => !RELICS[k].starter);

/* ---------------- enemies ---------------- */
// moves: {kind:'atk'|'def'|'buff'|'debuff'|'atkdef'|'atkdebuff', dmg, hits, block, str, fragile, burn, poison, label}
const ENEMIES = {
  slime: { name: "Moss Slime", emoji: "🟢", hp: [12, 16], moves: [{ kind: "atk", dmg: 6 }, { kind: "atkdebuff", dmg: 4, fragile: 1 }, { kind: "atk", dmg: 6 }] },
  bat: { name: "Cave Bat", emoji: "🦇", hp: [10, 14], moves: [{ kind: "atk", dmg: 3, hits: 2 }, { kind: "atk", dmg: 5 }, { kind: "buff", str: 2 }] },
  goblin: { name: "Goblin Scrapper", emoji: "👺", hp: [16, 20], moves: [{ kind: "atk", dmg: 7 }, { kind: "def", block: 6 }, { kind: "atk", dmg: 9 }] },
  cultist: { name: "Hooded Chanter", emoji: "🧙", hp: [22, 26], moves: [{ kind: "buff", str: 3, ritual: true }, { kind: "atk", dmg: 6 }, { kind: "atk", dmg: 6 }] },
  shroom: { name: "Spore Shroom", emoji: "🍄", hp: [18, 22], moves: [{ kind: "atkdebuff", dmg: 4, fragile: 2 }, { kind: "atk", dmg: 7 }, { kind: "def", block: 8 }] },
  skeleton: { name: "Bone Guard", emoji: "💀", hp: [26, 30], moves: [{ kind: "atkdef", dmg: 6, block: 6 }, { kind: "atk", dmg: 8 }, { kind: "atk", dmg: 5, hits: 2 }] },
  brute: { name: "Dungeon Brute", emoji: "👹", hp: [42, 46], elite: true, moves: [{ kind: "atk", dmg: 12 }, { kind: "buff", str: 3 }, { kind: "atk", dmg: 8, hits: 2 }, { kind: "atkdebuff", dmg: 10, fragile: 2 }] },
  sentinel: { name: "Rust Sentinel", emoji: "🤖", hp: [46, 52], elite: true, moves: [{ kind: "atkdef", dmg: 9, block: 10 }, { kind: "atk", dmg: 7, hits: 2 }, { kind: "buff", str: 2, block: 8 }, { kind: "atk", dmg: 14 }] },
  boss1: { name: "The Root Tyrant", emoji: "🌳", hp: [78, 78], boss: true, moves: [{ kind: "buff", str: 2 }, { kind: "atk", dmg: 10 }, { kind: "atkdebuff", dmg: 7, fragile: 2 }, { kind: "atk", dmg: 6, hits: 2 }, { kind: "def", block: 14 }] },
  wraith: { name: "Lantern Wraith", emoji: "👻", hp: [30, 36], moves: [{ kind: "atk", dmg: 9 }, { kind: "atkdebuff", dmg: 5, burn: 2 }, { kind: "def", block: 9 }] },
  golem: { name: "Clay Golem", emoji: "🗿", hp: [44, 50], moves: [{ kind: "atkdef", dmg: 10, block: 8 }, { kind: "atk", dmg: 14 }, { kind: "buff", str: 2 }] },
  spider: { name: "Gear Spider", emoji: "🕷", hp: [24, 30], moves: [{ kind: "atkdebuff", dmg: 6, fragile: 1 }, { kind: "atk", dmg: 4, hits: 3 }, { kind: "atk", dmg: 9 }] },
  knight2: { name: "Fallen Knight", emoji: "🤺", hp: [38, 44], moves: [{ kind: "atk", dmg: 11 }, { kind: "def", block: 12 }, { kind: "atk", dmg: 6, hits: 2 }, { kind: "buff", str: 3 }] },
  hexer: { name: "Bog Hexer", emoji: "🧟", hp: [60, 66], elite: true, moves: [{ kind: "atkdebuff", dmg: 8, fragile: 2, burn: 2 }, { kind: "atk", dmg: 12 }, { kind: "buff", str: 3 }, { kind: "atk", dmg: 5, hits: 3 }] },
  boss2: { name: "Clockwork Wyrm", emoji: "🐉", hp: [120, 120], boss: true, moves: [{ kind: "atk", dmg: 12 }, { kind: "atkdef", dmg: 8, block: 12 }, { kind: "atk", dmg: 5, hits: 3 }, { kind: "buff", str: 3 }, { kind: "atkdebuff", dmg: 10, fragile: 2 }] },
  imp: { name: "Cinder Imp", emoji: "😈", hp: [34, 40], moves: [{ kind: "atkdebuff", dmg: 7, burn: 3 }, { kind: "atk", dmg: 10 }, { kind: "buff", str: 2 }] },
  orb: { name: "Watcher Orb", emoji: "🔮", hp: [40, 46], moves: [{ kind: "atk", dmg: 6, hits: 2 }, { kind: "def", block: 14 }, { kind: "atkdebuff", dmg: 8, fragile: 2 }] },
  titan: { name: "Obsidian Titan", emoji: "🖤", hp: [70, 78], elite: true, moves: [{ kind: "atk", dmg: 16 }, { kind: "atkdef", dmg: 10, block: 14 }, { kind: "buff", str: 4 }, { kind: "atk", dmg: 7, hits: 3 }] },
  boss3: { name: "The Hollow Crown", emoji: "👸", hp: [170, 170], boss: true, moves: [{ kind: "atk", dmg: 8, hits: 2 }, { kind: "buff", str: 3, block: 10 }, { kind: "atkdebuff", dmg: 12, fragile: 2, burn: 2 }, { kind: "atk", dmg: 18 }, { kind: "atk", dmg: 6, hits: 3 }] }
};
const ACTS = [
  { name: "Act I · Mossy Depths", normal: [["slime", "slime"], ["bat", "bat"], ["goblin"], ["slime", "bat"], ["cultist"], ["shroom", "slime"], ["goblin", "bat"]], elite: [["brute"], ["sentinel"]], boss: "boss1" },
  { name: "Act II · Sunken Halls", normal: [["wraith", "spider"], ["golem"], ["knight2"], ["spider", "spider"], ["wraith", "wraith"], ["skeleton", "skeleton"]], elite: [["hexer"], ["sentinel", "spider"]], boss: "boss2" },
  { name: "Act III · The Hollow Throne", normal: [["imp", "imp"], ["orb"], ["knight2", "imp"], ["golem", "spider"], ["orb", "wraith"]], elite: [["titan"], ["hexer", "imp"]], boss: "boss3" }
];

/* ---------------- run state ---------------- */
let run = null;
let combat = null;
let uidSeq = 1;
const hasRelic = (id) => run && run.relics.some(r => r === id || (RELICS[r] && RELICS[r].fx === id));

function saveRun() { try { if (run && !run.over) localStorage.setItem(RUN_KEY, JSON.stringify({ run, combat })); else localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ } }
function loadRun() { try { const r = JSON.parse(localStorage.getItem(RUN_KEY) || "null"); if (r && r.run) { run = r.run; combat = r.combat; uidSeq = run.uidSeq || 1000; return true; } } catch (e) { /* ignore */ } return false; }

function newRun(heroId, dailyKey) {
  const seed = window.__ddSeed != null ? (window.__ddSeed >>> 0) : dailyKey ? hashStr("deckdungeon-" + dailyKey) : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  window.__ddSeed = null;
  const h = HEROES[heroId];
  run = { hero: heroId, seed, rngState: seed | 0, daily: dailyKey || null, hp: h.hp, maxHp: h.hp, gold: 99, deck: [], relics: [h.relic], act: 0, maps: [], pos: null, floor: 0, over: false, won: false, phoenixUsed: false, potions: [], uidSeq: 1, stats: { kills: 0, cards: 0 } };
  uidSeq = 1;
  h.starter.forEach(([id, n]) => { for (let i = 0; i < n; i++) run.deck.push({ uid: uidSeq++, id, up: false }); });
  if (hasRelic("heart_locket")) { run.maxHp += 10; run.hp += 10; }
  for (let a = 0; a < ACTS.length; a++) run.maps.push(genMap(a));
  meta.runs++; persistMeta();
  combat = null;
  showMap();
  saveRun();
}

/* ---------------- map generation ---------------- */
const NODE_ICON = { monster: "⚔", elite: "💀", rest: "🔥", shop: "🛒", event: "❓", treasure: "🎁", boss: "👑", start: "🚪" };
function genMap(act) {
  const ROWS = 9; // rows 0..7 + boss row 8
  const COLS = 5;
  const rows = [];
  rows.push([{ col: 2, type: "start", next: [] }]);
  for (let r = 1; r <= ROWS - 1; r++) {
    const n = r === 1 ? 3 : ri(3, 4);
    const cols = shuffle([0, 1, 2, 3, 4]).slice(0, n).sort((a, b) => a - b);
    rows.push(cols.map(c => ({ col: c, type: "monster", next: [] })));
  }
  rows.push([{ col: 2, type: "boss", next: [] }]);
  // connect
  for (let r = 0; r < ROWS; r++) {
    const cur = rows[r], nxt = rows[r + 1];
    cur.forEach(nd => {
      const sorted = nxt.map((m, i) => ({ i, d: Math.abs(m.col - nd.col) })).sort((a, b) => a.d - b.d);
      const k = r === 0 ? nxt.length : (rnd() < 0.45 ? 2 : 1);
      sorted.slice(0, Math.min(k, sorted.length)).forEach(s => { if (!nd.next.includes(s.i)) nd.next.push(s.i); });
    });
    // ensure every next node has a parent
    nxt.forEach((m, i) => {
      if (!cur.some(nd => nd.next.includes(i))) {
        const best = cur.map((nd, j) => ({ j, d: Math.abs(nd.col - m.col) })).sort((a, b) => a.d - b.d)[0].j;
        cur[best].next.push(i);
      }
    });
  }
  // assign types
  for (let r = 1; r <= ROWS - 1; r++) {
    rows[r].forEach(nd => {
      if (r === 1) { nd.type = "monster"; return; }
      if (r === ROWS - 1) { nd.type = "rest"; return; }
      if (r === 5) { nd.type = "treasure"; return; }
      const x = rnd();
      if (r >= 3 && x < 0.16) nd.type = "elite";
      else if (x < 0.30) nd.type = "event";
      else if (x < 0.42) nd.type = "rest";
      else if (x < 0.50) nd.type = "shop";
      else nd.type = "monster";
    });
  }
  // make sure at least one shop and one elite exist
  const flat = rows.slice(2, ROWS - 1).flat();
  if (!flat.some(n => n.type === "shop")) pick(flat).type = "shop";
  if (!rows.slice(3, ROWS - 1).flat().some(n => n.type === "elite")) pick(rows.slice(3, ROWS - 1).flat()).type = "elite";
  return { act, rows, visited: [] };
}

/* ---------------- combat engine ---------------- */
function startCombat(enc, kind) {
  lastCombatKind = kind;
  const scale = 1 + (window.__ddAsc || 0) * 0.06;
  combat = {
    kind, enc, turn: 0, energy: 3, maxEnergy: 3,
    draw: shuffle(run.deck.map(c => ({ uid: c.uid, id: c.id, up: c.up }))), hand: [], discard: [], exhaust: [],
    player: { block: 0, str: 0, poison: 0, burn: 0, fragile: 0, thorns: 0, metallicize: 0, demon: 0, ember: 0, combo: 0, precision: 0, overclock: 0, pyre: 0, wildfire: 0, nextBlock: 0, noDraw: false, attacksPlayed: 0, cardsPlayed: 0, firstAttackDone: false },
    enemies: enc.map((id, i) => { const e = ENEMIES[id]; return { id, idx: i, name: e.name, emoji: e.emoji, hp: ri(e.hp[0], e.hp[1]) * scale, maxHp: 0, block: 0, str: 0, poison: 0, burn: 0, fragile: 0, ritual: 0, moveIdx: Math.floor(rnd() * e.moves.length), dead: false }; }),
    over: false, targetSel: null, log: ""
  };
  combat.enemies.forEach(e => { e.maxHp = e.hp; });
  const p = combat.player;
  if (hasRelic("anchor_plate")) p.block += 8;
  if (hasRelic("turtle_shell")) p.block += 12;
  if (hasRelic("iron_ring")) p.str += 1;
  if (hasRelic("thorn_cloak")) p.thorns += 3;
  if (hasRelic("ember_core")) p.ember += 1;
  if (hasRelic("venom_fang")) combat.enemies.forEach(e => { e.poison += 3; });
  if (hasRelic("matchbox")) combat.enemies.forEach(e => { e.burn += 3; });
  combat.enemies.forEach(chooseIntent);
  startTurn();
  showScreen("combat");
  renderCombat();
  saveRun();
}
function chooseIntent(e) { const mv = ENEMIES[e.id].moves; e.intent = mv[e.moveIdx % mv.length]; }
function aliveEnemies() { return combat.enemies.filter(e => !e.dead); }

function drawCards(n) {
  const p = combat.player;
  for (let i = 0; i < n; i++) {
    if (p.noDraw && combat.turn > 0 && i > 0 && drawCards.fromTrance) break;
    if (combat.hand.length >= 10) break;
    if (!combat.draw.length) {
      if (!combat.discard.length) break;
      combat.draw = shuffle(combat.discard.splice(0));
      SFX.shuffle();
    }
    combat.hand.push(combat.draw.pop());
  }
}
function startTurn() {
  const p = combat.player;
  combat.turn++;
  p.block = hasRelic("oak_shield") ? Math.min(p.block, 5) : 0;
  if (p.nextBlock) { p.block += p.nextBlock; p.nextBlock = 0; }
  // poison on player at start of turn
  if (p.poison > 0) { loseHp(p.poison); p.poison--; }
  if (run.hp <= 0) return checkPlayerDead();
  combat.energy = combat.maxEnergy;
  if (combat.turn === 1 && hasRelic("lantern")) combat.energy++;
  if (hasRelic("hourglass") && combat.turn % 3 === 0) combat.energy++;
  p.combo = hasRelic("gear_spring") ? 1 : 0;
  p.cardsPlayed = 0;
  p.noDraw = false;
  if (p.demon) p.str += p.demon;
  if (p.pyre) { p.ember += p.pyre; const a = aliveEnemies(); if (a.length) dealDamageToEnemy(pick(a), 3, { noStr: true, source: "power" }); }
  let n = hasRelic("feather") ? 6 : 5;
  if (combat.turn === 1) { if (hasRelic("tome")) n++; if (hasRelic("turtle_shell")) n--; }
  drawCards(n);
  if (combat.turn > 1) SFX.turn();
}
function loseHp(n) { run.hp = Math.max(0, run.hp - n); }

function playerAttackDamage(base, target, opts = {}) {
  const p = combat.player;
  let d = base + (opts.noStr ? 0 : p.str);
  if (opts.firstAttackBonus) d += opts.firstAttackBonus;
  if (target && target.fragile > 0) d = Math.floor(d * 1.5);
  return Math.max(0, d);
}
function dealDamageToEnemy(e, dmg, opts = {}) {
  if (!e || e.dead) return 0;
  let d = opts.raw ? dmg : playerAttackDamage(dmg, e, opts);
  if (opts.bonus) d += opts.bonus;
  const blocked = Math.min(e.block, d);
  e.block -= blocked;
  const hpLoss = d - blocked;
  e.hp -= hpLoss;
  floatText("enemy", e.idx, "-" + d, "dmg");
  SFX.hit();
  flashEnemy(e.idx);
  if (e.hp <= 0) killEnemy(e);
  return hpLoss;
}
function killEnemy(e) {
  e.dead = true; e.hp = 0; run.stats.kills++;
  if (combat.player.healOnKill) run.hp = Math.min(run.maxHp, run.hp + combat.player.healOnKill);
}
function enemyAttackDamage(e, base) {
  let d = base + e.str;
  if (combat.player.fragile > 0) d = Math.floor(d * 1.5);
  return Math.max(0, d);
}
function damagePlayer(d, attacker) {
  const p = combat.player;
  const blocked = Math.min(p.block, d);
  p.block -= blocked;
  const hpLoss = d - blocked;
  if (hpLoss > 0) { loseHp(hpLoss); floatText("player", 0, "-" + hpLoss, "dmg"); SFX.hurt(); flashPlayer(); }
  else { floatText("player", 0, "Blocked", "blk"); SFX.block(); }
  if (p.thorns > 0 && attacker && !attacker.dead) { attacker.hp -= p.thorns; floatText("enemy", attacker.idx, "-" + p.thorns, "dmg"); if (attacker.hp <= 0) killEnemy(attacker); }
  checkPlayerDead();
}
function checkPlayerDead() {
  if (run.hp > 0 || combat.over) return false;
  if (hasRelic("phoenix_ash") && !run.phoenixUsed) {
    run.phoenixUsed = true; run.hp = Math.ceil(run.maxHp * 0.3);
    run.relics = run.relics.filter(r => r !== "phoenix_ash");
    toast("Phoenix Ash revived you!"); log("Phoenix Ash revived you!");
    return false;
  }
  combat.over = true;
  setTimeout(() => endRun(false), 700);
  return true;
}

function cardNeedsTarget(inst) {
  const c = C[inst.id], v = cardVals(c, inst.up);
  if (c.type === "attack" && !v.aoe) return true;
  if (c.target === "enemy") return true;
  if ((v.poison || v.burn || v.fragile || v.sunder || v.burnDouble || v.poisonDouble) && !v.aoe && c.type !== "attack") return true;
  return false;
}
function canPlay(inst) {
  if (!combat || combat.over || busy) return false;
  return cardCost(inst) <= combat.energy;
}

let busy = false;
function playCard(inst, targetIdx) {
  if (!canPlay(inst)) { if (cardCost(inst) > combat.energy) toast("Not enough Energy"); return; }
  const hi = combat.hand.indexOf(inst);
  if (hi < 0) return;
  const c = C[inst.id];
  if (cardNeedsTarget(inst) && aliveEnemies().length > 1 && targetIdx == null) { combat.targetSel = inst; renderCombat(); toast("Choose a target"); return; }
  let target = targetIdx != null ? combat.enemies[targetIdx] : aliveEnemies()[0];
  if (target && target.dead) target = aliveEnemies()[0];
  combat.targetSel = null;
  combat.energy -= cardCost(inst);
  combat.hand.splice(hi, 1);
  run.stats.cards++;
  const p = combat.player;
  p.cardsPlayed++;
  const times = (p.overclock && p.cardsPlayed === 1) ? 2 : 1;
  SFX.card();
  for (let t = 0; t < times; t++) resolveCard(inst, target);
  p.combo++;
  if (c.type === "attack") {
    p.attacksPlayed++;
    if (hasRelic("war_drum") && p.attacksPlayed % 3 === 0) { p.str++; floatText("player", 0, "+1 Strength", "st"); }
  }
  if (c.type === "power" && hasRelic("sun_shard")) p.block += 4;
  if (c.type === "skill" && hasRelic("ink_vial")) { const a = aliveEnemies(); if (a.length) dealDamageToEnemy(pick(a), 2, { noStr: true }); }
  const v = cardVals(c, inst.up);
  if (v.exhaust) combat.exhaust.push(inst); else if (c.type === "power") combat.exhaust.push(inst); else combat.discard.push(inst);
  checkCombatEnd();
  renderCombat();
  saveRun();
}

function applyBurn(e, n) { if (!e || e.dead) return; e.burn += n + (combat.player.wildfire ? combat.player.wildfire : 0); }
function applyPoison(e, n) { if (!e || e.dead) return; e.poison += n; }

function resolveCard(inst, target) {
  const c = C[inst.id]; const v = cardVals(c, inst.up); const p = combat.player;
  const enemies = () => aliveEnemies();
  // damage
  if (c.type === "attack") {
    let base = v.dmg || 0;
    let hits = v.hits || 1;
    if (v.bodyblock) base = p.block;
    if (v.combo) base += v.combo * p.combo + (p.precision ? p.precision * p.combo : 0);
    if (v.hitsCombo) hits = Math.max(1, p.combo);
    if (v.dmgPerBurn && target) base += v.dmgPerBurn * target.burn;
    if (v.emberSpend) { base += v.emberSpend * p.ember; }
    if (v.bonusFragile && target && target.fragile > 0) base += v.bonusFragile;
    if (v.dblStr) p.str *= 2;
    let bonus = 0;
    if (hasRelic("whetstone") && !p.firstAttackDone) { bonus = 4; p.firstAttackDone = true; }
    let dealt = 0;
    for (let h = 0; h < hits; h++) {
      if (v.aoe) { for (const e of enemies()) dealt += dealDamageToEnemy(e, base, { bonus }); }
      else if (target && !target.dead) dealt += dealDamageToEnemy(target, base, { bonus });
      else { const a = enemies()[0]; if (a) dealt += dealDamageToEnemy(a, base, { bonus }); }
      bonus = 0;
    }
    if (v.healDealt && dealt > 0) { run.hp = Math.min(run.maxHp, run.hp + dealt); floatText("player", 0, "+" + dealt, "heal"); }
    if (v.emberSpend) p.ember = 0;
  }
  if (v.block) { let b = v.block; p.block += b; floatText("player", 0, "+" + b + " Block", "blk"); SFX.block(); }
  if (v.blockCombo) { const b = v.blockCombo * p.combo; p.block += b; }
  if (v.blockPer && v.exhaustNonAttack) {
    const list = combat.hand.filter(h => C[h.id].type !== "attack");
    list.forEach(h => { combat.hand.splice(combat.hand.indexOf(h), 1); combat.exhaust.push(h); });
    const b = list.length * v.blockPer; p.block += b; if (b) floatText("player", 0, "+" + b + " Block", "blk");
  }
  // debuffs / dots
  const single = () => (target && !target.dead) ? target : enemies()[0];
  if (v.fragile) { const e = single(); if (e) e.fragile += v.fragile; }
  if (v.poison) applyPoison(single(), v.poison);
  if (v.burn && !(c.type === "attack" && v.aoe)) applyBurn(single(), v.burn);
  if (v.burnAll) enemies().forEach(e => applyBurn(e, v.burnAll));
  if (v.poisonAll) enemies().forEach(e => applyPoison(e, v.poisonAll));
  if (v.sunder) { const e = single(); if (e) { e.str -= v.sunder; } }
  if (v.burnDouble) { const e = single(); if (e) e.burn *= 2; }
  if (v.poisonDouble) { const e = single(); if (e) e.poison *= 2; }
  if (v.str) p.str += v.str;
  // resources
  if (v.ember) p.ember += v.ember;
  if (v.energy) combat.energy += v.energy;
  if (v.heal) { run.hp = Math.min(run.maxHp, run.hp + v.heal); floatText("player", 0, "+" + v.heal, "heal"); }
  if (v.gold) run.gold += v.gold;
  if (v.nextTurnBlock) p.nextBlock += v.nextTurnBlock;
  if (v.draw) { const before = p.noDraw; if (!before) drawCards(v.draw); if (v.noDraw) p.noDraw = true; }
  if (v.drawPerCombo) { const n = Math.floor(p.combo / 3); if (n && !p.noDraw) drawCards(n); }
  if (v.addCard) { for (let i = 0; i < v.addCard[1]; i++) { const cp = { uid: uidSeq++, id: v.addCard[0], up: inst.up }; if (v.addCard[2] === "discard") combat.discard.push(cp); else combat.hand.push(cp); } }
  // powers
  if (v.demon) p.demon += v.demon;
  if (v.metallicize) p.metallicize += v.metallicize;
  if (v.thorns) p.thorns += v.thorns;
  if (v.wildfire) p.wildfire += v.wildfire;
  if (v.pyre) p.pyre += v.pyre;
  if (v.overclock) p.overclock += v.overclock;
  if (v.precision) p.precision += v.precision;
  if (c.type === "power") SFX.power();
}

function checkCombatEnd() {
  if (!combat || combat.over) return;
  if (!aliveEnemies().length) { combat.over = true; setTimeout(combatVictory, 600); }
}

async function endTurn() {
  if (!combat || combat.over || busy) return;
  busy = true;
  combat.targetSel = null;
  const p = combat.player;
  // end of player turn
  if (p.metallicize) { p.block += p.metallicize; floatText("player", 0, "+" + p.metallicize + " Block", "blk"); }
  if (hasRelic("pocket_watch") && p.combo >= 3) p.block += 3;
  combat.discard.push(...combat.hand.splice(0));
  renderCombat();
  await wait(fast() ? 120 : 350);
  // enemies act
  for (const e of combat.enemies) {
    if (e.dead || combat.over) continue;
    // poison at start of enemy turn
    if (e.poison > 0) { e.hp -= e.poison; floatText("enemy", e.idx, "-" + e.poison, "dmg"); e.poison--; if (e.hp <= 0) { killEnemy(e); renderCombat(); continue; } }
    e.block = 0;
    const it = e.intent;
    markActing(e.idx);
    if (it.kind === "atk" || it.kind === "atkdef" || it.kind === "atkdebuff") {
      const hits = it.hits || 1;
      for (let h = 0; h < hits; h++) { if (run.hp <= 0 && combat.over) break; damagePlayer(enemyAttackDamage(e, it.dmg), e); renderCombat(); await wait(fast() ? 60 : 180); }
    }
    if (it.block) { e.block += it.block; floatText("enemy", e.idx, "+" + it.block + " Block", "blk"); }
    if (it.str) { e.str += it.str; floatText("enemy", e.idx, "+" + it.str + " Strength", "st"); }
    if (e.ritual) e.str += e.ritual;
    if (it.ritual) e.ritual += it.str || 3;
    if (it.fragile) { p.fragile += it.fragile; floatText("player", 0, "+" + it.fragile + " Fragile", "st"); }
    if (it.burn) { p.burn += it.burn; }
    if (it.poison) { p.poison += it.poison; }
    e.moveIdx++;
    chooseIntent(e);
    renderCombat();
    await wait(fast() ? 80 : 260);
    if (combat.over) break;
  }
  // burn at end of enemy turn
  for (const e of combat.enemies) { if (!e.dead && e.burn > 0) { e.hp -= e.burn; floatText("enemy", e.idx, "-" + e.burn + " 🔥", "dmg"); e.burn--; if (e.hp <= 0) killEnemy(e); } }
  if (p.burn > 0) { loseHp(p.burn); floatText("player", 0, "-" + p.burn + " 🔥", "dmg"); p.burn--; checkPlayerDead(); }
  if (p.fragile > 0) p.fragile--;
  combat.enemies.forEach(e => { if (e.fragile > 0) e.fragile--; });
  renderCombat();
  busy = false;
  if (combat.over) { checkCombatEnd(); return; }
  if (!aliveEnemies().length) { combat.over = true; combatVictory(); return; }
  startTurn();
  renderCombat();
  saveRun();
}
const fast = () => meta.fast;
const wait = (ms) => new Promise(r => setTimeout(r, ms));

/* ---------------- audio ---------------- */
const SFX = (() => {
  let ac = null;
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === "suspended") ac.resume().catch(() => {}); return ac; }
  function tone(f, d, type = "sine", vol = 0.15, slide = 0, delay = 0) {
    if (!meta.sound) return; const c = ctx(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05);
  }
  function noise(d, vol = 0.2, freq = 1200) {
    if (!meta.sound) return; const c = ctx(); if (!c) return;
    const n = Math.floor(c.sampleRate * d), buf = c.createBuffer(1, n, c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = buf; const fl = c.createBiquadFilter(); fl.type = "bandpass"; fl.frequency.value = freq; const g = c.createGain(); g.gain.value = vol;
    s.connect(fl).connect(g).connect(c.destination); s.start();
  }
  return {
    unlock: ctx,
    card() { noise(0.12, 0.18, 3000); tone(520, 0.08, "triangle", 0.06); },
    hit() { noise(0.14, 0.28, 900); tone(160, 0.12, "square", 0.08, -80); },
    hurt() { noise(0.2, 0.3, 500); tone(110, 0.2, "sawtooth", 0.1, -50); },
    block() { tone(880, 0.12, "triangle", 0.1, -200); noise(0.08, 0.1, 4000); },
    power() { [440, 660, 880].forEach((f, i) => tone(f, 0.25, "sine", 0.1, 0, i * 0.07)); },
    turn() { tone(330, 0.15, "triangle", 0.08); },
    shuffle() { noise(0.25, 0.12, 2500); },
    click() { tone(700, 0.05, "square", 0.04); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, "triangle", 0.14, 0, i * 0.1)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, "sawtooth", 0.08, 0, i * 0.18)); },
    coin() { tone(1400, 0.08, "square", 0.06); tone(1900, 0.12, "square", 0.05, 0, 0.07); },
    relic() { [784, 988, 1318].forEach((f, i) => tone(f, 0.3, "sine", 0.12, 0, i * 0.08)); }
  };
})();

/* ---------------- UI helpers ---------------- */
let toastTimer = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600); }
function log(msg) { if (combat) combat.log = msg; const el = $("#combatLog"); if (el) el.textContent = msg; }
$$("[data-close-dialog]").forEach(b => b.addEventListener("click", () => $("#" + b.dataset.closeDialog).close()));
$$("dialog.modal").forEach(d => d.addEventListener("click", (e) => { if (e.target === d && d.id !== "confirmDialog") d.close(); }));
function confirmBox(text, onYes) {
  $("#confirmText").textContent = text;
  const dlg = $("#confirmDialog"); dlg.showModal();
  $("#confirmYes").onclick = () => { dlg.close(); onYes(); };
  $("#confirmNo").onclick = () => dlg.close();
}
const SCREENS = ["titleScreen", "heroScreen", "mapScreen", "combatScreen", "roomScreen"];
let currentScreen = "title";
function showScreen(name) {
  currentScreen = name;
  SCREENS.forEach(s => { $("#" + s).hidden = (s !== name + "Screen"); });
  renderTopbar();
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function renderTopbar() {
  const el = $("#runStats");
  const inRun = run && !run.over && currentScreen !== "title" && currentScreen !== "hero";
  $("#deckBtn").hidden = !inRun; $("#mapBtn").hidden = !inRun;
  if (!inRun) { el.innerHTML = '<span class="pill">DeckDungeon</span>'; return; }
  const h = HEROES[run.hero];
  el.innerHTML = '<span class="pill">' + h.emoji + " ❤ " + run.hp + "/" + run.maxHp + '</span><span class="pill">🪙 ' + run.gold + '</span><span class="pill">' + (run.act + 1) + "-" + run.floor + '</span><span class="relic-row">' + run.relics.map(r => '<span class="relic" data-relic="' + r + '" title="' + esc(RELICS[r].name) + '">' + RELICS[r].icon + "</span>").join("") + "</span>";
  $$(".relic", el).forEach(x => x.addEventListener("click", () => { const r = RELICS[x.dataset.relic]; toast(r.name + ": " + r.desc); }));
}

/* ---------------- cards rendering ---------------- */
function cardEl(inst, opts = {}) {
  const c = C[inst.id];
  const d = document.createElement("div");
  d.className = "card " + c.type + (inst.up ? " upg" : "") + (opts.mini ? " mini" : "");
  d.dataset.uid = inst.uid;
  const cost = cardCost(inst);
  d.innerHTML = '<span class="cost">' + cost + '</span><div class="cname">' + esc(c.name) + (inst.up ? "+" : "") + '</div><div class="cart">' + c.art + '</div><div class="ctext">' + esc(cardText(inst)) + '</div><div class="ctype">' + c.type + "</div>";
  return d;
}
function upgradedCopy(inst) { return { uid: inst.uid, id: inst.id, up: true }; }

/* ---------------- title & hero select ---------------- */
let pendingDaily = null;
function showTitle() {
  showScreen("title");
  const saved = (() => { try { return !!localStorage.getItem(RUN_KEY); } catch (e) { return false; } })();
  $("#continueBtn").hidden = !(saved && run && !run.over);
  $("#titleProgress").textContent = "Runs " + meta.runs + " · Victories " + meta.wins + " · Best floor " + meta.best;
}
function showHeroSelect(daily) {
  pendingDaily = daily || null;
  $("#heroTitle").textContent = daily ? "Daily Run · " + daily : "Choose your hero";
  const list = $("#heroList"); list.innerHTML = "";
  Object.values(HEROES).forEach(h => {
    const locked = h.pro && !isPro();
    const b = document.createElement("button"); b.type = "button"; b.className = "hero-card";
    b.innerHTML = '<div class="h-emoji">' + h.emoji + "</div><h3>" + h.name + "</h3><p>" + h.desc + "</p><p>❤ " + h.hp + " HP · Relic: " + RELICS[h.relic].icon + " " + RELICS[h.relic].name + "</p>" + (locked ? '<div class="lock">✦ Pro hero — tap to preview</div>' : '<div class="lock" style="color:#6fe39a">▶ Play</div>');
    b.addEventListener("click", () => {
      SFX.unlock(); SFX.click();
      if (locked) { openPaywall(h.name + " is a Pro hero."); return; }
      const start = () => { newRun(h.id, pendingDaily); };
      if (run && !run.over) confirmBox("Start a new run? Your current run will be lost.", start); else start();
    });
    list.appendChild(b);
  });
  showScreen("hero");
}

/* ---------------- map ---------------- */
function curMap() { return run.maps[run.act]; }
function availableNodes() {
  const m = curMap();
  if (!run.pos) return m.rows[0][0].next.map(i => ({ row: 1, idx: i }));
  const nd = m.rows[run.pos.row][run.pos.idx];
  if (run.pos.row >= m.rows.length - 1) return [];
  return nd.next.map(i => ({ row: run.pos.row + 1, idx: i }));
}
function showMap(viewOnly = false) {
  showScreen("map");
  const m = curMap();
  const inner = $("#mapInner");
  const wrap = $("#mapWrap");
  const W = Math.min(wrap.clientWidth || 390, 560);
  const rowH = 78, topPad = 60, bottomPad = 50;
  const H = topPad + m.rows.length * rowH + bottomPad;
  inner.style.width = W + "px"; inner.style.height = H + "px";
  inner.innerHTML = "";
  const label = document.createElement("div"); label.className = "act-label"; label.style.top = "14px"; label.textContent = ACTS[run.act].name + (run.daily ? " · Daily" : "");
  inner.appendChild(label);
  const pos = (r, nd) => ({ x: W * (nd.col + 0.5) / 5 + (r % 2 ? 6 : -6) * (nd.col === 2 ? 0 : 1), y: H - bottomPad - r * rowH });
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", W); svg.setAttribute("height", H);
  let paths = "";
  m.rows.forEach((row, r) => row.forEach((nd, i) => {
    const a = pos(r, nd);
    nd.next.forEach(j => {
      const b = pos(r + 1, m.rows[r + 1][j]);
      const visited = run.pos && ((run.pos.row === r + 1 && m.visited.some(v => v.row === r && v.idx === i)) || false);
      paths += '<path d="M' + a.x + " " + a.y + " C " + a.x + " " + (a.y - rowH / 2) + ", " + b.x + " " + (b.y + rowH / 2) + ", " + b.x + " " + b.y + '" stroke="' + (visited ? "#ffb347" : "#6b4a34") + '" stroke-width="3" stroke-dasharray="6 6" fill="none"/>';
    });
  }));
  svg.innerHTML = paths;
  inner.appendChild(svg);
  const avail = viewOnly ? [] : availableNodes();
  m.rows.forEach((row, r) => row.forEach((nd, i) => {
    const p = pos(r, nd);
    const b = document.createElement("button"); b.type = "button";
    const isCur = run.pos && run.pos.row === r && run.pos.idx === i;
    const isAvail = avail.some(a => a.row === r && a.idx === i);
    const done = m.visited.some(v => v.row === r && v.idx === i);
    b.className = "node" + (isAvail ? " avail" : "") + (isCur ? " cur" : "") + (done && !isCur ? " done" : "");
    b.style.left = p.x + "px"; b.style.top = p.y + "px";
    b.textContent = NODE_ICON[nd.type] || "•";
    b.title = nd.type;
    b.setAttribute("aria-label", nd.type + (isAvail ? " (available)" : ""));
    b.addEventListener("click", () => {
      if (viewOnly) return;
      if (!isAvail) { toast(done ? "Already visited." : "Choose a glowing path ahead."); return; }
      enterNode(r, i);
    });
    inner.appendChild(b);
  }));
  const legend = document.createElement("div"); legend.className = "map-legend";
  legend.textContent = "⚔ Battle · 💀 Elite · 🔥 Rest · 🛒 Merchant · ❓ Mystery · 🎁 Treasure · 👑 Boss" + (viewOnly ? " · (viewing)" : "");
  if (viewOnly) { const back = document.createElement("button"); back.type = "button"; back.className = "btn"; back.textContent = "← Back"; back.style.marginLeft = "8px"; back.addEventListener("click", () => returnFromMapView()); legend.appendChild(back); }
  inner.appendChild(legend);
  requestAnimationFrame(() => {
    const target = run.pos ? pos(run.pos.row, m.rows[run.pos.row][run.pos.idx]).y : H;
    wrap.scrollTop = Math.max(0, target - wrap.clientHeight * 0.65);
  });
}
let mapReturn = null;
function returnFromMapView() { if (mapReturn === "combat" && combat && !combat.over) { showScreen("combat"); renderCombat(); } else if (mapReturn === "room") { showScreen("room"); } else showMap(); mapReturn = null; }

function enterNode(r, i) {
  const m = curMap();
  run.pos = { row: r, idx: i };
  m.visited.push({ row: r, idx: i });
  run.floor++;
  meta.best = Math.max(meta.best, run.act * 10 + run.floor); persistMeta();
  const nd = m.rows[r][i];
  SFX.click();
  if (nd.type === "monster") startCombat(pick(ACTS[run.act].normal), "monster");
  else if (nd.type === "elite") startCombat(pick(ACTS[run.act].elite), "elite");
  else if (nd.type === "boss") startCombat([ACTS[run.act].boss], "boss");
  else if (nd.type === "rest") showRest();
  else if (nd.type === "shop") showShop();
  else if (nd.type === "event") showEvent();
  else if (nd.type === "treasure") showTreasure();
  saveRun();
}

/* ---------------- combat rendering ---------------- */
function statusHtml(s, isPlayer) {
  const out = [];
  if (s.str) out.push('<span class="st strength">💪' + s.str + "</span>");
  if (s.poison) out.push('<span class="st poison">☠' + s.poison + "</span>");
  if (s.burn) out.push('<span class="st burn">🔥' + s.burn + "</span>");
  if (s.fragile) out.push('<span class="st fragile">💔' + s.fragile + "</span>");
  if (s.thorns) out.push('<span class="st thorns">🌵' + s.thorns + "</span>");
  if (s.metallicize) out.push('<span class="st">⚙' + s.metallicize + "</span>");
  if (s.demon) out.push('<span class="st strength">👑' + s.demon + "</span>");
  if (isPlayer && s.ember) out.push('<span class="st burn">🔶' + s.ember + " Ember</span>");
  if (s.ritual) out.push('<span class="st ritual">📿' + s.ritual + "</span>");
  return out.join("");
}
function intentText(e) {
  const it = e.intent; if (!it) return "";
  let t = "";
  if (it.dmg) { const d = enemyAttackDamage(e, it.dmg); t += "⚔ " + d + (it.hits > 1 ? "×" + it.hits : ""); }
  if (it.block) t += (t ? " " : "") + "🛡 " + it.block;
  if (it.str) t += (t ? " " : "") + "💪 +" + it.str;
  if (it.fragile) t += " 💔";
  if (it.burn) t += " 🔥";
  return t || "…";
}
function renderCombat() {
  if (!combat) return;
  const en = $("#enemies");
  en.innerHTML = "";
  const selecting = combat.targetSel != null;
  combat.enemies.forEach((e, i) => {
    const d = document.createElement("div");
    d.className = "enemy" + (e.dead ? " dead" : "") + (selecting && !e.dead ? " targetable" : "");
    d.dataset.idx = i;
    const pct = clamp(e.hp / e.maxHp, 0, 1);
    d.innerHTML = (e.dead ? "" : '<div class="intent' + (e.intent && e.intent.dmg ? " atk" : "") + '">' + intentText(e) + "</div>") +
      (e.block ? '<div class="block-badge">🛡' + e.block + "</div>" : "") +
      '<div class="sprite">' + e.emoji + '</div><div class="ename">' + esc(e.name) + '</div><div class="hpbar"><i style="transform:scaleX(' + pct + ')"></i><span>' + Math.max(0, e.hp) + "/" + e.maxHp + '</span></div><div class="statuses">' + statusHtml(e, false) + "</div>";
    d.addEventListener("click", () => {
      if (combat.targetSel && !e.dead) { const inst = combat.targetSel; playCard(inst, i); }
      else if (!e.dead) toast(e.name + " — next: " + intentText(e) + (e.fragile ? " · Fragile" : ""));
    });
    en.appendChild(d);
  });
  const p = combat.player;
  const h = HEROES[run.hero];
  const pb = $("#playerBox");
  pb.innerHTML = '<div class="psprite">' + h.emoji + '</div><div><div class="hpbar php"><i style="transform:scaleX(' + clamp(run.hp / run.maxHp, 0, 1) + ')"></i><span>❤ ' + run.hp + "/" + run.maxHp + '</span></div><div class="statuses" style="justify-content:flex-start">' + statusHtml(p, true) + '</div></div>' + (p.block ? '<div class="block-badge">🛡' + p.block + "</div>" : "");
  $("#combatLog").textContent = combat.log || "Turn " + combat.turn;
  $("#energyOrb").innerHTML = "<b>" + combat.energy + "</b><span>/" + combat.maxEnergy + "</span>";
  const cb = $("#comboBadge");
  cb.hidden = run.hero !== "rogue";
  cb.innerHTML = "Combo ×<b>" + p.combo + "</b>";
  $("#drawPile").querySelector("b").textContent = combat.draw.length;
  $("#discardPile").querySelector("b").textContent = combat.discard.length;
  $("#exhaustCount").textContent = combat.exhaust.length;
  $("#endTurnBtn").disabled = busy || combat.over;
  renderHand();
  renderTopbar();
}
function renderHand() {
  const hand = $("#hand");
  hand.innerHTML = "";
  const n = combat.hand.length;
  const area = hand.clientWidth || 300;
  const cw = window.innerWidth >= 900 ? 124 : (window.innerWidth <= 420 ? 96 : 104);
  const inset = window.innerWidth <= 480 ? 34 : 6;
  const spread = Math.min(cw * 0.86, (area - cw - inset * 2) / Math.max(1, n - 1));
  combat.hand.forEach((inst, i) => {
    const el = cardEl(inst);
    const off = (i - (n - 1) / 2);
    const rot = off * Math.min(window.innerWidth <= 480 ? 3 : 5, 18 / Math.max(1, n - 1) * 2);
    const y = Math.abs(off) * Math.abs(off) * 2.2;
    el.style.left = "calc(50% + " + (off * spread - cw / 2) + "px)";
    el.style.transform = "translateY(" + y + "px) rotate(" + rot + "deg)";
    el.style.zIndex = String(i + 1);
    if (!canPlay(inst)) el.classList.add("unplayable");
    if (combat.targetSel === inst || selectedCard === inst) el.classList.add("selected");
    let pressTimer = 0, longPressed = false;
    el.addEventListener("pointerdown", () => { longPressed = false; pressTimer = setTimeout(() => { longPressed = true; inspectCard(inst, false); }, 450); });
    el.addEventListener("pointerup", () => clearTimeout(pressTimer));
    el.addEventListener("pointerleave", () => clearTimeout(pressTimer));
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (longPressed) return;
      if (busy || combat.over) return;
      SFX.unlock();
      if (selectedCard === inst) { selectedCard = null; playCard(inst); }
      else { selectedCard = inst; combat.targetSel = null; renderCombat(); }
    });
    hand.appendChild(el);
  });
  if (selectedCard && combat.hand.includes(selectedCard)) showPlayBar();
  else hidePlayBar();
}
let selectedCard = null;
function showPlayBar() {
  let bar = $("#playBar");
  if (!bar) {
    bar = document.createElement("div"); bar.id = "playBar";
    bar.style.cssText = "position:absolute;left:50%;transform:translateX(-50%);top:-6px;display:flex;gap:6px;z-index:40";
    bar.innerHTML = '';
    $("#combatScreen").appendChild(bar);
    $("#infoBtn").addEventListener("click", (e) => { e.stopPropagation(); if (selectedCard) inspectCard(selectedCard, false); });
    $("#playBtn2").addEventListener("click", (e) => { e.stopPropagation(); const c = selectedCard; selectedCard = null; if (c) playCard(c); });
  }
  const ha = $(".hand-area").offsetTop;
  bar.style.top = Math.max(2, ha - 46) + "px";
  $("#infoBtn").hidden = false; $("#playBtn2").hidden = false;
  $("#exhaustBtn").hidden = true;
  $("#playBtn2").disabled = !canPlay(selectedCard);
}
function hidePlayBar() { $("#infoBtn").hidden = true; $("#playBtn2").hidden = true; $("#exhaustBtn").hidden = false; }
$("#combatScreen").addEventListener("click", (e) => { if (selectedCard && !e.target.closest(".card") && !e.target.closest("#playBar")) { selectedCard = null; combat.targetSel = null; renderCombat(); } });

const floatQueue = [];
function floatText(where, idx, text, cls) { floatQueue.push({ where, idx, text, cls }); requestAnimationFrame(flushFloats); }
function flushFloats() {
  while (floatQueue.length) {
    const f = floatQueue.shift();
    let host = f.where === "enemy" ? $('#enemies .enemy[data-idx="' + f.idx + '"]') : $("#playerBox");
    if (!host) continue;
    const s = document.createElement("span"); s.className = "float " + f.cls; s.textContent = f.text;
    s.style.left = (20 + Math.random() * 40) + "%"; s.style.top = "10%";
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    host.appendChild(s); setTimeout(() => s.remove(), 950);
  }
}
function flashEnemy(idx) { const el = $('#enemies .enemy[data-idx="' + idx + '"]'); if (el) { el.classList.add("hit"); setTimeout(() => el.classList.remove("hit"), 320); } }
function flashPlayer() { const el = $("#playerBox"); el.classList.add("hit"); setTimeout(() => el.classList.remove("hit"), 320); }
function markActing(idx) { const el = $('#enemies .enemy[data-idx="' + idx + '"]'); if (el) { el.classList.add("acting"); setTimeout(() => el.classList.remove("acting"), 360); } }

function inspectCard(inst, allowUpgrade) {
  const c = C[inst.id];
  const body = $("#cardDlgBody");
  body.innerHTML = "";
  body.appendChild(cardEl(inst, { mini: true }));
  const info = document.createElement("div"); info.className = "info";
  let html = "<p><b>" + esc(c.name) + (inst.up ? "+" : "") + "</b> · " + c.type + " · " + c.rarity + "</p><p>" + esc(cardText(inst)) + "</p>";
  if (!inst.up) html += "<p><b>Upgraded:</b> " + esc(cardText(upgradedCopy(inst))) + (c.up.cost != null ? " (cost " + c.up.cost + ")" : "") + "</p>";
  info.innerHTML = html;
  if (!inst.up) { const up = cardEl(upgradedCopy(inst), { mini: true }); body.appendChild(info); body.appendChild(up); }
  else body.appendChild(info);
  $("#cardDlgTitle").textContent = "Card details";
  $("#cardDialog").showModal();
}

function showPile(name, list) {
  $("#deckDlgTitle").textContent = name + " (" + list.length + ")";
  const g = $("#deckGrid"); g.innerHTML = "";
  list.forEach(inst => { const el = cardEl(inst, { mini: true }); el.addEventListener("click", () => inspectCard(inst)); g.appendChild(el); });
  if (!list.length) g.innerHTML = '<p class="fine">Empty.</p>';
  $("#deckDialog").showModal();
}
function showDeck(title, list, onPick) {
  $("#deckDlgTitle").textContent = title || "Deck (" + run.deck.length + ")";
  const g = $("#deckGrid"); g.innerHTML = "";
  list.forEach(inst => {
    const el = cardEl(inst, { mini: true });
    el.addEventListener("click", () => { if (onPick) onPick(inst); else inspectCard(inst); });
    g.appendChild(el);
  });
  $("#deckDialog").showModal();
}

/* ---------------- rewards & rooms ---------------- */
function roomHtml(html) { $("#roomPanel").innerHTML = '<div class="room-body">' + html + "</div>"; showScreen("room"); renderTopbar(); }
function heroPool() { return Object.values(C).filter(c => (c.hero === run.hero || c.hero === "neutral") && c.rarity !== "basic"); }
function rollCardRewards(n, boostRare) {
  const pool = heroPool();
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const x = rnd();
    let rar = x < (boostRare ? 0.1 : 0.03) + (boostRare ? 0.3 : 0) ? "rare" : x < 0.4 ? "uncommon" : "common";
    const cands = pool.filter(c => c.rarity === rar && !out.includes(c.id));
    if (cands.length) out.push(pick(cands).id);
  }
  return out.map(id => ({ uid: uidSeq++, id, up: rnd() < 0.1 + run.act * 0.05 }));
}
function relicChoices(n) {
  const pool = RELIC_POOL.filter(r => !run.relics.includes(r));
  return shuffle(pool.slice()).slice(0, n);
}
function addRelic(id) {
  run.relics.push(id); SFX.relic();
  if (id === "heart_locket") { run.maxHp += 10; run.hp = Math.min(run.maxHp, run.hp + 10); }
  toast("Relic: " + RELICS[id].name);
}

function combatVictory() {
  SFX.win();
  combat = null;
  selectedCard = null;
  if (hasRelic("bandage_kit")) run.hp = Math.min(run.maxHp, run.hp + 6);
  const kind = lastCombatKind;
  if (kind === "boss") { bossVictory(); return; }
  let gold = kind === "elite" ? ri(30, 40) : ri(12, 22);
  if (hasRelic("coin_purse")) gold = Math.round(gold * 1.25);
  run.gold += gold;
  showRewards(kind, gold);
  saveRun();
}
let lastCombatKind = "monster";

function showRewards(kind, gold, relicId) {
  const nCards = 3 + (hasRelic("magnet") ? 1 : 0) + (kind === "elite" && hasRelic("lucky_dice") ? 1 : 0);
  const cards = rollCardRewards(nCards, kind === "elite" || kind === "boss");
  let html = '<div class="room-art">🏆</div><h2>' + (kind === "boss" ? "Boss defeated!" : "Victory!") + "</h2><p>Choose your rewards.</p><div class=\"choices\">";
  if (gold) html += '<button type="button" class="btn" id="rwGold">🪙 Take ' + gold + " gold</button>";
  html += '<button type="button" class="btn" id="rwCard">🂠 Add a card to your deck</button>';
  if (kind === "elite" && !relicId) relicId = relicChoices(1)[0];
  if (relicId) html += '<button type="button" class="btn" id="rwRelic">◆ Take relic: ' + RELICS[relicId].icon + " " + RELICS[relicId].name + "</button>";
  html += '</div><div class="choices"><button type="button" class="btn primary" id="rwDone">Continue ▶</button></div>';
  roomHtml(html);
  const g = $("#rwGold"); if (g) g.addEventListener("click", () => { g.disabled = true; SFX.coin(); toast("+" + gold + " gold"); renderTopbar(); });
  if (relicId) { const rb = $("#rwRelic"); rb.addEventListener("click", () => { rb.disabled = true; addRelic(relicId); renderTopbar(); saveRun(); }); }
  $("#rwCard").addEventListener("click", () => showCardReward(cards, $("#rwCard")));
  $("#rwDone").addEventListener("click", () => { saveRun(); showMap(); });
}
function showCardReward(cards, srcBtn) {
  $("#deckDlgTitle").textContent = "Choose a card";
  const g = $("#deckGrid"); g.innerHTML = "";
  cards.forEach(inst => {
    const el = cardEl(inst, { mini: true });
    el.addEventListener("click", () => { run.deck.push({ uid: uidSeq++, id: inst.id, up: inst.up }); SFX.card(); toast("Added " + C[inst.id].name); $("#deckDialog").close(); if (srcBtn) srcBtn.disabled = true; saveRun(); });
    g.appendChild(el);
  });
  const skip = document.createElement("button"); skip.type = "button"; skip.className = "btn"; skip.textContent = "Skip";
  skip.addEventListener("click", () => { $("#deckDialog").close(); if (srcBtn) srcBtn.disabled = true; });
  g.appendChild(skip);
  $("#deckDialog").showModal();
}

function bossVictory() {
  if (run.act >= ACTS.length - 1) { endRun(true); return; }
  const relics = relicChoices(hasRelic("crown_shard") ? 2 : 1);
  let gold = ri(90, 110); if (hasRelic("coin_purse")) gold = Math.round(gold * 1.25);
  run.gold += gold;
  const heal = Math.round(run.maxHp * 0.25); run.hp = Math.min(run.maxHp, run.hp + heal);
  let html = '<div class="room-art">👑</div><h2>' + esc(ENEMIES[ACTS[run.act].boss].name) + " defeated!</h2><p>+" + gold + " gold · Restored " + heal + ' HP. Choose a boss relic, then descend to the next act.</p><div class="choices" id="bossRelics">';
  relics.forEach(r => { html += '<button type="button" class="btn relic-choice" data-relic="' + r + '"><div class="relic-big" style="margin:0"><span class="ricon">' + RELICS[r].icon + "</span><div><b>" + RELICS[r].name + "</b><small>" + RELICS[r].desc + "</small></div></div></button>"; });
  html += '<button type="button" class="btn primary" id="nextAct">Descend to ' + ACTS[run.act + 1].name + " ▶</button></div>";
  roomHtml(html);
  $$(".relic-choice").forEach(b => b.addEventListener("click", () => { addRelic(b.dataset.relic); $$(".relic-choice").forEach(x => { x.disabled = true; }); renderTopbar(); saveRun(); }));
  $("#nextAct").addEventListener("click", () => { run.act++; run.pos = null; run.floor = 0; showMap(); saveRun(); });
  saveRun();
}

function endRun(won) {
  if (!run) return;
  run.over = true; run.won = won;
  combat = null;
  if (won) { meta.wins++; SFX.win(); } else SFX.lose();
  if (run.daily) meta.daily[run.daily] = Math.max(meta.daily[run.daily] || 0, won ? 3 : run.act + 1);
  persistMeta();
  try { localStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ }
  const score = run.act * 10 + run.floor;
  roomHtml('<div class="room-art">' + (won ? "🏆" : "💀") + "</div><h2>" + (won ? "The dungeon is conquered!" : "Your run has ended") + "</h2><p>" + HEROES[run.hero].name + " · Reached " + ACTS[run.act].name + " · Floor score " + score + " · Enemies defeated " + run.stats.kills + " · Cards played " + run.stats.cards + " · Deck " + run.deck.length + " cards · Relics " + run.relics.length + '</p><div class="choices"><button type="button" class="btn" id="endDeck">🂠 View final deck</button><button type="button" class="btn primary" id="endTitle">⌂ Title screen</button></div>');
  $("#endDeck").addEventListener("click", () => showDeck("Final deck (" + run.deck.length + ")", run.deck));
  $("#endTitle").addEventListener("click", () => { run = null; showTitle(); });
}

/* rest */
function showRest() {
  const healAmt = Math.round(run.maxHp * 0.3) + (hasRelic("tea_kettle") ? 10 : 0);
  roomHtml('<div class="room-art">🔥</div><h2>Rest Site</h2><p>The fire crackles. Take a moment.</p><div class="choices"><button type="button" class="btn" id="restHeal">❤ Rest: heal ' + healAmt + ' HP</button><button type="button" class="btn" id="restUp">⬆ Smith: upgrade a card</button><button type="button" class="btn primary" id="restLeave" hidden>Continue ▶</button></div>');
  const done = () => { $("#restHeal").disabled = true; $("#restUp").disabled = true; $("#restLeave").hidden = false; saveRun(); };
  $("#restHeal").addEventListener("click", () => { run.hp = Math.min(run.maxHp, run.hp + healAmt); toast("Healed " + healAmt + " HP"); renderTopbar(); done(); });
  $("#restUp").addEventListener("click", () => {
    const ups = run.deck.filter(c => !c.up);
    if (!ups.length) { toast("All cards are already upgraded."); return; }
    showDeck("Choose a card to upgrade", ups, (inst) => {
      inst.up = true; $("#deckDialog").close(); SFX.power(); toast(C[inst.id].name + " upgraded!"); done();
    });
  });
  $("#restLeave").addEventListener("click", () => showMap());
}

/* treasure */
function showTreasure() {
  const r = relicChoices(1)[0];
  const gold = hasRelic("gilded_key") ? 40 : ri(20, 35);
  roomHtml('<div class="room-art">🎁</div><h2>Treasure</h2><p>An old chest waits in the dust.</p><div class="choices"><button type="button" class="btn primary" id="openChest">Open the chest</button></div><div id="chestLoot"></div>');
  $("#openChest").addEventListener("click", () => {
    $("#openChest").disabled = true;
    run.gold += gold; SFX.coin();
    if (r) addRelic(r);
    $("#chestLoot").innerHTML = '<p>🪙 +' + gold + " gold</p>" + (r ? '<div class="relic-big"><span class="ricon">' + RELICS[r].icon + "</span><div><b>" + RELICS[r].name + "</b><small>" + RELICS[r].desc + '</small></div></div>' : "") + '<div class="choices"><button type="button" class="btn primary" id="chestLeave">Continue ▶</button></div>';
    $("#chestLeave").addEventListener("click", () => showMap());
    renderTopbar(); saveRun();
  });
}

/* shop */
function showShop() {
  const disc = hasRelic("merchant_seal") ? 0.75 : 1;
  const price = (p) => Math.round(p * disc);
  const cards = rollCardRewards(5, true).map(c => ({ inst: c, price: price(C[c.id].rarity === "rare" ? 130 : C[c.id].rarity === "uncommon" ? 75 : 50), sold: false }));
  const relics = relicChoices(2).map(r => ({ id: r, price: price(ri(140, 180)), sold: false }));
  const removal = { price: price(75), used: false };
  function render() {
    let html = '<div class="room-art">🛒</div><h2>Merchant</h2><p>Spend your gold wisely. 🪙 ' + run.gold + '</p><div class="shop-grid" id="shopCards"></div><div id="shopRelics"></div><div class="choices"><button type="button" class="btn" id="shopRemove"' + (removal.used ? " disabled" : "") + '>🗑 Remove a card from your deck — <span class="price">' + removal.price + ' gold</span></button><button type="button" class="btn primary" id="shopLeave">Leave ▶</button></div>';
    roomHtml(html);
    const grid = $("#shopCards");
    cards.forEach((c, i) => {
      const w = document.createElement("div"); w.className = "shop-item";
      const el = cardEl(c.inst, { mini: true });
      if (c.sold) el.style.opacity = ".3";
      el.addEventListener("click", () => {
        if (c.sold) return;
        if (run.gold < c.price) { toast("Not enough gold."); return; }
        run.gold -= c.price; c.sold = true; run.deck.push({ uid: uidSeq++, id: c.inst.id, up: c.inst.up }); SFX.coin(); toast("Bought " + C[c.inst.id].name); saveRun(); render();
      });
      w.appendChild(el);
      const pr = document.createElement("div"); pr.className = "price"; pr.textContent = c.sold ? "Sold" : "🪙 " + c.price; w.appendChild(pr);
      grid.appendChild(w);
    });
    const rr = $("#shopRelics");
    relics.forEach(r => {
      const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.style.cssText = "display:block;width:100%;text-align:left;margin-top:8px";
      b.disabled = r.sold;
      b.innerHTML = '<div class="relic-big" style="margin:0"><span class="ricon">' + RELICS[r.id].icon + "</span><div><b>" + RELICS[r.id].name + "</b><small>" + RELICS[r.id].desc + '</small></div><span class="price">' + (r.sold ? "Sold" : "🪙 " + r.price) + "</span></div>";
      b.addEventListener("click", () => { if (run.gold < r.price) { toast("Not enough gold."); return; } run.gold -= r.price; r.sold = true; addRelic(r.id); SFX.coin(); saveRun(); render(); });
      rr.appendChild(b);
    });
    $("#shopRemove").addEventListener("click", () => {
      if (run.gold < removal.price) { toast("Not enough gold."); return; }
      showDeck("Choose a card to remove", run.deck, (inst) => {
        run.gold -= removal.price; removal.used = true;
        run.deck.splice(run.deck.findIndex(c => c.uid === inst.uid), 1);
        $("#deckDialog").close(); toast("Removed " + C[inst.id].name); saveRun(); render();
      });
    });
    $("#shopLeave").addEventListener("click", () => showMap());
  }
  render();
}

/* events */
const EVENTS = [
  { art: "⛲", title: "Glowing Fountain", text: "Clear water shimmers with faint light.", choices: [
    { label: "Drink: heal 25% HP", run: () => { const h = Math.round(run.maxHp * 0.25); run.hp = Math.min(run.maxHp, run.hp + h); return "You recover " + h + " HP."; } },
    { label: "Toss 30 gold: upgrade a random card", need: () => run.gold >= 30, run: () => { run.gold -= 30; const u = run.deck.filter(c => !c.up); if (!u.length) return "Nothing happens."; const c = pick(u); c.up = true; return C[c.id].name + " was upgraded!"; } }] },
  { art: "🗿", title: "Ancient Idol", text: "A stone idol hums. It seems to want an offering.", choices: [
    { label: "Offer 8 max HP: gain a relic", run: () => { run.maxHp = Math.max(10, run.maxHp - 8); run.hp = Math.min(run.hp, run.maxHp); const r = relicChoices(1)[0]; if (r) addRelic(r); return "The idol grants " + (r ? RELICS[r].name : "nothing") + "."; } },
    { label: "Leave it alone", run: () => "You step away quietly." }] },
  { art: "📚", title: "Forgotten Library", text: "Dusty shelves hold fighting manuals.", choices: [
    { label: "Study: choose a card to add", run: () => "cards" },
    { label: "Tear out pages: remove a card", run: () => "remove" }] },
  { art: "🧙", title: "Wandering Tinker", text: "A tinker offers to reforge your deck.", choices: [
    { label: "Pay 50 gold: upgrade 2 random cards", need: () => run.gold >= 50, run: () => { run.gold -= 50; const u = shuffle(run.deck.filter(c => !c.up)).slice(0, 2); u.forEach(c => { c.up = true; }); return u.length ? "Upgraded " + u.map(c => C[c.id].name).join(" and ") + "." : "Nothing to upgrade."; } },
    { label: "Trade: transform a card", run: () => "transform" }] },
  { art: "🕳", title: "Suspicious Hole", text: "Something glitters at the bottom.", choices: [
    { label: "Reach in: lose 6 HP, gain 60 gold", run: () => { run.hp = Math.max(1, run.hp - 6); run.gold += 60; return "You grab 60 gold but scrape your arm."; } },
    { label: "Walk past", run: () => "Better safe than sorry." }] },
  { art: "🎲", title: "Gambler's Table", text: "A masked figure offers a wager.", choices: [
    { label: "Wager 40 gold: 50% chance to double it", need: () => run.gold >= 40, run: () => { if (rnd() < 0.5) { run.gold += 40; return "You win! +40 gold."; } run.gold -= 40; return "You lose 40 gold."; } },
    { label: "Decline", run: () => "You keep your gold." }] },
  { art: "🍄", title: "Glowing Mushrooms", text: "Strange mushrooms pulse softly.", choices: [
    { label: "Eat one: +5 max HP", run: () => { run.maxHp += 5; run.hp += 5; return "You feel sturdier. +5 max HP."; } },
    { label: "Pick some: add a Trail Ration", run: () => { run.deck.push({ uid: uidSeq++, id: "n_ration", up: false }); return "Added Trail Ration to your deck."; } }] },
  { art: "⚔", title: "Fallen Adventurer", text: "A fallen explorer's pack lies nearby.", choices: [
    { label: "Search the pack: gain gold and a card", run: () => { const g = ri(25, 45); run.gold += g; const c = rollCardRewards(1)[0]; run.deck.push({ uid: uidSeq++, id: c.id, up: c.up }); return "+" + g + " gold and " + C[c.id].name + " added."; } },
    { label: "Pay respects: heal 8 HP", run: () => { run.hp = Math.min(run.maxHp, run.hp + 8); return "You feel at peace. +8 HP."; } }] }
];
function showEvent() {
  const ev = pick(EVENTS);
  let html = '<div class="room-art">' + ev.art + "</div><h2>" + ev.title + "</h2><p>" + ev.text + '</p><div class="choices" id="evChoices">';
  ev.choices.forEach((ch, i) => { const dis = ch.need && !ch.need(); html += '<button type="button" class="btn ev-choice" data-i="' + i + '"' + (dis ? " disabled" : "") + ">" + ch.label + "</button>"; });
  html += "</div>";
  roomHtml(html);
  $$(".ev-choice").forEach(b => b.addEventListener("click", () => {
    const res = ev.choices[+b.dataset.i].run();
    if (res === "cards") { const cards = rollCardRewards(3); $("#evChoices").innerHTML = ""; showCardReward(cards, null); finishEvent("Choose wisely."); return; }
    if (res === "remove" || res === "transform") {
      showDeck(res === "remove" ? "Choose a card to remove" : "Choose a card to transform", run.deck, (inst) => {
        const idx = run.deck.findIndex(c => c.uid === inst.uid);
        if (res === "remove") { run.deck.splice(idx, 1); finishEvent("Removed " + C[inst.id].name + "."); }
        else { const nc = rollCardRewards(1)[0]; run.deck[idx] = { uid: uidSeq++, id: nc.id, up: false }; finishEvent(C[inst.id].name + " became " + C[nc.id].name + "."); }
        $("#deckDialog").close();
      });
      return;
    }
    finishEvent(res);
  }));
}
function finishEvent(text) {
  const ch = $("#evChoices");
  if (ch) ch.innerHTML = "<p>" + esc(text) + '</p><button type="button" class="btn primary" id="evLeave">Continue ▶</button>';
  const lv = $("#evLeave"); if (lv) lv.addEventListener("click", () => showMap());
  renderTopbar(); saveRun();
}

/* ---------------- library ---------------- */
function showLibrary() {
  $("#deckDlgTitle").textContent = "Card Library (" + Object.keys(C).length + " cards) · Relics (" + Object.keys(RELICS).length + ")";
  const g = $("#deckGrid"); g.innerHTML = "";
  const tabs = document.createElement("div"); tabs.className = "lib-tabs"; tabs.style.width = "100%";
  const groups = [["knight", "🛡 Knight"], ["ember", "🔥 Ember Weaver"], ["rogue", "⚙ Rogue"], ["neutral", "Neutral"], ["relics", "◆ Relics"]];
  let cur = "knight";
  function render() {
    g.innerHTML = ""; g.appendChild(tabs);
    tabs.innerHTML = groups.map(([k, n]) => '<button type="button" class="btn' + (k === cur ? " on" : "") + '" data-k="' + k + '">' + n + "</button>").join("");
    $$("button", tabs).forEach(b => b.addEventListener("click", () => { cur = b.dataset.k; render(); }));
    if (cur === "relics") { Object.values(RELICS).forEach(r => { const d = document.createElement("div"); d.className = "relic-big"; d.style.width = "100%"; d.innerHTML = '<span class="ricon">' + r.icon + "</span><div><b>" + r.name + "</b><small>" + r.desc + "</small></div>"; g.appendChild(d); }); return; }
    Object.values(C).filter(c => c.hero === cur).forEach(c => { const el = cardEl({ uid: 0, id: c.id, up: false }, { mini: true }); el.addEventListener("click", () => inspectCard({ uid: 0, id: c.id, up: false })); g.appendChild(el); });
  }
  render();
  $("#deckDialog").showModal();
}

/* ---------------- monetization ---------------- */
function setProPreview(on) {
  proPreview = !!on;
  try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) { /* ignore */ }
  $$("#proPreviewToggle, #proPreviewToggle2").forEach(c => { c.checked = proPreview; });
  $("#adSlot").hidden = proPreview;
  document.body.classList.toggle("has-ad", !proPreview);
  if (currentScreen === "hero") showHeroSelect(pendingDaily);
}
let selectedPlan = "yearly";
function openPaywall(reason) {
  const r = $("#proReason");
  if (reason) { r.hidden = false; r.textContent = reason; } else r.hidden = true;
  $("#proPreviewToggle2").checked = proPreview;
  $("#proDialog").showModal();
}
function restore() { toast("No previous purchases found in this web demo."); }
$$("#planCards .plan").forEach(p => p.addEventListener("click", () => {
  selectedPlan = p.dataset.plan;
  $$("#planCards .plan").forEach(q => q.setAttribute("aria-checked", String(q === p)));
  $("#planCta").textContent = "Continue with " + p.querySelector(".p-name").textContent;
}));
$("#planCta").addEventListener("click", () => {
  if (typeof window.JonidgeMonetization.onPurchase === "function") { window.JonidgeMonetization.onPurchase(selectedPlan); return; }
  toast("Purchases open in the store version. Use the Pro Preview switch to try Pro now.");
});
$("#proClose").addEventListener("click", () => $("#proDialog").close());
$("#proBtn").addEventListener("click", () => openPaywall());
$("#adUpgrade").addEventListener("click", () => openPaywall());
$("#restoreBtn").addEventListener("click", restore);
$("#restoreBtn2").addEventListener("click", restore);
$$("#proPreviewToggle, #proPreviewToggle2").forEach(c => c.addEventListener("change", () => {
  setProPreview(c.checked);
  toast(c.checked ? "Pro Preview on: all heroes unlocked" : "Pro Preview off: free tier");
}));

/* ---------------- buttons ---------------- */
function dailyKey(d = new Date()) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
$("#newRunBtn").addEventListener("click", () => { SFX.unlock(); showHeroSelect(null); });
$("#dailyBtn").addEventListener("click", () => { SFX.unlock(); showHeroSelect(dailyKey()); });
$("#continueBtn").addEventListener("click", () => { SFX.unlock(); resumeRun(); });
$("#heroBack").addEventListener("click", () => showTitle());
$("#cardsBtn").addEventListener("click", showLibrary);
$("#howBtn").addEventListener("click", () => $("#howDialog").showModal());
$("#settingsBtn").addEventListener("click", openSettings);
function openSettings() {
  $("#soundToggle").checked = meta.sound; $("#fastToggle").checked = meta.fast; $("#proPreviewToggle").checked = proPreview;
  $("#abandonBtn").hidden = !(run && !run.over);
  $("#settingsDialog").showModal();
}
$("#soundToggle").addEventListener("change", (e) => { meta.sound = e.target.checked; persistMeta(); });
$("#fastToggle").addEventListener("change", (e) => { meta.fast = e.target.checked; document.body.classList.toggle("fast", meta.fast); persistMeta(); });
$("#abandonBtn").addEventListener("click", () => confirmBox("Abandon this run?", () => { $("#settingsDialog").close(); endRun(false); }));
$("#menuBtn").addEventListener("click", () => {
  SFX.click();
  if (currentScreen === "title") { showLibrary(); return; }
  $("#menuDialog").showModal();
});
$("#mdResume").addEventListener("click", () => $("#menuDialog").close());
$("#mdDeck").addEventListener("click", () => { $("#menuDialog").close(); if (run) showDeck(null, run.deck); });
$("#mdRelics").addEventListener("click", () => {
  $("#menuDialog").close();
  $("#deckDlgTitle").textContent = "Relics";
  const g = $("#deckGrid"); g.innerHTML = run && run.relics.length ? run.relics.map(r => '<div class="relic-big" style="width:100%"><span class="ricon">' + RELICS[r].icon + "</span><div><b>" + RELICS[r].name + "</b><small>" + RELICS[r].desc + "</small></div></div>").join("") : '<p class="fine">No relics yet.</p>';
  $("#deckDialog").showModal();
});
$("#mdHow").addEventListener("click", () => { $("#menuDialog").close(); $("#howDialog").showModal(); });
$("#mdSettings").addEventListener("click", () => { $("#menuDialog").close(); openSettings(); });
$("#mdTitle").addEventListener("click", () => { $("#menuDialog").close(); saveRun(); showTitle(); });
$("#deckBtn").addEventListener("click", () => { if (run) showDeck(null, run.deck); });
$("#mapBtn").addEventListener("click", () => {
  if (!run || run.over) return;
  if (currentScreen === "map") return;
  mapReturn = currentScreen; showMap(true);
});
$("#endTurnBtn").addEventListener("click", () => { SFX.unlock(); selectedCard = null; endTurn(); });
$("#drawPile").addEventListener("click", () => { if (combat) showPile("Draw pile", combat.draw.slice().sort((a, b) => C[a.id].name.localeCompare(C[b.id].name))); });
$("#discardPile").addEventListener("click", () => { if (combat) showPile("Discard pile", combat.discard); });
$("#exhaustBtn").addEventListener("click", () => { if (combat) showPile("Exhaust pile", combat.exhaust); });
window.addEventListener("keydown", (e) => {
  if (currentScreen !== "combat" || !combat) return;
  if (e.key === "e" || e.key === "Enter") endTurn();
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 9 && combat.hand[n - 1]) { const c = combat.hand[n - 1]; selectedCard = null; playCard(c); }
});
window.addEventListener("resize", () => { if (currentScreen === "combat") renderCombat(); if (currentScreen === "map") showMap(!!mapReturn && mapReturn !== "map"); });
window.addEventListener("pagehide", saveRun);

function resumeRun() {
  if (!run || run.over) { showTitle(); return; }
  if (combat && !combat.over) { lastCombatKind = combat.kind; showScreen("combat"); renderCombat(); }
  else if (combat && combat.over) { showMap(); combat = null; }
  else if (!run.pos) showMap();
  else {
    // if the current node wasn't resolved (room), go back to the map; rooms are safe to re-enter via map only if not visited... simplest: show map.
    showMap();
  }
}

window.JonidgeMonetization = {
  app: "deckdungeon",
  isPro, setProPreview, showPaywall: openPaywall, restorePurchases: restore,
  plans: [
    { id: "monthly", price: "$2.99", period: "month" },
    { id: "yearly", price: "$14.99", period: "year", bestValue: true },
    { id: "lifetime", price: "$29.99", period: "once" }
  ],
  onPurchase: null,
  showAdBanner() { if (!isPro()) { $("#adSlot").hidden = false; document.body.classList.add("has-ad"); } },
  hideAdBanner() { $("#adSlot").hidden = true; document.body.classList.remove("has-ad"); }
};
window.DeckDungeon = {
  cards: C, relics: RELICS, enemies: ENEMIES, heroes: HEROES,
  newRun: (h, d) => newRun(h || "knight", d || null),
  run: () => run, combat: () => combat,
  screen: () => currentScreen,
  available: () => availableNodes(),
  enter: (r, i) => enterNode(r, i),
  play: (i, t) => playCard(combat.hand[i], t),
  endTurn: () => endTurn(),
  startCombat: (enc, kind) => { lastCombatKind = kind || "monster"; startCombat(enc, kind || "monster"); },
  counts: () => ({ cards: Object.keys(C).length, relics: Object.keys(RELICS).length })
};

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

window.__DDX = {
  HEROES, RELICS, ENEMIES, ACTS, C, card,
  get run() { return run; },
  newRun, isPro, openPaywall, showHeroSelect,
  meta: () => meta,
  hashStr
};

/* ---------------- boot ---------------- */
document.body.classList.toggle("fast", meta.fast);
setProPreview(proPreview);
loadRun();
showTitle();
})();
