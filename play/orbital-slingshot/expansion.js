/* OrbitalSlingshot expansion — 90 systems, skins, editor, time attack, achievements, Friend Pack. Jonidge. */
(() => {
"use strict";
const X = window.__OSX;
if (!X) return;
const $ = X.$, $$ = X.$$;
const slug = "orbital-slingshot";
const XK = "jonidge.orbitalslingshot.expand.v1";
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const EXTRA = [{"name":"Mirror Orbit","start":{"x":850,"y":200},"goal":{"x":150,"y":200,"r":40},"fuel":3,"par":1,"rings":[{"x":500,"y":1250,"r":26,"boost":false},{"x":500,"y":400,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":800,"r":100,"mass":80,"pal":5,"orbit":{"c":{"x":500,"y":800},"r":150,"w":0.45,"a0":-3.141592653589793}}]},{"name":"Echo Curve","start":{"x":850,"y":1350},"goal":{"x":850,"y":180,"r":38},"fuel":3,"par":2,"rings":[{"x":150,"y":760,"r":26,"boost":false},{"x":700,"y":760,"r":26,"boost":false}],"wormholes":[{"x":140,"y":1300,"r":32,"to":1},{"x":480,"y":250,"r":32,"to":0}],"bodies":[{"type":"blackhole","x":480,"y":760,"r":44,"mass":140},{"type":"planet","x":200,"y":400,"r":60,"mass":35,"pal":4}]},{"name":"Reverse Sling","start":{"x":500,"y":80},"goal":{"x":500,"y":1400,"r":36},"fuel":4,"par":2,"rings":[{"x":500,"y":450,"r":24,"boost":false},{"x":500,"y":1150,"r":24,"boost":false},{"x":860,"y":800,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":280,"y":500,"r":65,"mass":40,"pal":0},{"type":"planet","x":720,"y":500,"r":65,"mass":40,"pal":1},{"type":"planet","x":500,"y":900,"r":70,"mass":50,"pal":2},{"type":"moon","x":500,"y":900,"r":20,"mass":7,"pal":3,"orbit":{"r":150,"w":-0.9,"a0":0},"parentIdx":2},{"type":"blackhole","x":150,"y":1100,"r":38,"mass":90},{"type":"asteroid","x":800,"y":1150,"r":26,"mass":0,"pal":0,"vel":{"x":-50,"y":-30}}]},{"name":"Ring Mirror","start":{"x":880,"y":750},"goal":{"x":120,"y":750,"r":42},"fuel":2,"par":1,"hint":"Fly between the twins, or loop around the outside for the ring.","rings":[{"x":500,"y":750,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":1030,"r":80,"mass":60,"pal":1},{"type":"planet","x":500,"y":470,"r":80,"mass":60,"pal":2}]},{"name":"Heavy Echo","start":{"x":880,"y":750},"goal":{"x":120,"y":750,"r":40},"fuel":3,"par":1,"rings":[{"x":500,"y":330,"r":26,"boost":false},{"x":500,"y":1170,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":750,"r":80,"mass":55,"pal":1},{"type":"moon","x":500,"y":750,"r":24,"mass":9,"pal":2,"orbit":{"r":180,"w":0.9,"a0":2.141592653589793},"parentIdx":0},{"type":"moon","x":500,"y":750,"r":22,"mass":8,"pal":3,"orbit":{"r":270,"w":-0.6,"a0":0.14159265358979312},"parentIdx":0}]},{"name":"Well Mirror","start":{"x":120,"y":750},"goal":{"x":880,"y":750,"r":38},"fuel":3,"par":2,"rings":[{"x":500,"y":720,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":980,"r":40,"mass":120},{"type":"planet","x":500,"y":450,"r":70,"mass":45,"pal":1}]},{"name":"Twin Mirror","start":{"x":880,"y":740},"goal":{"x":120,"y":740,"r":36},"fuel":4,"par":2,"rings":[{"x":500,"y":1170,"r":24,"boost":false},{"x":500,"y":310,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":740,"r":44,"mass":140},{"type":"moon","x":500,"y":740,"r":22,"mass":8,"pal":0,"orbit":{"r":210,"w":1,"a0":-3.141592653589793},"parentIdx":0},{"type":"asteroid","x":700,"y":1200,"r":26,"mass":0,"pal":0,"vel":{"x":-60,"y":-45}},{"type":"asteroid","x":300,"y":300,"r":26,"mass":0,"pal":0,"vel":{"x":60,"y":45}}]},{"name":"Gap Mirror","start":{"x":860,"y":1150},"goal":{"x":140,"y":330,"r":42},"fuel":3,"par":1,"rings":[{"x":750,"y":520,"r":28,"boost":false},{"x":220,"y":860,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":520,"y":720,"r":130,"mass":120,"pal":4}]},{"name":"Eight Mirror","start":{"x":140,"y":740},"goal":{"x":760,"y":740,"r":38},"fuel":3,"par":1,"hint":"The beacon hides behind the giant. Curve around it.","rings":[{"x":500,"y":1020,"r":26,"boost":false},{"x":500,"y":460,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":740,"r":120,"mass":95,"pal":2},{"type":"planet","x":500,"y":1200,"r":50,"mass":25,"pal":3}]},{"name":"Gauntlet Mirror","start":{"x":850,"y":200},"goal":{"x":150,"y":1250,"r":40},"fuel":3,"par":1,"hint":"Fly into a wormhole to pop out of its twin.","rings":[{"x":200,"y":650,"r":26,"boost":false}],"wormholes":[{"x":780,"y":1100,"r":34,"to":1},{"x":200,"y":400,"r":34,"to":0}],"bodies":[{"type":"planet","x":500,"y":740,"r":150,"mass":90,"pal":0}]},{"name":"Southern Launch","start":{"x":850,"y":1300},"goal":{"x":150,"y":250,"r":40},"fuel":3,"par":1,"hint":"Fly into a wormhole to pop out of its twin.","rings":[{"x":200,"y":850,"r":26,"boost":false}],"wormholes":[{"x":780,"y":400,"r":34,"to":1},{"x":200,"y":1100,"r":34,"to":0}],"bodies":[{"type":"planet","x":500,"y":760,"r":150,"mass":90,"pal":0}]},{"name":"Southern Curve","start":{"x":500,"y":100},"goal":{"x":500,"y":1380,"r":36},"fuel":3,"par":2,"rings":[{"x":500,"y":980,"r":24,"boost":false},{"x":500,"y":500,"r":24,"boost":false}],"wormholes":[{"x":150,"y":1250,"r":32,"to":1},{"x":850,"y":250,"r":32,"to":0}],"bodies":[{"type":"blackhole","x":500,"y":740,"r":46,"mass":150},{"type":"planet","x":200,"y":740,"r":55,"mass":30,"pal":2},{"type":"planet","x":800,"y":740,"r":55,"mass":30,"pal":3}]},{"name":"Southern Sling","start":{"x":850,"y":1200},"goal":{"x":840,"y":250,"r":44},"fuel":2,"par":0,"hint":"Aim past the planet and let gravity swing you around.","rings":[{"x":240,"y":740,"r":30,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":480,"y":740,"r":95,"mass":75,"pal":2}]},{"name":"Southern Rings","start":{"x":880,"y":200},"goal":{"x":120,"y":1300,"r":40},"fuel":3,"par":1,"rings":[{"x":380,"y":420,"r":26,"boost":false},{"x":620,"y":850,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":650,"y":500,"r":60,"mass":35,"pal":2},{"type":"planet","x":350,"y":800,"r":60,"mass":35,"pal":3},{"type":"planet","x":650,"y":1100,"r":60,"mass":35,"pal":4}]},{"name":"Southern Heavy","start":{"x":500,"y":100},"goal":{"x":500,"y":1380,"r":38},"fuel":3,"par":1,"rings":[{"x":500,"y":740,"r":26,"boost":false},{"x":120,"y":740,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":300,"y":740,"r":70,"mass":45,"pal":0},{"type":"planet","x":720,"y":740,"r":70,"mass":45,"pal":1},{"type":"asteroid","x":500,"y":1000,"r":26,"mass":0,"pal":0,"vel":{"x":70,"y":0}},{"type":"asteroid","x":500,"y":500,"r":26,"mass":0,"pal":0,"vel":{"x":-70,"y":0}},{"type":"asteroid","x":200,"y":1200,"r":24,"mass":0,"pal":0,"vel":{"x":0,"y":-55}}]},{"name":"Southern Well","start":{"x":880,"y":1200},"goal":{"x":120,"y":1200,"r":38},"fuel":3,"par":2,"rings":[{"x":500,"y":250,"r":26,"boost":false},{"x":500,"y":1080,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":700,"r":48,"mass":160},{"type":"moon","x":500,"y":700,"r":22,"mass":7,"pal":5,"orbit":{"r":230,"w":0.9,"a0":-3.141592653589793},"parentIdx":0},{"type":"asteroid","x":780,"y":400,"r":26,"mass":0,"pal":0,"vel":{"x":-50,"y":30}}]},{"name":"Moonrise South","start":{"x":820,"y":1180},"goal":{"x":200,"y":420,"r":46},"fuel":2,"par":0,"hint":"Drag from the probe toward the beacon and release.","rings":[{"x":560,"y":560,"r":30,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":480,"y":800,"r":70,"mass":26,"pal":0}]},{"name":"Clockwork South","start":{"x":160,"y":180},"goal":{"x":850,"y":1300,"r":40},"fuel":3,"par":1,"rings":[{"x":545,"y":700,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":420,"y":860,"r":85,"mass":55,"pal":3},{"type":"planet","x":660,"y":540,"r":85,"mass":55,"pal":4}]},{"name":"Drifters South","start":{"x":840,"y":150},"goal":{"x":160,"y":1320,"r":40},"fuel":3,"par":1,"hint":"Asteroids drift and bounce around the system.","rings":[{"x":740,"y":600,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":740,"r":75,"mass":50,"pal":4},{"type":"asteroid","x":700,"y":1000,"r":30,"mass":0,"pal":0,"vel":{"x":-60,"y":-30}},{"type":"asteroid","x":300,"y":500,"r":34,"mass":0,"pal":0,"vel":{"x":50,"y":-40}},{"type":"asteroid","x":480,"y":350,"r":28,"mass":0,"pal":0,"vel":{"x":-45,"y":35}}]},{"name":"Giant South","start":{"x":500,"y":1400},"goal":{"x":500,"y":120,"r":38},"fuel":3,"par":1,"rings":[{"x":500,"y":760,"r":26,"boost":false}],"wormholes":[{"x":180,"y":1350,"r":32,"to":1},{"x":820,"y":180,"r":32,"to":0},{"x":820,"y":1350,"r":32,"to":3},{"x":180,"y":180,"r":32,"to":2}],"bodies":[{"type":"planet","x":700,"y":500,"r":70,"mass":45,"pal":2},{"type":"planet","x":300,"y":1000,"r":70,"mass":45,"pal":3}]},{"name":"Binary Dawn","start":{"x":500,"y":100},"goal":{"x":500,"y":1380,"r":38},"fuel":3,"par":1,"rings":[{"x":500,"y":740,"r":26,"boost":false}],"wormholes":[{"x":820,"y":150,"r":32,"to":1},{"x":180,"y":1320,"r":32,"to":0},{"x":180,"y":150,"r":32,"to":3},{"x":820,"y":1320,"r":32,"to":2}],"bodies":[{"type":"planet","x":300,"y":1000,"r":70,"mass":45,"pal":2,"binary":true},{"type":"planet","x":700,"y":500,"r":70,"mass":45,"pal":3}]},{"name":"Binary Tide","start":{"x":850,"y":120},"goal":{"x":150,"y":120,"r":36},"fuel":4,"par":2,"rings":[{"x":500,"y":220,"r":24,"boost":true},{"x":500,"y":880,"r":24,"boost":false}],"wormholes":[{"x":140,"y":1250,"r":32,"to":1},{"x":860,"y":1250,"r":32,"to":0}],"bodies":[{"type":"planet","x":500,"y":600,"r":90,"mass":65,"pal":5,"orbit":{"c":{"x":500,"y":600},"r":120,"w":0.4,"a0":-1.1415926535897931}},{"type":"blackhole","x":500,"y":1150,"r":42,"mass":120},{"type":"well","x":820,"y":800,"r":60,"mass":35}]},{"name":"Boost Lane","start":{"x":840,"y":1300},"goal":{"x":160,"y":260,"r":42},"fuel":2,"par":0,"hint":"Gravity wells pull but you can fly straight through them.","rings":[{"x":500,"y":1000,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":700,"y":700,"r":60,"mass":30,"pal":0,"binary":true},{"type":"well","x":300,"y":900,"r":70,"mass":45}]},{"name":"Boost Spiral","start":{"x":150,"y":250},"goal":{"x":850,"y":1200,"r":40},"fuel":3,"par":1,"hint":"Moons move. Time your launch or use the thruster.","rings":[{"x":500,"y":1080,"r":26,"boost":true}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":740,"r":90,"mass":70,"pal":0},{"type":"moon","x":500,"y":740,"r":26,"mass":10,"pal":4,"orbit":{"r":190,"w":-0.7,"a0":0},"parentIdx":0}]},{"name":"Portal Echo","start":{"x":850,"y":250},"goal":{"x":150,"y":1200,"r":40},"fuel":3,"par":1,"hint":"Black holes pull hard. Stay outside the glowing horizon.","rings":[{"x":500,"y":1050,"r":26,"boost":false},{"x":500,"y":430,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":740,"r":46,"mass":150}]},{"name":"Well Echo","start":{"x":870,"y":200},"goal":{"x":130,"y":1300,"r":36},"fuel":3,"par":2,"rings":[{"x":500,"y":300,"r":24,"boost":true},{"x":500,"y":1220,"r":24,"boost":false}],"wormholes":[{"x":840,"y":1300,"r":32,"to":1},{"x":160,"y":220,"r":32,"to":0}],"bodies":[{"type":"planet","x":500,"y":760,"r":85,"mass":60,"pal":4},{"type":"moon","x":500,"y":760,"r":22,"mass":8,"pal":5,"orbit":{"r":190,"w":-0.75,"a0":2.141592653589793},"parentIdx":0},{"type":"moon","x":500,"y":760,"r":20,"mass":7,"pal":1,"orbit":{"r":290,"w":0.5,"a0":-0.8584073464102069},"parentIdx":0}]},{"name":"Binary Drift","start":{"x":500,"y":140},"goal":{"x":500,"y":1340,"r":44},"fuel":2,"par":1,"rings":[{"x":280,"y":740,"r":28,"boost":false},{"x":720,"y":740,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":740,"r":80,"mass":55,"pal":3,"binary":true}]},{"name":"Boost Gate","start":{"x":500,"y":100},"goal":{"x":860,"y":1300,"r":40},"fuel":3,"par":1,"rings":[{"x":240,"y":500,"r":26,"boost":true},{"x":700,"y":1020,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":750,"r":90,"mass":70,"pal":5},{"type":"planet","x":780,"y":600,"r":55,"mass":30,"pal":0},{"type":"planet","x":220,"y":940,"r":55,"mass":30,"pal":1}]},{"name":"Binary Belt","start":{"x":870,"y":250},"goal":{"x":130,"y":1250,"r":38},"fuel":3,"par":2,"rings":[{"x":300,"y":500,"r":26,"boost":false},{"x":700,"y":1050,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":620,"y":600,"r":75,"mass":50,"pal":2,"binary":true},{"type":"moon","x":620,"y":600,"r":22,"mass":8,"pal":3,"orbit":{"r":160,"w":-0.8,"a0":1.1415926535897931},"parentIdx":0},{"type":"planet","x":340,"y":1000,"r":75,"mass":50,"pal":4},{"type":"moon","x":340,"y":1000,"r":22,"mass":8,"pal":5,"orbit":{"r":160,"w":0.8,"a0":3.141592653589793},"parentIdx":2}]},{"name":"Lunar Echo","start":{"x":140,"y":150},"goal":{"x":860,"y":1350,"r":36},"fuel":3,"par":2,"rings":[{"x":820,"y":650,"r":24,"boost":true},{"x":250,"y":500,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":400,"y":600,"r":80,"mass":55,"pal":0},{"type":"planet","x":680,"y":980,"r":70,"mass":45,"pal":1},{"type":"well","x":250,"y":1000,"r":60,"mass":40},{"type":"asteroid","x":600,"y":350,"r":26,"mass":0,"pal":0,"vel":{"x":-40,"y":50}}]},{"name":"Far Rift","start":{"x":860,"y":150},"goal":{"x":140,"y":1350,"r":36},"fuel":3,"par":2,"rings":[{"x":180,"y":650,"r":24,"boost":false},{"x":750,"y":500,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":600,"y":600,"r":80,"mass":55,"pal":0,"binary":true},{"type":"planet","x":320,"y":980,"r":70,"mass":45,"pal":1},{"type":"well","x":750,"y":1000,"r":60,"mass":40},{"type":"asteroid","x":400,"y":350,"r":26,"mass":0,"pal":0,"vel":{"x":40,"y":50}}]},{"name":"Far Horizon","start":{"x":840,"y":1300},"goal":{"x":160,"y":1250,"r":44},"fuel":2,"par":0,"rings":[{"x":500,"y":640,"r":30,"boost":true}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":900,"r":90,"mass":60,"pal":1}]},{"name":"Far Eventide","start":{"x":500,"y":120},"goal":{"x":500,"y":1370,"r":40},"fuel":3,"par":1,"rings":[{"x":180,"y":740,"r":26,"boost":false},{"x":820,"y":740,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":340,"y":520,"r":80,"mass":60,"pal":0,"binary":true},{"type":"planet","x":660,"y":980,"r":80,"mass":60,"pal":1}]},{"name":"Far Twin Rifts","start":{"x":850,"y":200},"goal":{"x":150,"y":200,"r":40},"fuel":3,"par":1,"rings":[{"x":500,"y":1250,"r":26,"boost":true},{"x":500,"y":400,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":800,"r":100,"mass":80,"pal":5,"orbit":{"c":{"x":500,"y":800},"r":150,"w":0.45,"a0":-3.141592653589793}}]},{"name":"Far Gate","start":{"x":850,"y":1350},"goal":{"x":850,"y":180,"r":38},"fuel":3,"par":2,"rings":[{"x":150,"y":760,"r":26,"boost":false},{"x":700,"y":760,"r":26,"boost":false}],"wormholes":[{"x":140,"y":1300,"r":32,"to":1},{"x":480,"y":250,"r":32,"to":0}],"bodies":[{"type":"blackhole","x":480,"y":760,"r":44,"mass":140},{"type":"planet","x":200,"y":400,"r":60,"mass":35,"pal":4,"binary":true}]},{"name":"Far Accretion","start":{"x":500,"y":80},"goal":{"x":500,"y":1400,"r":36},"fuel":4,"par":2,"rings":[{"x":500,"y":450,"r":24,"boost":true},{"x":500,"y":1150,"r":24,"boost":false},{"x":860,"y":800,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":280,"y":500,"r":65,"mass":40,"pal":0},{"type":"planet","x":720,"y":500,"r":65,"mass":40,"pal":1},{"type":"planet","x":500,"y":900,"r":70,"mass":50,"pal":2},{"type":"moon","x":500,"y":900,"r":20,"mass":7,"pal":3,"orbit":{"r":150,"w":-0.9,"a0":0},"parentIdx":2},{"type":"blackhole","x":150,"y":1100,"r":38,"mass":90},{"type":"asteroid","x":800,"y":1150,"r":26,"mass":0,"pal":0,"vel":{"x":-50,"y":-30}}]},{"name":"Boost Rift","start":{"x":880,"y":750},"goal":{"x":120,"y":750,"r":42},"fuel":2,"par":1,"hint":"Fly between the twins, or loop around the outside for the ring.","rings":[{"x":500,"y":750,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":1030,"r":80,"mass":60,"pal":1,"binary":true},{"type":"planet","x":500,"y":470,"r":80,"mass":60,"pal":2}]},{"name":"Binary Horizon","start":{"x":880,"y":750},"goal":{"x":120,"y":750,"r":40},"fuel":3,"par":1,"rings":[{"x":500,"y":330,"r":26,"boost":true},{"x":500,"y":1170,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":750,"r":80,"mass":55,"pal":1},{"type":"moon","x":500,"y":750,"r":24,"mass":9,"pal":2,"orbit":{"r":180,"w":0.9,"a0":2.141592653589793},"parentIdx":0},{"type":"moon","x":500,"y":750,"r":22,"mass":8,"pal":3,"orbit":{"r":270,"w":-0.6,"a0":0.14159265358979312},"parentIdx":0}]},{"name":"Portal Drift","start":{"x":120,"y":750},"goal":{"x":880,"y":750,"r":38},"fuel":3,"par":2,"rings":[{"x":500,"y":720,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":980,"r":40,"mass":120},{"type":"planet","x":500,"y":450,"r":70,"mass":45,"pal":1,"binary":true}]},{"name":"Rift Echo","start":{"x":880,"y":740},"goal":{"x":120,"y":740,"r":36},"fuel":4,"par":2,"rings":[{"x":500,"y":1170,"r":24,"boost":true},{"x":500,"y":310,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":740,"r":44,"mass":140},{"type":"moon","x":500,"y":740,"r":22,"mass":8,"pal":0,"orbit":{"r":210,"w":1,"a0":-3.141592653589793},"parentIdx":0},{"type":"asteroid","x":700,"y":1200,"r":26,"mass":0,"pal":0,"vel":{"x":-60,"y":-45}},{"type":"asteroid","x":300,"y":300,"r":26,"mass":0,"pal":0,"vel":{"x":60,"y":45}}]},{"name":"Final Approach","start":{"x":140,"y":350},"goal":{"x":860,"y":1170,"r":42},"fuel":3,"par":1,"rings":[{"x":250,"y":980,"r":28,"boost":false},{"x":780,"y":640,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":480,"y":780,"r":130,"mass":120,"pal":4,"binary":true}]},{"name":"Final Spiral","start":{"x":850,"y":200},"goal":{"x":150,"y":200,"r":40},"fuel":3,"par":1,"rings":[{"x":500,"y":1250,"r":26,"boost":true},{"x":500,"y":400,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":800,"r":100,"mass":80,"pal":5,"orbit":{"c":{"x":500,"y":800},"r":150,"w":0.45,"a0":-3.141592653589793}}]},{"name":"Final Gate","start":{"x":870,"y":200},"goal":{"x":130,"y":1300,"r":36},"fuel":3,"par":2,"rings":[{"x":500,"y":300,"r":24,"boost":false},{"x":500,"y":1220,"r":24,"boost":false}],"wormholes":[{"x":840,"y":1300,"r":32,"to":1},{"x":160,"y":220,"r":32,"to":0}],"bodies":[{"type":"planet","x":500,"y":760,"r":85,"mass":60,"pal":4},{"type":"moon","x":500,"y":760,"r":22,"mass":8,"pal":5,"orbit":{"r":190,"w":-0.75,"a0":2.141592653589793},"parentIdx":0},{"type":"moon","x":500,"y":760,"r":20,"mass":7,"pal":1,"orbit":{"r":290,"w":0.5,"a0":-0.8584073464102069},"parentIdx":0}]},{"name":"Final Twin","start":{"x":160,"y":180},"goal":{"x":850,"y":1300,"r":40},"fuel":3,"par":1,"rings":[{"x":545,"y":700,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":420,"y":860,"r":85,"mass":55,"pal":3,"binary":true},{"type":"planet","x":660,"y":540,"r":85,"mass":55,"pal":4}]},{"name":"Final Boost","start":{"x":850,"y":200},"goal":{"x":150,"y":1250,"r":40},"fuel":3,"par":1,"hint":"Fly into a wormhole to pop out of its twin.","rings":[{"x":200,"y":650,"r":26,"boost":true}],"wormholes":[{"x":780,"y":1100,"r":34,"to":1},{"x":200,"y":400,"r":34,"to":0}],"bodies":[{"type":"planet","x":500,"y":740,"r":150,"mass":90,"pal":0}]},{"name":"Final Well","start":{"x":500,"y":1420},"goal":{"x":500,"y":100,"r":36},"fuel":4,"par":2,"rings":[{"x":500,"y":1050,"r":24,"boost":false},{"x":500,"y":350,"r":24,"boost":false},{"x":140,"y":700,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":720,"y":1000,"r":65,"mass":40,"pal":0},{"type":"planet","x":280,"y":1000,"r":65,"mass":40,"pal":1},{"type":"planet","x":500,"y":600,"r":70,"mass":50,"pal":2},{"type":"moon","x":500,"y":600,"r":20,"mass":7,"pal":3,"orbit":{"r":150,"w":-0.9,"a0":3.141592653589793},"parentIdx":2},{"type":"blackhole","x":850,"y":400,"r":38,"mass":90},{"type":"asteroid","x":200,"y":350,"r":26,"mass":0,"pal":0,"vel":{"x":50,"y":30}}]},{"name":"Final Drift","start":{"x":500,"y":100},"goal":{"x":140,"y":1300,"r":40},"fuel":3,"par":1,"rings":[{"x":760,"y":500,"r":26,"boost":false},{"x":300,"y":1020,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":750,"r":90,"mass":70,"pal":5,"binary":true},{"type":"planet","x":220,"y":600,"r":55,"mass":30,"pal":0},{"type":"planet","x":780,"y":940,"r":55,"mass":30,"pal":1}]},{"name":"Final Moon","start":{"x":500,"y":100},"goal":{"x":500,"y":1380,"r":38},"fuel":3,"par":1,"rings":[{"x":500,"y":740,"r":26,"boost":true}],"wormholes":[{"x":180,"y":150,"r":32,"to":1},{"x":820,"y":1320,"r":32,"to":0},{"x":820,"y":150,"r":32,"to":3},{"x":180,"y":1320,"r":32,"to":2}],"bodies":[{"type":"planet","x":700,"y":1000,"r":70,"mass":45,"pal":2},{"type":"planet","x":300,"y":500,"r":70,"mass":45,"pal":3}]},{"name":"Final Rift","start":{"x":850,"y":300},"goal":{"x":840,"y":1250,"r":44},"fuel":2,"par":0,"hint":"Aim past the planet and let gravity swing you around.","rings":[{"x":240,"y":760,"r":30,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":480,"y":760,"r":95,"mass":75,"pal":2}]},{"name":"Final Horizon","start":{"x":120,"y":750},"goal":{"x":880,"y":750,"r":40},"fuel":3,"par":1,"rings":[{"x":500,"y":1170,"r":26,"boost":false},{"x":500,"y":330,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":750,"r":80,"mass":55,"pal":1,"binary":true},{"type":"moon","x":500,"y":750,"r":24,"mass":9,"pal":2,"orbit":{"r":180,"w":0.9,"a0":-1},"parentIdx":0},{"type":"moon","x":500,"y":750,"r":22,"mass":8,"pal":3,"orbit":{"r":270,"w":-0.6,"a0":-3},"parentIdx":0}]},{"name":"Crown Orbit","start":{"x":860,"y":150},"goal":{"x":140,"y":1350,"r":36},"fuel":3,"par":2,"rings":[{"x":180,"y":650,"r":24,"boost":true},{"x":750,"y":500,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":600,"y":600,"r":80,"mass":55,"pal":0},{"type":"planet","x":320,"y":980,"r":70,"mass":45,"pal":1},{"type":"well","x":750,"y":1000,"r":60,"mass":40},{"type":"asteroid","x":400,"y":350,"r":26,"mass":0,"pal":0,"vel":{"x":40,"y":50}}]},{"name":"Crown Curve","start":{"x":840,"y":1300},"goal":{"x":160,"y":260,"r":42},"fuel":2,"par":0,"hint":"Gravity wells pull but you can fly straight through them.","rings":[{"x":500,"y":1000,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":700,"y":700,"r":60,"mass":30,"pal":0},{"type":"well","x":300,"y":900,"r":70,"mass":45}]},{"name":"Crown Sling","start":{"x":500,"y":100},"goal":{"x":500,"y":1380,"r":38},"fuel":3,"par":1,"rings":[{"x":500,"y":740,"r":26,"boost":false},{"x":120,"y":740,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":300,"y":740,"r":70,"mass":45,"pal":0,"binary":true},{"type":"planet","x":720,"y":740,"r":70,"mass":45,"pal":1},{"type":"asteroid","x":500,"y":1000,"r":26,"mass":0,"pal":0,"vel":{"x":70,"y":0}},{"type":"asteroid","x":500,"y":500,"r":26,"mass":0,"pal":0,"vel":{"x":-70,"y":0}},{"type":"asteroid","x":200,"y":1200,"r":24,"mass":0,"pal":0,"vel":{"x":0,"y":-55}}]},{"name":"Crown Rings","start":{"x":880,"y":740},"goal":{"x":120,"y":740,"r":36},"fuel":4,"par":2,"rings":[{"x":500,"y":1170,"r":24,"boost":true},{"x":500,"y":310,"r":24,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":740,"r":44,"mass":140},{"type":"moon","x":500,"y":740,"r":22,"mass":8,"pal":0,"orbit":{"r":210,"w":1,"a0":-3.141592653589793},"parentIdx":0},{"type":"asteroid","x":700,"y":1200,"r":26,"mass":0,"pal":0,"vel":{"x":-60,"y":-45}},{"type":"asteroid","x":300,"y":300,"r":26,"mass":0,"pal":0,"vel":{"x":60,"y":45}}]},{"name":"Crown Heavy","start":{"x":500,"y":1380},"goal":{"x":500,"y":130,"r":40},"fuel":3,"par":1,"rings":[{"x":820,"y":760,"r":26,"boost":false},{"x":180,"y":760,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":660,"y":980,"r":80,"mass":60,"pal":0},{"type":"planet","x":340,"y":520,"r":80,"mass":60,"pal":1}]},{"name":"Crown Well","start":{"x":150,"y":250},"goal":{"x":850,"y":1200,"r":40},"fuel":3,"par":1,"hint":"Black holes pull hard. Stay outside the glowing horizon.","rings":[{"x":500,"y":1050,"r":26,"boost":false},{"x":500,"y":430,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"blackhole","x":500,"y":740,"r":46,"mass":150}]},{"name":"Crown Moon","start":{"x":820,"y":320},"goal":{"x":200,"y":1080,"r":46},"fuel":2,"par":0,"hint":"Drag from the probe toward the beacon and release.","rings":[{"x":560,"y":940,"r":30,"boost":true}],"wormholes":[],"bodies":[{"type":"planet","x":480,"y":700,"r":70,"mass":26,"pal":0}]},{"name":"Crown Clock","start":{"x":860,"y":760},"goal":{"x":240,"y":760,"r":38},"fuel":3,"par":1,"hint":"The beacon hides behind the giant. Curve around it.","rings":[{"x":500,"y":480,"r":26,"boost":false},{"x":500,"y":1040,"r":26,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":760,"r":120,"mass":95,"pal":2},{"type":"planet","x":500,"y":300,"r":50,"mass":25,"pal":3}]},{"name":"Crown Drift","start":{"x":150,"y":150},"goal":{"x":150,"y":1320,"r":38},"fuel":3,"par":2,"rings":[{"x":850,"y":740,"r":26,"boost":false},{"x":300,"y":740,"r":26,"boost":false}],"wormholes":[{"x":860,"y":200,"r":32,"to":1},{"x":520,"y":1250,"r":32,"to":0}],"bodies":[{"type":"blackhole","x":520,"y":740,"r":44,"mass":140},{"type":"planet","x":800,"y":1100,"r":60,"mass":35,"pal":4,"binary":true}]},{"name":"Crown Giant","start":{"x":500,"y":140},"goal":{"x":500,"y":1340,"r":44},"fuel":2,"par":1,"rings":[{"x":720,"y":740,"r":28,"boost":true},{"x":280,"y":740,"r":28,"boost":false}],"wormholes":[],"bodies":[{"type":"planet","x":500,"y":740,"r":80,"mass":55,"pal":3}]}];
EXTRA.forEach(d => X.LEVELS.push(X.mkLevel(JSON.parse(JSON.stringify(d)))));
[
  { name: "Sector VI · Mirror Orbits", sub: "Reflected courses" },
  { name: "Sector VII · Southern Skies", sub: "Launches from below" },
  { name: "Sector VIII · Binary & Boost", sub: "Twin stars and boost rings" },
  { name: "Sector IX · Crown Field", sub: "The last deep systems" }
].forEach(s => X.SECTORS.push(s));

const SKINS = [
  ["Classic", "#f4f8ff", "#ff9f43", "#2f7bff"],
  ["Ember", "#ffd6c2", "#ff5a36", "#a32020"],
  ["Mint", "#e8fff4", "#3dcc8a", "#0e6b4a"],
  ["Gold", "#fff4cc", "#e0a020", "#8a5a00"],
  ["Violet", "#f3e8ff", "#b56bff", "#5a2a9a"],
  ["Ice", "#e7f7ff", "#7ad7ff", "#1d5f8a"],
  ["Rose", "#ffe8f2", "#ff6aa8", "#8a2458"],
  ["Lime", "#f4ffd6", "#b6e04a", "#4a6b10"],
  ["Copper", "#ffe6d2", "#d07a3a", "#6a3a18"],
  ["Night", "#d5d8e6", "#6c7cff", "#1c2458"],
  ["Coral", "#ffe1d6", "#ff7f6a", "#8a3028"],
  ["Teal", "#d9fffb", "#2ec4b6", "#0b5c56"],
  ["Sand", "#fff1dc", "#e6b566", "#7a5420"],
  ["Berry", "#f6e0ff", "#d04ad0", "#5a1868"],
  ["Steel", "#e8eef4", "#8aa0b8", "#334455"],
  ["Sunset", "#ffe8cc", "#ff8a3d", "#a33b12"],
  ["Glacier", "#eefcff", "#9ad7e8", "#2a6a80"],
  ["Moss", "#e7f3df", "#7aa85a", "#2f4a22"],
  ["Pearl", "#ffffff", "#f0c0d0", "#886688"],
  ["Comet", "#fff8e0", "#ffe066", "#c47a00"]
];
const FRIEND = [
  ["Friend Laurel", "#eaffea", "#7dce82", "#2d6a4f"],
  ["Friend Comet", "#eef4ff", "#7aa2ff", "#243e8a"],
  ["Friend Flare", "#fff0e6", "#ff9b6a", "#8a3a18"]
];

const xdef = () => ({ ach: {}, skin: 0, editor: [], gallery: [], ta: {}, dailyFuel: {}, streak: { last: "", n: 0, best: 0 }, stats: { wins: 0, ta: 0, edits: 0 }, friendPlayed: false });
let xs = xdef();
try { const raw = localStorage.getItem(XK); if (raw) xs = Object.assign(xdef(), JSON.parse(raw)); } catch (e) {}
let guest = null;
function xpersist() { if (guest) return; try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} }
function friendPackOn() { try { return localStorage.getItem("jonidge.invite.friendPack." + slug) === "1"; } catch (e) { return false; } }
function applySkin() {
  const list = SKINS.concat(friendPackOn() ? FRIEND : []);
  const s = list[xs.skin] || SKINS[0];
  window.__osSkin = { body: s[1], flame: s[2], eye: s[3] };
}
applySkin();

