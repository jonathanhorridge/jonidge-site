/* LogicBench — Jonidge. Digital logic circuit simulator, waveform analyzer & puzzle studio. Vanilla JS, no external assets. */
(function () {
  "use strict";
  const SLUG = "logicbench";
  const STORE_KEY = "jonidge.logicbench.project.v1";
  const PRO_KEY = "jonidge.logicbench.proPreview.v1";
  const PROGRESS_KEY = "jonidge.logicbench.challenges.v1";
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => Math.random().toString(36).slice(2, 9);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const GRID = 20;
  const X = 2; // unknown / conflict logic value

  // ================= component library =================
  // pins: side l/r/t/b, index along side, dir in/out, w = bit width
  const LIB = {
    switch:   { name: "Toggle Switch", cat: "Inputs", w: 3, h: 2, free: true, inputs: [], outputs: [{ n: "Q", side: "r", i: 1 }] },
    button:   { name: "Push Button", cat: "Inputs", w: 3, h: 2, free: true, inputs: [], outputs: [{ n: "Q", side: "r", i: 1 }] },
    clock:    { name: "Clock", cat: "Inputs", w: 3, h: 2, free: true, inputs: [], outputs: [{ n: "CLK", side: "r", i: 1 }] },
    hex:      { name: "4-bit Hex Constant", cat: "Inputs", w: 3, h: 3, free: false, inputs: [], outputs: [{ n: "D", side: "r", i: 1, w: 4 }] },
    and:      { name: "AND", cat: "Gates", w: 4, h: 3, free: true, gate: true },
    or:       { name: "OR", cat: "Gates", w: 4, h: 3, free: true, gate: true },
    nand:     { name: "NAND", cat: "Gates", w: 4, h: 3, free: true, gate: true },
    nor:      { name: "NOR", cat: "Gates", w: 4, h: 3, free: true, gate: true },
    xor:      { name: "XOR", cat: "Gates", w: 4, h: 3, free: true, gate: true },
    xnor:     { name: "XNOR", cat: "Gates", w: 4, h: 3, free: true, gate: true },
    not:      { name: "NOT", cat: "Gates", w: 4, h: 2, free: true, inputs: [{ n: "A", side: "l", i: 1 }], outputs: [{ n: "Y", side: "r", i: 1 }] },
    buffer:   { name: "Buffer", cat: "Gates", w: 4, h: 2, free: true, inputs: [{ n: "A", side: "l", i: 1 }], outputs: [{ n: "Y", side: "r", i: 1 }] },
    sr:       { name: "SR Latch", cat: "Sequential & MSI", w: 4, h: 4, free: false, inputs: [{ n: "S", side: "l", i: 1 }, { n: "R", side: "l", i: 3 }], outputs: [{ n: "Q", side: "r", i: 1 }, { n: "Q̅", side: "r", i: 3 }] },
    dff:      { name: "D Flip-Flop", cat: "Sequential & MSI", w: 4, h: 4, free: false, inputs: [{ n: "D", side: "l", i: 1 }, { n: "CLK", side: "l", i: 3, clk: true }], outputs: [{ n: "Q", side: "r", i: 1 }, { n: "Q̅", side: "r", i: 3 }] },
    jkff:     { name: "JK Flip-Flop", cat: "Sequential & MSI", w: 4, h: 5, free: false, inputs: [{ n: "J", side: "l", i: 1 }, { n: "CLK", side: "l", i: 2, clk: true }, { n: "K", side: "l", i: 4 }], outputs: [{ n: "Q", side: "r", i: 1 }, { n: "Q̅", side: "r", i: 4 }] },
    counter:  { name: "4-bit Counter", cat: "Sequential & MSI", w: 5, h: 6, free: false, inputs: [{ n: "CLK", side: "l", i: 1, clk: true }, { n: "RST", side: "l", i: 3 }, { n: "EN", side: "l", i: 5 }], outputs: [{ n: "Q", side: "r", i: 2, w: 4 }, { n: "RCO", side: "r", i: 4 }] },
    register: { name: "4-bit Register", cat: "Sequential & MSI", w: 5, h: 5, free: false, inputs: [{ n: "D", side: "l", i: 1, w: 4 }, { n: "CLK", side: "l", i: 3, clk: true }, { n: "RST", side: "b", i: 2 }], outputs: [{ n: "Q", side: "r", i: 2, w: 4 }] },
    mux2:     { name: "2-to-1 Mux", cat: "Sequential & MSI", w: 4, h: 4, free: false, inputs: [{ n: "A", side: "l", i: 1 }, { n: "B", side: "l", i: 3 }, { n: "S", side: "b", i: 2 }], outputs: [{ n: "Y", side: "r", i: 2 }] },
    mux4:     { name: "4-to-1 Mux", cat: "Sequential & MSI", w: 4, h: 6, free: false, inputs: [{ n: "D0", side: "l", i: 1 }, { n: "D1", side: "l", i: 2 }, { n: "D2", side: "l", i: 3 }, { n: "D3", side: "l", i: 4 }, { n: "S", side: "b", i: 2, w: 2 }], outputs: [{ n: "Y", side: "r", i: 3 }] },
    dec24:    { name: "2-to-4 Decoder", cat: "Sequential & MSI", w: 4, h: 6, free: false, inputs: [{ n: "A", side: "l", i: 2, w: 2 }, { n: "EN", side: "b", i: 2 }], outputs: [{ n: "Y0", side: "r", i: 1 }, { n: "Y1", side: "r", i: 2 }, { n: "Y2", side: "r", i: 3 }, { n: "Y3", side: "r", i: 4 }] },
    hadd:     { name: "Half Adder", cat: "Sequential & MSI", w: 4, h: 4, free: false, inputs: [{ n: "A", side: "l", i: 1 }, { n: "B", side: "l", i: 3 }], outputs: [{ n: "S", side: "r", i: 1 }, { n: "C", side: "r", i: 3 }] },
    fadd:     { name: "Full Adder", cat: "Sequential & MSI", w: 4, h: 5, free: false, inputs: [{ n: "A", side: "l", i: 1 }, { n: "B", side: "l", i: 2 }, { n: "Cin", side: "l", i: 4 }], outputs: [{ n: "S", side: "r", i: 1 }, { n: "Cout", side: "r", i: 3 }] },
    splitter: { name: "Bus Splitter", cat: "Sequential & MSI", w: 2, h: 5, free: false, inputs: [{ n: "D", side: "l", i: 2, w: 4 }], outputs: [{ n: "0", side: "r", i: 1 }, { n: "1", side: "r", i: 2 }, { n: "2", side: "r", i: 3 }, { n: "3", side: "r", i: 4 }] },
    merger:   { name: "Bus Merger", cat: "Sequential & MSI", w: 2, h: 5, free: false, inputs: [{ n: "0", side: "l", i: 1 }, { n: "1", side: "l", i: 2 }, { n: "2", side: "l", i: 3 }, { n: "3", side: "l", i: 4 }], outputs: [{ n: "D", side: "r", i: 2, w: 4 }] },
    led:      { name: "LED", cat: "Outputs", w: 2, h: 2, free: true, inputs: [{ n: "A", side: "l", i: 1 }], outputs: [] },
    seg7:     { name: "7-Segment Display", cat: "Outputs", w: 4, h: 6, free: false, inputs: [{ n: "D", side: "l", i: 3, w: 4 }], outputs: [] },
    bin4:     { name: "4-bit Readout", cat: "Outputs", w: 5, h: 2, free: false, inputs: [{ n: "D", side: "l", i: 1, w: 4 }], outputs: [] },
    buzzer:   { name: "Buzzer", cat: "Outputs", w: 3, h: 2, free: false, inputs: [{ n: "A", side: "l", i: 1 }], outputs: [] },
    ram:      { name: "RAM 4×4", cat: "Sequential & MSI", w: 5, h: 6, free: false, inputs: [{ n: "D", side: "l", i: 1, w: 4 }, { n: "A", side: "l", i: 3, w: 2 }, { n: "WE", side: "l", i: 5 }, { n: "CLK", side: "b", i: 2, clk: true }], outputs: [{ n: "Q", side: "r", i: 3, w: 4 }] },
    rom:      { name: "ROM 4×4", cat: "Sequential & MSI", w: 5, h: 4, free: false, inputs: [{ n: "A", side: "l", i: 2, w: 2 }], outputs: [{ n: "Q", side: "r", i: 2, w: 4 }] },
    alu:      { name: "4-bit ALU", cat: "Sequential & MSI", w: 5, h: 7, free: false, inputs: [{ n: "A", side: "l", i: 1, w: 4 }, { n: "B", side: "l", i: 3, w: 4 }, { n: "OP", side: "l", i: 5, w: 2 }], outputs: [{ n: "Y", side: "r", i: 2, w: 4 }, { n: "Z", side: "r", i: 4 }, { n: "C", side: "r", i: 6 }] },
    busbuf:   { name: "4-bit Bus Buffer", cat: "Sequential & MSI", w: 4, h: 4, free: true, inputs: [{ n: "D", side: "l", i: 1, w: 4 }, { n: "EN", side: "b", i: 2 }], outputs: [{ n: "Q", side: "r", i: 2, w: 4 }] },
    seg7x2:   { name: "2-Digit 7-Segment", cat: "Outputs", w: 7, h: 6, free: false, inputs: [{ n: "LO", side: "l", i: 2, w: 4 }, { n: "HI", side: "l", i: 4, w: 4 }], outputs: [] },
    tribuf:   { name: "Tri-state Buffer", cat: "Gates", w: 4, h: 3, free: true, inputs: [{ n: "A", side: "l", i: 1 }, { n: "EN", side: "b", i: 2 }], outputs: [{ n: "Y", side: "r", i: 1 }] },
    probe:    { name: "Probe Pin", cat: "Outputs", w: 2, h: 2, free: true, inputs: [{ n: "A", side: "l", i: 1, w: 0 }], outputs: [] },
  };
  Object.keys(LIB).forEach((k) => {
    const d = LIB[k];
    d.type = k;
    if (d.gate) {
      d.inputs = [{ n: "A", side: "l", i: 1 }, { n: "B", side: "l", i: 2 }];
      d.outputs = [{ n: "Y", side: "r", i: 1 }];
      if (k === "xor" || k === "xnor") d.inputs = [{ n: "A", side: "l", i: 1 }, { n: "B", side: "l", i: 2 }];
    }
  });
  const CATS = ["Inputs", "Gates", "Sequential & MSI", "Outputs", "Custom ICs"];
  const FREE_SANDBOX_LIMIT = 20;
  const isInputType = (t) => ["switch", "button", "clock", "hex"].includes(t);
  const isOutputType = (t) => ["led", "seg7", "bin4", "buzzer", "probe", "seg7x2"].includes(t);

  // project state
  let project = null; // { name, circuit, library: [custom defs], mode, challenge }
  let proPreview = false;
  try { proPreview = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
  const isPro = () => proPreview;
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}") || {}; } catch (e) { progress = {}; }

  function emptyCircuit() { return { components: [], wires: [] }; }
  function newProject() { return { version: 1, name: "Untitled circuit", circuit: emptyCircuit(), library: [] }; }

  function libDef(type) {
    if (LIB[type]) return LIB[type];
    if (type && type.startsWith("ic:")) {
      const ic = project.library.find((d) => "ic:" + d.id === type);
      if (ic) return icDef(ic);
    }
    return null;
  }
  function icDef(ic) {
    const n = Math.max(ic.inputs.length, ic.outputs.length, 1);
    return {
      type: "ic:" + ic.id, name: ic.name, cat: "Custom ICs", ic: true, free: false,
      w: 5, h: n + 1,
      inputs: ic.inputs.map((p, i) => ({ n: p.name, side: "l", i: i + 1, w: p.w || 1 })),
      outputs: ic.outputs.map((p, i) => ({ n: p.name, side: "r", i: i + 1, w: p.w || 1 })),
    };
  }

  function makeComponent(type, x, y, props) {
    const d = libDef(type);
    const c = { id: uid(), type, x, y, rot: 0, label: "", props: Object.assign({}, props || {}), state: {} };
    if (type === "switch" || type === "button") c.props.on = !!c.props.on;
    if (type === "clock") c.props.div = c.props.div || 1;
    if (type === "hex") c.props.value = c.props.value || 0;
    if (type === "led") c.props.color = c.props.color || "#ff4d5e";
    if (type === "probe") c.props.color = c.props.color || "#ffd166";
    if (d && d.gate) c.props.inputs = c.props.inputs || 2;
    if (type === "buffer" || type === "not") c.props.delay = c.props.delay || 1;
    return c;
  }

  // pin geometry (unrotated, in grid units relative to component origin)
  function pinsOf(c) {
    const d = libDef(c.type); if (!d) return [];
    const res = [];
    const h = compH(c);
    const add = (p, idx, dir) => {
      let px, py;
      if (p.side === "l") { px = 0; py = p.i; }
      else if (p.side === "r") { px = d.w; py = p.i; }
      else if (p.side === "t") { px = p.i; py = 0; }
      else { px = p.i; py = h; }
      if (d.gate && dir === "in") {
        const n = c.props.inputs || 2;
        py = (idx + 1) * h / (n + 1);
      }
      res.push({ key: dir + idx, name: dir === "in" && d.gate ? String.fromCharCode(65 + idx) : p.n, dir, x: px, y: py, w: p.w == null ? 1 : p.w, clk: !!p.clk, idx });
    };
    let ins = d.inputs;
    if (d.gate) { const n = c.props.inputs || 2; ins = []; for (let i = 0; i < n; i++) ins.push({ n: String.fromCharCode(65 + i), side: "l", i: 0 }); }
    ins.forEach((p, i) => add(p, i, "in"));
    d.outputs.forEach((p, i) => add(p, i, "out"));
    // rotation
    const rot = c.rot || 0;
    res.forEach((p) => {
      let x = p.x, y = p.y;
      const W = d.w, H = h;
      for (let r = 0; r < rot; r++) { const nx = H - y, ny = x; x = nx; y = ny; const t = W; /* swap dims after full loop */ void t; }
      // after odd rotations width/height swap; compute properly
      p.rx = x; p.ry = y;
    });
    if (rot % 2 === 1) {
      // recompute with correct transform: rotate around center using swapped dims
      res.forEach((p) => {
        let x = p.x, y = p.y, W = d.w, H = h;
        for (let r = 0; r < rot; r++) { const nx = H - y; const ny = x; x = nx; y = ny; const t = W; W = H; H = t; }
        p.rx = x; p.ry = y;
      });
    } else if (rot === 2) {
      res.forEach((p) => { p.rx = d.w - p.x; p.ry = h - p.y; });
    }
    return res;
  }
  function compH(c) {
    const d = libDef(c.type); if (!d) return 2;
    if (d.gate) return Math.max(d.h, (c.props.inputs || 2) + 1);
    return d.h;
  }
  function compSize(c) {
    const d = libDef(c.type); if (!d) return { w: 2, h: 2 };
    const h = compH(c);
    return (c.rot || 0) % 2 === 1 ? { w: h, h: d.w } : { w: d.w, h };
  }
  function pinWorld(c, p) { return { x: (c.x + p.rx) * GRID, y: (c.y + p.ry) * GRID }; }

  // ================= simulation engine =================
  // Values: pin value is an array of bits (0,1,X) of length = width.
  const Sim = {
    time: 0, queue: [], seq: 0, nets: [], pinNet: new Map(), comps: new Map(),
    drivers: new Map(), netVal: [], events: 0, oscillating: false, flat: null,
    history: [], histStart: 0, probes: [], running: false, lastClockPhase: 0, clockCount: 0,
    maxEventsPerRun: 20000,
  };
  const pk = (cid, key) => cid + "|" + key;

  // Build flattened circuit (expands custom ICs)
  function flatten(circuit, library, depth, prefix) {
    depth = depth || 0; prefix = prefix || "";
    const comps = [], wires = [];
    circuit.components.forEach((c) => {
      const id = prefix + c.id;
      if (c.type.startsWith("ic:") && depth < 6) {
        const ic = library.find((d) => "ic:" + d.id === c.type);
        if (ic) {
          const inner = flatten(ic.circuit, library, depth + 1, id + "/");
          inner.comps.forEach((ic2) => comps.push(ic2));
          inner.wires.forEach((w) => wires.push(w));
          // map ports: input-type comps in IC become inputs; output-type become outputs
          const ins = ic.circuit.components.filter((k) => isInputType(k.type));
          const outs = ic.circuit.components.filter((k) => isOutputType(k.type));
          comps.push({ id, type: "__icport", icId: ic.id, orig: c, inMap: ins.map((k) => id + "/" + k.id), outMap: outs.map((k) => id + "/" + k.id), state: {} });
          return;
        }
      }
      comps.push(Object.assign({}, c, { id, orig: c, state: {} }));
    });
    circuit.wires.forEach((w) => wires.push({ id: prefix + w.id, from: { c: prefix + w.from.c, p: w.from.p }, to: { c: prefix + w.to.c, p: w.to.p } }));
    return { comps, wires };
  }

  function simPins(c) {
    if (c.type === "__icport") {
      const ic = project.library.find((d) => d.id === c.icId);
      const d = icDef(ic);
      return { inputs: d.inputs.map((p, i) => ({ key: "in" + i, w: p.w || 1 })), outputs: d.outputs.map((p, i) => ({ key: "out" + i, w: p.w || 1 })) };
    }
    const ps = pinsOf(c);
    return { inputs: ps.filter((p) => p.dir === "in").map((p) => ({ key: p.key, w: p.w })), outputs: ps.filter((p) => p.dir === "out").map((p) => ({ key: p.key, w: p.w })) };
  }

  function rebuildSim(preserve) {
    const old = preserve ? snapshotState() : null;
    const flat = flatten(project.circuit, project.library);
    Sim.flat = flat;
    Sim.comps = new Map();
    flat.comps.forEach((c) => Sim.comps.set(c.id, c));
    // union-find pins
    const parent = new Map();
    const find = (a) => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
    const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent.set(ra, rb); };
    const pinWidth = new Map();
    flat.comps.forEach((c) => {
      const ps = simPins(c);
      ps.inputs.forEach((p) => { const k = pk(c.id, p.key); parent.set(k, k); pinWidth.set(k, p.w); });
      ps.outputs.forEach((p) => { const k = pk(c.id, p.key); parent.set(k, k); pinWidth.set(k, p.w); });
    });
    flat.wires.forEach((w) => {
      const a = pk(w.from.c, w.from.p), b = pk(w.to.c, w.to.p);
      if (parent.has(a) && parent.has(b)) union(a, b);
    });
    // IC ports: connect port pins to internal io components
    flat.comps.forEach((c) => {
      if (c.type !== "__icport") return;
      c.inMap.forEach((innerId, i) => {
        const inner = Sim.comps.get(innerId); if (!inner) return;
        const outs = simPins(inner).outputs;
        if (outs[0]) { const a = pk(c.id, "in" + i), b = pk(innerId, outs[0].key); if (parent.has(a) && parent.has(b)) union(a, b); }
      });
      c.outMap.forEach((innerId, i) => {
        const inner = Sim.comps.get(innerId); if (!inner) return;
        const ins = simPins(inner).inputs;
        if (ins[0]) { const a = pk(c.id, "out" + i), b = pk(innerId, ins[0].key); if (parent.has(a) && parent.has(b)) union(a, b); }
      });
    });
    const netIndex = new Map();
    Sim.nets = [];
    Sim.pinNet = new Map();
    parent.forEach((_, k) => {
      const r = find(k);
      if (!netIndex.has(r)) { netIndex.set(r, Sim.nets.length); Sim.nets.push({ pins: [], width: 0, drivers: [], readers: [] }); }
      const ni = netIndex.get(r);
      Sim.pinNet.set(k, ni);
      Sim.nets[ni].pins.push(k);
    });
    flat.comps.forEach((c) => { if (c.type === "__icport") c.inMap.forEach((innerId) => { const inner = Sim.comps.get(innerId); if (inner) inner.isIcInputPort = true; }); });
    // width & drivers
    flat.comps.forEach((c) => {
      const ps = simPins(c);
      ps.outputs.forEach((p) => { if (c.type === "__icport" || c.isIcInputPort) return; const ni = Sim.pinNet.get(pk(c.id, p.key)); if (ni == null) return; Sim.nets[ni].drivers.push({ c: c.id, key: p.key, w: p.w }); if (p.w > Sim.nets[ni].width) Sim.nets[ni].width = p.w; });
      ps.inputs.forEach((p) => { const ni = Sim.pinNet.get(pk(c.id, p.key)); if (ni == null) return; Sim.nets[ni].readers.push({ c: c.id, key: p.key, w: p.w }); if (p.w > Sim.nets[ni].width) Sim.nets[ni].width = p.w; });
    });
    Sim.nets.forEach((n) => {
      if (!n.width) {
        // probe with auto width or unconnected
        n.width = 1;
      }
      // width: if any pin has width 0 (probe auto), ignore
      const ws = [];
      n.drivers.concat(n.readers).forEach((p) => { if (p.w > 0) ws.push(p.w); });
      n.width = ws.length ? Math.max.apply(null, ws) : 1;
    });
    Sim.netVal = Sim.nets.map((n) => new Array(n.width).fill(X));
    Sim.outVals = new Map(); // driver pin -> value
    Sim.queue = []; Sim.seq = 0; Sim.time = 0; Sim.events = 0; Sim.oscillating = false;
    Sim.history = []; Sim.clockCount = 0;
    flat.comps.forEach((c) => initState(c));
    if (old) restoreState(old);
    // evaluate all
    flat.comps.forEach((c) => scheduleEval(c.id, 0));
    settleSim(2000);
    powerOnResolve();
    recordHistory();
  }
  function snapshotState() {
    const m = {};
    if (!Sim.flat) return m;
    Sim.flat.comps.forEach((c) => { m[c.id] = clone(c.state || {}); });
    return { states: m, time: Sim.time };
  }
  function restoreState(old) {
    Sim.flat.comps.forEach((c) => { if (old.states[c.id]) c.state = Object.assign(c.state, old.states[c.id]); });
  }
  function initState(c) {
    switch (c.type) {
      case "clock": c.state.v = 0; break;
      case "sr": c.state.q = 0; break;
      case "dff": c.state.q = 0; c.state.clk = 0; break;
      case "jkff": c.state.q = 0; c.state.clk = 0; break;
      case "counter": c.state.q = 0; c.state.clk = 0; break;
      case "register": c.state.q = [0, 0, 0, 0]; c.state.clk = 0; break;
      case "ram": c.state.mem = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]; c.state.clk = 0; break;
      default: c.state = c.state || {};
    }
  }

  function scheduleEval(cid, t) { Sim.queue.push({ t, seq: Sim.seq++, kind: "eval", cid }); }
  function scheduleNet(ni, val, t, driver) { Sim.queue.push({ t, seq: Sim.seq++, kind: "drive", ni, val, driver }); }

  function popEarliest() {
    let bi = 0;
    for (let i = 1; i < Sim.queue.length; i++) { const a = Sim.queue[i], b = Sim.queue[bi]; if (a.t < b.t || (a.t === b.t && a.seq < b.seq)) bi = i; }
    return Sim.queue.splice(bi, 1)[0];
  }

  // run events with time <= until
  function runQueue(until) {
    let processed = 0;
    const perTime = new Map();
    while (Sim.queue.length) {
      // find earliest
      let bi = 0;
      for (let i = 1; i < Sim.queue.length; i++) { const a = Sim.queue[i], b = Sim.queue[bi]; if (a.t < b.t || (a.t === b.t && a.seq < b.seq)) bi = i; }
      if (Sim.queue[bi].t > until) break;
      const ev = Sim.queue.splice(bi, 1)[0];
      Sim.time = Math.max(Sim.time, ev.t);
      processed++; Sim.events++;
      const cnt = (perTime.get(ev.t) || 0) + 1; perTime.set(ev.t, cnt);
      if (cnt > 400 || processed > Sim.maxEventsPerRun) { Sim.oscillating = true; Sim.queue = Sim.queue.filter((e) => e.t > ev.t); break; }
      if (ev.kind === "eval") evalComp(ev.cid, ev.t);
      else if (ev.kind === "drive") applyDrive(ev);
      else if (ev.kind === "clock") clockEdge(ev);
    }
    void popEarliest;
  }


  // Run pending events (except clocks) until the circuit settles, without moving simulation time forward.
  function settleSim(maxT) {
    const t0 = Sim.time;
    runQueue(t0 + (maxT || 2000));
    const shift = Sim.time - t0;
    if (shift > 0) {
      Sim.queue.forEach((e) => { e.t -= shift; });
      Sim.time = t0;
    }
  }
  // Power-on resolution: feedback loops (latches, ring oscillators) start with unknown values.
  // Bias unknown driven nets to 0, re-evaluate, and if that oscillates try biasing to 1.
  function powerOnResolve() {
    const unknownDriven = () => Sim.nets.some((n, i) => n.drivers.length && Sim.netVal[i].some((b) => b === X));
    if (!unknownDriven() && !Sim.oscillating) return;
    const snap = () => ({ outs: new Map([...Sim.outVals].map(([k, v]) => [k, v ? v.slice() : v])), nets: Sim.netVal.map((v) => v.slice()), states: Sim.flat.comps.map((c) => clone(c.state)) });
    const restore = (s) => { Sim.outVals = new Map([...s.outs].map(([k, v]) => [k, v ? v.slice() : v])); Sim.netVal = s.nets.map((v) => v.slice()); Sim.flat.comps.forEach((c, i) => { c.state = clone(s.states[i]); }); };
    const before = snap();
    for (const bias of [0, 1, 2, 3]) {
      restore(before);
      Sim.oscillating = false;
      let di = 0;
      const biasFor = () => (bias < 2 ? bias : ((di + bias) & 1));
      Sim.nets.forEach((n, i) => {
        if (!n.drivers.length) return;
        const bv = biasFor(); di++;
        n.drivers.forEach((d) => {
          const k = pk(d.c, d.key);
          const v = Sim.outVals.get(k);
          const w = d.w > 0 ? d.w : n.width;
          if (v === null) { /* high impedance: leave released */ }
          else if (!v) Sim.outVals.set(k, new Array(w).fill(bv));
          else Sim.outVals.set(k, v.map((b) => (b === X ? bv : b)));
        });
        Sim.netVal[i] = Sim.netVal[i].map((b) => (b === X ? bv : b));
      });
      Sim.flat.comps.forEach((c) => {
        if (["sr"].includes(c.type) && c.state.q === X) c.state.q = bias & 1;
        scheduleEval(c.id, Sim.time);
        // readers of biased nets
      });
      Sim.nets.forEach((n) => n.readers.forEach((r) => scheduleEval(r.c, Sim.time)));
      settleSim(2000);
      const pending = Sim.queue.some((e) => e.kind !== "clock");
      if (!Sim.oscillating && !pending) { Sim.poweredOn = true; return; }
    }
    // Every bias keeps changing (e.g. a ring oscillator): keep the oscillating state running.
    Sim.oscillating = false;
    Sim.poweredOn = true;
    void before;
  }

  function bitsOf(n, w) { const a = []; for (let i = 0; i < w; i++) a.push((n >> i) & 1); return a; }
  function valEq(a, b) { if (!a || !b || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }

  function applyDrive(ev) {
    Sim.outVals.set(ev.driver, ev.val);
    const net = Sim.nets[ev.ni];
    const w = net.width;
    const res = new Array(w).fill(X);
    let driven = new Array(w).fill(false);
    const vals = [];
    net.drivers.forEach((d) => { const v = Sim.outVals.get(pk(d.c, d.key)); if (v) vals.push(v); });
    for (let b = 0; b < w; b++) {
      let acc = null, conflict = false, anyX = false, count = 0;
      vals.forEach((v) => {
        const bit = v.length === 1 ? v[0] : v[b];
        if (bit == null) return;
        count++;
        if (bit === X) anyX = true;
        else if (acc == null) acc = bit;
        else if (acc !== bit) conflict = true;
      });
      if (count === 0) res[b] = X;
      else if (conflict || anyX) res[b] = X;
      else res[b] = acc;
      driven[b] = count > 0;
    }
    if (!valEq(res, Sim.netVal[ev.ni])) {
      Sim.netVal[ev.ni] = res;
      const readers = new Set(net.readers.map((r) => r.c));
      readers.forEach((cid) => scheduleEval(cid, ev.t));
      // IC ports: internal comps are connected via union so they're readers already
      onNetChanged(ev.ni, ev.t);
    }
    void driven;
  }

  function readPin(cid, key) {
    const ni = Sim.pinNet.get(pk(cid, key));
    if (ni == null) return [X];
    const v = Sim.netVal[ni];
    const c = Sim.comps.get(cid);
    if (c) {
      const pin = simPins(c).inputs.find((p) => p.key === key);
      if (pin && pin.w > 0 && pin.w !== v.length) {
        const out = [];
        for (let i = 0; i < pin.w; i++) out.push(i < v.length ? v[i] : 0);
        return out;
      }
    }
    return v;
  }
  function readBit(cid, key) { const v = readPin(cid, key); return v[0]; }
  // True when nothing drives the net of this pin (floating input).
  function pinFloating(cid, key) {
    const ni = Sim.pinNet.get(pk(cid, key));
    if (ni == null) return true;
    return Sim.nets[ni].drivers.length === 0;
  }
  function drive(c, key, val, t, delay) {
    const ni = Sim.pinNet.get(pk(c.id, key));
    if (ni == null) return;
    scheduleNet(ni, val, t + (delay == null ? 1 : delay), pk(c.id, key));
  }

  // logic helpers with X
  const lnot = (a) => (a === X ? X : a ? 0 : 1);
  const land = (a, b) => (a === 0 || b === 0 ? 0 : a === X || b === X ? X : 1);
  const lor = (a, b) => (a === 1 || b === 1 ? 1 : a === X || b === X ? X : 0);
  const lxor = (a, b) => (a === X || b === X ? X : a ^ b);

  function evalComp(cid, t) {
    const c = Sim.comps.get(cid); if (!c) return;
    const type = c.type;
    const d = libDef(type.startsWith("ic:") ? "and" : type);
    void d;
    if (type === "__icport") return;
    if (type === "switch" || type === "button") { if (c.isIcInputPort) return; drive(c, "out0", [c.props.on ? 1 : 0], t, 0); return; }
    if (type === "clock") { if (c.isIcInputPort) return; drive(c, "out0", [c.state.v ? 1 : 0], t, 0); return; }
    if (type === "hex") { if (c.isIcInputPort) return; drive(c, "out0", bitsOf(c.props.value & 15, 4), t, 0); return; }
    if (LIB[type] && LIB[type].gate) {
      const n = c.props.inputs || 2;
      const vals = [];
      for (let i = 0; i < n; i++) vals.push(readBit(cid, "in" + i));
      let r;
      if (type === "and" || type === "nand") { r = vals.reduce((a, b) => land(a, b), 1); if (type === "nand") r = lnot(r); }
      else if (type === "or" || type === "nor") { r = vals.reduce((a, b) => lor(a, b), 0); if (type === "nor") r = lnot(r); }
      else { r = vals.reduce((a, b) => lxor(a, b), 0); if (type === "xnor") r = lnot(r); }
      drive(c, "out0", [r], t, 1);
      return;
    }
    if (type === "not") { drive(c, "out0", [lnot(readBit(cid, "in0"))], t, c.props.delay || 1); return; }
    if (type === "buffer") { drive(c, "out0", [readBit(cid, "in0")], t, c.props.delay || 1); return; }
    if (type === "sr") {
      const s = readBit(cid, "in0"), r = readBit(cid, "in1");
      if (s === 1 && r === 1) c.state.q = X;
      else if (s === 1) c.state.q = 1;
      else if (r === 1) c.state.q = 0;
      else if (s === X || r === X) { if (c.state.q !== 0 && c.state.q !== 1) c.state.q = X; }
      drive(c, "out0", [c.state.q], t, 1);
      drive(c, "out1", [lnot(c.state.q)], t, 1);
      return;
    }
    if (type === "dff" || type === "jkff" || type === "counter" || type === "register") {
      const clkKey = type === "dff" ? "in1" : type === "jkff" ? "in1" : "in0";
      const clk = readBit(cid, clkKey);
      const prev = c.state.clk;
      c.state.clk = clk;
      if (prev === 0 && clk === 1) {
        if (type === "dff") { const dd = readBit(cid, "in0"); c.state.q = dd; }
        else if (type === "jkff") {
          const j = readBit(cid, "in0"), k = readBit(cid, "in2");
          if (j === X || k === X) c.state.q = X;
          else if (j && k) c.state.q = c.state.q === X ? X : 1 - c.state.q;
          else if (j) c.state.q = 1;
          else if (k) c.state.q = 0;
        } else if (type === "counter") {
          const rst = readBit(cid, "in1"), en = readBit(cid, "in2");
          if (rst === 1) c.state.q = 0;
          else if (en !== 0) c.state.q = ((c.state.q || 0) + 1) & 15;
        } else if (type === "register") {
          const rst = readBit(cid, "in2");
          if (rst === 1) c.state.q = [0, 0, 0, 0];
          else { const v = readPin(cid, "in0"); c.state.q = [0, 1, 2, 3].map((i) => (v.length === 4 ? v[i] : v[0])); }
        }
      }
      if (type === "counter") {
        const rst = readBit(cid, "in1");
        if (rst === 1 && c.state.q !== 0) { c.state.q = 0; }
        drive(c, "out0", bitsOf(c.state.q || 0, 4), t, 1);
        drive(c, "out1", [c.state.q === 15 ? 1 : 0], t, 1);
      } else if (type === "register") {
        const rst = readBit(cid, "in2");
        if (rst === 1) c.state.q = [0, 0, 0, 0];
        drive(c, "out0", c.state.q.slice(), t, 1);
      } else {
        drive(c, "out0", [c.state.q], t, 1);
        drive(c, "out1", [lnot(c.state.q)], t, 1);
      }
      return;
    }
    if (type === "mux2") {
      const s = readBit(cid, "in2");
      const a = readBit(cid, "in0"), b = readBit(cid, "in1");
      const r = s === X ? (a === b ? a : X) : s ? b : a;
      drive(c, "out0", [r], t, 1); return;
    }
    if (type === "mux4") {
      const s = readPin(cid, "in4");
      const ds = [0, 1, 2, 3].map((i) => readBit(cid, "in" + i));
      let r;
      if (s.length < 2 || s[0] === X || s[1] === X) { r = ds.every((v) => v === ds[0]) ? ds[0] : X; }
      else r = ds[s[0] + 2 * s[1]];
      drive(c, "out0", [r], t, 1); return;
    }
    if (type === "dec24") {
      const a = readPin(cid, "in0");
      const en = readBit(cid, "in1");
      for (let i = 0; i < 4; i++) {
        let r;
        if (en === 0) r = 0;
        else if (a.length < 2 || a[0] === X || a[1] === X || en === X) r = X;
        else r = (a[0] + 2 * a[1]) === i ? 1 : 0;
        drive(c, "out" + i, [r], t, 1);
      }
      return;
    }
    if (type === "hadd") {
      const a = readBit(cid, "in0"), b = readBit(cid, "in1");
      drive(c, "out0", [lxor(a, b)], t, 2);
      drive(c, "out1", [land(a, b)], t, 2);
      return;
    }
    if (type === "fadd") {
      const a = readBit(cid, "in0"), b = readBit(cid, "in1"), ci = readBit(cid, "in2");
      drive(c, "out0", [lxor(lxor(a, b), ci)], t, 2);
      drive(c, "out1", [lor(lor(land(a, b), land(a, ci)), land(b, ci))], t, 2);
      return;
    }
    if (type === "splitter") {
      const v = readPin(cid, "in0");
      for (let i = 0; i < 4; i++) drive(c, "out" + i, [v.length === 4 ? v[i] : (i === 0 ? v[0] : X)], t, 0);
      return;
    }
    if (type === "merger") {
      const v = [0, 1, 2, 3].map((i) => (pinFloating(cid, "in" + i) ? 0 : readBit(cid, "in" + i)));
      drive(c, "out0", v, t, 0); return;
    }
    if (type === "ram") {
      if (!c.state.mem) c.state.mem = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
      const clk = readBit(cid, "in3"); const prev = c.state.clk; c.state.clk = clk;
      const a = readPin(cid, "in1");
      const addr = a.length >= 2 && a[0] !== X && a[1] !== X ? a[0] + 2 * a[1] : null;
      if (prev === 0 && clk === 1 && readBit(cid, "in2") === 1 && addr != null) { const v = readPin(cid, "in0"); c.state.mem[addr] = [0, 1, 2, 3].map((i) => (v.length === 4 ? v[i] : v[0])); }
      drive(c, "out0", addr == null ? [X, X, X, X] : c.state.mem[addr].slice(), t, 1);
      return;
    }
    if (type === "rom") {
      const a = readPin(cid, "in0");
      const addr = a.length >= 2 && a[0] !== X && a[1] !== X ? a[0] + 2 * a[1] : null;
      const data = (c.orig && c.orig.props && c.orig.props.data) || c.props.data || [1, 2, 4, 8];
      drive(c, "out0", addr == null ? [X, X, X, X] : bitsOf((data[addr] || 0) & 15, 4), t, 1);
      return;
    }
    if (type === "alu") {
      const num = (v) => { if (!v || v.length < 4 || v.some((b) => b === X)) return null; return v.reduce((acc, b, i) => acc + (b << i), 0); };
      const a = num(readPin(cid, "in0")), b = num(readPin(cid, "in1")), op = readPin(cid, "in2");
      const o = op && op.length >= 2 && op[0] !== X && op[1] !== X ? op[0] + 2 * op[1] : null;
      if (a == null || b == null || o == null) { drive(c, "out0", [X, X, X, X], t, 2); drive(c, "out1", [X], t, 2); drive(c, "out2", [X], t, 2); return; }
      let y = 0, carry = 0;
      if (o === 0) { y = a + b; carry = y > 15 ? 1 : 0; }
      else if (o === 1) { y = (a - b) & 31; carry = a >= b ? 1 : 0; }
      else if (o === 2) y = a & b;
      else y = a | b;
      y &= 15;
      drive(c, "out0", bitsOf(y, 4), t, 2); drive(c, "out1", [y === 0 ? 1 : 0], t, 2); drive(c, "out2", [carry], t, 2);
      return;
    }
    if (type === "busbuf") {
      const en = readBit(cid, "in1");
      const v = readPin(cid, "in0");
      drive(c, "out0", en === 1 ? (v.length === 4 ? v.slice() : [v[0], v[0], v[0], v[0]]) : null, t, 1);
      return;
    }
    if (type === "tribuf") {
      const en = readBit(cid, "in1");
      drive(c, "out0", en === 1 ? [readBit(cid, "in0")] : en === 0 ? null : [X], t, 1);
      return;
    }
    // outputs: nothing to drive
  }

  function onNetChanged(ni, t) { void ni; void t; }

  // clocks: global clock toggles every HALF period (in sim ticks). We use 10 ticks per half period => 20 ticks per clock cycle.
  const HALF = 10;
  function clockEdge(ev) {
    const c = Sim.comps.get(ev.cid); if (!c) return;
    c.state.v = c.state.v ? 0 : 1;
    scheduleEval(c.id, ev.t);
    const div = c.props.div || 1;
    Sim.queue.push({ t: ev.t + HALF * div, seq: Sim.seq++, kind: "clock", cid: c.id });
  }
  function startClocks(t0) {
    Sim.flat.comps.forEach((c) => {
      if (c.type === "clock") {
        // remove existing clock events for this comp
        Sim.queue = Sim.queue.filter((e) => !(e.kind === "clock" && e.cid === c.id));
        Sim.queue.push({ t: t0 + HALF * (c.props.div || 1), seq: Sim.seq++, kind: "clock", cid: c.id });
      }
    });
  }
  function stopClocks() { Sim.queue = Sim.queue.filter((e) => e.kind !== "clock"); }

  // history recording for waveform: called after each settled step
  function recordHistory() {
    const sample = { t: Sim.time, vals: Sim.probes.map((p) => probeValue(p)) };
    const last = Sim.history[Sim.history.length - 1];
    if (last && last.t === sample.t) { Sim.history[Sim.history.length - 1] = sample; return; }
    Sim.history.push(sample);
    if (Sim.history.length > 4000) Sim.history.splice(0, 1000);
  }
  function probeValue(p) {
    let ni = null;
    if (p.kind === "net") ni = Sim.pinNet.get(p.pin);
    if (ni == null) return null;
    return Sim.netVal[ni].slice();
  }

  // advance simulation by n ticks, recording history at each tick boundary for waveforms
  function advanceTicks(n, record) {
    const target = Sim.time + n;
    // step tick by tick to capture intermediate transitions
    while (Sim.time < target) {
      const next = Math.min(target, Sim.time + 1);
      runQueue(next);
      Sim.time = next;
      if (record) recordHistory();
      if (Sim.oscillating) break;
    }
    if (!record) recordHistory();
  }

  // ================= editor state =================
  const ed = {
    tool: "select", placing: null, zoom: 1, panX: 40, panY: 40,
    sel: new Set(), selWires: new Set(), wireStart: null, wirePreview: null,
    undo: [], redo: [], pointers: new Map(), drag: null, hover: null,
    challenge: null, dockOpen: true, pinch: null,
  };
  const canvas = $("circuitCanvas");
  let ctx2d = canvas.getContext("2d");

  let toastTimer = 0;
  function toast(msg) { const t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 2600); }
  function openModal(id) { $(id).hidden = false; }
  function closeModal(id) { $(id).hidden = true; }
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ project, probes: Sim.probes, view: { zoom: ed.zoom, panX: ed.panX, panY: ed.panY }, challenge: ed.challenge ? ed.challenge.id : null })); } catch (e) {}
  }
  let saveTimer = 0;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

  function snapshot() { return JSON.stringify({ circuit: project.circuit, library: project.library, name: project.name }); }
  function pushUndo() {
    ed.undo.push(snapshot());
    if (ed.undo.length > 80) ed.undo.shift();
    ed.redo = [];
    updateUndoButtons();
  }
  function restoreSnapshot(s) {
    const o = JSON.parse(s);
    project.circuit = o.circuit; project.library = o.library || []; project.name = o.name;
    ed.sel.clear(); ed.selWires.clear();
    $("circuitName").value = project.name;
    rebuildSim(true); renderPalette(); draw(); saveSoon();
  }
  function undo() { if (!ed.undo.length) return; ed.redo.push(snapshot()); restoreSnapshot(ed.undo.pop()); updateUndoButtons(); }
  function redo() { if (!ed.redo.length) return; ed.undo.push(snapshot()); restoreSnapshot(ed.redo.pop()); updateUndoButtons(); }
  function updateUndoButtons() { $("undoBtn").disabled = !ed.undo.length; $("redoBtn").disabled = !ed.redo.length; }

  const compById = (id) => project.circuit.components.find((c) => c.id === id);
  const wireById = (id) => project.circuit.wires.find((w) => w.id === id);

  // ---------- coordinates ----------
  function toWorld(sx, sy) { return { x: (sx - ed.panX) / ed.zoom, y: (sy - ed.panY) / ed.zoom }; }
  function toScreen(wx, wy) { return { x: wx * ed.zoom + ed.panX, y: wy * ed.zoom + ed.panY }; }
  function snapGrid(v) { return Math.round(v / GRID) * GRID; }
  function canvasPoint(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  function resizeCanvas() {
    const wrap = $("canvasWrap");
    const dpr = window.devicePixelRatio || 1;
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + "px"; canvas.style.height = h + "px";
    draw();
    drawWave();
  }

  // ---------- hit testing ----------
  function compRect(c) { const s = compSize(c); return { x: c.x * GRID, y: c.y * GRID, w: s.w * GRID, h: s.h * GRID }; }
  function hitComponent(wx, wy) {
    const list = project.circuit.components;
    for (let i = list.length - 1; i >= 0; i--) {
      const c = list[i]; const r = compRect(c);
      if (wx >= r.x - 2 && wx <= r.x + r.w + 2 && wy >= r.y - 2 && wy <= r.y + r.h + 2) return c;
    }
    return null;
  }
  function hitPin(wx, wy) {
    const tol = Math.max(9, 12 / ed.zoom);
    let best = null, bd = tol;
    project.circuit.components.forEach((c) => {
      pinsOf(c).forEach((p) => {
        const pw = pinWorld(c, p);
        const d = Math.hypot(pw.x - wx, pw.y - wy);
        if (d <= bd) { bd = d; best = { c, p, x: pw.x, y: pw.y }; }
      });
    });
    return best;
  }
  function pinPos(ref) {
    const c = compById(ref.c); if (!c) return null;
    const p = pinsOf(c).find((q) => q.key === ref.p); if (!p) return null;
    return pinWorld(c, p);
  }
  function pinDirVec(ref) {
    const c = compById(ref.c); if (!c) return { x: 1, y: 0 };
    const p = pinsOf(c).find((q) => q.key === ref.p); if (!p) return { x: 1, y: 0 };
    const s = compSize(c);
    // determine side from rotated position
    const eps = 0.01;
    if (p.rx < eps) return { x: -1, y: 0 };
    if (p.rx > s.w - eps) return { x: 1, y: 0 };
    if (p.ry < eps) return { x: 0, y: -1 };
    return { x: 0, y: 1 };
  }
  // orthogonal route between two pins
  function routeWire(a, b, da, db) {
    const stub = GRID;
    const a1 = { x: a.x + da.x * stub, y: a.y + da.y * stub };
    const b1 = { x: b.x + db.x * stub, y: b.y + db.y * stub };
    const pts = [a, a1];
    if (da.x !== 0 && db.x !== 0) {
      const mx = Math.round((a1.x + b1.x) / 2 / GRID) * GRID;
      if (da.x > 0 && db.x < 0 && a1.x <= b1.x) { pts.push({ x: mx, y: a1.y }, { x: mx, y: b1.y }); }
      else if (da.x < 0 && db.x > 0 && a1.x >= b1.x) { pts.push({ x: mx, y: a1.y }, { x: mx, y: b1.y }); }
      else {
        // route around: go vertical to a lane
        const my = Math.max(a1.y, b1.y) + GRID * 2;
        const my2 = Math.min(a1.y, b1.y) - GRID * 2;
        const lane = Math.abs(my - a1.y) + Math.abs(my - b1.y) < Math.abs(my2 - a1.y) + Math.abs(my2 - b1.y) ? my : my2;
        pts.push({ x: a1.x, y: lane }, { x: b1.x, y: lane });
      }
    } else if (da.y !== 0 && db.y !== 0) {
      const my = Math.round((a1.y + b1.y) / 2 / GRID) * GRID;
      pts.push({ x: a1.x, y: my }, { x: b1.x, y: my });
    } else if (da.x !== 0) {
      pts.push({ x: b1.x, y: a1.y });
    } else {
      pts.push({ x: a1.x, y: b1.y });
    }
    pts.push(b1, b);
    // simplify collinear
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const p0 = out[out.length - 1], p1 = pts[i], p2 = pts[i + 1];
      if ((p0.x === p1.x && p1.x === p2.x) || (p0.y === p1.y && p1.y === p2.y)) continue;
      if (p0.x === p1.x && p0.y === p1.y) continue;
      out.push(p1);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  function wirePoints(w) {
    const a = pinPos(w.from), b = pinPos(w.to);
    if (!a || !b) return null;
    return routeWire(a, b, pinDirVec(w.from), pinDirVec(w.to));
  }
  function distToSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - a.x) * dx + (py - a.y) * dy) / l2 : 0;
    t = clamp(t, 0, 1);
    return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
  }
  function hitWire(wx, wy) {
    const tol = Math.max(7, 9 / ed.zoom);
    let best = null, bd = tol;
    project.circuit.wires.forEach((w) => {
      const pts = wirePoints(w); if (!pts) return;
      for (let i = 1; i < pts.length; i++) { const d = distToSeg(wx, wy, pts[i - 1], pts[i]); if (d < bd) { bd = d; best = w; } }
    });
    return best;
  }

  // ---------- net values for drawing ----------
  function netOfPin(cid, key) { const ni = Sim.pinNet.get(pk(cid, key)); return ni == null ? null : Sim.netVal[ni]; }
  function valColor(v, bus) {
    if (!v) return "#5b6f8f";
    if (v.some((b) => b === X)) return v.every((b) => b === X) ? "#6b7f9f" : "#ffb347";
    if (bus || v.length > 1) return v.some((b) => b === 1) ? "#5cc8ff" : "#2f4a6b";
    return v[0] === 1 ? "#3ef0c8" : "#34507a";
  }
  function valHigh(v) { return v && v.some((b) => b === 1) && !v.every((b) => b === X); }

  // ================= drawing =================
  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.width / dpr, H = canvas.height / dpr;
    ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx2d.fillStyle = "#08101c"; ctx2d.fillRect(0, 0, W, H);
    // grid
    const g = GRID * ed.zoom;
    if (g > 6) {
      ctx2d.fillStyle = "rgba(120,160,210,0.18)";
      const ox = ((ed.panX % g) + g) % g, oy = ((ed.panY % g) + g) % g;
      for (let x = ox; x < W; x += g) for (let y = oy; y < H; y += g) ctx2d.fillRect(x - 0.5, y - 0.5, 1.2, 1.2);
    }
    ctx2d.save();
    ctx2d.translate(ed.panX, ed.panY);
    ctx2d.scale(ed.zoom, ed.zoom);
    // wires
    project.circuit.wires.forEach((w) => drawWire(w));
    // components
    project.circuit.components.forEach((c) => drawComponent(c));
    // wire preview
    if (ed.wireStart && ed.wirePreview) {
      const a = pinPos(ed.wireStart);
      if (a) {
        const pts = routeWire(a, ed.wirePreview, pinDirVec(ed.wireStart), { x: -1, y: 0 });
        ctx2d.strokeStyle = "rgba(255,209,102,0.9)"; ctx2d.lineWidth = 2; ctx2d.setLineDash([6, 4]);
        ctx2d.beginPath(); pts.forEach((p, i) => (i ? ctx2d.lineTo(p.x, p.y) : ctx2d.moveTo(p.x, p.y))); ctx2d.stroke();
        ctx2d.setLineDash([]);
      }
    }
    if (ed.placing && ed.hover) {
      const gx = Math.round(ed.hover.x / GRID), gy = Math.round(ed.hover.y / GRID);
      const ghost = makeComponent(ed.placing, gx, gy);
      ctx2d.globalAlpha = 0.5; drawComponent(ghost, true); ctx2d.globalAlpha = 1;
    }
    if (ed.drag && ed.drag.kind === "marquee") {
      const m = ed.drag;
      ctx2d.strokeStyle = "#5cc8ff"; ctx2d.fillStyle = "rgba(92,200,255,0.1)"; ctx2d.lineWidth = 1 / ed.zoom;
      const x = Math.min(m.x0, m.x1), y = Math.min(m.y0, m.y1);
      ctx2d.fillRect(x, y, Math.abs(m.x1 - m.x0), Math.abs(m.y1 - m.y0));
      ctx2d.strokeRect(x, y, Math.abs(m.x1 - m.x0), Math.abs(m.y1 - m.y0));
    }
    ctx2d.restore();
    $("zoomOut").textContent = Math.round(ed.zoom * 100) + "%";
    $("canvasTip").hidden = project.circuit.components.length > 0;
  }

  function drawWire(w) {
    const pts = wirePoints(w); if (!pts) return;
    const ni = Sim.pinNet.get(pk(w.from.c, w.from.p));
    const v = ni == null ? null : Sim.netVal[ni];
    const bus = ni != null && Sim.nets[ni].width > 1;
    const col = valColor(v, bus);
    const selected = ed.selWires.has(w.id);
    if (valHigh(v)) { ctx2d.shadowColor = col; ctx2d.shadowBlur = 8; }
    ctx2d.strokeStyle = selected ? "#ffd166" : col;
    ctx2d.lineWidth = bus ? 4 : 2.2;
    ctx2d.lineJoin = "round"; ctx2d.lineCap = "round";
    ctx2d.beginPath(); pts.forEach((p, i) => (i ? ctx2d.lineTo(p.x, p.y) : ctx2d.moveTo(p.x, p.y))); ctx2d.stroke();
    ctx2d.shadowBlur = 0;
    if (bus && v) {
      const mid = pts[Math.floor(pts.length / 2)];
      const num = v.some((b) => b === X) ? "X" : v.reduce((a, b, i) => a + (b << i), 0).toString(16).toUpperCase();
      ctx2d.fillStyle = "#cfe6ff"; ctx2d.font = "10px ui-monospace, monospace";
      ctx2d.fillText(num, mid.x + 4, mid.y - 4);
    }
    // junction dots
    pts.forEach((p, i) => { if (i === 0 || i === pts.length - 1) { ctx2d.fillStyle = col; ctx2d.beginPath(); ctx2d.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx2d.fill(); } });
    // probe markers
    Sim.probes.forEach((pr, idx) => {
      if (pr.wire === w.id) {
        const mid = pts[Math.floor(pts.length / 2)];
        ctx2d.fillStyle = pr.color; ctx2d.beginPath(); ctx2d.arc(mid.x, mid.y, 6, 0, Math.PI * 2); ctx2d.fill();
        ctx2d.fillStyle = "#04121a"; ctx2d.font = "bold 8px system-ui"; ctx2d.textAlign = "center"; ctx2d.fillText(String(idx + 1), mid.x, mid.y + 3); ctx2d.textAlign = "left";
      }
    });
  }

  function drawComponent(c, ghost) {
    const d = libDef(c.type); if (!d) return;
    const r = compRect(c);
    const sel = !ghost && ed.sel.has(c.id);
    ctx2d.save();
    if (sel) { ctx2d.shadowColor = "#ffd166"; ctx2d.shadowBlur = 10; }
    const locked = c.props && c.props.locked;
    // body
    ctx2d.lineWidth = 2;
    ctx2d.strokeStyle = sel ? "#ffd166" : "#c9dcf5";
    ctx2d.fillStyle = locked ? "#1a2438" : "#13233a";
    if (d.gate || c.type === "not" || c.type === "buffer") drawGateShape(c, d);
    else {
      roundRectPath(r.x, r.y, r.w, r.h, 6);
      ctx2d.fill(); ctx2d.stroke();
      drawBodyDetails(c, d, r);
    }
    ctx2d.shadowBlur = 0;
    // pins
    pinsOf(c).forEach((p) => {
      const pw = pinWorld(c, p);
      const v = ghost ? null : netOfPin(c.id, p.key);
      ctx2d.fillStyle = ghost ? "#8fa4c4" : valColor(v, p.w > 1);
      ctx2d.beginPath(); ctx2d.arc(pw.x, pw.y, p.w > 1 ? 4.5 : 3.5, 0, Math.PI * 2); ctx2d.fill();
      if (p.w > 1 || p.w === 0) { ctx2d.strokeStyle = "#cfe6ff"; ctx2d.lineWidth = 1.2; ctx2d.stroke(); }
      // pin label
      if (!d.gate && c.type !== "not" && c.type !== "buffer" && d.w >= 3) {
        ctx2d.fillStyle = "#8fa4c4"; ctx2d.font = "8px system-ui";
        const inside = 7;
        if (p.rx < 0.01) { ctx2d.textAlign = "left"; ctx2d.fillText(p.name, pw.x + 5, pw.y + 3); }
        else if (p.rx > compSize(c).w - 0.01) { ctx2d.textAlign = "right"; ctx2d.fillText(p.name, pw.x - 5, pw.y + 3); }
        else { ctx2d.textAlign = "center"; ctx2d.fillText(p.name, pw.x, p.ry < 0.01 ? pw.y + 10 : pw.y - 5); }
        ctx2d.textAlign = "left";
        void inside;
      }
    });
    // label
    const lab = c.label || "";
    if (lab) {
      ctx2d.fillStyle = "#ffd166"; ctx2d.font = "bold 11px system-ui"; ctx2d.textAlign = "center";
      ctx2d.fillText(lab, r.x + r.w / 2, r.y - 5);
      ctx2d.textAlign = "left";
    }
    ctx2d.restore();
  }
  function roundRectPath(x, y, w, h, rad) {
    ctx2d.beginPath(); ctx2d.moveTo(x + rad, y); ctx2d.arcTo(x + w, y, x + w, y + h, rad); ctx2d.arcTo(x + w, y + h, x, y + h, rad); ctx2d.arcTo(x, y + h, x, y, rad); ctx2d.arcTo(x, y, x + w, y, rad); ctx2d.closePath();
  }
  // draw gates in local unrotated coordinates then transform
  function withLocal(c, fn) {
    const d = libDef(c.type);
    const h = compH(c);
    ctx2d.save();
    ctx2d.translate(c.x * GRID, c.y * GRID);
    const rot = c.rot || 0;
    if (rot === 1) { ctx2d.translate(h * GRID, 0); ctx2d.rotate(Math.PI / 2); }
    else if (rot === 2) { ctx2d.translate(d.w * GRID, h * GRID); ctx2d.rotate(Math.PI); }
    else if (rot === 3) { ctx2d.translate(0, d.w * GRID); ctx2d.rotate(-Math.PI / 2); }
    fn(d.w * GRID, h * GRID);
    ctx2d.restore();
  }
  function drawGateShape(c, d) {
    withLocal(c, (W, H) => {
      const type = c.type;
      const bub = type === "nand" || type === "nor" || type === "xnor" || type === "not";
      const outX = bub ? W - 8 : W;
      ctx2d.beginPath();
      if (type === "and" || type === "nand") {
        ctx2d.moveTo(0, 0); ctx2d.lineTo(outX * 0.5, 0); ctx2d.arc(outX * 0.5, H / 2, H / 2, -Math.PI / 2, Math.PI / 2); ctx2d.lineTo(0, H); ctx2d.closePath();
      } else if (type === "or" || type === "nor" || type === "xor" || type === "xnor") {
        ctx2d.moveTo(0, 0); ctx2d.quadraticCurveTo(outX * 0.55, 0, outX, H / 2); ctx2d.quadraticCurveTo(outX * 0.55, H, 0, H); ctx2d.quadraticCurveTo(outX * 0.25, H / 2, 0, 0); ctx2d.closePath();
      } else {
        ctx2d.moveTo(0, 0); ctx2d.lineTo(outX, H / 2); ctx2d.lineTo(0, H); ctx2d.closePath();
      }
      ctx2d.fill(); ctx2d.stroke();
      if (type === "xor" || type === "xnor") { ctx2d.beginPath(); ctx2d.moveTo(-5, 0); ctx2d.quadraticCurveTo(outX * 0.25 - 5, H / 2, -5, H); ctx2d.stroke(); }
      if (bub) { ctx2d.beginPath(); ctx2d.arc(W - 4, H / 2, 4, 0, Math.PI * 2); ctx2d.fill(); ctx2d.stroke(); }
      // leads from pins to body for inputs
      ctx2d.lineWidth = 1.5;
      const n = d.gate ? (c.props.inputs || 2) : 1;
      for (let i = 0; i < n; i++) { const y = d.gate ? (i + 1) * H / (n + 1) : H / 2; ctx2d.beginPath(); ctx2d.moveTo(0, y); ctx2d.lineTo(type.startsWith("or") || type.startsWith("x") ? W * 0.12 : 0, y); ctx2d.stroke(); }
      ctx2d.fillStyle = "#8fa4c4"; ctx2d.font = "8px system-ui"; ctx2d.textAlign = "center";
      if (c.type !== "not" && c.type !== "buffer" && W > 50) ctx2d.fillText("", 0, 0);
      ctx2d.textAlign = "left";
    });
  }
  function drawBodyDetails(c, d, r) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    ctx2d.save();
    ctx2d.textAlign = "center"; ctx2d.textBaseline = "middle";
    const t = c.type;
    if (t === "switch" || t === "button") {
      const on = !!c.props.on;
      ctx2d.fillStyle = on ? "#3ef0c8" : "#2a3d5a";
      roundRectPath(r.x + 6, r.y + 8, r.w - 22, r.h - 16, 5); ctx2d.fill();
      ctx2d.fillStyle = on ? "#04121a" : "#c9dcf5"; ctx2d.font = "bold 11px system-ui";
      ctx2d.fillText(on ? "1" : "0", r.x + 6 + (r.w - 22) / 2, cy);
      if (t === "button") { ctx2d.strokeStyle = "#8fa4c4"; ctx2d.strokeRect(r.x + 4, r.y + 6, r.w - 18, r.h - 12); }
    } else if (t === "clock") {
      const v = c.state && Sim.comps.get(c.id) ? Sim.comps.get(c.id).state.v : 0;
      ctx2d.strokeStyle = v ? "#3ef0c8" : "#8fa4c4"; ctx2d.lineWidth = 2;
      ctx2d.beginPath(); ctx2d.moveTo(r.x + 8, cy + 7); ctx2d.lineTo(r.x + 8, cy - 7); ctx2d.lineTo(r.x + 20, cy - 7); ctx2d.lineTo(r.x + 20, cy + 7); ctx2d.lineTo(r.x + 32, cy + 7); ctx2d.lineTo(r.x + 32, cy - 7); ctx2d.stroke();
    } else if (t === "hex") {
      ctx2d.fillStyle = "#04080f"; ctx2d.fillRect(r.x + 6, r.y + 6, r.w - 16, r.h - 12);
      ctx2d.fillStyle = "#5cc8ff"; ctx2d.font = "bold 20px ui-monospace, monospace";
      ctx2d.fillText((c.props.value & 15).toString(16).toUpperCase(), r.x + 6 + (r.w - 16) / 2, cy);
    } else if (t === "led") {
      const v = netOfPin(c.id, "in0");
      const on = v && v[0] === 1;
      if (on) { ctx2d.shadowColor = c.props.color; ctx2d.shadowBlur = 16; }
      ctx2d.fillStyle = on ? c.props.color : shade(c.props.color, 0.3);
      ctx2d.beginPath(); ctx2d.arc(cx, cy, Math.min(r.w, r.h) / 2 - 5, 0, Math.PI * 2); ctx2d.fill();
      ctx2d.shadowBlur = 0;
      ctx2d.strokeStyle = "#c9dcf5"; ctx2d.lineWidth = 1.5; ctx2d.stroke();
    } else if (t === "seg7") {
      const v = netOfPin(c.id, "in0");
      let num = null;
      if (v && v.length >= 4 && !v.some((b) => b === X)) num = v.reduce((a, b, i) => a + (b << i), 0);
      draw7seg(r.x + 10, r.y + 8, r.w - 20, r.h - 16, num);
    } else if (t === "seg7x2") {
      const lo = netOfPin(c.id, "in0"), hi = netOfPin(c.id, "in1");
      const num = (v) => (v && v.length >= 4 && !v.some((b) => b === X)) ? v.reduce((a, b, i) => a + (b << i), 0) : null;
      const w2 = (r.w - 26) / 2;
      draw7seg(r.x + 8, r.y + 8, w2, r.h - 16, num(hi));
      draw7seg(r.x + 18 + w2, r.y + 8, w2, r.h - 16, num(lo));
    } else if (t === "ram" || t === "rom" || t === "alu" || t === "busbuf") {
      ctx2d.fillStyle = "#c9dcf5"; ctx2d.font = "bold 12px system-ui";
      ctx2d.fillText(t === "busbuf" ? "BUS" : t.toUpperCase(), cx, cy);
    } else if (t === "bin4") {
      const v = netOfPin(c.id, "in0");
      ctx2d.font = "bold 13px ui-monospace, monospace";
      const s = !v ? "XXXX" : [3, 2, 1, 0].map((i) => (v.length === 4 ? (v[i] === X ? "X" : v[i]) : "X")).join("");
      ctx2d.fillStyle = "#5cc8ff"; ctx2d.fillText(s, cx, cy);
    } else if (t === "buzzer") {
      const v = netOfPin(c.id, "in0");
      const on = v && v[0] === 1;
      ctx2d.strokeStyle = on ? "#ffd166" : "#8fa4c4"; ctx2d.lineWidth = 2;
      ctx2d.beginPath(); ctx2d.arc(cx - 4, cy, 6, -Math.PI / 3, Math.PI / 3); ctx2d.stroke();
      if (on) { ctx2d.beginPath(); ctx2d.arc(cx - 4, cy, 11, -Math.PI / 3, Math.PI / 3); ctx2d.stroke(); }
      ctx2d.fillStyle = on ? "#ffd166" : "#8fa4c4"; ctx2d.fillRect(cx - 14, cy - 4, 8, 8);
    } else if (t === "probe") {
      const v = netOfPin(c.id, "in0");
      ctx2d.fillStyle = valColor(v, v && v.length > 1); ctx2d.beginPath(); ctx2d.arc(cx, cy, 7, 0, Math.PI * 2); ctx2d.fill();
      const idx = Sim.probes.findIndex((p) => p.comp === c.id);
      if (idx >= 0) { ctx2d.fillStyle = "#04121a"; ctx2d.font = "bold 9px system-ui"; ctx2d.fillText(String(idx + 1), cx, cy); }
    } else if (t === "splitter" || t === "merger") {
      ctx2d.fillStyle = "#c9dcf5"; ctx2d.font = "bold 9px system-ui"; ctx2d.fillText(t === "splitter" ? "SPL" : "MRG", cx, cy);
    } else {
      // IC-like blocks
      ctx2d.fillStyle = "#c9dcf5"; ctx2d.font = "bold 10px system-ui";
      const names = { sr: "SR", dff: "D-FF", jkff: "JK", counter: "CNT4", register: "REG4", mux2: "MUX 2:1", mux4: "MUX 4:1", dec24: "DEC 2:4", hadd: "HA", fadd: "FA" };
      const label = d.ic ? d.name : (names[t] || d.name);
      const lines = label.length > 7 && label.includes(" ") ? label.split(" ") : [label];
      lines.forEach((ln, i) => ctx2d.fillText(ln.slice(0, 9), cx, cy + (i - (lines.length - 1) / 2) * 11));
      if (t === "dff" || t === "jkff" || t === "counter" || t === "register") {
        // clock triangle
        const cp = pinsOf(c).find((p) => p.clk);
        if (cp) { const pw = pinWorld(c, cp); ctx2d.strokeStyle = "#8fa4c4"; ctx2d.lineWidth = 1; ctx2d.beginPath(); ctx2d.moveTo(pw.x, pw.y - 4); ctx2d.lineTo(pw.x + 5, pw.y); ctx2d.lineTo(pw.x, pw.y + 4); ctx2d.stroke(); }
      }
    }
    ctx2d.restore();
  }
  function shade(hex, f) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return "#333";
    const n = parseInt(m[1], 16);
    const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  const SEG_MAP = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg", 10: "abcefg", 11: "fgcde", 12: "afed", 13: "bcdeg", 14: "afged", 15: "afge" };
  function draw7seg(x, y, w, h, num) {
    ctx2d.fillStyle = "#04080f"; ctx2d.fillRect(x, y, w, h);
    const on = num == null ? "" : SEG_MAP[num] || "";
    const t = Math.max(2, w * 0.12);
    const seg = (name, sx, sy, sw, sh) => { ctx2d.fillStyle = on.includes(name) ? "#ff4d5e" : "#2a1a22"; ctx2d.fillRect(sx, sy, sw, sh); };
    const iw = w - 2 * t, ih = (h - 3 * t) / 2;
    seg("a", x + t, y, iw, t);
    seg("g", x + t, y + t + ih, iw, t);
    seg("d", x + t, y + 2 * t + 2 * ih, iw, t);
    seg("f", x, y + t, t, ih);
    seg("b", x + w - t, y + t, t, ih);
    seg("e", x, y + 2 * t + ih, t, ih);
    seg("c", x + w - t, y + 2 * t + ih, t, ih);
    if (num == null) { ctx2d.fillStyle = "#8fa4c4"; ctx2d.font = "9px system-ui"; ctx2d.fillText("X", x + w / 2, y + h / 2); }
  }

  // ================= interaction =================
  function setTool(t) {
    ed.tool = t;
    if (t !== "wire") { ed.wireStart = null; ed.wirePreview = null; }
    ["select", "wire", "pan"].forEach((k) => { const b = $(k + "Tool"); if (b) b.setAttribute("aria-pressed", String(k === t)); });
    $("probeBtn").setAttribute("aria-pressed", String(t === "probe"));
    canvas.style.cursor = t === "pan" ? "grab" : t === "wire" || t === "probe" ? "crosshair" : "default";
    draw();
  }

  function componentLimitReached() {
    if (isPro()) return false;
    if (ed.challenge) return false;
    return project.circuit.components.length >= FREE_SANDBOX_LIMIT;
  }
  function typeLocked(type) {
    const d = libDef(type);
    if (!d) return true;
    return !d.free && !isPro();
  }

  function placeComponent(type, wx, wy) {
    if (typeLocked(type)) { openPaywall(libDef(type) ? libDef(type).name : "This component"); return null; }
    if (componentLimitReached()) { openPaywall("More than " + FREE_SANDBOX_LIMIT + " components in Sandbox"); return null; }
    pushUndo();
    const c = makeComponent(type, Math.round(wx / GRID), Math.round(wy / GRID));
    project.circuit.components.push(c);
    ed.sel.clear(); ed.selWires.clear(); ed.sel.add(c.id);
    rebuildSim(true); draw(); saveSoon();
    return c;
  }

  function deleteSelection() {
    if (!ed.sel.size && !ed.selWires.size) return;
    const lockedSel = [...ed.sel].some((id) => { const c = compById(id); return c && c.props.locked; });
    if (lockedSel && ed.challenge) { toast("Challenge inputs and outputs are fixed"); }
    pushUndo();
    const ids = new Set([...ed.sel].filter((id) => { const c = compById(id); return !(c && c.props.locked && ed.challenge); }));
    project.circuit.components = project.circuit.components.filter((c) => !ids.has(c.id));
    project.circuit.wires = project.circuit.wires.filter((w) => !ids.has(w.from.c) && !ids.has(w.to.c) && !ed.selWires.has(w.id));
    Sim.probes = Sim.probes.filter((p) => (!p.comp || !ids.has(p.comp)) && (!p.wire || project.circuit.wires.some((w) => w.id === p.wire)));
    ed.sel.clear(); ed.selWires.clear();
    rebuildSim(true); draw(); drawWave(); saveSoon();
  }

  function rotateSelection() {
    if (!ed.sel.size) { toast("Select a component to rotate"); return; }
    pushUndo();
    ed.sel.forEach((id) => { const c = compById(id); if (c) c.rot = ((c.rot || 0) + 1) % 4; });
    draw(); saveSoon();
  }

  function pinWidthOf(ref) {
    const c = compById(ref.c); if (!c) return 1;
    const p = pinsOf(c).find((q) => q.key === ref.p);
    return p ? p.w : 1;
  }
  function addWire(a, b) {
    // orient: from output to input if possible
    const ca = compById(a.c), cb = compById(b.c);
    if (!ca || !cb) return false;
    const pa = pinsOf(ca).find((q) => q.key === a.p), pb = pinsOf(cb).find((q) => q.key === b.p);
    if (!pa || !pb) return false;
    if (a.c === b.c && a.p === b.p) return false;
    let from = a, to = b;
    if (pa.dir === "in" && pb.dir === "out") { from = b; to = a; }
    if (pa.dir === pb.dir && pa.dir === "in") {
      // allow joining two inputs only if neither is driven? Simpler: allow, they share net
    }
    const wa = pinWidthOf(from), wb = pinWidthOf(to);
    if (wa > 0 && wb > 0 && wa !== wb) toast("Note: " + wa + "-bit ↔ " + wb + "-bit connection — the narrower side uses the lowest bits.");
    if (project.circuit.wires.some((w) => (w.from.c === from.c && w.from.p === from.p && w.to.c === to.c && w.to.p === to.p) || (w.from.c === to.c && w.from.p === to.p && w.to.c === from.c && w.to.p === from.p))) { toast("Already connected"); return false; }
    pushUndo();
    project.circuit.wires.push({ id: uid(), from: { c: from.c, p: from.p }, to: { c: to.c, p: to.p } });
    rebuildSim(true); draw(); saveSoon();
    return true;
  }

  const PROBE_COLORS = ["#ffd166", "#3ef0c8", "#5cc8ff", "#ff6b81", "#b18cff", "#ffa94d", "#9dff6b", "#ff8fd6"];
  function maxProbes() { return isPro() ? 8 : 4; }
  function addProbe(pinKey, meta) {
    if (Sim.probes.some((p) => p.pin === pinKey)) { toast("Already probed"); return; }
    if (Sim.probes.length >= maxProbes()) {
      if (!isPro()) openPaywall("More than 4 analyzer channels"); else toast("Maximum 8 channels");
      return;
    }
    const pr = Object.assign({ pin: pinKey, color: PROBE_COLORS[Sim.probes.length % PROBE_COLORS.length], name: meta.name }, meta);
    Sim.probes.push(pr);
    Sim.history = [];
    recordHistory();
    draw(); drawWave(); saveSoon();
    toast("Probe added: " + pr.name);
  }
  function probeAt(wx, wy) {
    const pin = hitPin(wx, wy);
    if (pin) { addProbe(pk(pin.c.id, pin.p.key), { kind: "net", comp: pin.c.id, name: compName(pin.c) + "." + pin.p.name }); return; }
    const w = hitWire(wx, wy);
    if (w) { addProbe(pk(w.from.c, w.from.p), { kind: "net", wire: w.id, name: wireName(w) }); return; }
    const c = hitComponent(wx, wy);
    if (c) {
      const ps = pinsOf(c);
      const p = ps.find((q) => q.dir === "out") || ps[0];
      if (p) addProbe(pk(c.id, p.key), { kind: "net", comp: c.id, name: compName(c) + "." + p.name });
    }
  }
  function compName(c) { const d = libDef(c.type); return c.label || (d ? d.name : c.type); }
  function wireName(w) {
    const c = compById(w.from.c); if (!c) return "wire";
    const p = pinsOf(c).find((q) => q.key === w.from.p);
    return compName(c) + (p ? "." + p.name : "");
  }

  function toggleInteractive(c) {
    if (c.type === "switch") { pushUndo(); c.props.on = !c.props.on; afterInputChange(c); }
    else if (c.type === "hex") { pushUndo(); c.props.value = ((c.props.value || 0) + 1) & 15; afterInputChange(c); }
    else if (c.type === "button") { c.props.on = true; afterInputChange(c); }
  }
  function afterInputChange(c) {
    // update flattened copies
    Sim.flat.comps.forEach((fc) => { if (fc.id === c.id || (fc.orig && fc.orig.id === c.id && !fc.id.includes("/"))) fc.props = c.props; });
    const fc = Sim.comps.get(c.id);
    if (fc) { fc.props = c.props; scheduleEval(fc.id, Sim.time); }
    runQueue(Sim.time + 0);
    // settle with delays
    settle(200);
    recordHistory();
    draw(); drawWave(); saveSoon();
  }
  function settle(maxT) {
    const until = Sim.time + maxT;
    runQueue(until);
    if (!Sim.queue.some((e) => e.kind !== "clock")) Sim.time = Sim.time; 
  }

  // pointer handling
  function bindCanvas() {
    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      const sp = canvasPoint(e);
      ed.pointers.set(e.pointerId, sp);
      if (ed.pointers.size === 2) {
        const pts = [...ed.pointers.values()];
        ed.pinch = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), zoom: ed.zoom, cx: (pts[0].x + pts[1].x) / 2, cy: (pts[0].y + pts[1].y) / 2, panX: ed.panX, panY: ed.panY };
        ed.drag = null;
        return;
      }
      const wp = toWorld(sp.x, sp.y);
      if (e.button === 1 || ed.tool === "pan" || e.button === 2) { ed.drag = { kind: "pan", sx: sp.x, sy: sp.y, panX: ed.panX, panY: ed.panY }; return; }
      if (ed.placing) {
        placeComponent(ed.placing, wp.x, wp.y);
        if (!e.shiftKey) { ed.placing = null; renderPalette(); }
        return;
      }
      if (ed.tool === "probe") { probeAt(wp.x, wp.y); return; }
      let pin = hitPin(wp.x, wp.y);
      // In select mode, a tap on a component's body (away from its pins) selects/toggles it
      // instead of starting a wire, even when zoomed out and pin hit areas grow.
      if (pin && ed.tool !== "wire") {
        const body = hitComponent(wp.x, wp.y);
        const r = body ? compRect(body) : null;
        const inside = r && wp.x >= r.x && wp.x <= r.x + r.w && wp.y >= r.y && wp.y <= r.y + r.h;
        if (inside && Math.hypot(pin.x - wp.x, pin.y - wp.y) * ed.zoom > 7) pin = null;
      }
      if (ed.tool === "wire" || pin) {
        if (pin) { ed.wireStart = { c: pin.c.id, p: pin.p.key }; ed.wirePreview = { x: wp.x, y: wp.y }; ed.drag = { kind: "wire" }; draw(); return; }
        if (ed.tool === "wire") return;
      }
      const c = hitComponent(wp.x, wp.y);
      if (c) {
        if (e.shiftKey) { if (ed.sel.has(c.id)) ed.sel.delete(c.id); else ed.sel.add(c.id); }
        else if (!ed.sel.has(c.id)) { ed.sel.clear(); ed.selWires.clear(); ed.sel.add(c.id); }
        ed.drag = { kind: "maybe-move", sx: wp.x, sy: wp.y, orig: [...ed.sel].map((id) => { const k = compById(id); return { id, x: k.x, y: k.y }; }), comp: c, moved: false, t0: Date.now() };
        draw();
        return;
      }
      const w = hitWire(wp.x, wp.y);
      if (w) { if (!e.shiftKey) { ed.sel.clear(); ed.selWires.clear(); } if (ed.selWires.has(w.id) && e.shiftKey) ed.selWires.delete(w.id); else ed.selWires.add(w.id); draw(); return; }
      // empty: marquee or pan on touch
      if (!e.shiftKey) { ed.sel.clear(); ed.selWires.clear(); }
      if (e.pointerType === "touch" && ed.tool === "select") ed.drag = { kind: "pan", sx: sp.x, sy: sp.y, panX: ed.panX, panY: ed.panY, clearSel: true };
      else ed.drag = { kind: "marquee", x0: wp.x, y0: wp.y, x1: wp.x, y1: wp.y };
      draw();
    });
    canvas.addEventListener("pointermove", (e) => {
      const sp = canvasPoint(e);
      if (ed.pointers.has(e.pointerId)) ed.pointers.set(e.pointerId, sp);
      const wp = toWorld(sp.x, sp.y);
      ed.hover = wp;
      if (ed.pinch && ed.pointers.size >= 2) {
        const pts = [...ed.pointers.values()];
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
        const nz = clamp(ed.pinch.zoom * (d / (ed.pinch.d || 1)), 0.3, 3);
        const wx = (ed.pinch.cx - ed.pinch.panX) / ed.pinch.zoom, wy = (ed.pinch.cy - ed.pinch.panY) / ed.pinch.zoom;
        ed.zoom = nz; ed.panX = cx - wx * nz; ed.panY = cy - wy * nz;
        draw(); return;
      }
      const dg = ed.drag;
      if (!dg) { if (ed.placing || ed.wireStart) draw(); return; }
      if (dg.kind === "pan") { ed.panX = dg.panX + (sp.x - dg.sx); ed.panY = dg.panY + (sp.y - dg.sy); draw(); return; }
      if (dg.kind === "wire") { ed.wirePreview = wp; draw(); return; }
      if (dg.kind === "marquee") { dg.x1 = wp.x; dg.y1 = wp.y; draw(); return; }
      if (dg.kind === "maybe-move" || dg.kind === "move") {
        const dx = wp.x - dg.sx, dy = wp.y - dg.sy;
        if (dg.kind === "maybe-move" && Math.hypot(dx, dy) > 4 / ed.zoom) { dg.kind = "move"; pushUndo(); }
        if (dg.kind === "move") {
          dg.moved = true;
          const gdx = Math.round(dx / GRID), gdy = Math.round(dy / GRID);
          dg.orig.forEach((o) => { const c = compById(o.id); if (c && !(c.props.locked && ed.challenge)) { c.x = o.x + gdx; c.y = o.y + gdy; } });
          draw();
        }
      }
    });
    const up = (e) => {
      ed.pointers.delete(e.pointerId);
      if (ed.pointers.size < 2) ed.pinch = null;
      const sp = canvasPoint(e);
      const wp = toWorld(sp.x, sp.y);
      const dg = ed.drag; ed.drag = null;
      if (!dg) return;
      if (dg.kind === "wire") {
        const pin = hitPin(wp.x, wp.y);
        if (pin && ed.wireStart) {
          const target = { c: pin.c.id, p: pin.p.key };
          if (!(target.c === ed.wireStart.c && target.p === ed.wireStart.p)) addWire(ed.wireStart, target);
          ed.wireStart = null;
        } else if (pin) ed.wireStart = { c: pin.c.id, p: pin.p.key };
        else ed.wireStart = null;
        ed.wirePreview = null;
        draw(); return;
      }
      if (dg.kind === "maybe-move") {
        const c = dg.comp;
        if (c && (c.type === "switch" || c.type === "hex" || c.type === "button")) toggleInteractive(c);
        else if (c && (c.type === "led" || c.type === "probe" || c.type === "buzzer")) openProps(c);
        draw(); return;
      }
      if (dg.kind === "move") {
        if (dg.comp && dg.comp.type === "button" && dg.comp.props.on) { dg.comp.props.on = false; afterInputChange(dg.comp); }
        saveSoon(); draw(); return;
      }
      if (dg.kind === "marquee") {
        const x0 = Math.min(dg.x0, dg.x1), x1 = Math.max(dg.x0, dg.x1), y0 = Math.min(dg.y0, dg.y1), y1 = Math.max(dg.y0, dg.y1);
        if (x1 - x0 > 3 || y1 - y0 > 3) {
          project.circuit.components.forEach((c) => { const r = compRect(c); if (r.x >= x0 && r.x + r.w <= x1 && r.y >= y0 && r.y + r.h <= y1) ed.sel.add(c.id); });
          project.circuit.wires.forEach((w) => { const pts = wirePoints(w); if (pts && pts.every((p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1)) ed.selWires.add(w.id); });
        }
        draw(); return;
      }
    };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", (e) => { ed.pointers.delete(e.pointerId); ed.drag = null; ed.wireStart = null; });
    canvas.addEventListener("dblclick", (e) => {
      const sp = canvasPoint(e); const wp = toWorld(sp.x, sp.y);
      const c = hitComponent(wp.x, wp.y);
      if (c) openProps(c);
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const sp = canvasPoint(e);
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      zoomAt(sp.x, sp.y, ed.zoom * factor);
    }, { passive: false });
    window.addEventListener("pointerup", (e) => {
      // release push buttons even if pointer left canvas
      let changed = false;
      project.circuit.components.forEach((c) => { if (c.type === "button" && c.props.on) { c.props.on = false; changed = true; const fc = Sim.comps.get(c.id); if (fc) scheduleEval(fc.id, Sim.time); } });
      if (changed) { settle(200); recordHistory(); draw(); drawWave(); }
      void e;
    });
  }
  function zoomAt(sx, sy, nz) {
    nz = clamp(nz, 0.25, 3);
    const wx = (sx - ed.panX) / ed.zoom, wy = (sy - ed.panY) / ed.zoom;
    ed.zoom = nz; ed.panX = sx - wx * nz; ed.panY = sy - wy * nz;
    draw();
  }
  function fitView() {
    const comps = project.circuit.components;
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!comps.length) { ed.zoom = 1; ed.panX = 40; ed.panY = 40; draw(); return; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    comps.forEach((c) => { const r = compRect(c); x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); });
    const pad = 50;
    const z = clamp(Math.min((W - pad * 2) / (x1 - x0 + 1), (H - pad * 2) / (y1 - y0 + 1)), 0.25, 1.6);
    ed.zoom = z;
    ed.panX = (W - (x1 - x0) * z) / 2 - x0 * z;
    ed.panY = (H - (y1 - y0) * z) / 2 - y0 * z;
    draw();
  }

  // ================= simulation controls =================
  let runTimer = null;
  let hz = 2;
  function hzFromSlider(v) { return +(0.5 * Math.pow(60, v / 100)).toFixed(2); }
  function setStatus(msg, cls) { const s = $("simStatus"); s.textContent = msg; s.className = "status" + (cls ? " " + cls : ""); }
  function updateTick() { $("tickOut").textContent = "T " + Sim.time; }

  function stepClock() {
    // advance one full clock cycle (2 half periods) or 20 ticks
    Sim.oscillating = false;
    const hasClock = Sim.flat.comps.some((c) => c.type === "clock");
    if (hasClock && !Sim.queue.some((e) => e.kind === "clock")) startClocks(Sim.time);
    advanceTicks(HALF * 2, true);
    if (!hasClock) { /* combinational settle */ }
    if (hasClock) stopClocksIfNotRunning();
    updateTick();
    if (Sim.oscillating) setStatus("Oscillation detected — combinational loop", "warn"); else setStatus("Stepped to tick " + Sim.time);
    draw(); drawWave();
  }
  function stopClocksIfNotRunning() { if (!Sim.running) stopClocks(); }
  function startRun() {
    if (Sim.running) return;
    Sim.running = true;
    Sim.oscillating = false;
    startClocks(Sim.time);
    $("runBtn").textContent = "❚❚ Pause"; $("runBtn").setAttribute("aria-pressed", "true");
    let last = performance.now();
    let acc = 0;
    const loop = (now) => {
      if (!Sim.running) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      acc += dt * hz * HALF * 2; // ticks
      const ticks = Math.floor(acc);
      if (ticks > 0) {
        acc -= ticks;
        advanceTicks(Math.min(ticks, 400), true);
        updateTick();
        draw(); drawWave();
        updateBuzzers();
        if (Sim.oscillating) setStatus("Oscillation detected — combinational loop", "warn");
      }
      runTimer = requestAnimationFrame(loop);
    };
    runTimer = requestAnimationFrame(loop);
    setStatus("Running at " + hz + " Hz");
  }
  function pauseRun() {
    Sim.running = false;
    if (runTimer) cancelAnimationFrame(runTimer);
    runTimer = null;
    stopClocks();
    $("runBtn").textContent = "▶ Run"; $("runBtn").setAttribute("aria-pressed", "false");
    updateBuzzers();
    setStatus("Paused at tick " + Sim.time);
  }
  function resetSim() {
    pauseRun();
    rebuildSim(false);
    Sim.history = [];
    recordHistory();
    updateTick();
    setStatus("Reset");
    draw(); drawWave();
  }

  // buzzer audio
  let audioCtx = null; const buzzNodes = new Map();
  function updateBuzzers() {
    const active = [];
    project.circuit.components.forEach((c) => { if (c.type === "buzzer") { const v = netOfPin(c.id, "in0"); if (v && v[0] === 1) active.push(c.id); } });
    if (!active.length && !buzzNodes.size) return;
    if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    buzzNodes.forEach((n, id) => { if (!active.includes(id)) { try { n.o.stop(); } catch (e) {} buzzNodes.delete(id); } });
    active.forEach((id) => {
      if (buzzNodes.has(id)) return;
      const o = audioCtx.createOscillator(); o.type = "square"; o.frequency.value = 880;
      const g = audioCtx.createGain(); g.gain.value = 0.05;
      o.connect(g); g.connect(audioCtx.destination); o.start();
      buzzNodes.set(id, { o, g });
    });
  }

  // ================= waveform =================
  function drawWave() {
    const c = $("waveCanvas");
    const w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#04080f"; g.fillRect(0, 0, w, h);
    const probes = Sim.probes;
    $("probeInfo").textContent = probes.length ? probes.length + "/" + maxProbes() + " channels · tick " + Sim.time : "No probes — use Probe and tap a wire";
    if (!probes.length) { g.fillStyle = "#8fa4c4"; g.font = "12px system-ui"; g.fillText("Tap 📈 Probe, then tap a wire, pin or component to trace it.", 10, 22); return; }
    const labelW = Math.min(110, Math.max(64, w * 0.22));
    const rows = probes.length;
    const rh = h / rows;
    // time window: show last N ticks
    const hist = Sim.history;
    const windowTicks = Math.max(80, Math.min(600, Math.round((w - labelW) / 3)));
    const tEnd = Math.max(Sim.time, windowTicks);
    const tStart = tEnd - windowTicks;
    const X_ = (t) => labelW + ((t - tStart) / windowTicks) * (w - labelW - 4);
    // clock grid: every half*2 ticks
    g.strokeStyle = "rgba(120,160,210,0.12)";
    for (let t = Math.ceil(tStart / (HALF * 2)) * HALF * 2; t <= tEnd; t += HALF * 2) { const x = X_(t); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    probes.forEach((p, i) => {
      const y0 = i * rh;
      g.fillStyle = p.color; g.font = "11px system-ui";
      const name = p.name.length > 14 ? p.name.slice(0, 13) + "…" : p.name;
      g.fillText((i + 1) + " " + name, 6, y0 + rh / 2 + 4);
      g.strokeStyle = "rgba(120,160,210,0.15)"; g.beginPath(); g.moveTo(0, y0 + rh); g.lineTo(w, y0 + rh); g.stroke();
      const top = y0 + rh * 0.2, bot = y0 + rh * 0.8;
      g.strokeStyle = p.color; g.lineWidth = 1.8;
      g.beginPath();
      let started = false;
      let prev = null;
      for (let k = 0; k < hist.length; k++) {
        const s = hist[k];
        const t = s.t;
        if (t < tStart && (k + 1 < hist.length && hist[k + 1].t < tStart)) continue;
        const v = s.vals[i];
        const x = X_(Math.max(t, tStart));
        if (v == null) continue;
        if (v.length > 1) continue;
        const y = v[0] === 1 ? top : v[0] === 0 ? bot : (top + bot) / 2;
        if (!started) { g.moveTo(x, y); started = true; }
        else { g.lineTo(x, prev); g.lineTo(x, y); }
        prev = y;
      }
      if (started) { g.lineTo(X_(Sim.time), prev); }
      g.stroke();
      // bus drawing
      const isBus = hist.some((s) => s.vals[i] && s.vals[i].length > 1);
      if (isBus) {
        for (let k = 0; k < hist.length; k++) {
          const s = hist[k];
          const t1 = k + 1 < hist.length ? hist[k + 1].t : Sim.time;
          if (t1 < tStart) continue;
          const v = s.vals[i]; if (!v) continue;
          const xa = X_(Math.max(s.t, tStart)), xb = X_(Math.min(t1, Sim.time));
          const unk = v.some((b) => b === X);
          g.fillStyle = unk ? "rgba(255,179,71,0.25)" : "rgba(92,200,255,0.22)";
          g.fillRect(xa, top, Math.max(1, xb - xa), bot - top);
          g.strokeStyle = p.color; g.strokeRect(xa, top, Math.max(1, xb - xa), bot - top);
          if (xb - xa > 14) { g.fillStyle = "#e6f0ff"; g.font = "10px ui-monospace, monospace"; const num = unk ? "X" : v.reduce((a, b, j) => a + (b << j), 0).toString(16).toUpperCase(); g.fillText(num, xa + 3, (top + bot) / 2 + 3); }
        }
      }
    });
    // current time cursor
    g.strokeStyle = "rgba(255,255,255,0.5)"; g.beginPath(); g.moveTo(X_(Sim.time), 0); g.lineTo(X_(Sim.time), h); g.stroke();
  }

  // ================= circuit builder helpers (examples & challenges) =================
  function builder() {
    const cir = emptyCircuit();
    const refs = {};
    const api = {
      cir, refs,
      add(key, type, x, y, props, label) { const c = makeComponent(type, x, y, props); if (label) c.label = label; cir.components.push(c); refs[key] = c; return c; },
      wire(a, b) {
        const [ak, ap] = a.split("."); const [bk, bp] = b.split(".");
        const ca = refs[ak], cb = refs[bk];
        const pa = pinsOf(ca).find((p) => p.name === ap || p.key === ap);
        const pb = pinsOf(cb).find((p) => p.name === bp || p.key === bp);
        if (!pa || !pb) { console.warn("bad wire", a, b); return; }
        let from = { c: ca.id, p: pa.key }, to = { c: cb.id, p: pb.key };
        if (pa.dir === "in" && pb.dir === "out") { from = { c: cb.id, p: pb.key }; to = { c: ca.id, p: pa.key }; }
        cir.wires.push({ id: uid(), from, to });
      },
    };
    return api;
  }

  // Challenge definitions. ports: fixed inputs/outputs placed on the canvas.
  // tests: combinational: {in:{A:1}, out:{S:1}} ; sequential: steps [{in:{}, clk:1, out:{}}]
  const CHALLENGES = [
    { id: "not", title: "1 · Inverter", free: true, desc: "Make output Y the opposite of input A using a single NOT gate.", hint: "Place a NOT gate between A and Y.",
      inputs: ["A"], outputs: ["Y"], par: 1, tests: [0, 1].map((a) => ({ in: { A: a }, out: { Y: a ? 0 : 1 } })) },
    { id: "and", title: "2 · AND from NANDs", free: true, desc: "Build an AND gate using only NAND gates.", hint: "NAND followed by a NAND with both inputs tied together inverts it.", only: ["nand"],
      inputs: ["A", "B"], outputs: ["Y"], par: 2, tests: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => ({ in: { A: a, B: b }, out: { Y: a & b } })) },
    { id: "or", title: "3 · OR from NORs", free: true, desc: "Build an OR gate using only NOR gates.", hint: "NOR the inputs, then invert the result with another NOR.", only: ["nor"],
      inputs: ["A", "B"], outputs: ["Y"], par: 2, tests: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => ({ in: { A: a, B: b }, out: { Y: a | b } })) },
    { id: "xor", title: "4 · XOR from basic gates", free: true, desc: "Build XOR using AND, OR and NOT gates only.", hint: "Y = (A OR B) AND NOT (A AND B).", only: ["and", "or", "not", "nand", "nor"],
      inputs: ["A", "B"], outputs: ["Y"], par: 4, tests: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => ({ in: { A: a, B: b }, out: { Y: a ^ b } })) },
    { id: "halfadder", title: "5 · Half Adder", free: true, desc: "Add two bits A and B. S is the sum bit, C is the carry.", hint: "S = A XOR B, C = A AND B.",
      inputs: ["A", "B"], outputs: ["S", "C"], par: 2, tests: [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => ({ in: { A: a, B: b }, out: { S: a ^ b, C: a & b } })) },
    { id: "fulladder", title: "6 · Full Adder", desc: "Add A, B and carry-in Cin. Produce sum S and carry-out Cout.", hint: "Two half adders plus an OR gate.",
      inputs: ["A", "B", "Cin"], outputs: ["S", "Cout"], par: 5, tests: (() => { const t = []; for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = (i >> 2) & 1; const s = a + b + c; t.push({ in: { A: a, B: b, Cin: c }, out: { S: s & 1, Cout: s >> 1 } }); } return t; })() },
    { id: "mux2", title: "7 · 2-to-1 Multiplexer", desc: "Y follows A when S = 0 and B when S = 1. Use gates only.", hint: "Y = (A AND NOT S) OR (B AND S).", only: ["and", "or", "not", "nand", "nor"],
      inputs: ["A", "B", "S"], outputs: ["Y"], par: 4, tests: (() => { const t = []; for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, s = (i >> 2) & 1; t.push({ in: { A: a, B: b, S: s }, out: { Y: s ? b : a } }); } return t; })() },
    { id: "mux4", title: "8 · 4-to-1 Multiplexer", desc: "Route one of D0–D3 to Y using select bits S0 (low) and S1 (high).", hint: "Use three 2-to-1 muxes or AND/OR decode logic.",
      inputs: ["D0", "D1", "D2", "D3", "S0", "S1"], outputs: ["Y"], par: 3, tests: (() => { const t = []; for (let i = 0; i < 64; i++) { const d = [i & 1, (i >> 1) & 1, (i >> 2) & 1, (i >> 3) & 1]; const s0 = (i >> 4) & 1, s1 = (i >> 5) & 1; t.push({ in: { D0: d[0], D1: d[1], D2: d[2], D3: d[3], S0: s0, S1: s1 }, out: { Y: d[s0 + 2 * s1] } }); } return t; })() },
    { id: "cmp2", title: "9 · 2-Bit Comparator", desc: "Compare A1A0 with B1B0. EQ = 1 when equal, GT = 1 when A > B.", hint: "Bits are equal when XNOR is 1.",
      inputs: ["A1", "A0", "B1", "B0"], outputs: ["EQ", "GT"], par: 8, tests: (() => { const t = []; for (let i = 0; i < 16; i++) { const a0 = i & 1, a1 = (i >> 1) & 1, b0 = (i >> 2) & 1, b1 = (i >> 3) & 1; const A = a1 * 2 + a0, B = b1 * 2 + b0; t.push({ in: { A1: a1, A0: a0, B1: b1, B0: b0 }, out: { EQ: A === B ? 1 : 0, GT: A > B ? 1 : 0 } }); } return t; })() },
    { id: "srlatch", title: "10 · SR Latch from NOR gates", desc: "Build a NOR-based SR latch. Q should set when S = 1 and reset when R = 1, holding otherwise.", hint: "Cross-couple two NOR gates.", only: ["nor"],
      inputs: ["S", "R"], outputs: ["Q"], par: 2, seq: [
        { in: { S: 0, R: 1 }, out: { Q: 0 } }, { in: { S: 0, R: 0 }, out: { Q: 0 } }, { in: { S: 1, R: 0 }, out: { Q: 1 } }, { in: { S: 0, R: 0 }, out: { Q: 1 } },
        { in: { S: 0, R: 1 }, out: { Q: 0 } }, { in: { S: 1, R: 0 }, out: { Q: 1 } }, { in: { S: 0, R: 0 }, out: { Q: 1 } }] },
    { id: "toggle", title: "11 · Toggle Flip-Flop", desc: "CLK is pulsed by the grader. Q must toggle on every rising clock edge.", hint: "Feed Q̅ back into D of a D flip-flop, or tie J = K = 1.",
      inputs: ["CLK"], outputs: ["Q"], par: 1, clocked: true, seq: (() => { const t = []; let q = 0; for (let i = 0; i < 6; i++) { q = 1 - q; t.push({ in: {}, pulse: true, out: { Q: q } }); } return t; })() },
    { id: "parity", title: "12 · Even Parity Checker", desc: "P = 1 when an even number of A, B, C, D are 1 (including zero).", hint: "XOR all inputs, then invert.",
      inputs: ["A", "B", "C", "D"], outputs: ["P"], par: 4, tests: (() => { const t = []; for (let i = 0; i < 16; i++) { const a = i & 1, b = (i >> 1) & 1, c = (i >> 2) & 1, d = (i >> 3) & 1; t.push({ in: { A: a, B: b, C: c, D: d }, out: { P: (a ^ b ^ c ^ d) ? 0 : 1 } }); } return t; })() },
    { id: "majority", title: "13 · Majority Voter", desc: "M = 1 when at least two of A, B, C are 1.", hint: "OR together the three pairwise ANDs.",
      inputs: ["A", "B", "C"], outputs: ["M"], par: 4, tests: (() => { const t = []; for (let i = 0; i < 8; i++) { const a = i & 1, b = (i >> 1) & 1, c = (i >> 2) & 1; t.push({ in: { A: a, B: b, C: c }, out: { M: a + b + c >= 2 ? 1 : 0 } }); } return t; })() },
    { id: "seg7", title: "14 · 7-Segment Decoder (1 digit)", desc: "Drive segments a–g for the digit given by B1B0 (0–3). Segment a is the top, then clockwise, g is the middle.", hint: "Digit 0 lights a–f; 1 lights b,c; 2 lights a,b,g,e,d; 3 lights a,b,g,c,d.",
      inputs: ["B1", "B0"], outputs: ["a", "b", "c", "d", "e", "f", "g"], par: 8, tests: (() => { const t = []; for (let i = 0; i < 4; i++) { const b0 = i & 1, b1 = (i >> 1) & 1; const segs = SEG_MAP[i]; const out = {}; "abcdefg".split("").forEach((s) => { out[s] = segs.includes(s) ? 1 : 0; }); t.push({ in: { B1: b1, B0: b0 }, out }); } return t; })() },
    { id: "traffic", title: "15 · Traffic Light Controller", desc: "A 2-bit counter drives a traffic light. With state Q1Q0: 00 → Green, 01 → Yellow, 10 → Red, 11 → Red. Build the next-state / output logic so the lights follow the clock.", hint: "Use a counter or two toggle flip-flops, then decode: G = NOT Q1 AND NOT Q0, Y = NOT Q1 AND Q0, R = Q1.",
      inputs: ["CLK"], outputs: ["R", "Y", "G"], par: 6, clocked: true, seq: (() => { const t = []; for (let i = 0; i < 8; i++) { const s = (i + 1) % 4; t.push({ in: {}, pulse: true, out: { G: s === 0 ? 1 : 0, Y: s === 1 ? 1 : 0, R: s >= 2 ? 1 : 0 } }); } return t; })() },
    { id: "counter2", title: "16 · 2-Bit Ripple Counter", desc: "Q0 toggles every clock pulse, Q1 toggles every two pulses, counting 0→1→2→3→0.", hint: "Two toggle flip-flops: the second is clocked by Q̅0.",
      inputs: ["CLK"], outputs: ["Q0", "Q1"], par: 2, clocked: true, seq: (() => { const t = []; for (let i = 0; i < 8; i++) { const n = (i + 1) % 4; t.push({ in: {}, pulse: true, out: { Q0: n & 1, Q1: n >> 1 } }); } return t; })() },
  ];

  function challengeCircuit(ch) {
    const b = builder();
    ch.inputs.forEach((n, i) => {
      const type = n === "CLK" && ch.clocked ? "clock" : "switch";
      const c = b.add("in_" + n, type, 2, 2 + i * 4, {}, n);
      c.props.locked = true; c.props.port = "in";
    });
    ch.outputs.forEach((n, i) => {
      const c = b.add("out_" + n, "led", 30, 2 + i * 4, { color: "#3ef0c8" }, n);
      c.props.locked = true; c.props.port = "out";
    });
    return b.cir;
  }

  // ================= examples =================
  function exampleRippleAdder() {
    const b = builder();
    for (let i = 0; i < 4; i++) b.add("a" + i, "switch", 1, 1 + i * 3, { on: i === 0 || i === 2 }, "A" + i);
    for (let i = 0; i < 4; i++) b.add("b" + i, "switch", 1, 14 + i * 3, { on: i === 1 }, "B" + i);
    for (let i = 0; i < 4; i++) b.add("fa" + i, "fadd", 10, 2 + i * 6);
    for (let i = 0; i < 4; i++) b.add("s" + i, "led", 20, 2 + i * 6, { color: "#3ef0c8" }, "S" + i);
    b.add("cout", "led", 20, 26, { color: "#ffd166" }, "Cout");
    for (let i = 0; i < 4; i++) { b.wire("a" + i + ".Q", "fa" + i + ".A"); b.wire("b" + i + ".Q", "fa" + i + ".B"); b.wire("fa" + i + ".S", "s" + i + ".A"); }
    b.wire("fa0.Cout", "fa1.Cin"); b.wire("fa1.Cout", "fa2.Cin"); b.wire("fa2.Cout", "fa3.Cin"); b.wire("fa3.Cout", "cout.A");
    // Cin of fa0 left low (unconnected = X) -> tie to a switch off
    b.add("cin", "switch", 1, 27, {}, "Cin"); b.wire("cin.Q", "fa0.Cin");
    return b.cir;
  }
  function exampleCounter7seg() {
    const b = builder();
    b.add("clk", "clock", 1, 3, {}, "CLK");
    b.add("rst", "switch", 1, 7, {}, "RST");
    b.add("en", "switch", 1, 11, { on: true }, "EN");
    b.add("cnt", "counter", 8, 4);
    b.add("seg", "seg7", 17, 3, {}, "HEX");
    b.add("bin", "bin4", 17, 11);
    b.wire("clk.CLK", "cnt.CLK"); b.wire("rst.Q", "cnt.RST"); b.wire("en.Q", "cnt.EN");
    b.wire("cnt.Q", "seg.D"); b.wire("cnt.Q", "bin.D");
    return b.cir;
  }
  function exampleRing() {
    const b = builder();
    b.add("n1", "not", 4, 4, { delay: 1 });
    b.add("n2", "not", 11, 4, { delay: 1 });
    b.add("n3", "not", 18, 4, { delay: 1 });
    b.add("p", "probe", 25, 5, {}, "RING");
    b.wire("n1.Y", "n2.A"); b.wire("n2.Y", "n3.A"); b.wire("n3.Y", "n1.A"); b.wire("n3.Y", "p.A");
    return b.cir;
  }
  function exampleTraffic() {
    const b = builder();
    b.add("clk", "clock", 1, 4, {}, "CLK");
    b.add("rst", "switch", 1, 9, {}, "RST");
    b.add("cnt", "counter", 7, 4);
    b.add("sp", "splitter", 15, 4);
    b.add("nr1", "not", 20, 2);
    b.add("nr0", "not", 20, 6);
    b.add("g", "and", 26, 2);
    b.add("y", "and", 26, 6);
    b.add("lr", "led", 33, 1, { color: "#ff4d5e" }, "RED");
    b.add("ly", "led", 33, 6, { color: "#ffd166" }, "YELLOW");
    b.add("lg", "led", 33, 11, { color: "#3ef0c8" }, "GREEN");
    b.wire("clk.CLK", "cnt.CLK"); b.wire("rst.Q", "cnt.RST");
    b.add("en", "switch", 1, 13, { on: true }, "EN"); b.wire("en.Q", "cnt.EN");
    b.wire("cnt.Q", "sp.D");
    b.wire("sp.0", "nr0.A"); b.wire("sp.1", "nr1.A");
    b.wire("nr1.Y", "g.A"); b.wire("nr0.Y", "g.B");
    b.wire("nr1.Y", "y.A"); b.wire("sp.0", "y.B");
    b.wire("g.Y", "lg.A"); b.wire("y.Y", "ly.A"); b.wire("sp.1", "lr.A");
    return b.cir;
  }
  function exampleAlu() {
    const b = builder();
    b.add("a", "switch", 1, 2, { on: true }, "A");
    b.add("bb", "switch", 1, 6, { on: true }, "B");
    b.add("s0", "switch", 1, 11, {}, "S0");
    b.add("s1", "switch", 1, 15, {}, "S1");
    b.add("and", "and", 7, 1);
    b.add("or", "or", 7, 5);
    b.add("xor", "xor", 7, 9);
    b.add("not", "not", 7, 13);
    b.add("m0", "merger", 14, 3);
    b.add("m1", "merger", 14, 11);
    b.add("sel", "merger", 14, 18);
    b.add("mux", "mux4", 20, 6);
    b.add("y", "led", 27, 8, { color: "#3ef0c8" }, "Y");
    b.wire("a.Q", "and.A"); b.wire("bb.Q", "and.B");
    b.wire("a.Q", "or.A"); b.wire("bb.Q", "or.B");
    b.wire("a.Q", "xor.A"); b.wire("bb.Q", "xor.B");
    b.wire("a.Q", "not.A");
    b.wire("and.Y", "m0.0"); b.wire("or.Y", "m0.1");
    b.wire("xor.Y", "m1.0"); b.wire("not.Y", "m1.1");
    // combine into 4-bit: use merger with 4 inputs -> need one merger
    // Simpler: connect m0 and m1? mux4 select is 2-bit. Build select bus from s0,s1 via merger
    b.wire("s0.Q", "sel.0"); b.wire("s1.Q", "sel.1");
    b.wire("sel.D", "mux.S");
    b.wire("and.Y", "mux.D0"); b.wire("or.Y", "mux.D1"); b.wire("xor.Y", "mux.D2"); b.wire("not.Y", "mux.D3");
    b.wire("mux.Y", "y.A");
    // remove unused mergers m0, m1
    b.cir.components = b.cir.components.filter((c) => c !== b.refs.m0 && c !== b.refs.m1);
    return b.cir;
  }
  function exampleLatch() {
    const b = builder();
    b.add("s", "switch", 1, 2, {}, "S");
    b.add("r", "switch", 1, 8, {}, "R");
    b.add("n1", "nor", 8, 2);
    b.add("n2", "nor", 8, 8);
    b.add("q", "led", 16, 3, { color: "#3ef0c8" }, "Q");
    b.add("nq", "led", 16, 9, { color: "#ffd166" }, "Q̅");
    b.wire("s.Q", "n1.A"); b.wire("r.Q", "n2.B");
    b.wire("n1.Y", "n2.A"); b.wire("n2.Y", "n1.B");
    b.wire("n2.Y", "q.A"); b.wire("n1.Y", "nq.A");
    return b.cir;
  }
  const EXAMPLES = [
    { id: "ripple", name: "4-Bit Ripple Adder", desc: "Four full adders chained by carry", build: exampleRippleAdder },
    { id: "counter", name: "Binary Counter + 7-Segment", desc: "Clocked 4-bit counter driving a hex display", build: exampleCounter7seg },
    { id: "ring", name: "Ring Oscillator", desc: "Three inverters in a loop (use Step / Run)", build: exampleRing },
    { id: "traffic", name: "Traffic Light Controller", desc: "Counter + decode logic for R / Y / G", build: exampleTraffic },
    { id: "alu", name: "ALU Slice", desc: "AND / OR / XOR / NOT selected by a 4-to-1 mux", build: exampleAlu },
    { id: "latch", name: "Memory Latch", desc: "Cross-coupled NOR SR latch", build: exampleLatch },
  ];

  // ================= truth table & expressions =================
  function circuitInputs() { return project.circuit.components.filter((c) => isInputType(c.type) && c.type !== "clock"); }
  function circuitOutputs() { return project.circuit.components.filter((c) => isOutputType(c.type) && c.type !== "probe" || c.type === "probe"); }
  function inputBits(c) { return c.type === "hex" ? 4 : 1; }
  function outputBits(c) { return c.type === "seg7" || c.type === "bin4" ? 4 : (c.type === "probe" ? ((netOfPin(c.id, "in0") || [0]).length) : 1); }

  function setInputValue(c, value) {
    if (c.type === "hex") c.props.value = value & 15; else c.props.on = !!value;
    const fc = Sim.comps.get(c.id); if (fc) { fc.props = c.props; scheduleEval(fc.id, Sim.time); }
  }
  function readOutputValue(c) {
    const ps = pinsOf(c);
    const p = ps.find((q) => q.dir === "in");
    if (!p) return null;
    return netOfPin(c.id, p.key);
  }
  function fmtVal(v) {
    if (!v) return "X";
    if (v.some((b) => b === X)) return "X";
    if (v.length === 1) return String(v[0]);
    return v.reduce((a, b, i) => a + (b << i), 0).toString(16).toUpperCase();
  }

  function computeTruthTable(maxInputs) {
    const ins = circuitInputs();
    const outs = circuitOutputs();
    const bits = ins.reduce((a, c) => a + inputBits(c), 0);
    if (!ins.length || !outs.length) return { error: "Add at least one input (switch, button or hex constant) and one output (LED, display, readout or probe)." };
    if (bits > maxInputs) return { error: "This circuit has " + bits + " input bits. " + (maxInputs < 6 ? "The free tier evaluates up to " + maxInputs + " input bits — Pro evaluates up to 6." : "Truth tables support up to 6 input bits."), pro: maxInputs < 6 && bits <= 6 };
    const savedInputs = ins.map((c) => ({ c, on: c.props.on, value: c.props.value }));
    const saved = snapshotState();
    const rows = [];
    const n = 1 << bits;
    for (let i = 0; i < n; i++) {
      rebuildSim(false);
      let bit = bits - 1;
      const inVals = [];
      ins.forEach((c) => {
        const w = inputBits(c);
        let v = 0;
        for (let k = w - 1; k >= 0; k--) { v = (v << 1) | ((i >> bit) & 1); bit--; }
        setInputValue(c, v);
        if (w === 4) inVals.push(v.toString(16).toUpperCase()); else inVals.push(String(v));
      });
      runQueue(Sim.time + 500);
      const outVals = outs.map((c) => fmtVal(readOutputValue(c)));
      rows.push({ in: inVals, out: outVals });
    }
    savedInputs.forEach((s) => { s.c.props.on = s.on; s.c.props.value = s.value; });
    rebuildSim(false);
    restoreState(saved);
    runQueue(Sim.time + 500);
    const inNames = [];
    ins.forEach((c) => { const nm = compName(c); if (inputBits(c) === 4) inNames.push(nm + "[3:0]"); else inNames.push(nm); });
    const exprNames = inNames.map((nm, i) => (/\s/.test(nm) || inNames.indexOf(nm) !== i ? String.fromCharCode(65 + (i % 26)) + (i >= 26 ? String(Math.floor(i / 26)) : "") : nm));
    const outNames = outs.map((c) => compName(c));
    return { rows, inNames, exprNames, outNames, outs, ins, bits };
  }

  // Quine–McCluskey minimization for SOP expression
  function minimizeSOP(minterms, dontcares, n) {
    if (!minterms.length) return "0";
    if (minterms.length + dontcares.length === (1 << n)) return "1";
    const all = minterms.concat(dontcares);
    let groups = all.map((m) => ({ bits: m.toString(2).padStart(n, "0"), cover: [m] }));
    const primes = [];
    while (groups.length) {
      const used = new Set();
      const next = new Map();
      for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i], b = groups[j];
        let diff = 0, pos = -1;
        for (let k = 0; k < n; k++) if (a.bits[k] !== b.bits[k]) { diff++; pos = k; }
        if (diff === 1) {
          used.add(i); used.add(j);
          const nb = a.bits.slice(0, pos) + "-" + a.bits.slice(pos + 1);
          if (!next.has(nb)) next.set(nb, { bits: nb, cover: [...new Set(a.cover.concat(b.cover))] });
        }
      }
      groups.forEach((g, i) => { if (!used.has(i)) primes.push(g); });
      groups = [...next.values()];
    }
    // greedy cover
    const remaining = new Set(minterms);
    const chosen = [];
    const covers = (p, m) => { const s = m.toString(2).padStart(n, "0"); for (let k = 0; k < n; k++) if (p.bits[k] !== "-" && p.bits[k] !== s[k]) return false; return true; };
    while (remaining.size) {
      let best = null, bestCount = 0;
      primes.forEach((p) => { let cnt = 0; remaining.forEach((m) => { if (covers(p, m)) cnt++; }); if (cnt > bestCount || (cnt === bestCount && best && cnt > 0 && p.bits.split("-").length < best.bits.split("-").length)) { best = p; bestCount = cnt; } });
      if (!best) break;
      chosen.push(best);
      remaining.forEach((m) => { if (covers(best, m)) remaining.delete(m); });
    }
    return chosen;
  }
  function sopString(minterms, n, names) {
    const primes = minimizeSOP(minterms, [], n);
    if (typeof primes === "string") return primes;
    return primes.map((p) => {
      let s = "";
      for (let k = 0; k < n; k++) { if (p.bits[k] === "-") continue; s += names[k] + (p.bits[k] === "0" ? "̅" : ""); }
      return s || "1";
    }).join(" + ");
  }

  function showTruthTable() {
    const maxInputs = isPro() ? 6 : 3;
    const res = computeTruthTable(maxInputs);
    const m = $("truthModal").querySelector(".modal");
    let html = '<div class="modal-head"><h3 id="truthTitle">Truth Table &amp; Boolean Analyzer</h3><button class="icon-btn" type="button" data-close="truthModal" aria-label="Close">✕</button></div>';
    if (res.error) {
      html += '<p>' + res.error + '</p>' + (res.pro ? '<button class="btn btn-primary" id="ttPro" type="button">Unlock 6-input tables with Pro</button>' : "");
    } else {
      html += '<div class="tt-wrap"><table class="tt"><thead><tr>' + res.inNames.map((n) => "<th>" + esc(n) + "</th>").join("") + res.outNames.map((n) => '<th class="out">' + esc(n) + "</th>").join("") + "</tr></thead><tbody>";
      res.rows.forEach((r) => { html += "<tr>" + r.in.map((v) => '<td class="' + (v !== "0" ? "hi" : "") + '">' + v + "</td>").join("") + r.out.map((v) => '<td class="out ' + (v !== "0" ? "hi" : "") + '">' + v + "</td>").join("") + "</tr>"; });
      html += "</tbody></table></div>";
      // expressions for single-bit outputs, single-bit inputs
      const singleIns = res.ins.every((c) => inputBits(c) === 1);
      if (singleIns) {
        html += "<h4>Minimized sum-of-products</h4>";
        res.outs.forEach((c, oi) => {
          if (outputBits(c) !== 1) return;
          const mins = [], xs = [];
          res.rows.forEach((r, i) => { const v = r.out[oi]; if (v === "1") mins.push(i); else if (v === "X") xs.push(i); });
          if (xs.length) { html += '<div class="expr">' + esc(res.outNames[oi]) + " = (contains undefined X values)</div>"; return; }
          html += '<div class="expr">' + esc(res.outNames[oi]) + " = " + esc(sopString(mins, res.bits, res.exprNames)) + "</div>";
        });
      }
      const seq = project.circuit.components.some((c) => ["sr", "dff", "jkff", "counter", "register", "clock"].includes(c.type));
      if (seq) html += '<p class="muted small">Note: this circuit contains sequential elements or clocks, so the table reflects the state reached after reset for each input combination.</p>';
      html += '<p class="muted small">' + res.rows.length + " rows · " + res.bits + " input bits · limit " + maxInputs + " bits" + (isPro() ? "" : " (Pro: 6)") + "</p>";
    }
    m.innerHTML = html;
    const pb = $("ttPro"); if (pb) pb.addEventListener("click", () => { closeModal("truthModal"); openPaywall("Truth tables up to 6 inputs"); });
    openModal("truthModal");
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch])); }

  // ================= challenge grading =================
  function findPort(label, dir) {
    return project.circuit.components.find((c) => c.label === label && c.props.port === dir);
  }
  function setSimInput(c, v) {
    if (c.type === "clock") { const fc = Sim.comps.get(c.id); if (fc) { fc.state.v = v; scheduleEval(fc.id, Sim.time); } c.props.on = !!v; }
    else setInputValue(c, v);
  }
  function settleAll() { runQueue(Sim.time + 400); }
  function outBit(c) { const v = readOutputValue(c); if (!v) return X; return v[0]; }

  function gradeChallenge(ch) {
    const backup = snapshot();
    const inputComps = {}, outputComps = {};
    const missing = [];
    ch.inputs.forEach((n) => { const c = findPort(n, "in"); if (c) inputComps[n] = c; else missing.push(n); });
    ch.outputs.forEach((n) => { const c = findPort(n, "out"); if (c) outputComps[n] = c; else missing.push(n); });
    if (missing.length) return { pass: false, msg: "Missing fixed ports: " + missing.join(", ") + ". Restart the challenge to restore them." };
    if (ch.only) {
      const bad = project.circuit.components.filter((c) => !c.props.port && !ch.only.includes(c.type) && c.type !== "probe");
      if (bad.length) return { pass: false, msg: "Only these parts are allowed here: " + ch.only.map((t) => LIB[t].name).join(", ") + "." };
    }
    const failures = [];
    let total = 0, passed = 0;
    pauseRun();
    const resetAll = () => { rebuildSim(false); stopClocks(); };
    if (!ch.seq) {
      ch.tests.forEach((t, idx) => {
        resetAll();
        Object.keys(t.in).forEach((k) => setSimInput(inputComps[k], t.in[k]));
        settleAll();
        let ok = true;
        const got = {};
        Object.keys(t.out).forEach((k) => { const v = outBit(outputComps[k]); got[k] = v; if (v !== t.out[k]) ok = false; });
        total++; if (ok) passed++;
        else if (failures.length < 6) failures.push("Test " + (idx + 1) + ": " + Object.keys(t.in).map((k) => k + "=" + t.in[k]).join(" ") + " → expected " + Object.keys(t.out).map((k) => k + "=" + t.out[k]).join(" ") + ", got " + Object.keys(got).map((k) => k + "=" + (got[k] === X ? "X" : got[k])).join(" "));
      });
    } else {
      resetAll();
      // initial inputs low
      ch.inputs.forEach((n) => setSimInput(inputComps[n], 0));
      settleAll();
      ch.seq.forEach((st, idx) => {
        if (st.pulse) {
          setSimInput(inputComps.CLK, 1); settleAll();
          setSimInput(inputComps.CLK, 0); settleAll();
        } else {
          Object.keys(st.in).forEach((k) => setSimInput(inputComps[k], st.in[k]));
          settleAll();
        }
        let ok = true; const got = {};
        Object.keys(st.out).forEach((k) => { const v = outBit(outputComps[k]); got[k] = v; if (v !== st.out[k]) ok = false; });
        total++; if (ok) passed++;
        else if (failures.length < 6) failures.push("Step " + (idx + 1) + (st.pulse ? " (after clock pulse)" : ": " + Object.keys(st.in).map((k) => k + "=" + st.in[k]).join(" ")) + " → expected " + Object.keys(st.out).map((k) => k + "=" + st.out[k]).join(" ") + ", got " + Object.keys(got).map((k) => k + "=" + (got[k] === X ? "X" : got[k])).join(" "));
      });
    }
    rebuildSim(false);
    void backup;
    const pass = passed === total;
    const used = project.circuit.components.filter((c) => !c.props.port).length;
    let stars = 0;
    if (pass) stars = used <= ch.par ? 3 : used <= ch.par + 3 ? 2 : 1;
    return { pass, passed, total, failures, stars, used };
  }

  function startChallenge(id) {
    const ch = CHALLENGES.find((c) => c.id === id);
    if (!ch) return;
    if (!ch.free && !isPro()) { openPaywall(ch.title); return; }
    pauseRun();
    if (!ed.challenge && project.circuit.components.length) ed.sandboxBackup = clone({ circuit: project.circuit, name: project.name, library: project.library });
    ed.challenge = ch;
    project.circuit = challengeCircuit(ch);
    project.name = ch.title;
    $("circuitName").value = project.name;
    ed.undo = []; ed.redo = []; ed.sel.clear(); ed.selWires.clear();
    Sim.probes = [];
    setMode("challenge");
    rebuildSim(false);
    $("chTitle").textContent = ch.title;
    $("chDesc").textContent = ch.desc + (ch.only ? " Allowed parts: " + ch.only.map((t) => LIB[t].name).join(", ") + "." : "");
    $("chStars").textContent = starStr(progress[ch.id] || 0);
    $("chResult").hidden = true;
    renderPalette(); fitView(); updateUndoButtons(); saveSoon();
  }
  function starStr(n) { return "★★★".slice(0, n) + "☆☆☆".slice(0, 3 - n); }
  function exitChallenge() {
    ed.challenge = null;
    if (ed.sandboxBackup) { project.circuit = ed.sandboxBackup.circuit; project.name = ed.sandboxBackup.name; project.library = ed.sandboxBackup.library || project.library; ed.sandboxBackup = null; }
    else { project.circuit = emptyCircuit(); project.name = "Untitled circuit"; }
    $("circuitName").value = project.name;
    setMode("sandbox");
    rebuildSim(false); renderPalette(); fitView(); saveSoon();
  }
  function setMode(m) {
    document.querySelectorAll("#modeSeg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
    $("challengeBar").hidden = m !== "challenge";
    setTimeout(resizeCanvas, 0);
  }
  function checkChallenge() {
    const ch = ed.challenge; if (!ch) return;
    const r = gradeChallenge(ch);
    const box = $("chResult");
    box.hidden = false;
    if (r.pass) {
      progress[ch.id] = Math.max(progress[ch.id] || 0, r.stars);
      try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch (e) {}
      $("chStars").textContent = starStr(progress[ch.id]);
      box.className = "ch-result pass";
      box.innerHTML = "<b>Passed!</b> " + r.passed + "/" + r.total + " tests · " + starStr(r.stars) + " · " + r.used + " parts used (3★ target: " + ch.par + ")";
      const idx = CHALLENGES.indexOf(ch);
      if (idx + 1 < CHALLENGES.length) box.innerHTML += ' <button class="btn mini" id="chNextBtn" type="button">Next challenge ›</button>';
      const nb = $("chNextBtn"); if (nb) nb.addEventListener("click", () => startChallenge(CHALLENGES[idx + 1].id));
    } else {
      box.className = "ch-result fail";
      box.innerHTML = "<b>Not yet.</b> " + (r.total ? r.passed + "/" + r.total + " tests passed." : esc(r.msg || "")) + (r.failures ? "<br>" + r.failures.map(esc).join("<br>") : "");
    }
    draw();
    return r;
  }

  // ================= custom IC packaging =================
  function packageIC(name) {
    const cir = project.circuit;
    const ins = cir.components.filter((c) => isInputType(c.type));
    const outs = cir.components.filter((c) => isOutputType(c.type));
    if (!ins.length || !outs.length) { toast("An IC needs at least one input component and one output component"); return null; }
    const def = {
      id: uid(), name: name || "IC" + (project.library.length + 1),
      inputs: ins.map((c, i) => ({ name: c.label || "I" + i, w: c.type === "hex" ? 4 : 1 })),
      outputs: outs.map((c, i) => ({ name: c.label || "O" + i, w: c.type === "seg7" || c.type === "bin4" ? 4 : 1 })),
      circuit: clone(cir),
    };
    pushUndo();
    project.library.push(def);
    renderPalette(); saveSoon();
    return def;
  }

  // ================= SVG export =================
  function exportSVG() {
    const comps = project.circuit.components;
    if (!comps.length) { toast("Nothing to export"); return null; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    comps.forEach((c) => { const r = compRect(c); x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h); });
    project.circuit.wires.forEach((w) => { const pts = wirePoints(w); if (pts) pts.forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }); });
    const pad = 40;
    x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + x0 + " " + y0 + " " + (x1 - x0) + " " + (y1 - y0) + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" font-family="system-ui, sans-serif">');
    parts.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + (x1 - x0) + '" height="' + (y1 - y0) + '" fill="#08101c"/>');
    parts.push('<text x="' + (x0 + 10) + '" y="' + (y0 + 20) + '" fill="#8fa4c4" font-size="12">' + esc(project.name) + " · LogicBench by Jonidge</text>");
    project.circuit.wires.forEach((w) => {
      const pts = wirePoints(w); if (!pts) return;
      const ni = Sim.pinNet.get(pk(w.from.c, w.from.p));
      const v = ni == null ? null : Sim.netVal[ni];
      parts.push('<polyline fill="none" stroke="' + valColor(v, ni != null && Sim.nets[ni].width > 1) + '" stroke-width="' + (ni != null && Sim.nets[ni].width > 1 ? 4 : 2.2) + '" stroke-linejoin="round" points="' + pts.map((p) => p.x + "," + p.y).join(" ") + '"/>');
    });
    comps.forEach((c) => {
      const d = libDef(c.type); if (!d) return;
      const r = compRect(c);
      parts.push('<rect x="' + r.x + '" y="' + r.y + '" width="' + r.w + '" height="' + r.h + '" rx="6" fill="#13233a" stroke="#c9dcf5" stroke-width="2"/>');
      const nm = d.gate || c.type === "not" || c.type === "buffer" ? d.name : (c.type === "switch" || c.type === "button" ? (c.props.on ? "1" : "0") : d.name);
      parts.push('<text x="' + (r.x + r.w / 2) + '" y="' + (r.y + r.h / 2 + 4) + '" fill="#c9dcf5" font-size="10" text-anchor="middle">' + esc(nm) + "</text>");
      if (c.label) parts.push('<text x="' + (r.x + r.w / 2) + '" y="' + (r.y - 5) + '" fill="#ffd166" font-size="11" font-weight="bold" text-anchor="middle">' + esc(c.label) + "</text>");
      pinsOf(c).forEach((p) => { const pw = pinWorld(c, p); parts.push('<circle cx="' + pw.x + '" cy="' + pw.y + '" r="3.5" fill="' + valColor(netOfPin(c.id, p.key), p.w > 1) + '"/>'); });
    });
    parts.push("</svg>");
    return parts.join("\n");
  }

  // ================= palette =================
  function miniIcon(type) {
    const d = libDef(type);
    const s = (inner) => '<svg viewBox="0 0 40 24" aria-hidden="true">' + inner + "</svg>";
    const st = 'fill="none" stroke="#c9dcf5" stroke-width="1.6"';
    if (!d) return s("");
    if (d.gate) {
      if (type === "and" || type === "nand") return s('<path d="M10 4h8a8 8 0 0 1 0 16h-8z" ' + st + "/>" + (type === "nand" ? '<circle cx="28" cy="12" r="2" ' + st + "/>" : "") + '<path d="M4 8h6M4 16h6M' + (type === "nand" ? 30 : 26) + ' 12h6" stroke="#3ef0c8" stroke-width="1.4"/>');
      return s('<path d="M10 4q8 0 16 8-8 8-16 8 4-8 0-16z" ' + st + "/>" + (type === "xor" || type === "xnor" ? '<path d="M7 4q4 8 0 16" ' + st + "/>" : "") + (type === "nor" || type === "xnor" ? '<circle cx="28" cy="12" r="2" ' + st + "/>" : ""));
    }
    if (type === "not" || type === "buffer") return s('<path d="M12 4l14 8-14 8z" ' + st + "/>" + (type === "not" ? '<circle cx="28" cy="12" r="2" ' + st + "/>" : ""));
    if (type === "led") return s('<circle cx="20" cy="12" r="7" fill="#ff4d5e" stroke="#c9dcf5"/>');
    if (type === "switch") return s('<rect x="8" y="6" width="24" height="12" rx="6" fill="#2a3d5a" stroke="#c9dcf5"/><circle cx="14" cy="12" r="4" fill="#3ef0c8"/>');
    if (type === "clock") return s('<path d="M6 17V7h8v10h8V7h8v10h4" fill="none" stroke="#3ef0c8" stroke-width="1.8"/>');
    if (type === "seg7") return s('<rect x="14" y="2" width="12" height="20" rx="2" fill="#04080f" stroke="#c9dcf5"/><path d="M16 5h8M16 12h8M16 19h8" stroke="#ff4d5e" stroke-width="1.6"/>');
    return s('<rect x="9" y="3" width="22" height="18" rx="3" ' + st + '/><text x="20" y="15" font-size="7" fill="#c9dcf5" text-anchor="middle">' + esc((d.ic ? d.name : type.toUpperCase()).slice(0, 5)) + "</text>");
  }
  function renderPalette() {
    const pal = $("palette"); pal.innerHTML = "";
    CATS.forEach((cat) => {
      let types = Object.keys(LIB).filter((k) => LIB[k].cat === cat);
      if (cat === "Custom ICs") types = project.library.map((d) => "ic:" + d.id);
      if (!types.length && cat !== "Custom ICs") return;
      pal.appendChild(el("h4", null, cat));
      const grid = el("div", "pal-grid");
      types.forEach((t) => {
        const d = libDef(t);
        const b = el("button", "pal-item"); b.type = "button"; b.dataset.type = t;
        b.innerHTML = miniIcon(t);
        b.appendChild(el("span", null, d.name));
        const locked = typeLocked(t);
        if (locked) { b.classList.add("locked"); b.appendChild(el("span", "pro-badge", "PRO")); }
        b.setAttribute("aria-pressed", String(ed.placing === t));
        b.title = d.name;
        b.addEventListener("click", () => {
          if (locked) { openPaywall(d.name); return; }
          ed.placing = ed.placing === t ? null : t;
          if (ed.placing) { setTool("select"); toast("Tap the canvas to place " + d.name); }
          renderPalette();
          if (window.innerWidth <= 760) pal.classList.remove("open");
          draw();
        });
        grid.appendChild(b);
      });
      if (cat === "Custom ICs") {
        if (!types.length) grid.appendChild(el("p", "muted small", isPro() ? "Package a circuit to reuse it as a chip." : "Custom ICs are a Pro feature."));
        project.library.forEach((ic) => {
          const del = el("button", "btn mini", "✕ " + ic.name); del.type = "button"; del.title = "Delete IC " + ic.name;
          del.addEventListener("click", () => {
            if (project.circuit.components.some((c) => c.type === "ic:" + ic.id)) { toast("Remove instances of " + ic.name + " first"); return; }
            pushUndo(); project.library = project.library.filter((d) => d !== ic); renderPalette(); saveSoon();
          });
          grid.appendChild(del);
        });
      }
      pal.appendChild(grid);
    });
  }

  // ================= properties / labels =================
  let propsTarget = null;
  function openProps(c) {
    propsTarget = c;
    const d = libDef(c.type);
    const m = $("propsModal").querySelector(".modal");
    let html = '<div class="modal-head"><h3 id="propsTitle">' + esc(d ? d.name : c.type) + '</h3><button class="icon-btn" type="button" data-close="propsModal" aria-label="Close">✕</button></div>';
    html += '<label class="form-row">Label<input id="propLabel" maxlength="16" value="' + esc(c.label || "") + '"' + (c.props.locked && ed.challenge ? " disabled" : "") + "></label>";
    if (LIB[c.type] && LIB[c.type].gate) html += '<label class="form-row">Inputs<select id="propInputs">' + [2, 3, 4].map((n) => '<option value="' + n + '"' + ((c.props.inputs || 2) === n ? " selected" : "") + ">" + n + "</option>").join("") + "</select></label>";
    if (c.type === "not" || c.type === "buffer") html += '<label class="form-row">Propagation delay (ticks)<input id="propDelay" type="number" min="1" max="20" value="' + (c.props.delay || 1) + '"></label>';
    if (c.type === "clock") html += '<label class="form-row">Divider (1 = full speed)<select id="propDiv">' + [1, 2, 4, 8].map((n) => '<option value="' + n + '"' + ((c.props.div || 1) === n ? " selected" : "") + ">÷" + n + "</option>").join("") + "</select></label>";
    if (c.type === "hex") html += '<label class="form-row">Value (0–F)<select id="propHex">' + [...Array(16).keys()].map((n) => '<option value="' + n + '"' + ((c.props.value || 0) === n ? " selected" : "") + ">" + n.toString(16).toUpperCase() + "</option>").join("") + "</select></label>";
    if (c.type === "led" || c.type === "probe") {
      const cols = ["#ff4d5e", "#3ef0c8", "#5cc8ff", "#ffd166", "#b18cff", "#ffa94d", "#ffffff", "#9dff6b"];
      html += '<div class="form-row">Color<div class="swatches" id="propColors">' + cols.map((col) => '<button type="button" data-color="' + col + '" style="background:' + col + '" aria-pressed="' + (c.props.color === col) + '" aria-label="Color ' + col + '"></button>').join("") + "</div></div>";
    }
    html += '<div class="info-actions"><button class="btn" id="propRotate" type="button">⟳ Rotate</button><button class="btn" id="propProbe" type="button">📈 Probe</button>' + (c.props.locked && ed.challenge ? "" : '<button class="btn" id="propDelete" type="button">🗑 Delete</button>') + '<button class="btn btn-accent" id="propOk" type="button">Done</button></div>';
    m.innerHTML = html;
    $("propOk").addEventListener("click", () => { applyProps(); closeModal("propsModal"); });
    $("propRotate").addEventListener("click", () => { applyProps(); ed.sel.clear(); ed.sel.add(c.id); rotateSelection(); closeModal("propsModal"); });
    $("propProbe").addEventListener("click", () => { const ps = pinsOf(c); const p = ps.find((q) => q.dir === "out") || ps[0]; if (p) addProbe(pk(c.id, p.key), { kind: "net", comp: c.id, name: compName(c) + "." + p.name }); closeModal("propsModal"); });
    const pd = $("propDelete"); if (pd) pd.addEventListener("click", () => { ed.sel.clear(); ed.sel.add(c.id); deleteSelection(); closeModal("propsModal"); });
    const sw = $("propColors"); if (sw) sw.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { c.props.color = b.dataset.color; sw.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw(); saveSoon(); }));
    openModal("propsModal");
  }
  function applyProps() {
    const c = propsTarget; if (!c) return;
    pushUndo();
    const lab = $("propLabel"); if (lab && !lab.disabled) c.label = lab.value.trim();
    const pi = $("propInputs");
    if (pi && +pi.value !== (c.props.inputs || 2)) {
      const n = +pi.value;
      c.props.inputs = n;
      project.circuit.wires = project.circuit.wires.filter((w) => !((w.to.c === c.id && w.to.p.startsWith("in") && +w.to.p.slice(2) >= n) || (w.from.c === c.id && w.from.p.startsWith("in") && +w.from.p.slice(2) >= n)));
    }
    const pd = $("propDelay"); if (pd) c.props.delay = clamp(Math.round(+pd.value || 1), 1, 20);
    const pv = $("propDiv"); if (pv) c.props.div = +pv.value;
    const ph = $("propHex"); if (ph) c.props.value = +ph.value;
    rebuildSim(true); draw(); saveSoon();
  }
  function labelSelection() {
    if (ed.sel.size !== 1) { toast("Select one component to label"); return; }
    openProps(compById([...ed.sel][0]));
  }

  // ================= files =================
  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  const safeName = (s) => (s || "circuit").replace(/[^a-z0-9\-_ ]/gi, "").trim().replace(/\s+/g, "-") || "circuit";
  function projectJSON() { return JSON.stringify({ format: "logicbench", version: 1, name: project.name, circuit: project.circuit, library: project.library, probes: Sim.probes }, null, 2); }
  function encodeCode() { return "LB1." + btoa(unescape(encodeURIComponent(JSON.stringify({ name: project.name, circuit: project.circuit, library: project.library })))).replace(/=+$/, ""); }
  function decodeCode(code) {
    code = code.trim();
    if (code.startsWith("LB1.")) { const b = code.slice(4); return JSON.parse(decodeURIComponent(escape(atob(b + "===".slice((b.length + 3) % 4))))); }
    return JSON.parse(code);
  }
  function sanitizeCircuit(cir) {
    const out = emptyCircuit();
    if (!cir || !Array.isArray(cir.components)) return out;
    const ids = new Set();
    cir.components.forEach((c) => {
      if (!c || typeof c.id !== "string" || !libDef(c.type)) return;
      const nc = makeComponent(c.type, Math.round(+c.x || 0), Math.round(+c.y || 0), c.props || {});
      nc.id = c.id; nc.rot = ((Math.round(+c.rot || 0) % 4) + 4) % 4; nc.label = typeof c.label === "string" ? c.label.slice(0, 16) : "";
      ids.add(nc.id); out.components.push(nc);
    });
    (cir.wires || []).forEach((w) => { if (w && w.from && w.to && ids.has(w.from.c) && ids.has(w.to.c)) out.wires.push({ id: w.id || uid(), from: { c: w.from.c, p: String(w.from.p) }, to: { c: w.to.c, p: String(w.to.p) } }); });
    return out;
  }
  function loadProjectData(data, probes) {
    if (!data || typeof data !== "object") throw new Error("bad");
    pauseRun();
    project.library = Array.isArray(data.library) ? data.library.filter((d) => d && d.id && d.circuit && Array.isArray(d.inputs) && Array.isArray(d.outputs)) : [];
    project.circuit = sanitizeCircuit(data.circuit);
    project.name = typeof data.name === "string" ? data.name.slice(0, 40) : "Untitled circuit";
    $("circuitName").value = project.name;
    ed.challenge = null; setMode("sandbox");
    ed.undo = []; ed.redo = []; ed.sel.clear(); ed.selWires.clear();
    Sim.probes = Array.isArray(probes) ? probes.filter((p) => p && p.pin) : [];
    rebuildSim(false); renderPalette(); fitView(); updateUndoButtons(); drawWave(); saveSoon();
  }
  function buildFileModal() {
    const m = $("fileModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="fileTitle">Project file</h3><button class="icon-btn" type="button" data-close="fileModal" aria-label="Close">✕</button></div>' +
      '<div class="stack"><button class="btn" id="newBtn" type="button">✦ New empty circuit</button>' +
      '<button class="btn" id="saveFileBtn" type="button">⤓ Save .lbench file</button>' +
      '<button class="btn" id="loadFileBtn" type="button">⤒ Load .lbench / JSON file</button><input type="file" id="loadFileInput" accept=".lbench,application/json,.json" hidden>' +
      '<button class="btn" id="svgBtn" type="button">⤓ Export SVG schematic <span class="pro-badge" id="svgPro">PRO</span></button></div>' +
      '<label class="form-row">Shareable circuit code<textarea class="code" id="shareCode" readonly></textarea></label>' +
      '<div class="info-actions"><button class="btn" id="copyCodeBtn" type="button">Copy code</button></div>' +
      '<label class="form-row">Import a circuit code<textarea class="code" id="importCode" placeholder="Paste an LB1.… code or JSON"></textarea></label>' +
      '<button class="btn" id="importCodeBtn" type="button">Import code</button>' +
      '<p class="muted small">Your circuit is also auto-saved in this browser.</p>';
    $("newBtn").addEventListener("click", () => { pushUndo(); pauseRun(); project.circuit = emptyCircuit(); project.name = "Untitled circuit"; $("circuitName").value = project.name; Sim.probes = []; ed.challenge = null; setMode("sandbox"); rebuildSim(false); draw(); drawWave(); saveSoon(); closeModal("fileModal"); });
    $("saveFileBtn").addEventListener("click", () => { download(new Blob([projectJSON()], { type: "application/json" }), safeName(project.name) + ".lbench"); toast("Saved .lbench file"); });
    $("loadFileBtn").addEventListener("click", () => $("loadFileInput").click());
    $("loadFileInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { try { const d = JSON.parse(String(r.result)); loadProjectData(d, d.probes); closeModal("fileModal"); toast("Circuit loaded"); } catch (err) { toast("That file is not a LogicBench circuit"); } };
      r.readAsText(f); e.target.value = "";
    });
    $("svgBtn").addEventListener("click", () => {
      if (!isPro()) { closeModal("fileModal"); openPaywall("SVG export"); return; }
      const svg = exportSVG(); if (svg) { download(new Blob([svg], { type: "image/svg+xml" }), safeName(project.name) + ".svg"); toast("SVG exported"); }
    });
    $("copyCodeBtn").addEventListener("click", async () => {
      const ta = $("shareCode"); ta.select();
      try { await navigator.clipboard.writeText(ta.value); toast("Code copied"); } catch (e) { try { document.execCommand("copy"); toast("Code copied"); } catch (e2) { toast("Select the code and copy it manually"); } }
    });
    $("importCodeBtn").addEventListener("click", () => {
      try { const d = decodeCode($("importCode").value); loadProjectData(d); closeModal("fileModal"); toast("Circuit imported"); } catch (e) { toast("Could not read that code"); }
    });
  }
  function refreshFileModal() { $("shareCode").value = encodeCode(); $("svgPro").hidden = isPro(); }

  function buildExamplesModal() {
    const m = $("examplesModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="examplesTitle">Reference circuits</h3><button class="icon-btn" type="button" data-close="examplesModal" aria-label="Close">✕</button></div><div class="list-grid" id="examplesList"></div>';
  }
  function renderExamples() {
    const list = $("examplesList"); list.innerHTML = "";
    EXAMPLES.forEach((ex) => {
      const b = el("button", "list-item"); b.type = "button"; b.dataset.example = ex.id;
      const t = el("div"); t.appendChild(el("b", null, ex.name)); t.appendChild(el("small", null, ex.desc));
      b.appendChild(t); b.appendChild(el("span", null, "›"));
      b.addEventListener("click", () => { loadExample(ex.id); closeModal("examplesModal"); });
      list.appendChild(b);
    });
  }
  function loadExample(id) {
    const ex = EXAMPLES.find((e) => e.id === id); if (!ex) return false;
    pauseRun();
    pushUndo();
    ed.challenge = null; setMode("sandbox");
    project.circuit = ex.build();
    project.name = ex.name;
    $("circuitName").value = project.name;
    ed.sel.clear(); ed.selWires.clear();
    Sim.probes = [];
    rebuildSim(false);
    // auto-probe interesting nets
    autoProbeExample();
    renderPalette(); fitView(); drawWave(); saveSoon();
    toast("Loaded “" + ex.name + "”");
    return true;
  }
  function autoProbeExample() {
    const outs = project.circuit.components.filter((c) => isOutputType(c.type)).slice(0, maxProbes());
    outs.forEach((c) => {
      const p = pinsOf(c).find((q) => q.dir === "in");
      if (p && Sim.probes.length < maxProbes()) Sim.probes.push({ pin: pk(c.id, p.key), kind: "net", comp: c.id, name: compName(c) + "." + p.name, color: PROBE_COLORS[Sim.probes.length % PROBE_COLORS.length] });
    });
    Sim.history = []; recordHistory();
  }

  function buildChallengeModal() {
    const m = $("challengeModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="challengeListTitle">Engineering challenges</h3><button class="icon-btn" type="button" data-close="challengeModal" aria-label="Close">✕</button></div><p class="muted small">Fixed inputs and outputs are placed for you. Build the logic between them, then press Check for automatic test-vector grading.</p><div class="list-grid" id="challengeList"></div>';
  }
  function renderChallengeList() {
    const list = $("challengeList"); list.innerHTML = "";
    CHALLENGES.forEach((ch) => {
      const locked = !ch.free && !isPro();
      const b = el("button", "list-item" + (locked ? " locked" : "")); b.type = "button"; b.dataset.challenge = ch.id;
      const t = el("div"); t.appendChild(el("b", null, ch.title)); t.appendChild(el("small", null, ch.inputs.length + " in · " + ch.outputs.length + " out" + (ch.seq ? " · sequential" : "")));
      b.appendChild(t);
      if (locked) b.appendChild(el("span", "pro-badge", "PRO")); else b.appendChild(el("span", "stars", starStr(progress[ch.id] || 0)));
      b.addEventListener("click", () => { closeModal("challengeModal"); startChallenge(ch.id); });
      list.appendChild(b);
    });
  }

  function buildICModal() {
    const m = $("icModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="icTitle">Package as custom IC</h3><button class="icon-btn" type="button" data-close="icModal" aria-label="Close">✕</button></div>' +
      '<p class="muted small">Input components (switches, buttons, clocks, hex constants) become the chip inputs and output components (LEDs, displays, probes) become its outputs. Label them to name the pins.</p>' +
      '<div id="icPorts" class="small"></div>' +
      '<label class="form-row">Chip name<input id="icName" maxlength="12" value=""></label>' +
      '<div class="info-actions"><button class="btn btn-accent" id="icCreate" type="button">Create IC</button></div>';
    $("icCreate").addEventListener("click", () => { const def = packageIC($("icName").value.trim()); if (def) { closeModal("icModal"); toast("Created IC “" + def.name + "” — find it under Custom ICs"); } });
  }
  function openICModal() {
    if (!isPro()) { openPaywall("Custom IC packaging"); return; }
    const ins = project.circuit.components.filter((c) => isInputType(c.type));
    const outs = project.circuit.components.filter((c) => isOutputType(c.type));
    $("icPorts").textContent = "Inputs: " + (ins.map((c, i) => c.label || "I" + i).join(", ") || "none") + " · Outputs: " + (outs.map((c, i) => c.label || "O" + i).join(", ") || "none");
    $("icName").value = "IC" + (project.library.length + 1);
    openModal("icModal");
  }

  function buildSettingsModal() {
    const m = $("settingsModal").querySelector(".modal");
    m.innerHTML = '<div class="modal-head"><h3 id="settingsTitle">Settings &amp; About</h3><button class="icon-btn" type="button" data-close="settingsModal" aria-label="Close">✕</button></div>' +
      '<div class="info-row"><span>Plan</span><b id="planLabel">Free</b></div>' +
      '<div class="info-row"><span>Auto-save</span><b>On (this browser)</b></div>' +
      '<div class="info-row"><span>Shortcuts</span><b>Del delete · R rotate · Ctrl+Z undo · Space run</b></div>' +
      '<div class="info-actions"><button class="btn" id="infoPro" type="button">LogicBench Pro</button><button class="btn" id="infoRestore" type="button">Restore Purchases</button></div>' +
      '<p class="muted small">LogicBench by Jonidge · An offline digital logic simulator, waveform analyzer and puzzle studio. Circuits stay in your browser unless you export them.</p>' +
      '<p class="info-links"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a> · <a href="mailto:jonidge@yahoo.com">jonidge@yahoo.com</a></p>';
    $("infoPro").addEventListener("click", () => { closeModal("settingsModal"); openPaywall(); });
    $("infoRestore").addEventListener("click", () => window.JonidgeMonetization.restorePurchases());
  }

  // ================= monetization =================
  const PLANS = [
    { id: "monthly", name: "Monthly", price: "$2.99", period: "per month" },
    { id: "yearly", name: "Yearly", price: "$14.99", period: "per year", best: true },
    { id: "lifetime", name: "Lifetime", price: "$29.99", period: "one-time" },
  ];
  function buildMonetizationUI() {
    $("proModal").querySelector(".modal").innerHTML = '<div class="modal-head"><h3 id="proTitle">LogicBench Pro</h3><button class="icon-btn" type="button" data-close="proModal" aria-label="Close">✕</button></div>' +
      '<p class="pay-lead" id="payLead">Unlock the full engineering bench.</p>' +
      '<ul class="pro-list">' +
      '<li><span>🧩</span><div><b>All sequential &amp; MSI components</b><small>Latches, flip-flops, counters, registers, muxes, decoders, adders, buses</small></div></li>' +
      '<li><span>📦</span><div><b>Custom IC packaging</b><small>Turn any circuit into a reusable chip</small></div></li>' +
      '<li><span>📈</span><div><b>8-channel waveform analyzer</b><small>Free tier traces up to 4 channels</small></div></li>' +
      '<li><span>🏆</span><div><b>All ' + CHALLENGES.length + ' challenges</b><small>Free tier includes 5 challenges</small></div></li>' +
      '<li><span>♾</span><div><b>Unlimited Sandbox components</b><small>Free tier allows ' + FREE_SANDBOX_LIMIT + '</small></div></li>' +
      '<li><span>🔢</span><div><b>Truth tables up to 6 inputs &amp; SVG export</b></div></li>' +
      '<li><span>🚫</span><div><b>No ads</b></div></li>' +
      '</ul>' +
      '<div class="plans" role="radiogroup" aria-label="Plan">' +
      PLANS.map((p) => '<button type="button" class="plan' + (p.best ? " best" : "") + '" data-plan="' + p.id + '" role="radio" aria-checked="' + (p.best ? "true" : "false") + '">' + (p.best ? "<em>Best Value</em>" : "") + '<b>' + p.name + '</b><span class="price">' + p.price + '</span><small>' + p.period + '</small></button>').join("") +
      '</div>' +
      '<button class="btn btn-primary pay-cta" id="payCta" type="button">Continue with Yearly</button>' +
      '<div class="pay-links"><button class="link-btn" id="restoreBtn" type="button">Restore Purchases</button></div>' +
      '<div class="demo-box"><label class="switch"><input type="checkbox" id="demoPro"><span></span> Demo Mode on Web: Toggle Pro Preview</label><small class="muted">Preview only — no billing, no purchase.</small></div>' +
      '<p class="pay-legal muted"><a href="../../' + SLUG + '/privacy/">Privacy Policy</a> · <a href="../../' + SLUG + '/terms/">Terms</a></p>';
    const ad = document.createElement("div"); ad.className = "ad-slot"; ad.id = "adSlot";
    ad.innerHTML = '<span>Ad Space — Free Tier · Remove with Pro</span><button type="button" class="link-btn" id="adRemove">Go Pro</button>';
    document.body.appendChild(ad);
  }
  let selectedPlan = "yearly";
  function openPaywall(reason) {
    $("payLead").textContent = reason ? reason + " is part of LogicBench Pro." : "Unlock the full engineering bench.";
    $("demoPro").checked = isPro();
    openModal("proModal");
  }
  function setPro(on, source) {
    proPreview = !!on;
    try { localStorage.setItem(PRO_KEY, proPreview ? "1" : "0"); } catch (e) {}
    applyProUI();
    window.dispatchEvent(new CustomEvent("jonidge:prochange", { detail: { pro: proPreview, source: source || "app" } }));
  }
  function applyProUI() {
    const pro = isPro();
    $("adSlot").hidden = pro;
    document.body.classList.toggle("has-ad", !pro);
    const pl = $("planLabel"); if (pl) pl.textContent = pro ? "Pro (preview)" : "Free";
    $("proBtn").textContent = pro ? "Pro ✓" : "Pro";
    const dp = $("demoPro"); if (dp) dp.checked = pro;
    renderPalette();
    setTimeout(resizeCanvas, 0);
  }
  function restore() {
    let stored = false;
    try { stored = localStorage.getItem(PRO_KEY) === "1"; } catch (e) {}
    if (stored || isPro()) { setPro(true, "restore"); toast("Pro preview restored"); }
    else toast("No previous purchase found on this device (demo)");
    return isPro();
  }

  // ================= events =================
  function bindUI() {
    document.querySelectorAll(".modal-backdrop").forEach((m) => m.addEventListener("click", (e) => { if (e.target === m) closeModal(m.id); }));
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-close]"); if (b) closeModal(b.dataset.close); });
    $("selectTool").addEventListener("click", () => { ed.placing = null; renderPalette(); setTool("select"); });
    $("wireTool").addEventListener("click", () => { ed.placing = null; renderPalette(); setTool("wire"); toast("Drag from one pin to another to wire them"); });
    $("panTool").addEventListener("click", () => setTool("pan"));
    $("probeBtn").addEventListener("click", () => { setTool(ed.tool === "probe" ? "select" : "probe"); if (ed.tool === "probe") toast("Tap a wire, pin or component to probe it"); });
    $("paletteBtn").addEventListener("click", () => { const p = $("palette"); p.classList.toggle("open"); $("paletteBtn").setAttribute("aria-pressed", String(p.classList.contains("open"))); });
    $("undoBtn").addEventListener("click", undo);
    $("redoBtn").addEventListener("click", redo);
    $("rotateBtn").addEventListener("click", rotateSelection);
    $("labelBtn").addEventListener("click", labelSelection);
    $("deleteBtn").addEventListener("click", deleteSelection);
    $("zoomInBtn").addEventListener("click", () => zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, ed.zoom * 1.2));
    $("zoomOutBtn").addEventListener("click", () => zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, ed.zoom / 1.2));
    $("fitBtn").addEventListener("click", fitView);
    $("truthBtn").addEventListener("click", showTruthTable);
    $("icBtn").addEventListener("click", openICModal);
    $("runBtn").addEventListener("click", () => { if (Sim.running) pauseRun(); else startRun(); });
    $("stepBtn").addEventListener("click", () => { if (Sim.running) pauseRun(); stepClock(); });
    $("resetBtn").addEventListener("click", resetSim);
    $("hzInput").addEventListener("input", (e) => { hz = hzFromSlider(+e.target.value); $("hzOut").textContent = hz + " Hz"; if (Sim.running) setStatus("Running at " + hz + " Hz"); });
    $("dockToggle").addEventListener("click", () => { const d = $("dock"); d.classList.toggle("collapsed"); $("dockToggle").setAttribute("aria-expanded", String(!d.classList.contains("collapsed"))); $("dockToggle").textContent = (d.classList.contains("collapsed") ? "▸" : "▾") + " Logic Analyzer"; setTimeout(resizeCanvas, 0); });
    $("probeClearBtn").addEventListener("click", () => { Sim.probes = []; Sim.history = []; draw(); drawWave(); saveSoon(); });
    $("waveClearBtn").addEventListener("click", () => { Sim.history = []; recordHistory(); drawWave(); });
    document.querySelectorAll("#modeSeg button").forEach((b) => b.addEventListener("click", () => {
      if (b.dataset.mode === "challenge") { renderChallengeList(); openModal("challengeModal"); }
      else if (ed.challenge) exitChallenge();
      else setMode("sandbox");
    }));
    $("chCheckBtn").addEventListener("click", checkChallenge);
    $("chHintBtn").addEventListener("click", () => { if (ed.challenge) { const box = $("chResult"); box.hidden = false; box.className = "ch-result"; box.textContent = "Hint: " + ed.challenge.hint; } });
    $("chListBtn").addEventListener("click", () => { renderChallengeList(); openModal("challengeModal"); });
    $("chExitBtn").addEventListener("click", exitChallenge);
    $("examplesBtn").addEventListener("click", () => { renderExamples(); openModal("examplesModal"); });
    $("fileBtn").addEventListener("click", () => { refreshFileModal(); openModal("fileModal"); });
    $("settingsBtn").addEventListener("click", () => { $("planLabel").textContent = isPro() ? "Pro (preview)" : "Free"; openModal("settingsModal"); });
    $("proBtn").addEventListener("click", () => openPaywall());
    $("circuitName").addEventListener("change", (e) => { project.name = e.target.value.trim() || "Untitled circuit"; saveSoon(); });

    document.querySelectorAll(".plan").forEach((p) => p.addEventListener("click", () => {
      selectedPlan = p.dataset.plan;
      document.querySelectorAll(".plan").forEach((x) => x.setAttribute("aria-checked", String(x === p)));
      $("payCta").textContent = "Continue with " + p.querySelector("b").textContent;
    }));
    $("payCta").addEventListener("click", () => window.JonidgeMonetization.onPurchase(selectedPlan));
    $("restoreBtn").addEventListener("click", () => window.JonidgeMonetization.restorePurchases());
    $("adRemove").addEventListener("click", () => openPaywall("Removing ads"));
    $("demoPro").addEventListener("change", (e) => { setPro(e.target.checked, "demo"); toast(e.target.checked ? "Pro preview ON" : "Pro preview OFF — Free tier"); });

    window.addEventListener("keydown", (e) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (/INPUT|SELECT|TEXTAREA/.test(tag)) return;
      if (e.key === "Escape") {
        document.querySelectorAll(".modal-backdrop").forEach((m) => { if (!m.hidden) closeModal(m.id); });
        ed.placing = null; ed.wireStart = null; renderPalette(); draw();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
      if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); deleteSelection(); }
      if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey) rotateSelection();
      if (e.code === "Space") { e.preventDefault(); if (Sim.running) pauseRun(); else startRun(); }
      if (e.key.toLowerCase() === "w") setTool("wire");
      if (e.key.toLowerCase() === "v") setTool("select");
    });
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("pagehide", save);
    if (window.ResizeObserver) new ResizeObserver(() => resizeCanvas()).observe($("canvasWrap"));
  }

  // ================= init =================
  function loadInitial() {
    project = newProject();
    let data = null;
    try { data = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (e) { data = null; }
    if (data && data.project && data.project.circuit) {
      project.library = Array.isArray(data.project.library) ? data.project.library : [];
      project.circuit = sanitizeCircuit(data.project.circuit);
      project.name = data.project.name || "Untitled circuit";
      if (Array.isArray(data.probes)) Sim.probes = data.probes.filter((p) => p && p.pin);
      if (data.view) { ed.zoom = clamp(+data.view.zoom || 1, 0.25, 3); ed.panX = +data.view.panX || 40; ed.panY = +data.view.panY || 40; }
      return true;
    }
    project.circuit = exampleLatch();
    project.name = "Memory Latch";
    return false;
  }
  const hadSaved = loadInitial();
  $("circuitName").value = project.name;
  buildMonetizationUI();
  buildFileModal();
  buildExamplesModal();
  buildChallengeModal();
  buildICModal();
  buildSettingsModal();
  bindUI();
  bindCanvas();
  hz = hzFromSlider(+$("hzInput").value); $("hzOut").textContent = hz + " Hz";
  rebuildSim(false);
  if (!hadSaved) autoProbeExample();
  renderPalette();
  applyProUI();
  updateUndoButtons();
  if (window.innerHeight < 620 || window.innerWidth < 360) { const d = $("dock"); d.classList.add("collapsed"); $("dockToggle").setAttribute("aria-expanded", "false"); $("dockToggle").textContent = "▸ Logic Analyzer"; }
  resizeCanvas();
  setTimeout(() => { if (!hadSaved) fitView(); drawWave(); }, 30);
  updateTick();

  window.JonidgeMonetization = {
    app: SLUG,
    isPro,
    setProPreview: (on) => setPro(!!on, "hook"),
    showPaywall: () => openPaywall(),
    restorePurchases: () => Promise.resolve({ pro: restore(), demo: true }),
    plans: PLANS.map((p) => ({ id: p.id, name: p.name, price: p.price })),
    onPurchase: (plan) => {
      window.dispatchEvent(new CustomEvent("jonidge:purchase", { detail: { app: SLUG, plan } }));
      toast("Demo mode: purchases aren't active on the web. Use the Pro Preview switch to try Pro.");
      return Promise.resolve({ ok: false, demo: true, plan });
    },
    showAdBanner: () => { if (!isPro()) { $("adSlot").hidden = false; document.body.classList.add("has-ad"); setTimeout(resizeCanvas, 0); } },
    hideAdBanner: () => { $("adSlot").hidden = true; document.body.classList.remove("has-ad"); setTimeout(resizeCanvas, 0); },
  };
  window.LogicBench = {
    getProject: () => project,
    sim: () => Sim,
    loadExample,
    startChallenge,
    checkChallenge,
    gradeChallenge,
    truthTable: computeTruthTable,
    step: stepClock,
    addWire, placeComponent,
    fitView,
    view: () => ({ zoom: ed.zoom, panX: ed.panX, panY: ed.panY }),
    pinScreen: (cid, pinName) => { const c = compById(cid); if (!c) return null; const p = pinsOf(c).find((q) => q.name === pinName || q.key === pinName); if (!p) return null; const w = pinWorld(c, p); const s = toScreen(w.x, w.y); const r = canvas.getBoundingClientRect(); return { x: r.left + s.x, y: r.top + s.y }; },
    compScreen: (cid) => { const c = compById(cid); if (!c) return null; const r = compRect(c); const s = toScreen(r.x + r.w / 2, r.y + r.h / 2); const cr = canvas.getBoundingClientRect(); return { x: cr.left + s.x, y: cr.top + s.y }; },
    exportSVG,
    encodeCode,
    challenges: CHALLENGES,
    rebuild: () => rebuildSim(true),
  };
  /* Expansion bridge (used by expand.js) */
  window.LogicBench.api = {
    $, clamp, uid, clone, LIB, CATS, CHALLENGES, EXAMPLES, GRID,
    project: () => project, ed, Sim, isPro, toast, saveSoon, pushUndo, rebuildSim, draw, fitView,
    builder, makeComponent, placeComponent, libDef, pinsOf, renderPalette, loadProjectData, sanitizeCircuit,
    encodeCode, decodeCode, download, exportSVG, openModal, closeModal, openPaywall, el, startChallenge,
    progress: () => progress, drawWave, setMode, pauseRun
  };
})();

// Offline support: cache the app shell (relative paths, works under any subfolder)
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
