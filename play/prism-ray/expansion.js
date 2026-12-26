/* PrismRay expansion — 100 levels, daily, time attack, gallery, achievements, cosmetics, friend challenges. Jonidge. */
(() => {
"use strict";
const X = window.__PRX;
if (!X) return;
const $ = X.$, $$ = X.$$;
const slug = "prism-ray";
const XK = "jonidge.prismray.expand.v1";
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NEW_LEVELS = [{"ch":4,"name":"Split Decision","objs":[{"t":"source","x":57,"y":142,"a":-90,"c":7},{"t":"splitter","x":72,"y":81,"a":170,"len":20,"m":true,"rot":true},{"t":"mirror","x":57,"y":91,"a":140,"len":18,"m":true,"rot":true},{"t":"target","x":37.1,"y":102.5,"c":7,"r":4.5},{"t":"target","x":57,"y":124.2,"c":7,"r":4.5}],"par":4},{"ch":4,"name":"Twin Beams","objs":[{"t":"source","x":94,"y":38,"a":180,"c":7},{"t":"splitter","x":73,"y":100,"a":10,"len":20,"m":true,"rot":true},{"t":"mirror","x":36,"y":34,"a":70,"len":18,"m":true,"rot":true},{"t":"target","x":14.4,"y":133.2,"c":7,"r":4.5}],"par":4},{"ch":4,"name":"Forked Light","objs":[{"t":"source","x":94,"y":120,"a":180,"c":7},{"t":"splitter","x":43,"y":82,"a":70,"len":20,"m":true,"rot":true},{"t":"mirror","x":73,"y":118,"a":110,"len":18,"m":true,"rot":true},{"t":"target","x":14.1,"y":120,"c":7,"r":4.5}],"par":4},{"ch":4,"name":"Half Silver","objs":[{"t":"source","x":51,"y":142,"a":-90,"c":7},{"t":"splitter","x":37,"y":81,"a":80,"len":20,"m":true,"rot":true},{"t":"mirror","x":57,"y":122,"a":70,"len":18,"m":true,"rot":true},{"t":"target","x":7.6,"y":124.6,"c":7,"r":4.5}],"par":4},{"ch":4,"name":"Branch Line","objs":[{"t":"source","x":94,"y":79,"a":180,"c":7},{"t":"splitter","x":69,"y":85,"a":40,"len":20,"m":true,"rot":true},{"t":"mirror","x":40,"y":81,"a":170,"len":18,"m":true,"rot":true},{"t":"target","x":61.5,"y":96.4,"c":7,"r":4.5}],"par":4},{"ch":4,"name":"Two Crystals","objs":[{"t":"source","x":61,"y":142,"a":-90,"c":7},{"t":"splitter","x":48,"y":105,"a":150,"len":20,"m":true,"rot":true},{"t":"mirror","x":66,"y":50,"a":40,"len":18,"m":true,"rot":true},{"t":"target","x":74.7,"y":68.1,"c":7,"r":4.5}],"par":4},{"ch":4,"name":"Split & Turn","objs":[{"t":"source","x":21,"y":142,"a":-90,"c":7},{"t":"splitter","x":43,"y":79,"a":0,"len":20,"m":true,"rot":true},{"t":"mirror","x":29,"y":35,"a":40,"len":18,"m":true,"rot":true},{"t":"mirror","x":22,"y":114,"a":40,"len":18,"m":true,"rot":true},{"t":"target","x":68.4,"y":88.4,"c":7,"r":4.5},{"t":"target","x":21,"y":126.2,"c":7,"r":4.5}],"par":6},{"ch":4,"name":"Mirror Fork","objs":[{"t":"source","x":94,"y":95,"a":180,"c":7},{"t":"splitter","x":59,"y":75,"a":50,"len":20,"m":true,"rot":true},{"t":"mirror","x":54,"y":92,"a":120,"len":18,"m":true,"rot":true},{"t":"mirror","x":35,"y":32,"a":50,"len":18,"m":true,"rot":true},{"t":"target","x":81.8,"y":85.1,"c":7,"r":4.5}],"par":6},{"ch":4,"name":"Divided Path","objs":[{"t":"source","x":94,"y":70,"a":180,"c":7},{"t":"splitter","x":28,"y":77,"a":40,"len":20,"m":true,"rot":true},{"t":"mirror","x":62,"y":82,"a":100,"len":18,"m":true,"rot":true},{"t":"mirror","x":45,"y":88,"a":30,"len":18,"m":true,"rot":true},{"t":"target","x":16.8,"y":141.4,"c":7,"r":4.5},{"t":"target","x":72.3,"y":70,"c":7,"r":4.5}],"par":6},{"ch":4,"name":"Cross Split","objs":[{"t":"source","x":54,"y":142,"a":-90,"c":7},{"t":"splitter","x":73,"y":72,"a":80,"len":20,"m":true,"rot":true},{"t":"mirror","x":82,"y":39,"a":70,"len":18,"m":true,"rot":true},{"t":"mirror","x":54,"y":57,"a":110,"len":18,"m":true,"rot":true},{"t":"target","x":93.1,"y":63.9,"c":7,"r":4.5}],"par":6},{"ch":4,"name":"Splitter Gate","objs":[{"t":"source","x":6,"y":97,"a":0,"c":7},{"t":"splitter","x":52,"y":70,"a":100,"len":20,"m":true,"rot":true},{"t":"mirror","x":61,"y":105,"a":150,"len":18,"m":true,"rot":true},{"t":"mirror","x":22,"y":37,"a":20,"len":18,"m":true,"rot":true},{"t":"target","x":9.6,"y":51.4,"c":7,"r":4.5},{"t":"target","x":26.3,"y":97,"c":7,"r":4.5}],"par":6},{"ch":4,"name":"Double Bounce Split","objs":[{"t":"source","x":31,"y":142,"a":-90,"c":7},{"t":"splitter","x":53,"y":89,"a":120,"len":20,"m":true,"rot":true},{"t":"mirror","x":35,"y":120,"a":50,"len":18,"m":true,"rot":true},{"t":"mirror","x":17,"y":20,"a":100,"len":18,"m":true,"rot":true},{"t":"target","x":31,"y":56.8,"c":7,"r":4.5},{"t":"target","x":31,"y":92.3,"c":7,"r":4.5}],"par":6},{"ch":4,"name":"Fork in the Beam","objs":[{"t":"source","x":94,"y":58,"a":180,"c":7},{"t":"splitter","x":39,"y":59,"a":30,"len":20,"m":true,"rot":true},{"t":"mirror","x":39,"y":99,"a":10,"len":18,"m":true,"rot":true},{"t":"mirror","x":24,"y":26,"a":70,"len":18,"m":true,"rot":true},{"t":"mirror","x":57,"y":124,"a":130,"len":18,"m":true,"rot":true},{"t":"target","x":90.8,"y":14.2,"c":7,"r":4.5},{"t":"target","x":74.6,"y":58,"c":7,"r":4.5}],"par":8},{"ch":4,"name":"Light Divide","objs":[{"t":"source","x":6,"y":110,"a":0,"c":7},{"t":"splitter","x":72,"y":104,"a":170,"len":20,"m":true,"rot":true},{"t":"mirror","x":73,"y":52,"a":150,"len":18,"m":true,"rot":true},{"t":"mirror","x":52,"y":102,"a":170,"len":18,"m":true,"rot":true},{"t":"mirror","x":39,"y":32,"a":60,"len":18,"m":true,"rot":true},{"t":"target","x":21.4,"y":121.7,"c":7,"r":4.5}],"par":8},{"ch":4,"name":"Split Spectrum","objs":[{"t":"source","x":6,"y":99,"a":0,"c":7},{"t":"splitter","x":33,"y":103,"a":0,"len":20,"m":true,"rot":true},{"t":"mirror","x":64,"y":83,"a":40,"len":18,"m":true,"rot":true},{"t":"mirror","x":33,"y":47,"a":50,"len":18,"m":true,"rot":true},{"t":"mirror","x":65,"y":38,"a":130,"len":18,"m":true,"rot":true},{"t":"wall","x":63,"y":106,"a":0,"len":24},{"t":"target","x":24.2,"y":129.6,"c":7,"r":4.5}],"par":8},{"ch":4,"name":"Twin Targets","objs":[{"t":"source","x":6,"y":35,"a":0,"c":7},{"t":"splitter","x":34,"y":79,"a":10,"len":20,"m":true,"rot":true},{"t":"mirror","x":45,"y":119,"a":170,"len":18,"m":true,"rot":true},{"t":"mirror","x":58,"y":30,"a":70,"len":18,"m":true,"rot":true},{"t":"mirror","x":30,"y":45,"a":50,"len":18,"m":true,"rot":true},{"t":"target","x":85.9,"y":35,"c":7,"r":4.5}],"par":8},{"ch":4,"name":"Branch & Bounce","objs":[{"t":"source","x":94,"y":116,"a":180,"c":7},{"t":"splitter","x":38,"y":99,"a":0,"len":20,"m":true,"rot":true},{"t":"mirror","x":75,"y":32,"a":140,"len":18,"m":true,"rot":true},{"t":"mirror","x":17,"y":33,"a":90,"len":18,"m":true,"rot":true},{"t":"mirror","x":30,"y":122,"a":100,"len":18,"m":true,"rot":true},{"t":"target","x":14.1,"y":116,"c":7,"r":4.5}],"par":8},{"ch":5,"name":"Polariser Gate","objs":[{"t":"source","x":47,"y":142,"a":-90,"c":7},{"t":"polarizer","x":40,"y":90,"a":0,"len":18,"m":true,"rot":true},{"t":"mirror","x":81,"y":36,"a":170,"len":18,"m":true,"rot":true},{"t":"target","x":47,"y":21.3,"c":7,"r":4.5}],"par":4},{"ch":5,"name":"Aligned Light","objs":[{"t":"source","x":94,"y":62,"a":180,"c":7},{"t":"polarizer","x":43,"y":67,"a":170,"len":18,"m":true,"rot":true},{"t":"mirror","x":60,"y":63,"a":50,"len":18,"m":true,"rot":true},{"t":"target","x":43.9,"y":92.8,"c":7,"r":4.5}],"par":4},{"ch":5,"name":"Turn the Grid","objs":[{"t":"source","x":68,"y":142,"a":-90,"c":7},{"t":"polarizer","x":61,"y":90,"a":10,"len":18,"m":true,"rot":true},{"t":"mirror","x":71,"y":118,"a":120,"len":18,"m":true,"rot":true},{"t":"target","x":27.2,"y":107.2,"c":7,"r":4.5}],"par":4},{"ch":5,"name":"Polar Path","objs":[{"t":"source","x":6,"y":57,"a":0,"c":7},{"t":"polarizer","x":55,"y":65,"a":100,"len":18,"m":true,"rot":true},{"t":"mirror","x":55,"y":48,"a":90,"len":18,"m":true,"rot":true},{"t":"target","x":85.9,"y":57,"c":7,"r":4.5}],"par":4},{"ch":5,"name":"Axis Align","objs":[{"t":"source","x":61,"y":142,"a":-90,"c":7},{"t":"polarizer","x":56,"y":66,"a":100,"len":18,"m":true,"rot":true},{"t":"mirror","x":67,"y":110,"a":160,"len":18,"m":true,"rot":true},{"t":"wall","x":77,"y":92,"a":90,"len":24},{"t":"target","x":30.9,"y":143.7,"c":7,"r":4.5}],"par":4},{"ch":5,"name":"Filtered Angle","objs":[{"t":"source","x":21,"y":142,"a":-90,"c":7},{"t":"polarizer","x":27,"y":82,"a":140,"len":18,"m":true,"rot":true},{"t":"mirror","x":30,"y":99,"a":110,"len":18,"m":true,"rot":true},{"t":"wall","x":54,"y":112,"a":0,"len":24},{"t":"target","x":21,"y":56.8,"c":7,"r":4.5}],"par":4},{"ch":5,"name":"Polariser Turn","objs":[{"t":"source","x":41,"y":142,"a":-90,"c":7},{"t":"polarizer","x":26,"y":95,"a":40,"len":18,"m":true,"rot":true},{"t":"mirror","x":33,"y":75,"a":10,"len":18,"m":true,"rot":true},{"t":"mirror","x":19,"y":65,"a":30,"len":18,"m":true,"rot":true},{"t":"target","x":41,"y":21.3,"c":7,"r":4.5}],"par":6},{"ch":5,"name":"Straight Through","objs":[{"t":"source","x":67,"y":142,"a":-90,"c":7},{"t":"polarizer","x":46,"y":91,"a":90,"len":18,"m":true,"rot":true},{"t":"mirror","x":69,"y":71,"a":80,"len":18,"m":true,"rot":true},{"t":"mirror","x":39,"y":65,"a":120,"len":18,"m":true,"rot":true},{"t":"target","x":84.2,"y":118.5,"c":7,"r":4.5}],"par":6},{"ch":5,"name":"Angle Lock","objs":[{"t":"source","x":34,"y":142,"a":-90,"c":7},{"t":"polarizer","x":73,"y":87,"a":60,"len":18,"m":true,"rot":true},{"t":"mirror","x":78,"y":112,"a":120,"len":18,"m":true,"rot":true},{"t":"mirror","x":28,"y":99,"a":10,"len":18,"m":true,"rot":true},{"t":"target","x":57.1,"y":108.9,"c":7,"r":4.5}],"par":6},{"ch":5,"name":"Polariser Maze","objs":[{"t":"source","x":37,"y":142,"a":-90,"c":7},{"t":"polarizer","x":65,"y":76,"a":110,"len":18,"m":true,"rot":true},{"t":"mirror","x":20,"y":81,"a":20,"len":18,"m":true,"rot":true},{"t":"mirror","x":33,"y":99,"a":130,"len":18,"m":true,"rot":true},{"t":"target","x":37,"y":21.3,"c":7,"r":4.5}],"par":6},{"ch":5,"name":"Grid & Mirror","objs":[{"t":"source","x":78,"y":142,"a":-90,"c":7},{"t":"polarizer","x":50,"y":94,"a":100,"len":18,"m":true,"rot":true},{"t":"mirror","x":57,"y":26,"a":70,"len":18,"m":true,"rot":true},{"t":"mirror","x":75,"y":97,"a":30,"len":18,"m":true,"rot":true},{"t":"target","x":50.7,"y":72.7,"c":7,"r":4.5}],"par":6},{"ch":5,"name":"Polar Bounce","objs":[{"t":"source","x":94,"y":56,"a":180,"c":7},{"t":"polarizer","x":31,"y":95,"a":120,"len":18,"m":true,"rot":true},{"t":"mirror","x":62,"y":55,"a":20,"len":18,"m":true,"rot":true},{"t":"mirror","x":45,"y":28,"a":70,"len":18,"m":true,"rot":true},{"t":"target","x":22.5,"y":68.3,"c":7,"r":4.5}],"par":6},{"ch":5,"name":"Aligned Twice","objs":[{"t":"source","x":29,"y":142,"a":-90,"c":7},{"t":"polarizer","x":53,"y":74,"a":120,"len":18,"m":true,"rot":true},{"t":"mirror","x":78,"y":100,"a":10,"len":18,"m":true,"rot":true},{"t":"mirror","x":35,"y":114,"a":110,"len":18,"m":true,"rot":true},{"t":"mirror","x":45,"y":48,"a":80,"len":18,"m":true,"rot":true},{"t":"wall","x":27,"y":61,"a":0,"len":24},{"t":"target","x":11.6,"y":112,"c":7,"r":4.5}],"par":8},{"ch":5,"name":"Light Axis","objs":[{"t":"source","x":45,"y":142,"a":-90,"c":7},{"t":"polarizer","x":64,"y":83,"a":70,"len":18,"m":true,"rot":true},{"t":"mirror","x":74,"y":106,"a":40,"len":18,"m":true,"rot":true},{"t":"mirror","x":49,"y":58,"a":150,"len":18,"m":true,"rot":true},{"t":"mirror","x":66,"y":45,"a":130,"len":18,"m":true,"rot":true},{"t":"target","x":6.8,"y":29,"c":7,"r":4.5}],"par":8},{"ch":5,"name":"Polariser Key","objs":[{"t":"source","x":65,"y":142,"a":-90,"c":7},{"t":"polarizer","x":35,"y":96,"a":60,"len":18,"m":true,"rot":true},{"t":"mirror","x":62,"y":109,"a":50,"len":18,"m":true,"rot":true},{"t":"mirror","x":27,"y":64,"a":100,"len":18,"m":true,"rot":true},{"t":"mirror","x":68,"y":28,"a":20,"len":18,"m":true,"rot":true},{"t":"target","x":86,"y":75.7,"c":7,"r":4.5}],"par":8},{"ch":5,"name":"Through the Grid","objs":[{"t":"source","x":94,"y":88,"a":180,"c":7},{"t":"polarizer","x":51,"y":67,"a":0,"len":18,"m":true,"rot":true},{"t":"mirror","x":23,"y":95,"a":70,"len":18,"m":true,"rot":true},{"t":"mirror","x":57,"y":90,"a":130,"len":18,"m":true,"rot":true},{"t":"mirror","x":58,"y":21,"a":40,"len":18,"m":true,"rot":true},{"t":"target","x":37.6,"y":88,"c":7,"r":4.5}],"par":8},{"ch":5,"name":"Polariser Path","objs":[{"t":"source","x":33,"y":142,"a":-90,"c":7},{"t":"polarizer","x":56,"y":63,"a":160,"len":18,"m":true,"rot":true},{"t":"mirror","x":68,"y":91,"a":50,"len":18,"m":true,"rot":true},{"t":"mirror","x":34,"y":40,"a":90,"len":18,"m":true,"rot":true},{"t":"mirror","x":43,"y":97,"a":120,"len":18,"m":true,"rot":true},{"t":"target","x":21.5,"y":36.8,"c":7,"r":4.5}],"par":8},{"ch":6,"name":"Fibre Guide","objs":[{"t":"source","x":94,"y":34,"a":180,"c":7},{"t":"fibre","x":61,"y":75,"a":110,"len":12,"link":2},{"t":"fibre","x":16,"y":36,"a":10,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":26,"y":97,"a":120,"len":18,"m":true,"rot":true},{"t":"wall","x":58,"y":107,"a":0,"len":24},{"t":"target","x":55.6,"y":89.9,"c":7,"r":4.5}],"par":4},{"ch":6,"name":"Light Pipe","objs":[{"t":"source","x":52,"y":142,"a":-90,"c":7},{"t":"fibre","x":55,"y":74,"a":30,"len":12,"link":2},{"t":"fibre","x":72,"y":44,"a":130,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":58,"y":122,"a":40,"len":18,"m":true,"rot":true},{"t":"target","x":52,"y":100.2,"c":7,"r":4.5}],"par":4},{"ch":6,"name":"Fibre Hop","objs":[{"t":"source","x":94,"y":45,"a":180,"c":7},{"t":"fibre","x":74,"y":76,"a":70,"len":12,"link":2},{"t":"fibre","x":74,"y":42,"a":0,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":23,"y":120,"a":120,"len":18,"m":true,"rot":true},{"t":"target","x":90.4,"y":121.2,"c":7,"r":4.5}],"par":4},{"ch":6,"name":"Guided Beam","objs":[{"t":"source","x":37,"y":142,"a":-90,"c":7},{"t":"fibre","x":61,"y":68,"a":110,"len":12,"link":2},{"t":"fibre","x":49,"y":52,"a":150,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":39,"y":123,"a":40,"len":18,"m":true,"rot":true},{"t":"target","x":50.2,"y":139.5,"c":7,"r":4.5}],"par":4},{"ch":6,"name":"Fibre Turn","objs":[{"t":"source","x":50,"y":142,"a":-90,"c":7},{"t":"fibre","x":47,"y":61,"a":0,"len":12,"link":2},{"t":"fibre","x":55,"y":31,"a":130,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":51,"y":102,"a":80,"len":18,"m":true,"rot":true},{"t":"target","x":67.5,"y":112.7,"c":7,"r":4.5}],"par":4},{"ch":6,"name":"Pipe & Mirror","objs":[{"t":"source","x":94,"y":102,"a":180,"c":7},{"t":"fibre","x":57,"y":105,"a":120,"len":12,"link":2},{"t":"fibre","x":49,"y":22,"a":100,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":31,"y":98,"a":0,"len":18,"m":true,"rot":true},{"t":"wall","x":47,"y":58,"a":0,"len":24},{"t":"target","x":70.8,"y":18.2,"c":7,"r":4.5}],"par":4},{"ch":6,"name":"Fibre Link","objs":[{"t":"source","x":67,"y":142,"a":-90,"c":7},{"t":"fibre","x":64,"y":110,"a":10,"len":12,"link":2},{"t":"fibre","x":56,"y":21,"a":70,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":28,"y":45,"a":160,"len":18,"m":true,"rot":true},{"t":"mirror","x":62,"y":65,"a":90,"len":18,"m":true,"rot":true},{"t":"wall","x":78,"y":75,"a":90,"len":24},{"t":"target","x":7.5,"y":38.6,"c":7,"r":4.5}],"par":6},{"ch":6,"name":"Through the Fibre","objs":[{"t":"source","x":94,"y":30,"a":180,"c":7},{"t":"fibre","x":49,"y":69,"a":140,"len":12,"link":2},{"t":"fibre","x":56,"y":26,"a":120,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":18,"y":52,"a":40,"len":18,"m":true,"rot":true},{"t":"mirror","x":42,"y":41,"a":170,"len":18,"m":true,"rot":true},{"t":"target","x":14.1,"y":30,"c":7,"r":4.5}],"par":6},{"ch":6,"name":"Fibre Bend","objs":[{"t":"source","x":23,"y":142,"a":-90,"c":7},{"t":"fibre","x":36,"y":104,"a":130,"len":12,"link":2},{"t":"fibre","x":65,"y":29,"a":40,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":71,"y":54,"a":140,"len":18,"m":true,"rot":true},{"t":"mirror","x":16,"y":104,"a":20,"len":18,"m":true,"rot":true},{"t":"target","x":23,"y":56.8,"c":7,"r":4.5}],"par":6},{"ch":6,"name":"Guide Light","objs":[{"t":"source","x":94,"y":81,"a":180,"c":7},{"t":"fibre","x":49,"y":94,"a":30,"len":12,"link":2},{"t":"fibre","x":57,"y":22,"a":40,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":48,"y":76,"a":150,"len":18,"m":true,"rot":true},{"t":"mirror","x":63,"y":82,"a":40,"len":18,"m":true,"rot":true},{"t":"target","x":10.3,"y":102.2,"c":7,"r":4.5}],"par":6},{"ch":6,"name":"Fibre Gate","objs":[{"t":"source","x":80,"y":142,"a":-90,"c":7},{"t":"fibre","x":74,"y":69,"a":40,"len":12,"link":2},{"t":"fibre","x":81,"y":41,"a":30,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":56,"y":72,"a":110,"len":18,"m":true,"rot":true},{"t":"mirror","x":73,"y":101,"a":10,"len":18,"m":true,"rot":true},{"t":"wall","x":28,"y":44,"a":0,"len":24},{"t":"target","x":92,"y":103.9,"c":7,"r":4.5}],"par":6},{"ch":6,"name":"Long Fibre","objs":[{"t":"source","x":28,"y":142,"a":-90,"c":7},{"t":"fibre","x":50,"y":101,"a":50,"len":12,"link":2},{"t":"fibre","x":72,"y":58,"a":70,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":51,"y":30,"a":10,"len":18,"m":true,"rot":true},{"t":"mirror","x":35,"y":63,"a":170,"len":18,"m":true,"rot":true},{"t":"target","x":28,"y":21.3,"c":7,"r":4.5}],"par":6},{"ch":6,"name":"Fibre & Crystal","objs":[{"t":"source","x":68,"y":142,"a":-90,"c":7},{"t":"fibre","x":32,"y":103,"a":110,"len":12,"link":2},{"t":"fibre","x":66,"y":45,"a":150,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":34,"y":37,"a":100,"len":18,"m":true,"rot":true},{"t":"mirror","x":75,"y":91,"a":90,"len":18,"m":true,"rot":true},{"t":"mirror","x":53,"y":82,"a":40,"len":18,"m":true,"rot":true},{"t":"target","x":44.2,"y":100.7,"c":7,"r":4.5}],"par":8},{"ch":6,"name":"Guided Path","objs":[{"t":"source","x":94,"y":100,"a":180,"c":7},{"t":"fibre","x":49,"y":65,"a":0,"len":12,"link":2},{"t":"fibre","x":35,"y":45,"a":110,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":76,"y":55,"a":160,"len":18,"m":true,"rot":true},{"t":"mirror","x":60,"y":93,"a":160,"len":18,"m":true,"rot":true},{"t":"mirror","x":34,"y":106,"a":60,"len":18,"m":true,"rot":true},{"t":"target","x":74.8,"y":95.1,"c":7,"r":4.5}],"par":8},{"ch":6,"name":"Fibre Loop","objs":[{"t":"source","x":6,"y":94,"a":0,"c":7},{"t":"fibre","x":44,"y":95,"a":60,"len":12,"link":2},{"t":"fibre","x":78,"y":24,"a":70,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":68,"y":115,"a":120,"len":18,"m":true,"rot":true},{"t":"mirror","x":22,"y":86,"a":60,"len":18,"m":true,"rot":true},{"t":"mirror","x":43,"y":28,"a":100,"len":18,"m":true,"rot":true},{"t":"wall","x":65,"y":55,"a":0,"len":24},{"t":"target","x":47.3,"y":41.7,"c":7,"r":4.5}],"par":8},{"ch":6,"name":"Pipe Dream","objs":[{"t":"source","x":40,"y":142,"a":-90,"c":7},{"t":"fibre","x":73,"y":83,"a":20,"len":12,"link":2},{"t":"fibre","x":25,"y":27,"a":160,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":38,"y":112,"a":140,"len":18,"m":true,"rot":true},{"t":"mirror","x":84,"y":112,"a":110,"len":18,"m":true,"rot":true},{"t":"mirror","x":25,"y":75,"a":110,"len":18,"m":true,"rot":true},{"t":"target","x":35.2,"y":125.5,"c":7,"r":4.5}],"par":8},{"ch":6,"name":"Fibre Route","objs":[{"t":"source","x":6,"y":108,"a":0,"c":7},{"t":"fibre","x":28,"y":101,"a":150,"len":12,"link":2},{"t":"fibre","x":33,"y":29,"a":20,"len":12,"m":true,"rot":true,"link":1},{"t":"mirror","x":77,"y":96,"a":160,"len":18,"m":true,"rot":true},{"t":"mirror","x":79,"y":36,"a":20,"len":18,"m":true,"rot":true},{"t":"mirror","x":61,"y":109,"a":70,"len":18,"m":true,"rot":true},{"t":"target","x":45.7,"y":16.2,"c":7,"r":4.5}],"par":8},{"ch":7,"name":"Moving Mirror","objs":[{"t":"source","x":94,"y":100,"a":180,"c":7},{"t":"mover","x":68,"y":94,"a":80,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":80},{"t":"mirror","x":85,"y":38,"a":140,"len":18,"m":true,"rot":true},{"t":"target","x":14.1,"y":100,"c":7,"r":4.5}],"par":4},{"ch":7,"name":"Swing Beam","objs":[{"t":"source","x":6,"y":108,"a":0,"c":7},{"t":"mover","x":74,"y":74,"a":10,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":10},{"t":"mirror","x":55,"y":114,"a":130,"len":18,"m":true,"rot":true},{"t":"target","x":85.9,"y":108,"c":7,"r":4.5}],"par":4},{"ch":7,"name":"Timed Bounce","objs":[{"t":"source","x":6,"y":88,"a":0,"c":7},{"t":"mover","x":63,"y":82,"a":120,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":120},{"t":"mirror","x":68,"y":24,"a":80,"len":18,"m":true,"rot":true},{"t":"wall","x":46,"y":109,"a":90,"len":24},{"t":"target","x":85.9,"y":88,"c":7,"r":4.5}],"par":4},{"ch":7,"name":"Oscillator","objs":[{"t":"source","x":55,"y":142,"a":-90,"c":7},{"t":"mover","x":62,"y":90,"a":50,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":50},{"t":"mirror","x":40,"y":75,"a":150,"len":18,"m":true,"rot":true},{"t":"wall","x":79,"y":95,"a":90,"len":24},{"t":"target","x":82,"y":124.7,"c":7,"r":4.5}],"par":4},{"ch":7,"name":"Pendulum Light","objs":[{"t":"source","x":94,"y":68,"a":180,"c":7},{"t":"mover","x":45,"y":63,"a":30,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":30},{"t":"mirror","x":38,"y":84,"a":140,"len":18,"m":true,"rot":true},{"t":"target","x":82.4,"y":137.7,"c":7,"r":4.5}],"par":4},{"ch":7,"name":"Moving Target","objs":[{"t":"source","x":74,"y":142,"a":-90,"c":7},{"t":"mover","x":50,"y":94,"a":50,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":50},{"t":"mirror","x":71,"y":32,"a":170,"len":18,"m":true,"rot":true},{"t":"target","x":29.6,"y":27.7,"c":7,"r":4.5}],"par":4},{"ch":7,"name":"Sweep Mirror","objs":[{"t":"source","x":6,"y":110,"a":0,"c":7},{"t":"mover","x":26,"y":80,"a":90,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":90},{"t":"mirror","x":75,"y":33,"a":70,"len":18,"m":true,"rot":true},{"t":"mirror","x":58,"y":115,"a":50,"len":18,"m":true,"rot":true},{"t":"target","x":22.8,"y":122.5,"c":7,"r":4.5}],"par":6},{"ch":7,"name":"Rhythm Beam","objs":[{"t":"source","x":6,"y":74,"a":0,"c":7},{"t":"mover","x":56,"y":74,"a":40,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":40},{"t":"mirror","x":73,"y":83,"a":0,"len":18,"m":true,"rot":true},{"t":"mirror","x":25,"y":88,"a":120,"len":18,"m":true,"rot":true},{"t":"target","x":67.1,"y":11.1,"c":7,"r":4.5}],"par":6},{"ch":7,"name":"Tick Tock Mirror","objs":[{"t":"source","x":6,"y":69,"a":0,"c":7},{"t":"mover","x":36,"y":63,"a":120,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":120},{"t":"mirror","x":17,"y":100,"a":50,"len":18,"m":true,"rot":true},{"t":"mirror","x":40,"y":95,"a":10,"len":18,"m":true,"rot":true},{"t":"target","x":24.8,"y":80.2,"c":7,"r":4.5}],"par":6},{"ch":7,"name":"Sway & Shine","objs":[{"t":"source","x":32,"y":142,"a":-90,"c":7},{"t":"mover","x":39,"y":55,"a":80,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":80},{"t":"mirror","x":40,"y":73,"a":40,"len":18,"m":true,"rot":true},{"t":"mirror","x":53,"y":30,"a":160,"len":18,"m":true,"rot":true},{"t":"target","x":22,"y":99,"c":7,"r":4.5}],"par":6},{"ch":7,"name":"Moving Gate","objs":[{"t":"source","x":6,"y":84,"a":0,"c":7},{"t":"mover","x":34,"y":67,"a":0,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":0},{"t":"mirror","x":51,"y":91,"a":20,"len":18,"m":true,"rot":true},{"t":"mirror","x":34,"y":20,"a":0,"len":18,"m":true,"rot":true},{"t":"target","x":24.1,"y":123.6,"c":7,"r":4.5}],"par":6},{"ch":7,"name":"Swinging Light","objs":[{"t":"source","x":94,"y":68,"a":180,"c":7},{"t":"mover","x":62,"y":68,"a":170,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":170},{"t":"mirror","x":71,"y":97,"a":140,"len":18,"m":true,"rot":true},{"t":"mirror","x":16,"y":120,"a":20,"len":18,"m":true,"rot":true},{"t":"target","x":69.2,"y":27.2,"c":7,"r":4.5}],"par":6},{"ch":7,"name":"Tempo Mirror","objs":[{"t":"source","x":6,"y":83,"a":0,"c":7},{"t":"mover","x":32,"y":105,"a":70,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":70},{"t":"mirror","x":58,"y":44,"a":0,"len":18,"m":true,"rot":true},{"t":"mirror","x":54,"y":91,"a":80,"len":18,"m":true,"rot":true},{"t":"mirror","x":22,"y":82,"a":140,"len":18,"m":true,"rot":true},{"t":"wall","x":45,"y":75,"a":90,"len":24},{"t":"target","x":12.8,"y":140,"c":7,"r":4.5}],"par":8},{"ch":7,"name":"Wave Bounce","objs":[{"t":"source","x":70,"y":142,"a":-90,"c":7},{"t":"mover","x":45,"y":82,"a":30,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":30},{"t":"mirror","x":17,"y":62,"a":160,"len":18,"m":true,"rot":true},{"t":"mirror","x":27,"y":108,"a":30,"len":18,"m":true,"rot":true},{"t":"mirror","x":71,"y":49,"a":150,"len":18,"m":true,"rot":true},{"t":"target","x":46.7,"y":18.5,"c":7,"r":4.5}],"par":8},{"ch":7,"name":"Moving Maze","objs":[{"t":"source","x":94,"y":73,"a":180,"c":7},{"t":"mover","x":72,"y":82,"a":40,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":40},{"t":"mirror","x":49,"y":77,"a":40,"len":18,"m":true,"rot":true},{"t":"mirror","x":56,"y":97,"a":110,"len":18,"m":true,"rot":true},{"t":"mirror","x":28,"y":117,"a":100,"len":18,"m":true,"rot":true},{"t":"target","x":10.9,"y":29.6,"c":7,"r":4.5}],"par":8},{"ch":7,"name":"Pulse Mirror","objs":[{"t":"source","x":6,"y":117,"a":0,"c":7},{"t":"mover","x":50,"y":75,"a":150,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":150},{"t":"mirror","x":17,"y":71,"a":50,"len":18,"m":true,"rot":true},{"t":"mirror","x":44,"y":41,"a":150,"len":18,"m":true,"rot":true},{"t":"mirror","x":85,"y":122,"a":50,"len":18,"m":true,"rot":true},{"t":"target","x":34.7,"y":73.3,"c":7,"r":4.5}],"par":8},{"ch":7,"name":"Final Oscillation","objs":[{"t":"source","x":25,"y":142,"a":-90,"c":7},{"t":"mover","x":58,"y":84,"a":100,"len":18,"m":true,"rot":true,"amp":18,"spd":0.7,"base":100},{"t":"mirror","x":63,"y":116,"a":100,"len":18,"m":true,"rot":true},{"t":"mirror","x":26,"y":29,"a":10,"len":18,"m":true,"rot":true},{"t":"mirror","x":69,"y":22,"a":170,"len":18,"m":true,"rot":true},{"t":"wall","x":44,"y":113,"a":0,"len":24},{"t":"target","x":41,"y":12.7,"c":7,"r":4.5}],"par":8}];
NEW_LEVELS.forEach(l => X.LEVELS.push({ name: l.name, objs: l.objs, par: l.par, hint: l.ch === 4 ? "A splitter reflects the beam and lets it pass straight through." : l.ch === 5 ? "A polariser only lets light through when it is aligned with the beam." : l.ch === 6 ? "Light entering a fibre guide exits its twin along the twin's direction." : "Moving mirrors swing back and forth. Set your pieces, then wait for the right moment." }));
/* jonidge-menu-progress-refresh */
if (typeof X.showMenu === "function" && X.mode === "menu") X.showMenu();


const xdef = () => ({ ach: {}, stats: {}, daily: {}, streak: { last: "", n: 0, best: 0 }, gallery: [], skin: 0, skinsOwned: [0], ta: {}, friendPlayed: false });
let xs = xdef();
try { const raw = localStorage.getItem(XK); if (raw) xs = Object.assign(xdef(), JSON.parse(raw)); } catch (e) {}
let guest = null;
function xpersist() { if (guest) return; try { localStorage.setItem(XK, JSON.stringify(xs)); } catch (e) {} }

const SKINS = [
  { name: "Classic Crystal", color: "#ffffff", unlock: null },
  { name: "Rose Crystal", color: "#ff8fb1", unlock: 3 },
  { name: "Mint Crystal", color: "#7dffc4", unlock: 8 },
  { name: "Amber Crystal", color: "#ffc857", unlock: 15 },
  { name: "Violet Crystal", color: "#b388ff", unlock: 25 },
  { name: "Friend Aurora", color: "#7cf0ff", friend: true },
  { name: "Friend Ember", color: "#ff7b54", friend: true },
  { name: "Friend Pearl", color: "#f4f1de", friend: true }
];
function friendPackOn() { try { return localStorage.getItem("jonidge.invite.friendPack." + slug) === "1"; } catch (e) { return false; } }
function solvedCount() { return Object.keys(X.save().stars || {}).length; }
function skinUnlocked(i) { const s = SKINS[i]; if (s.friend) return friendPackOn(); if (s.unlock == null) return true; return solvedCount() >= s.unlock; }

const ACH = [
  ["s1", "First Light", "Solve 1 level.", () => solvedCount() >= 1],
  ["s5", "Getting Brighter", "Solve 5 levels.", () => solvedCount() >= 5],
  ["s10", "Light Apprentice", "Solve 10 levels.", () => solvedCount() >= 10],
  ["s20", "Optics Student", "Solve 20 levels.", () => solvedCount() >= 20],
  ["s32", "Classic Complete", "Solve the original 32 levels.", () => solvedIn(0, 32) >= 32],
  ["s50", "Halfway Spectrum", "Solve 50 levels.", () => solvedCount() >= 50],
  ["s75", "Ray Master", "Solve 75 levels.", () => solvedCount() >= 75],
  ["s100", "Full Spectrum", "Solve all 100 levels.", () => solvedCount() >= 100],
  ["c1", "Chapter I Done", "Solve every level in Chapter I.", () => chapterDone(0)],
  ["c2", "Chapter II Done", "Solve every level in Chapter II.", () => chapterDone(1)],
  ["c3", "Chapter III Done", "Solve every level in Chapter III.", () => chapterDone(2)],
  ["c4", "Chapter IV Done", "Solve every level in Chapter IV.", () => chapterDone(3)],
  ["c5", "Splitter Savvy", "Solve every level in Chapter V.", () => chapterDone(4)],
  ["c6", "Polariser Pro", "Solve every level in Chapter VI.", () => chapterDone(5)],
  ["c7", "Fibre Guide", "Solve every level in Chapter VII.", () => chapterDone(6)],
  ["c8", "Moving Mirror Master", "Solve every level in Chapter VIII.", () => chapterDone(7)],
  ["st3", "Three Stars", "Earn 3 stars on 3 levels.", () => threeStars() >= 3],
  ["st10", "Star Collector", "Earn 3 stars on 10 levels.", () => threeStars() >= 10],
  ["st25", "Star Hoarder", "Earn 3 stars on 25 levels.", () => threeStars() >= 25],
  ["st50", "Star Legend", "Earn 3 stars on 50 levels.", () => threeStars() >= 50],
  ["stars100", "Hundred Stars", "Earn 100 stars in total.", () => totalStars() >= 100],
  ["stars200", "Two Hundred Stars", "Earn 200 stars in total.", () => totalStars() >= 200],
  ["daily1", "Daily Beam", "Solve a Daily Puzzle.", () => Object.keys(xs.daily).length >= 1],
  ["daily5", "Daily Optics", "Solve 5 Daily Puzzles.", () => Object.keys(xs.daily).length >= 5],
  ["streak3", "Three-Day Glow", "Solve Daily Puzzles 3 days in a row.", () => (xs.streak.best || 0) >= 3],
  ["streak7", "Week of Light", "Solve Daily Puzzles 7 days in a row.", () => (xs.streak.best || 0) >= 7],
  ["ta1", "Against the Clock", "Finish a Time Attack.", () => (xs.stats.ta || 0) >= 1],
  ["ta5", "Quick Hands", "Finish 5 Time Attacks.", () => (xs.stats.ta || 0) >= 5],
  ["taFast", "Lightning Solver", "Solve a Time Attack level in under 30 seconds.", () => (xs.stats.taFast || 0) >= 1],
  ["split1", "Split Decision", "Solve a splitter level.", () => solvedIn(32, 49) >= 1],
  ["pol1", "Polarised", "Solve a polariser level.", () => solvedIn(49, 66) >= 1],
  ["fib1", "Fibre Optic", "Solve a fibre guide level.", () => solvedIn(66, 83) >= 1],
  ["mov1", "In Motion", "Solve a moving mirror level.", () => solvedIn(83, 100) >= 1],
  ["gal1", "Gallery Keeper", "Save a level to your local gallery.", () => (xs.gallery || []).length >= 1],
  ["gal5", "Gallery Curator", "Save 5 levels to your local gallery.", () => (xs.gallery || []).length >= 5],
  ["hintless", "No Hints Needed", "Solve 10 levels without hints.", () => (xs.stats.noHint || 0) >= 10],
  ["moves", "Efficient", "Solve a level at or under par.", () => (xs.stats.par || 0) >= 1],
  ["editor", "Sandbox Tinkerer", "Open the sandbox editor.", () => (xs.stats.editor || 0) >= 1],
  ["skin", "Crystal Style", "Unlock a crystal skin.", () => SKINS.some((s, i) => !s.friend && skinUnlocked(i) && i > 0)],
  ["friend", "Shared Beam", "Play a friend's challenge.", () => !!xs.friendPlayed]
];
function solvedIn(a, b) { const st = X.save().stars || {}; let n = 0; for (let i = a; i < b; i++) if (st[i]) n++; return n; }
function chapterDone(c) { const ids = X.LEVELS.map((_, i) => i).filter(i => (i < 32 ? Math.floor(i / 8) : 4 + Math.min(3, Math.floor((i - 32) / 17))) === c); return ids.length > 0 && ids.every(i => X.save().stars[i]); }
function threeStars() { return Object.values(X.save().stars || {}).filter(s => s >= 3).length; }
function totalStars() { return Object.values(X.save().stars || {}).reduce((a, b) => a + b, 0); }
function checkAch() {
  if (guest) return;
  const fresh = [];
  for (const [id, name, , fn] of ACH) if (!xs.ach[id]) { let ok = false; try { ok = !!fn(); } catch (e) {} if (ok) { xs.ach[id] = Date.now(); fresh.push(name); } }
  xpersist();
  if (fresh.length) X.toast("🏅 " + (fresh.length === 1 ? "Achievement: " + fresh[0] : fresh.length + " achievements unlocked"));
}

/* moving mirrors animate */
setInterval(() => {
  if (X.mode !== "play" && X.mode !== "test") return;
  const objs = X.objs;
  if (!objs || !objs.some(o => o.t === "mover")) return;
  X.setOpticsTime(performance.now() / 1000);
  X.retrace();
}, 120);

/* solve tracking */
let lastSolved = false, levelStart = 0, taActive = false, taScore = 0, taCount = 0;
setInterval(() => {
  const s = X.solved && X.mode === "play";
  if (s && !lastSolved) onSolvedNow();
  lastSolved = !!s;
  if (X.mode === "play") lastSolved = !!X.solved;
}, 250);
function onSolvedNow() {
  const idx = X.levelIdx;
  const elapsed = (performance.now() - levelStart) / 1000;
  if (guest) {
    showChallengeResult();
    return;
  }
  if (dailyRun) {
    const key = dailyRun;
    xs.daily[key] = Math.max(xs.daily[key] || 0, 1);
    bumpStreak(key);
    dailyRun = null;
  }
  if (taActive) {
    taCount++; taScore += Math.max(10, Math.round(120 - elapsed));
    if (elapsed < 30) xs.stats.taFast = (xs.stats.taFast || 0) + 1;
    xs.stats.ta = (xs.stats.ta || 0) + 1;
    xs.ta.best = Math.max(xs.ta.best || 0, taScore);
    setTimeout(() => taNext(), 900);
  }
  xs.stats.solved = solvedCount();
  xpersist(); checkAch();
}
let dailyRun = null;

function bumpStreak(key) {
  const s = xs.streak; if (s.last === key) return;
  const d = new Date(key + "T12:00:00"), p = new Date(d.getTime() - 86400000);
  const pk = p.getFullYear() + "-" + String(p.getMonth() + 1).padStart(2, "0") + "-" + String(p.getDate()).padStart(2, "0");
  s.n = s.last === pk ? (s.n || 0) + 1 : 1; s.last = key; s.best = Math.max(s.best || 0, s.n);
}
function todayKey() { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function dailyLevel(key) { const pool = X.isPro() ? X.LEVELS.length : 40; return hashStr("pr-daily-" + key) % pool; }

function startLevel(i) {
  levelStart = performance.now(); lastSolved = false;
  X.loadLevel(i);
  closePanel();
}
function taNext() {
  if (!taActive) return;
  if (taCount >= 5) { taActive = false; X.toast("⏱ Time Attack finished · score " + taScore); return; }
  const pool = X.isPro() ? X.LEVELS.length : 40;
  startLevel((taSeed + taCount * 7) % pool);
}
let taSeed = 1;

/* panel */
let overlay, body, title, tabs;
function buildPanel() {
  overlay = document.createElement("div"); overlay.className = "jx-overlay"; overlay.hidden = true;
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true"><div class="jx-head"><h2 id="jxTitle">PrismRay Hub</h2><button type="button" id="jxClose" aria-label="Close">✕</button></div><div class="jx-tabs" id="jxTabs"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  body = $("#jxBody", overlay); title = $("#jxTitle", overlay); tabs = $("#jxTabs", overlay);
  $("#jxClose", overlay).addEventListener("click", closePanel);
  [["daily", "Daily"], ["ta", "Time Attack"], ["gallery", "Gallery"], ["skins", "Crystals"], ["ach", "Awards"], ["share", "Challenge"]].forEach(([id, l]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.tab = id; b.textContent = l; b.addEventListener("click", () => renderTab(id)); tabs.appendChild(b); });
}
function openPanel(t) { if (!overlay) buildPanel(); overlay.hidden = false; renderTab(t || "daily"); }
function closePanel() { if (overlay) overlay.hidden = true; }
function renderTab(t) {
  $$("button", tabs).forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  ({ daily: tabDaily, ta: tabTA, gallery: tabGallery, skins: tabSkins, ach: tabAch, share: tabShare }[t] || tabDaily)();
}
function tabDaily() {
  title.textContent = "Daily Puzzle";
  const key = todayKey(), i = dailyLevel(key);
  body.innerHTML = "<p>📅 <b>" + key + "</b></p><p>Today's puzzle: <b>" + (i + 1) + ". " + esc(X.LEVELS[i].name) + "</b></p>" + (xs.daily[key] ? "<p>✅ Solved today</p>" : "") + "<p>Streak: <b>" + (xs.streak.n || 0) + "</b> · Best: <b>" + (xs.streak.best || 0) + "</b></p><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxDailyGo\">▶ Play Daily Puzzle</button></div><p class=\"jx-muted\">Same puzzle for everyone today. Free players get daily puzzles from the free chapters.</p>";
  $("#jxDailyGo", body).addEventListener("click", () => { dailyRun = key; startLevel(i); });
}
function tabTA() {
  title.textContent = "Time Attack";
  body.innerHTML = "<p>Solve 5 puzzles back to back. Faster solves score more.</p><p>Best score: <b>" + (xs.ta.best || 0) + "</b></p><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxTaGo\">▶ Start Time Attack</button></div>";
  $("#jxTaGo", body).addEventListener("click", () => { taActive = true; taScore = 0; taCount = 0; taSeed = Math.floor(Math.random() * 1000); const pool = X.isPro() ? X.LEVELS.length : 40; startLevel(taSeed % pool); X.toast("⏱ Time Attack: 5 puzzles"); });
}
function tabGallery() {
  title.textContent = "Code gallery";
  xs.stats.editor = (xs.stats.editor || 0) + 0;
  let html = '<p class="jx-muted">Save sandbox codes locally and load them later.</p><div class="jx-row"><input class="jx-input" id="jxGalName" maxlength="24" placeholder="Name"><button type="button" class="jx-btn primary" id="jxGalSave">Save current editor code</button></div><textarea class="jx-input" id="jxGalCode" placeholder="Paste a PR1. code"></textarea><div class="jx-row"><button type="button" class="jx-btn" id="jxGalAdd">Add pasted code</button></div><ul class="jx-list">';
  (xs.gallery || []).forEach((g, i) => { html += '<li><span><b>' + esc(g.name) + '</b><small>' + esc(g.code.slice(0, 28)) + '…</small></span><button type="button" class="jx-btn" data-load="' + i + '">Load</button><button type="button" class="jx-btn" data-del="' + i + '">Delete</button></li>'; });
  html += "</ul>";
  body.innerHTML = html;
  $("#jxGalSave", body).addEventListener("click", () => {
    try {
      const code = X.encodeLevel(window.PrismRay.objects ? [] : []);
      void code;
    } catch (e) {}
    // read editor from local storage
    let list = [];
    try { list = JSON.parse(localStorage.getItem("jonidge.prismray.editor") || "[]"); } catch (e) {}
    if (!Array.isArray(list) || !list.length) { X.toast("Build a level in the sandbox editor first."); return; }
    const code = X.encodeLevel(list);
    addGallery($("#jxGalName", body).value || "My level", code);
  });
  $("#jxGalAdd", body).addEventListener("click", () => {
    const code = $("#jxGalCode", body).value.trim();
    try { X.decodeLevel(code); } catch (e) { X.toast("That code isn't valid."); return; }
    addGallery($("#jxGalName", body).value || "Shared level", code);
  });
  $$("[data-del]", body).forEach(b => b.addEventListener("click", () => { xs.gallery.splice(+b.dataset.del, 1); xpersist(); tabGallery(); }));
  $$("[data-load]", body).forEach(b => b.addEventListener("click", () => {
    const g = xs.gallery[+b.dataset.load];
    try { const list = X.decodeLevel(g.code); localStorage.setItem("jonidge.prismray.editor", JSON.stringify(list)); X.openEditor(); closePanel(); X.toast("Loaded " + g.name); } catch (e) { X.toast("That code isn't valid."); }
  }));
}
function addGallery(name, code) {
  xs.gallery = xs.gallery || [];
  if (xs.gallery.length >= 30) { X.toast("Gallery holds 30 codes."); return; }
  xs.gallery.push({ name: String(name).slice(0, 24), code });
  xpersist(); checkAch(); tabGallery();
}
function tabSkins() {
  title.textContent = "Crystal skins";
  body.innerHTML = '<div class="jx-grid">' + SKINS.map((s, i) => { const un = skinUnlocked(i); return '<button type="button" class="jx-card' + (xs.skin === i ? " sel" : "") + (un ? "" : " locked") + '" data-skin="' + i + '"><span class="jx-swatch" style="background:' + s.color + '"></span><b>' + esc(s.name) + '</b><small>' + (un ? (xs.skin === i ? "Equipped" : "Tap to equip") : s.friend ? "🎁 Friend Pack" : "🔒 Solve " + s.unlock + " levels") + "</small></button>"; }).join("") + "</div>";
  $$("[data-skin]", body).forEach(b => b.addEventListener("click", () => { const i = +b.dataset.skin; if (!skinUnlocked(i)) { X.toast("Solve more levels to unlock this crystal."); return; } xs.skin = i; xpersist(); tabSkins(); }));
}
function tabAch() {
  title.textContent = "Achievements"; checkAch();
  const got = ACH.filter(a => xs.ach[a[0]]).length;
  body.innerHTML = "<p><b>" + got + " / " + ACH.length + "</b> unlocked</p><ul class=\"jx-list\">" + ACH.map(a => '<li class="' + (xs.ach[a[0]] ? "done" : "") + '"><span class="jx-ico">' + (xs.ach[a[0]] ? "🏅" : "🔒") + "</span><span><b>" + esc(a[1]) + "</b><small>" + esc(a[2]) + "</small></span></li>").join("") + "</ul>";
}
function b64u(o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function unb64u(s) { let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; return JSON.parse(decodeURIComponent(escape(atob(b)))); }
function sharePayload() {
  const i = Math.max(0, X.levelIdx || 0);
  const stars = (X.save().stars || {})[i] || 0;
  return { label: "Level " + (i + 1) + " · " + X.LEVELS[i].name + (stars ? " · beat " + stars + "★" : ""), data: { t: "level", id: i, stars } };
}
function tabShare() {
  title.textContent = "Challenge a friend";
  const p = sharePayload();
  const url = "https://jonidge.com/play/" + slug + "/?challenge=" + b64u({ label: p.label, data: p.data });
  body.innerHTML = "<p>Send this challenge: <b>" + esc(p.label) + "</b></p><textarea class=\"jx-input\" readonly>" + esc(url) + "</textarea><div class=\"jx-row\"><button type=\"button\" class=\"jx-btn primary\" id=\"jxCopy\">Copy link</button></div><p class=\"jx-muted\">Your friend opens the same level. Their saved progress is not overwritten.</p>";
  $("#jxCopy", body).addEventListener("click", async () => { try { await navigator.clipboard.writeText(url); X.toast("Link copied"); } catch (e) { X.toast("Copy the link manually"); } });
}

function snapshot() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("jonidge.prismray")) o[k] = localStorage.getItem(k); } } catch (e) {} return o; }
function restore(s) { try { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith("jonidge.prismray")) ks.push(k); } ks.forEach(k => { if (!(k in s)) localStorage.removeItem(k); }); for (const k in s) localStorage.setItem(k, s[k]); } catch (e) {} }
function showChallengeResult() {
  if (!guest) return;
  restore(guest.snap);
  const stars = 1;
  X.toast(guest.stars ? "Challenge complete · friend had " + guest.stars + "★" : "Challenge complete!");
  void stars;
}
function applyChallenge(payload) {
  try {
    let p = payload;
    if (typeof p === "string") { if (p.length > 1500) return false; p = unb64u(p); }
    if (!p || typeof p !== "object") return false;
    const d = p.data && typeof p.data === "object" ? p.data : p;
    if (d.t === "code" && typeof d.code === "string") { const list = X.decodeLevel(d.code); localStorage.setItem("jonidge.prismray.editor", JSON.stringify(list)); X.openEditor(); return true; }
    if (d.t !== "level" && d.t !== "daily") return false;
    const id = d.t === "daily" && typeof d.day === "string" ? dailyLevel(d.day.slice(0, 10)) : d.id;
    if (!Number.isInteger(id) || id < 0 || id >= X.LEVELS.length) return false;
    if (!guest) guest = { snap: snapshot(), stars: d.stars || 0 };
    startLevel(id);
    return true;
  } catch (e) { return false; }
}
window.JonidgeAppShare = {
  getSharePayload: () => sharePayload(),
  applyChallenge: (p) => applyChallenge(p),
  friendPackItems: ["Friend Aurora crystal", "Friend Ember crystal", "Friend Pearl crystal"],
  onFriendPackUnlocked: () => { xpersist(); X.toast("🎁 Friend Pack unlocked: 3 bonus crystal skins"); }
};