function todayKey() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }
function bumpStreak(key) {
  const s = xs.streak; if (s.last === key) return;
  const d = new Date(key + "T12:00:00"), p = new Date(d.getTime() - 86400000);
  const pk = p.getFullYear() + "-" + String(p.getMonth()+1).padStart(2,"0") + "-" + String(p.getDate()).padStart(2,"0");
  s.n = s.last === pk ? (s.n||0)+1 : 1; s.last = key; s.best = Math.max(s.best||0, s.n);
}

const ACH = [];
function A(id, name, desc, fn) { ACH.push([id, name, desc, fn]); }
const stars = () => { const s = X.save().stars || {}; return Object.keys(s).filter(k => s[k] > 0).length; };
const starSum = () => Object.values(X.save().stars || {}).reduce((a,b)=>a+(+b||0),0);
A("c1", "First Beacon", "Clear 1 system.", () => stars() >= 1);
A("c5", "Five Beacons", "Clear 5 systems.", () => stars() >= 5);
A("c10", "Sector Scout", "Clear 10 systems.", () => stars() >= 10);
A("c20", "Orbit Regular", "Clear 20 systems.", () => stars() >= 20);
A("c30", "Deep Pilot", "Clear 30 systems.", () => stars() >= 30);
A("c45", "Half the Chart", "Clear 45 systems.", () => stars() >= 45);
A("c60", "Chart Master", "Clear 60 systems.", () => stars() >= 60);
A("c90", "All Systems", "Clear all 90 systems.", () => stars() >= 90);
A("s30", "Star Collector", "Earn 30 stars.", () => starSum() >= 30);
A("s90", "Star Hoard", "Earn 90 stars.", () => starSum() >= 90);
A("s180", "Star Atlas", "Earn 180 stars.", () => starSum() >= 180);
A("d1", "Daily Pilot", "Clear a Daily System.", () => Object.keys(X.save().daily || {}).length >= 1);
A("d5", "Daily Regular", "Clear 5 Daily Systems.", () => Object.keys(X.save().daily || {}).length >= 5);
A("st3", "Three-Day Orbit", "Play the daily 3 days in a row.", () => (xs.streak.best||0) >= 3);
A("st7", "Week of Orbits", "Play the daily 7 days in a row.", () => (xs.streak.best||0) >= 7);
A("fuel", "Fuel Target", "Beat a daily fuel target.", () => Object.keys(xs.dailyFuel).length >= 1);
A("ta1", "Time Attack", "Finish a Time Attack run.", () => (xs.stats.ta||0) >= 1);
A("ta5", "Time Attack Ace", "Finish 5 Time Attack runs.", () => (xs.stats.ta||0) >= 5);
A("ed1", "System Builder", "Save a custom system.", () => (xs.editor||[]).length >= 1);
A("ed3", "Chart Maker", "Save 3 custom systems.", () => (xs.editor||[]).length >= 3);
A("code", "Code Courier", "Share or load a system code.", () => !!xs.stats.code);
A("skin", "New Paint", "Equip a probe skin.", () => (xs.skin||0) > 0);
A("skin5", "Skin Shelf", "Unlock 5 probe skins by clearing systems.", () => unlockedSkins() >= 5);
A("skin10", "Skin Hangar", "Unlock 10 probe skins.", () => unlockedSkins() >= 10);
A("friend", "Friendly Orbit", "Play a friend's challenge.", () => !!xs.friendPlayed);
A("fp", "Friend Pack", "Unlock the Friend Pack skins.", () => friendPackOn());
A("bin", "Binary Visitor", "Reach a binary-star system.", () => !!xs.stats.binary);
A("boost", "Boost Rider", "Reach a boost-ring system.", () => !!xs.stats.boost);
A("sec6", "Mirror Sector", "Clear a system in sector VI.", () => clearedFrom(50));
A("sec9", "Crown Sector", "Clear a system in sector IX.", () => clearedFrom(80));
for (let i = 1; i <= 10; i++) A("orb"+i, "Orbit Note "+i, "Clear " + (i*3) + " systems.", () => stars() >= i*3);
while (ACH.length > 40) ACH.pop();
function clearedFrom(n) { const s = X.save().stars || {}; return Object.keys(s).some(k => +k >= n && s[k] > 0); }
function unlockedSkins() { return Math.min(SKINS.length, 1 + Math.floor(stars() / 4) + (X.isPro() ? 4 : 0)); }

