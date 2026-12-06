/* Sound moods: each game gets its own music loop, key, tempo, brightness and a few signature clips (original).
 * Pure data + helpers so it can be unit-tested in node. Clips live in www/audio/ (see ASSETS.md). */
(function (root) {
  'use strict';
  // loop: 'calm' | 'drive' bundled music bed; rate: base playback speed (tempo/pitch colour); key: synth layer transpose;
  // bright: 0..1 filter openness at rest; sfx: synth effect name -> bundled clip (with optional rate/vol)
  var WIN = { win: { clip: 'win_flourish', vol: 0.8 }, lose: { clip: 'lose_bloop', vol: 0.7 } };
  var G = {
    snap: { loop: 'drive', rate: 1.0, key: 1, bright: .45, sfx: { perfect: { clip: 'snap_cue' } } },
    dial: { loop: 'drive', rate: .96, key: 1.12, bright: .5, sfx: { perfect: { clip: 'dial_lock' } } },
    tint: { loop: 'calm', rate: 1.04, key: 1.19, bright: .6, sfx: { score: { clip: 'tint_sparkle' } } },
    tower: { loop: 'calm', rate: .98, key: .89, bright: .5, sfx: { clack: { clip: 'tower_thud' }, perfect: { clip: 'tower_thud', rate: 1.25 } } },
    puck: { loop: 'drive', rate: 1.02, key: 1, bright: .55, sfx: { hit: { clip: 'puck_clack' }, bounce: { clip: 'puck_clack', rate: 1.35, vol: .45 } } },
    rally: { loop: 'drive', rate: 1.04, key: 1.06, bright: .55, sfx: { hit: { clip: 'rally_pock' }, bounce: { clip: 'rally_pock', rate: 1.3, vol: .4 } } },
    putt: { loop: 'calm', rate: .94, key: .84, bright: .4, sfx: { score: { clip: 'putt_cup' } } },
    tug: { loop: 'drive', rate: .98, key: .94, bright: .5, sfx: { perfect: { clip: 'tug_creak', rate: .9 } } },
    ribbon: { loop: 'drive', rate: 1.06, key: 1.12, bright: .6, sfx: { tick: { clip: 'ribbon_swish', vol: .5 } } },
    pop: { loop: 'drive', rate: 1.02, key: 1.33, bright: .65, sfx: { pop: { clip: 'pop_balloon' } } },
    bop: { loop: 'drive', rate: .97, key: 1, bright: .5, sfx: { bop: { clip: 'bop_bonk' } } },
    sums: { loop: 'drive', rate: .95, key: 1.06, bright: .45, sfx: {} },
    hop: { loop: 'drive', rate: 1.0, key: 1.26, bright: .6, sfx: {} },
    echo: { loop: 'calm', rate: .92, key: 1, bright: .35, sfx: {} },
    fence: { loop: 'calm', rate: 1.0, key: 1.06, bright: .45, sfx: {} },
    flipf: { loop: 'calm', rate: 1.02, key: 1.12, bright: .5, sfx: {} },
    hands: { loop: 'drive', rate: .94, key: .94, bright: .45, sfx: {} },
    knot: { loop: 'calm', rate: .9, key: .89, bright: .35, sfx: {} },
    leaf: { loop: 'calm', rate: .96, key: 1.19, bright: .4, sfx: {} },
    plunk: { loop: 'calm', rate: 1.0, key: .84, bright: .45, sfx: {} },
    patch: { loop: 'calm', rate: .93, key: 1, bright: .35, sfx: {} },
    rowdrop: { loop: 'calm', rate: 1.02, key: .94, bright: .45, sfx: { clack: { clip: 'pebble_tap', rate: .85 } } },
    seed: { loop: 'calm', rate: .97, key: 1.06, bright: .4, sfx: { tap: { clip: 'pebble_tap', vol: .6 } } },
    slide: { loop: 'calm', rate: 1.0, key: 1.12, bright: .45, sfx: { clack: { clip: 'pebble_tap', rate: 1.2, vol: .6 } } },
    pebbles: { loop: 'calm', rate: .98, key: 1, bright: .45, sfx: { clack: { clip: 'pebble_tap' } } },
    twin: { loop: 'calm', rate: 1.03, key: 1.26, bright: .5, sfx: {} }
  };
  var HUB = { id: 'hub', loop: 'calm', rate: 1, key: 1, bright: .5, sfx: {} };
  function get(id) { var m = G[id]; if (!m) return null; m.id = id; return m; }
  function sfxFor(m, name) { if (m && m.sfx && m.sfx[name]) return m.sfx[name]; return WIN[name] || null; }
  function clipsFor(id) {
    var m = get(id), out = ['win_flourish', 'lose_bloop']; if (!m) return out;
    Object.keys(m.sfx).forEach(function (k) { if (out.indexOf(m.sfx[k].clip) < 0) out.push(m.sfx[k].clip); });
    out.push('music_' + m.loop); return out;
  }
  /** playback speed of the music bed: the mood's base tempo, up to +8% at full tension */
  function rate(m, x) { return Math.round(((m && m.rate) || 1) * (1 + 0.08 * (x || 0)) * 1000) / 1000; }
  /** low-pass cutoff (Hz): calm games sit darker; tension opens the filter all the way */
  function cutoff(m, x) { var b = (m && m.bright != null) ? m.bright : .5, lo = 900 + b * 2600; return Math.round(lo + (12000 - lo) * Math.min(1, Math.max(0, x || 0))); }
  var CLIPS = ['snap_cue', 'dial_lock', 'tint_sparkle', 'tower_thud', 'puck_clack', 'rally_pock', 'putt_cup', 'tug_creak', 'ribbon_swish', 'pop_balloon', 'bop_bonk', 'win_flourish', 'lose_bloop', 'pebble_tap', 'music_calm', 'music_drive'];
  root.MG_AUDIO_MOODS = { GAMES: G, hub: HUB, get: get, sfxFor: sfxFor, clipsFor: clipsFor, rate: rate, cutoff: cutoff, CLIPS: CLIPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MG_AUDIO_MOODS;
})(typeof self !== 'undefined' ? self : this);