function addMenu() {
  const grid = $("#menuScreen .menu-grid") || $("#menuScreen");
  if (!grid || $("#jxMenu")) return;
  const wrap = document.createElement("div"); wrap.className = "jx-menu"; wrap.id = "jxMenu"; wrap.style.display = "contents";
  wrap.innerHTML = [["daily", "📅 Daily"], ["ta", "⏱ Time Attack"], ["gallery", "📚 Gallery"], ["skins", "💎 Crystals"], ["ach", "🏅 Awards"], ["share", "👋 Challenge"]].map(([t, l]) => '<button type="button" class="btn" data-jx="' + t + '">' + l + "</button>").join("");
  grid.appendChild(wrap);
  $$("[data-jx]", wrap).forEach(b => b.addEventListener("click", () => openPanel(b.dataset.jx)));
}
addMenu();
checkAch();
setTimeout(() => { try { const c = new URLSearchParams(location.search).get("challenge"); if (c && !window.JonidgeInvite) applyChallenge(c); } catch (e) {} }, 60);


window.__prEditorPlace = (tool, x, y) => {
  const k = window.__prTool;
  if (!k || tool === "select" || tool === "erase") return null;
  if (k === "splitter") return { t: "splitter", x, y, a: 45, len: 20, m: true, rot: true };
  if (k === "polarizer") return { t: "polarizer", x, y, a: 0, len: 18, m: true, rot: true };
  if (k === "mover") return { t: "mover", x, y, a: 45, len: 18, m: true, rot: true, amp: 18, spd: 0.7, base: 45 };
  if (k === "fibre") return { t: "fibre", x, y, a: 90, len: 12 };
  return null;
};
const _tools = $("#edTools");
if (_tools) {
  const keep = () => {
    if (_tools.querySelector("[data-jxtool]")) return;
    [["splitter", "⋔ Splitter"], ["polarizer", "▥ Polariser"], ["fibre", "⌇ Fibre"], ["mover", "↔ Moving mirror"]].forEach(([k, n]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "ed-tool"; b.dataset.jxtool = k; b.textContent = n;
      b.addEventListener("click", () => { window.__prTool = k; [..._tools.querySelectorAll(".ed-tool")].forEach(q => q.classList.toggle("on", q === b)); });
      _tools.appendChild(b);
    });
  };
  new MutationObserver(keep).observe(_tools, { childList: true });
  _tools.addEventListener("click", (e) => { const b = e.target.closest(".ed-tool"); if (b && !b.dataset.jxtool) window.__prTool = null; });
  keep();
}