function checkAch() {
  if (guest) return;
  const fresh = [];
  for (const [id, name, , fn] of ACH) if (!xs.ach[id]) { let ok=false; try { ok=!!fn(); } catch(e){} if (ok) { xs.ach[id]=Date.now(); fresh.push(name); } }
  xpersist();
  if (fresh.length) X.toast("🏅 " + (fresh.length===1 ? "Achievement: "+fresh[0] : fresh.length+" achievements unlocked"));
}

let lastWinKey = "";
setInterval(() => {
  const st = window.OrbitalSlingshot.state();
  if (!st || !st.result || !st.result.win) return;
  const key = (st.isDaily ? "d" : st.levelIdx) + ":" + (st.probe && st.probe.t);
  if (key === lastWinKey) return;
  lastWinKey = key;
  if (guest) return;
  xs.stats.wins = (xs.stats.wins||0)+1;
  const L = window.OrbitalSlingshot.level();
  if (L) {
    if ((L.bodies||[]).some(b => b.binary)) xs.stats.binary = 1;
    if ((L.rings||[]).some(r => r.boost)) xs.stats.boost = 1;
    if (st.isDaily) {
      const dk = todayKey(); bumpStreak(dk);
      const used = st.burnsUsed || 0;
      if (used <= Math.max(0, (L.fuel||3) - 1)) xs.dailyFuel[dk] = used;
    }
  }
  if (taRun) taTick();
  xpersist(); checkAch();
}, 350);

