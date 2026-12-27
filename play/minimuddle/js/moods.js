/* Sound moods: each game gets its own music loop, key, tempo, brightness and a few signature clips (original).
 * Pure data + helpers so it can be unit-tested in node. Clips live in www/audio/ (see ASSETS.md). */
(function (root) {
  'use strict';
  // loop: 'calm' | 'drive' | 'puzzle' | 'sunny' | 'chill' bundled music bed; rate: base playback speed (tempo/pitch colour); key: synth layer transpose;
  // bright: 0..1 filter openness at rest; sfx: synth effect name -> bundled clip (with optional rate/vol)
  var WIN = { win: { clip: 'win_flourish', vol: 0.8 }, lose: { clip: 'lose_bloop', vol: 0.7 } };
  var G = {
    snap: { loop: 'drive', rate: 1.0, key: 1, bright: .45, sfx: { perfect: { clip: 'snap_cue' } } },
    dial: { loop: 'drive', rate: .96, key: 1.12, bright: .5, sfx: { perfect: { clip: 'dial_lock' } } },
    tint: { loop: 'chill', rate: 1.04, key: 1.19, bright: .6, sfx: { score: { clip: 'tint_sparkle' } } },
    tower: { loop: 'calm', rate: .98, key: .89, bright: .5, sfx: { clack: { clip: 'tower_thud' }, perfect: { clip: 'tower_thud', rate: 1.25 } } },
    puck: { loop: 'drive', rate: 1.02, key: 1, bright: .55, sfx: { hit: { clip: 'puck_clack' }, bounce: { clip: 'puck_clack', rate: 1.35, vol: .45 } } },
    rally: { loop: 'drive', rate: 1.04, key: 1.06, bright: .55, sfx: { hit: { clip: 'rally_pock' }, bounce: { clip: 'rally_pock', rate: 1.3, vol: .4 } } },
    putt: { loop: 'chill', rate: .94, key: .84, bright: .4, sfx: { score: { clip: 'putt_cup' } } },
    tug: { loop: 'drive', rate: .98, key: .94, bright: .5, sfx: { perfect: { clip: 'tug_creak', rate: .9 } } },
    ribbon: { loop: 'sunny', rate: 1.06, key: 1.12, bright: .6, sfx: { tick: { clip: 'ribbon_swish', vol: .5 } } },
    pop: { loop: 'sunny', rate: 1.02, key: 1.33, bright: .65, sfx: { pop: { clip: 'pop_balloon' } } },
    bop: { loop: 'sunny', rate: .97, key: 1, bright: .5, sfx: { bop: { clip: 'bop_bonk' } } },
    sums: { loop: 'puzzle', rate: .98, key: 1.06, bright: .5, sfx: { score: { clip: 'sums_pip', vol: .8 }, perfect: { clip: 'sums_pip', rate: 1.25, vol: .8 }, bad: { clip: 'oops_boing', vol: .7 } } },
    hop: { loop: 'sunny', rate: 1.0, key: 1.26, bright: .6, sfx: { coin: { clip: 'hop_splash', vol: .8 }, blip: { clip: 'hop_splash', rate: 1.25, vol: .5 }, bad: { clip: 'oops_boing', vol: .7 } } },
    echo: { loop: 'puzzle', rate: .92, key: 1, bright: .4, sfx: { chime: { clip: 'echo_bell', vol: .8 }, score: { clip: 'echo_bell', rate: 1.12, vol: .8 }, perfect: { clip: 'echo_bell', rate: 1.33, vol: .8 }, bad: { clip: 'oops_boing', vol: .7 } } },
    fence: { loop: 'chill', rate: 1.0, key: 1.06, bright: .45, sfx: { score: { clip: 'fence_post', rate: .92, vol: .85 }, tap: { clip: 'fence_post', rate: 1.1, vol: .6 } } },
    flipf: { loop: 'puzzle', rate: 1.02, key: 1.12, bright: .5, sfx: { flip: { clip: 'flipf_tile', vol: .8 }, score: { clip: 'flipf_tile', rate: 1.3, vol: .7 }, bad: { clip: 'oops_boing', vol: .7 } } },
    hands: { loop: 'sunny', rate: .94, key: .94, bright: .5, sfx: { tap: { clip: 'hands_slap', vol: .8 }, score: { clip: 'hands_slap', rate: 1.15, vol: .9 }, clack: { clip: 'hands_slap', rate: .8, vol: .8 } } },
    knot: { loop: 'puzzle', rate: .9, key: .89, bright: .4, sfx: { tap: { clip: 'knot_slide', rate: 1.1, vol: .6 }, perfect: { clip: 'knot_slide', rate: 1.2, vol: .8 } } },
    leaf: { loop: 'chill', rate: .96, key: 1.19, bright: .4, sfx: { tap: { clip: 'leaf_pluck', vol: .8 }, whoosh: { clip: 'leaf_pluck', rate: .85, vol: .6 } } },
    plunk: { loop: 'sunny', rate: 1.0, key: .84, bright: .5, sfx: { coin: { clip: 'plunk_plop', rate: 1.15, vol: .85 }, clack: { clip: 'plunk_plop', vol: .8 }, bad: { clip: 'oops_boing', vol: .7 } } },
    patch: { loop: 'chill', rate: .93, key: 1, bright: .35, sfx: { tap: { clip: 'patch_dig', vol: .8 }, bad: { clip: 'oops_boing', vol: .7 } } },
    rowdrop: { loop: 'calm', rate: 1.02, key: .94, bright: .45, sfx: { clack: { clip: 'pebble_tap', rate: .85 } } },
    seed: { loop: 'chill', rate: .97, key: 1.06, bright: .4, sfx: { tap: { clip: 'pebble_tap', vol: .6 } } },
    slide: { loop: 'puzzle', rate: 1.0, key: 1.12, bright: .45, sfx: { clack: { clip: 'pebble_tap', rate: 1.2, vol: .6 } } },
    pebbles: { loop: 'calm', rate: .98, key: 1, bright: .45, sfx: { clack: { clip: 'pebble_tap' } } },
    twin: { loop: 'puzzle', rate: 1.03, key: 1.26, bright: .5, sfx: { flip: { clip: 'twin_card', vol: .8 }, score: { clip: 'twin_card', rate: 1.3, vol: .7 } } },
    ripple: { loop: 'chill', rate: .95, key: 1.12, bright: .55, sfx: { whoosh: { clip: 'leaf_pluck', rate: .8, vol: .6 }, drop: { clip: 'hop_splash', vol: .8 }, blip: { clip: 'hop_splash', rate: 1.3, vol: .5 } } },
    mill: { loop: 'puzzle', rate: .96, key: .94, bright: .42, sfx: { clack: { clip: 'pebble_tap', rate: .9 }, tap: { clip: 'pebble_tap', rate: 1.15, vol: .6 } } },
    vault: { loop: 'puzzle', rate: 1.04, key: 1.19, bright: .5, sfx: { chime: { clip: 'echo_bell', rate: .95, vol: .7 }, perfect: { clip: 'dial_lock', vol: .8 } } },
    crown: { loop: 'puzzle', rate: .94, key: .89, bright: .4, sfx: { clack: { clip: 'pebble_tap', rate: .85 }, score: { clip: 'pebble_tap', rate: .7, vol: .8 } } },
    spout: { loop: 'chill', rate: 1.0, key: 1.19, bright: .5, sfx: { clack: { clip: 'knot_slide', rate: 1.2, vol: .7 } } },
    quilt: { loop: 'calm', rate: 1.02, key: 1.33, bright: .55, sfx: { chime: { clip: 'echo_bell', rate: 1.1, vol: .7 } } },
    dew: { loop: 'sunny', rate: 1.06, key: 1.12, bright: .62, sfx: { drop: { clip: 'hop_splash', rate: 1.25, vol: .6 }, bad: { clip: 'oops_boing', vol: .7 } } },
    fog: { loop: 'chill', rate: .92, key: .94, bright: .35, sfx: { drop: { clip: 'hop_splash', rate: .9, vol: .6 }, blip: { clip: 'hop_splash', rate: 1.4, vol: .4 } } },
    lantern: { loop: 'calm', rate: .96, key: 1.19, bright: .45, sfx: { clack: { clip: 'tower_thud', rate: 1.3, vol: .6 } } },
    drum: { loop: 'drive', rate: 1.0, key: .89, bright: .58, sfx: { bop: { clip: 'bop_bonk', rate: .8, vol: .45 }, perfect: { clip: 'dial_lock', vol: .7 } } },
    jar: { loop: 'puzzle', rate: .98, key: 1.26, bright: .5, sfx: { drop: { clip: 'plunk_plop', rate: 1.3, vol: .6 } } },
    lily: { loop: 'calm', rate: 1.0, key: 1.12, bright: .5, sfx: { hop: { clip: 'hop_splash', rate: 1.15, vol: .6 } } },
    hoop: { loop: 'sunny', rate: 1.02, key: .94, bright: .6, sfx: { whoosh: { clip: 'knot_slide', rate: 1.1, vol: .5 } } },
    beam: { loop: 'puzzle', rate: .94, key: 1.06, bright: .55, sfx: { flip: { clip: 'knot_slide', rate: 1.4, vol: .5 } } },
    curl: { loop: 'chill', rate: .9, key: 1.19, bright: .4, sfx: { whoosh: { clip: 'tower_thud', rate: .8, vol: .4 } } },
    pip: { loop: 'calm', rate: .92, key: 1.0, bright: .48, sfx: { clack: { clip: 'tower_thud', rate: 1.15, vol: .55 } } },
    crate: { loop: 'puzzle', rate: 1.04, key: .84, bright: .46, sfx: { clack: { clip: 'tower_thud', rate: .7, vol: .6 } } },
    kite: { loop: 'sunny', rate: .96, key: 1.33, bright: .62, sfx: { whoosh: { clip: 'knot_slide', rate: .9, vol: .45 } } },
    step: { loop: 'drive', rate: 1.08, key: 1.12, bright: .57, sfx: { hop: { clip: 'hop_splash', rate: 1.3, vol: .55 } } },
    wick: { loop: 'chill', rate: 1.02, key: .89, bright: .5, sfx: { blip: { clip: 'rally_pock', rate: 1.25, vol: .5 } } },
    dash: { loop: 'drive', rate: 1.12, key: .95, bright: .64, sfx: { hop: { clip: 'hop_splash', rate: 1.05, vol: .5 } } },
    moss: { loop: 'calm', rate: .88, key: 1.12, bright: .42, sfx: { clack: { clip: 'tower_thud', rate: .95, vol: .5 } } },
    quill: { loop: 'puzzle', rate: .98, key: 1.19, bright: .5, sfx: { whoosh: { clip: 'knot_slide', rate: 1.25, vol: .45 } } },
    paddle: { loop: 'drive', rate: 1.05, key: 1.06, bright: .6, sfx: { hit: { clip: 'rally_pock', rate: 1.1 }, pop: { clip: 'pop_balloon', rate: 1.2, vol: .7 }, bounce: { clip: 'rally_pock', rate: 1.4, vol: .35 } } },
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
  var CLIPS = ['snap_cue', 'dial_lock', 'tint_sparkle', 'tower_thud', 'puck_clack', 'rally_pock', 'putt_cup', 'tug_creak', 'ribbon_swish', 'pop_balloon', 'bop_bonk', 'win_flourish', 'lose_bloop', 'pebble_tap', 'music_calm', 'music_drive', 'music_puzzle', 'music_sunny', 'music_chill', 'sums_pip', 'hop_splash', 'echo_bell', 'fence_post', 'flipf_tile', 'hands_slap', 'knot_slide', 'leaf_pluck', 'plunk_plop', 'patch_dig', 'twin_card', 'oops_boing'];
  root.MG_AUDIO_MOODS = { GAMES: G, hub: HUB, get: get, sfxFor: sfxFor, clipsFor: clipsFor, rate: rate, cutoff: cutoff, CLIPS: CLIPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.MG_AUDIO_MOODS;
})(typeof self !== 'undefined' ? self : this);