window.PrismRayExpand = {
  counts: () => ({ levels: X.LEVELS.length, chapters: X.CHAPTERS.length, achievements: ACH.length, skins: SKINS.filter(s => !s.friend).length, friendPack: SKINS.filter(s => s.friend).length, gallery: (xs.gallery || []).length }),
  verify: () => {
    const out = [];
    for (let i = 0; i < X.LEVELS.length; i++) {
      const base = X.clone(X.LEVELS[i].objs);
      const mov = base.map((o, k) => k).filter(k => base[k].rot);
      const mover = base.some(o => o.t === "mover");
      const times = mover ? Array.from({ length: 30 }, (_, k) => k * 0.3) : [0];
      const wins = (objs) => { for (const t of times) { X.setOpticsTime(t); if (X.checkWin(objs, X.trace(objs).hits)) return true; } return false; };
      const startWin = wins(X.clone(base));
      let found = false;
      const step = mov.length >= 3 ? 10 : 5;
      const work = X.clone(base);
      const rec = (d) => {
        if (found) return;
        if (d === mov.length) { if (wins(work)) found = true; return; }
        const k = mov[d];
        if (!work[k].rot) { rec(d + 1); return; }
        for (let a = 0; a < 180 && !found; a += step) { work[k].a = a; rec(d + 1); }
      };
      if (!mov.length) found = startWin;
      else rec(0);
      // refs
      let badRef = false;
      base.forEach(o => { if ((o.t === "portal" || o.t === "fibre") && (o.link == null || !base[o.link])) badRef = true; });
      out.push({ i, name: X.LEVELS[i].name, solved: found, startWin, badRef, mov: mov.length });
    }
    X.setOpticsTime(0);
    return out;
  },
  chapterSizes: () => X.CHAPTERS.map((c, ci) => X.LEVELS.filter((_, i) => (i < 32 ? Math.floor(i / 8) : 4 + Math.min(3, Math.floor((i - 32) / 17))) === ci).length)
};
})();