let taRun = null;
function taTick() {
  if (!taRun) return;
  taRun.cleared++;
  if (taRun.cleared >= taRun.goal) {
    const ms = Date.now() - taRun.t0;
    xs.stats.ta = (xs.stats.ta||0)+1;
    const k = String(taRun.goal);
    if (!xs.ta[k] || ms < xs.ta[k]) xs.ta[k] = ms;
    X.toast("⏱ Time Attack done in " + (ms/1000).toFixed(1) + "s");
    taRun = null;
  }
}

/* editor */
let draft = null;
function blank() {
  return { name: "My System", start: { x: 180, y: 1200 }, goal: { x: 820, y: 320, r: 42 }, bodies: [{ type: "planet", x: 500, y: 760, r: 70, mass: 40, pal: 0 }], rings: [{ x: 500, y: 520, r: 28 }], wormholes: [], fuel: 3, par: 1 };
}
function encode(def) {
  const json = JSON.stringify(def);
  return "OS1." + btoa(unescape(encodeURIComponent(json))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
}
function decode(code) {
  try {
    let s = String(code||"").trim();
    if (!s.startsWith("OS1.")) return null;
    s = s.slice(4).replace(/-/g,"+").replace(/_/g,"/");
    while (s.length % 4) s += "=";
    const d = JSON.parse(decodeURIComponent(escape(atob(s))));
    if (!d || !d.start || !d.goal || !Array.isArray(d.bodies)) return null;
    d.rings = d.rings || []; d.wormholes = d.wormholes || [];
    return d;
  } catch (e) { return null; }
}
function playDef(def) {
  if (window.__osPlayDef) window.__osPlayDef(def);
  closePanel();
}

let overlay, body, title, tabs;
function buildPanel() {
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true"><div class="jx-head"><h2 id="jxTitle">Orbital Hub</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  body = $("#jxBody", overlay); title = $("#jxTitle", overlay); tabs = $("#jxTabs", overlay);
  $("#jxClose", overlay).addEventListener("click", closePanel);
  [["daily","Daily"],["ta","Time Attack"],["editor","Editor"],["skins","Skins"],["ach","Awards"],["share","Challenge"]].forEach(([id,l]) => {
    const b = document.createElement("button"); b.type="button"; b.dataset.tab=id; b.textContent=l; b.addEventListener("click", () => renderTab(id)); tabs.appendChild(b);
  });
}
function openPanel(t) { if (!overlay) buildPanel(); overlay.hidden = false; renderTab(t || "daily"); }
function closePanel() { if (overlay) overlay.hidden = true; }
function renderTab(t) {
  $$("button", tabs).forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  ({ daily: tabDaily, ta: tabTa, editor: tabEditor, skins: tabSkins, ach: tabAch, share: tabShare }[t] || tabDaily)();
}
function tabDaily() {
  title.textContent = "Daily Challenge";
  const key = todayKey();
  const target = 1 + (key.charCodeAt(key.length-1) % 2);
  body.innerHTML = "<p>📅 <b>" + key + "</b></p><p>Seeded daily system. Fuel target: finish using at most <b>" + target + "</b> thruster burn" + (target===1?"":"s") + " beyond a clean shot.</p>" + (xs.dailyFuel[key] != null ? "<p>✅ Fuel target recorded</p>" : "") + "<p>Streak: <b>" + (xs.streak.n||0) + "</b> · Best <b>" + (xs.streak.best||0) + "</b></p><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxDailyGo\">▶ Play Daily</button></div>";
  $("#jxDailyGo", body).addEventListener("click", () => { window.OrbitalSlingshot.loadDaily(key); closePanel(); });
}
function tabTa() {
  title.textContent = "Time Attack";
  body.innerHTML = '<p>Clear 3 systems as fast as you can, starting from system 1.</p><p>Best: <b>' + (xs.ta["3"] ? (xs.ta["3"]/1000).toFixed(1)+"s" : "—") + '</b></p><div class="jx-row"><button type="button" class="jx-btn primary" id="jxTa">▶ Start Time Attack</button></div>';
  $("#jxTa", body).addEventListener("click", () => { taRun = { t0: Date.now(), cleared: 0, goal: 3 }; window.OrbitalSlingshot.loadLevel(0); closePanel(); });
}
function tabEditor() {
  title.textContent = "System editor";
  if (!draft) draft = blank();
  const saved = xs.editor || [];
  body.innerHTML = '<label>Name <input class="jx-input" id="jxName" maxlength="28" value="' + esc(draft.name) + '"></label>' +
    '<div class="jx-row"><label>Planet X <input class="jx-input" id="jxPx" type="number" value="' + draft.bodies[0].x + '"></label><label>Planet Y <input class="jx-input" id="jxPy" type="number" value="' + draft.bodies[0].y + '"></label></div>' +
    '<div class="jx-row"><label><input type="checkbox" id="jxBin"' + (draft.bodies[0].binary ? " checked" : "") + '> Binary star</label><label><input type="checkbox" id="jxBoost"' + ((draft.rings[0]||{}).boost ? " checked" : "") + '> Boost ring</label><label><input type="checkbox" id="jxWell"' + (draft.bodies.some(b=>b.type==="well") ? " checked" : "") + '> Gravity well</label><label><input type="checkbox" id="jxPort"' + (draft.wormholes.length ? " checked" : "") + '> Portals</label></div>' +
    '<div class="jx-row"><button type="button" class="jx-btn primary" id="jxPlay">▶ Test</button><button type="button" class="jx-btn" id="jxSave">Save</button><button type="button" class="jx-btn" id="jxShareCode">Share code</button></div>' +
    '<label>Load code <input class="jx-input" id="jxCode" placeholder="OS1.…"></label><div class="jx-row"><button type="button" class="jx-btn" id="jxLoad">Load code</button></div>' +
    '<h3>Saved systems</h3><ul class="jx-list">' + saved.map((d,i)=>'<li><span><b>'+esc(d.name)+'</b></span><button type="button" class="jx-btn" data-play="'+i+'">Play</button></li>').join("") + '</ul>' +
    '<p class="jx-muted">Saved: ' + saved.length + '</p>';
  const read = () => {
    draft.name = ($("#jxName", body).value || "My System").slice(0, 28);
    draft.bodies[0].x = Math.max(40, Math.min(960, +$("#jxPx", body).value || 500));
    draft.bodies[0].y = Math.max(40, Math.min(1460, +$("#jxPy", body).value || 760));
    draft.bodies[0].binary = $("#jxBin", body).checked;
    if (!draft.rings.length) draft.rings.push({ x: 500, y: 520, r: 28 });
    draft.rings[0].boost = $("#jxBoost", body).checked;
    draft.bodies = draft.bodies.filter(b => b.type !== "well");
    if ($("#jxWell", body).checked) draft.bodies.push({ type: "well", x: 720, y: 900, r: 60, mass: 36 });
    draft.wormholes = $("#jxPort", body).checked ? [{ x: 140, y: 400, r: 30, to: 1 }, { x: 860, y: 1100, r: 30, to: 0 }] : [];
  };
  $("#jxPlay", body).addEventListener("click", () => { read(); playDef(draft); });
  $("#jxSave", body).addEventListener("click", () => { read(); xs.editor = xs.editor || []; xs.editor.push(JSON.parse(JSON.stringify(draft))); xs.stats.edits = xs.editor.length; xpersist(); checkAch(); tabEditor(); });
  $("#jxShareCode", body).addEventListener("click", async () => { read(); const c = encode(draft); xs.stats.code = 1; xpersist(); try { await navigator.clipboard.writeText(c); X.toast("Share code copied"); } catch (e) { prompt("Share code", c); } });
  $("#jxLoad", body).addEventListener("click", () => { const d = decode($("#jxCode", body).value); if (!d) { X.toast("That code is not valid."); return; } draft = d; xs.stats.code = 1; xpersist(); tabEditor(); });
  $$("[data-play]", body).forEach(b => b.addEventListener("click", () => playDef(saved[+b.dataset.play])));
}
function tabSkins() {
  title.textContent = "Probe skins";
  const unlocked = unlockedSkins();
  const fp = friendPackOn();
  body.innerHTML = '<p>' + SKINS.length + ' skins, earned by clearing systems' + (fp ? ", plus 3 Friend Pack skins" : "") + '.</p><div class="jx-grid">' +
    SKINS.map((s,i) => '<button type="button" class="jx-card' + (xs.skin===i?" sel":"") + (i>=unlocked?" locked":"") + '" data-skin="'+i+'"><b style="color:'+s[1]+'">▲ ' + s[0] + '</b><small>' + (i<unlocked?"Unlocked":"Clear more systems") + '</small></button>').join("") +
    FRIEND.map((s,i) => '<button type="button" class="jx-card' + (xs.skin===SKINS.length+i?" sel":"") + (fp?"":" locked") + '" data-skin="'+(SKINS.length+i)+'"><b>' + s[0] + '</b><small>' + (fp?"Friend Pack":"Invite a friend") + '</small></button>').join("") + '</div>';
  $$("[data-skin]", body).forEach(b => b.addEventListener("click", () => {
    const i = +b.dataset.skin;
    if (i < SKINS.length && i >= unlocked) { X.toast("Clear more systems to unlock this skin."); return; }
    if (i >= SKINS.length && !fp) { X.toast("Friend Pack skins unlock when you share an invite or redeem a friend code."); return; }
    xs.skin = i; applySkin(); xpersist(); checkAch(); tabSkins();
  }));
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
  const url = "https://jonidge.com/play/orbital-slingshot/?challenge=" + b64u({ label: p.label, data: p.data });
  body.innerHTML = "<p>Send this challenge: <b>" + esc(p.label) + "</b></p><textarea class=\"jx-input\" readonly>" + esc(url) + "</textarea><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxCopy\">Copy link</button></div><p class=\"jx-muted\">Your friend jumps into the same system. Saved progress is not overwritten.</p>";
  const c = document.getElementById("jxCopy");
  if (c) c.addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); X.toast("Link copied"); } catch (e) { X.toast("Copy the link manually"); } });
}
function sharePayload() {
  const st = window.OrbitalSlingshot.state();
  const idx = st && st.levelIdx >= 0 ? st.levelIdx : 0;
  return { label: "OrbitalSlingshot · beat system " + (idx+1), data: { t: "level", i: idx } };
}
function snap() { const o = {}; try { for (let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); if (k && k.indexOf("orbital")>=0) o[k]=localStorage.getItem(k);} } catch(e){} return o; }
function applyChallenge(payload) {
  try {
    let p = payload;
    if (typeof p === "string") { if (p.length > 4000) return false; if (p.startsWith("OS1.")) { const d = decode(p); if (!d) return false; playDef(d); return true; } p = unb64u(p); }
    if (!p || typeof p !== "object") return false;
    const d = p.data && typeof p.data === "object" ? p.data : p;
    if (!guest) guest = { snap: snap() };
    xs.friendPlayed = true;
    if (d.t === "daily") { window.OrbitalSlingshot.loadDaily(typeof d.day === "string" ? d.day : todayKey()); return true; }
    if (d.t === "code" && typeof d.code === "string") { const lv = decode(d.code); if (!lv) return false; playDef(lv); return true; }
    if (d.t === "level" && Number.isInteger(d.i) && d.i >= 0 && d.i < X.LEVELS.length) { window.OrbitalSlingshot.loadLevel(d.i); return true; }
    return false;
  } catch (e) { return false; }
}
window.JonidgeAppShare = {
  getSharePayload: () => sharePayload(),
  applyChallenge: (p) => applyChallenge(p),
  friendPackItems: FRIEND.map(s => s[0] + " skin"),
  onFriendPackUnlocked: () => { applySkin(); X.toast("🎁 Friend Pack unlocked: 3 bonus probe skins"); }
};

function addMenu() {
  const grid = document.querySelector("#menuScreen .menu-grid");
  if (!grid || document.getElementById("jxMenu")) return;
  const wrap = document.createElement("div"); wrap.className = "jx-menu"; wrap.id = "jxMenu";
  wrap.style.display = "contents";
  wrap.innerHTML = [["ta","⏱ Time Attack"],["editor","🛠 Editor"],["skins","🚀 Skins"],["ach","🏅 Awards"],["share","👋 Challenge"]].map(([t,l]) => '<button type="button" class="btn" data-jx="'+t+'">'+l+'</button>').join("");
  grid.appendChild(wrap);
  $$("[data-jx]", wrap).forEach(b => b.addEventListener("click", () => openPanel(b.dataset.jx)));
}
addMenu();
checkAch();
setTimeout(() => { try { const c = new URLSearchParams(location.search).get("challenge"); if (c && !window.JonidgeInvite) applyChallenge(c); } catch (e) {} }, 80);

window.OrbitalExpand = {
  counts: () => ({ levels: X.LEVELS.length, sectors: X.SECTORS.length, skins: SKINS.length, friendPack: FRIEND.length, achievements: ACH.length, binary: X.LEVELS.filter(L => (L.bodies||[]).some(b => b.binary)).length, boost: X.LEVELS.filter(L => (L.rings||[]).some(r => r.boost)).length, wells: X.LEVELS.filter(L => (L.bodies||[]).some(b => b.type === "well")).length, portals: X.LEVELS.filter(L => (L.wormholes||[]).length).length }),
  encode, decode,
  solveAll: () => {
    const bad = [];
    for (let i = 0; i < X.LEVELS.length; i++) {
      const n = window.OrbitalSlingshot.findSolution(i).length;
      if (!n) bad.push(i);
    }
    return { total: X.LEVELS.length, unsolved: bad };
  }
};
})();
