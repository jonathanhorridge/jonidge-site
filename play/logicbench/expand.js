/* LogicBench expansion: 32 extra challenges in 6 tracks (16 -> 48), 14 extra examples (6 -> 20),
   new components RAM / ROM / ALU / bus buffer / 2-digit 7-seg / tri-state (in app.js), waveform export,
   circuit share codes, 10 lessons, Friend Pack. Jonidge. */
(() => {
  "use strict";
  const A = window.LogicBench && window.LogicBench.api;
  if (!A) return;
  const { clamp, uid, clone } = A;
  const $ = (s, r = document) => r.querySelector(s.startsWith("#") || s.startsWith(".") || s.includes(" ") ? s : "#" + s, r);
  const SLUG = "logicbench";
  const LS = { friend: "jonidge.logicbench.friendPack", lessons: "jonidge.logicbench.lessons" };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };
  const toast = (m) => A.toast(m);
  const project = () => A.project();

  /* ================= challenges 16 -> 48 ================= */
  const allBits = (names, fn) => {
    const n = names.length, t = [];
    for (let i = 0; i < (1 << n); i++) { const v = {}; names.forEach((nm, k) => { v[nm] = (i >> k) & 1; }); t.push({ in: v, out: fn(v) }); }
    return t;
  };
  const C = (id, track, title, desc, hint, inputs, outputs, par, tests, extra) => Object.assign({ id: "jx-" + id, track, title, desc, hint, inputs, outputs, par, tests, free: false }, extra || {});
  const NEW = [
    // Gates
    C("buf", "Gates", "17 · Buffer", "Y must equal A. Use a single buffer or two NOT gates.", "A buffer copies its input.", ["A"], ["Y"], 1, allBits(["A"], (v) => ({ Y: v.A }))),
    C("nand", "Gates", "18 · NAND gate", "Y = NOT (A AND B).", "AND followed by NOT.", ["A", "B"], ["Y"], 2, allBits(["A", "B"], (v) => ({ Y: v.A & v.B ? 0 : 1 }))),
    C("nor", "Gates", "19 · NOR gate", "Y = NOT (A OR B).", "OR followed by NOT.", ["A", "B"], ["Y"], 2, allBits(["A", "B"], (v) => ({ Y: v.A | v.B ? 0 : 1 }))),
    C("xnor", "Gates", "20 · XNOR (equality)", "Y = 1 when A and B are equal.", "XOR then NOT.", ["A", "B"], ["Y"], 2, allBits(["A", "B"], (v) => ({ Y: v.A === v.B ? 1 : 0 }))),
    C("and3", "Gates", "21 · 3-input AND", "Y = 1 only when A, B and C are all 1.", "Chain two AND gates.", ["A", "B", "C"], ["Y"], 2, allBits(["A", "B", "C"], (v) => ({ Y: v.A & v.B & v.C }))),
    C("or3", "Gates", "22 · 3-input OR", "Y = 1 when any of A, B, C is 1.", "Chain two OR gates.", ["A", "B", "C"], ["Y"], 2, allBits(["A", "B", "C"], (v) => ({ Y: v.A | v.B | v.C }))),
    C("imply", "Gates", "23 · Implication", "Y = A → B, which is 0 only when A = 1 and B = 0.", "Y = NOT A OR B.", ["A", "B"], ["Y"], 2, allBits(["A", "B"], (v) => ({ Y: (!v.A || v.B) ? 1 : 0 }))),
    C("inhibit", "Gates", "24 · Inhibit", "Y = A AND NOT B.", "Invert B, then AND with A.", ["A", "B"], ["Y"], 2, allBits(["A", "B"], (v) => ({ Y: v.A & (1 - v.B) }))),
    // Arithmetic
    C("subhalf", "Arithmetic", "25 · Half Subtractor", "D = A − B, Bout is the borrow.", "D = A XOR B, Bout = NOT A AND B.", ["A", "B"], ["D", "Bout"], 3, allBits(["A", "B"], (v) => ({ D: v.A ^ v.B, Bout: (!v.A && v.B) ? 1 : 0 }))),
    C("inc2", "Arithmetic", "26 · 2-bit Incrementer", "Add 1 to B1B0. Output S1S0 and carry C.", "Half adders with the second input tied to 1.", ["B1", "B0"], ["S1", "S0", "C"], 3, allBits(["B1", "B0"], (v) => { const n = v.B0 + 2 * v.B1 + 1; return { S0: n & 1, S1: (n >> 1) & 1, C: n >> 2 }; })),
    C("add2", "Arithmetic", "27 · 2-bit Adder", "Add A1A0 and B1B0. Outputs S1S0 and carry C.", "Two full adders chained by carry.", ["A1", "A0", "B1", "B0"], ["S1", "S0", "C"], 4, allBits(["A1", "A0", "B1", "B0"], (v) => { const n = v.A0 + 2 * v.A1 + v.B0 + 2 * v.B1; return { S0: n & 1, S1: (n >> 1) & 1, C: (n >> 2) & 1 }; })),
    C("cmp1", "Arithmetic", "28 · 1-bit Comparator", "GT = 1 when A > B, EQ = 1 when equal, LT = 1 when A < B.", "GT = A AND NOT B; LT = NOT A AND B; EQ = XNOR.", ["A", "B"], ["GT", "EQ", "LT"], 5, allBits(["A", "B"], (v) => ({ GT: v.A > v.B ? 1 : 0, EQ: v.A === v.B ? 1 : 0, LT: v.A < v.B ? 1 : 0 }))),
    C("mul2", "Arithmetic", "29 · 2-bit Multiplier", "Multiply A1A0 by B1B0. Output P3..P0.", "Partial products with AND gates, summed with adders.", ["A1", "A0", "B1", "B0"], ["P3", "P2", "P1", "P0"], 8, allBits(["A1", "A0", "B1", "B0"], (v) => { const n = (v.A0 + 2 * v.A1) * (v.B0 + 2 * v.B1); return { P0: n & 1, P1: (n >> 1) & 1, P2: (n >> 2) & 1, P3: (n >> 3) & 1 }; })),
    C("gray", "Arithmetic", "30 · Binary to Gray code", "Convert B1B0 to Gray code G1G0. G1 = B1, G0 = B1 XOR B0.", "One XOR gate.", ["B1", "B0"], ["G1", "G0"], 1, allBits(["B1", "B0"], (v) => ({ G1: v.B1, G0: v.B1 ^ v.B0 }))),
    // Sequential
    C("dlatch", "Sequential", "31 · Gated D Latch", "While E = 1, Q follows D. When E = 0, Q holds.", "SR latch with S = D AND E and R = NOT D AND E.", ["D", "E"], ["Q"], 4, undefined, { seq: [
      { in: { D: 1, E: 1 }, out: { Q: 1 } }, { in: { D: 0, E: 0 }, out: { Q: 1 } }, { in: { D: 0, E: 1 }, out: { Q: 0 } }, { in: { D: 1, E: 0 }, out: { Q: 0 } }, { in: { D: 1, E: 1 }, out: { Q: 1 } }, { in: { D: 0, E: 1 }, out: { Q: 0 } }] }),
    C("dff", "Sequential", "32 · D Flip-Flop behaviour", "On each rising clock edge, Q takes the value of D.", "Use a D flip-flop.", ["D", "CLK"], ["Q"], 1, undefined, { clocked: true, seq: [
      { in: { D: 1 }, out: { Q: 0 } }, { pulse: true, in: {}, out: { Q: 1 } }, { in: { D: 0 }, out: { Q: 1 } }, { pulse: true, in: {}, out: { Q: 0 } }, { in: { D: 1 }, out: { Q: 0 } }, { pulse: true, in: {}, out: { Q: 1 } }] }),
    C("div2", "Sequential", "33 · Divide-by-2", "Q toggles once per clock pulse, so it changes at half the clock rate.", "Toggle flip-flop or D flip-flop with inverted feedback.", ["CLK"], ["Q"], 1, undefined, { clocked: true, seq: (() => { const t = []; for (let i = 0; i < 6; i++) t.push({ pulse: true, in: {}, out: { Q: (i + 1) % 2 } }); return t; })() }),
    C("div4", "Sequential", "34 · Divide-by-4", "Q is high on counts 2 and 3 of each group of 4 clock pulses, so it repeats at a quarter of the clock rate.", "Two toggle stages; Q is the second stage.", ["CLK"], ["Q"], 2, undefined, { clocked: true, seq: (() => { const t = []; for (let i = 0; i < 8; i++) { const n = (i + 1) % 4; t.push({ pulse: true, in: {}, out: { Q: n >= 2 ? 1 : 0 } }); } return t; })() }),
    C("srff", "Sequential", "35 · SR behaviour with hold", "Set with S, reset with R, hold when both are 0.", "Cross-coupled NOR or NAND latch.", ["S", "R"], ["Q"], 2, undefined, { seq: [
      { in: { S: 1, R: 0 }, out: { Q: 1 } }, { in: { S: 0, R: 0 }, out: { Q: 1 } }, { in: { S: 0, R: 1 }, out: { Q: 0 } }, { in: { S: 0, R: 0 }, out: { Q: 0 } }] }),
    C("shift2", "Sequential", "36 · 2-bit Shift Register", "On each clock edge Q0 takes D and Q1 takes the previous Q0.", "Two D flip-flops in a chain.", ["D", "CLK"], ["Q0", "Q1"], 2, undefined, { clocked: true, seq: (() => {
      const t = []; let q0 = 0, q1 = 0; const bits = [1, 0, 1, 1, 0];
      bits.forEach((d) => { t.push({ in: { D: d }, out: { Q0: q0, Q1: q1 } }); q1 = q0; q0 = d; t.push({ pulse: true, in: {}, out: { Q0: q0, Q1: q1 } }); });
      return t; })() }),
    // Memory
    C("regbit", "Memory", "37 · 1-bit Register", "Store D on the clock edge and keep it.", "A D flip-flop is a 1-bit register.", ["D", "CLK"], ["Q"], 1, undefined, { clocked: true, seq: [
      { in: { D: 1 }, out: { Q: 0 } }, { pulse: true, in: {}, out: { Q: 1 } }, { in: { D: 0 }, out: { Q: 1 } }, { in: { D: 0 }, out: { Q: 1 } }, { pulse: true, in: {}, out: { Q: 0 } }] }),
    C("srlatch2", "Memory", "38 · Memory cell (NOR latch)", "Build a 1-bit memory from NOR gates.", "Cross-couple two NOR gates.", ["S", "R"], ["Q"], 2, undefined, { only: ["nor"], seq: [
      { in: { S: 0, R: 1 }, out: { Q: 0 } }, { in: { S: 1, R: 0 }, out: { Q: 1 } }, { in: { S: 0, R: 0 }, out: { Q: 1 } }, { in: { S: 0, R: 1 }, out: { Q: 0 } }, { in: { S: 0, R: 0 }, out: { Q: 0 } }] }),
    C("toggle-mem", "Memory", "39 · Toggle memory", "Each clock pulse flips the stored bit.", "Feedback Q̅ to D.", ["CLK"], ["Q"], 1, undefined, { clocked: true, seq: (() => { const t = []; for (let i = 0; i < 5; i++) t.push({ pulse: true, in: {}, out: { Q: (i + 1) % 2 } }); return t; })() }),
    C("hold", "Memory", "40 · Hold last value", "Q follows D only on clock edges and holds between them.", "D flip-flop.", ["D", "CLK"], ["Q"], 1, undefined, { clocked: true, seq: [
      { in: { D: 1 }, out: { Q: 0 } }, { pulse: true, in: {}, out: { Q: 1 } }, { in: { D: 0 }, out: { Q: 1 } }, { pulse: true, in: {}, out: { Q: 0 } }, { in: { D: 1 }, out: { Q: 0 } }] }),
    // FSM
    C("seqdet", "FSM", "41 · Alternating output", "Q alternates 1, 0, 1, 0 on successive clock pulses, starting from 0.", "Toggle flip-flop.", ["CLK"], ["Q"], 1, undefined, { clocked: true, seq: (() => { const t = []; for (let i = 0; i < 6; i++) t.push({ pulse: true, in: {}, out: { Q: (i + 1) % 2 } }); return t; })() }),
    C("counter3", "FSM", "42 · Count to 3 and repeat", "Q1Q0 counts 0, 1, 2, 3, 0 ... on each clock pulse.", "Two-bit counter.", ["CLK"], ["Q0", "Q1"], 2, undefined, { clocked: true, seq: (() => { const t = []; for (let i = 0; i < 8; i++) { const n = (i + 1) % 4; t.push({ pulse: true, in: {}, out: { Q0: n & 1, Q1: (n >> 1) & 1 } }); } return t; })() }),
    C("downcnt", "FSM", "43 · Down counter (2-bit)", "Starting from 0, Q1Q0 goes 2, 1, 0, 3 and repeats after each clock pulse.", "Invert the outputs of an up counter, or toggle on falling edges.", ["CLK"], ["Q0", "Q1"], 4, undefined, { clocked: true, seq: (() => { const t = []; for (let i = 0; i < 8; i++) { const n = (3 - ((i + 1) % 4) + 4) % 4; t.push({ pulse: true, in: {}, out: { Q0: n & 1, Q1: (n >> 1) & 1 } }); } return t; })() }),
    C("every3", "FSM", "44 · Every second pulse", "Q is 1 after pulses 2, 4, 6 ... and 0 after pulses 1, 3, 5.", "Low bit of a counter inverted? Q equals NOT Q0 of a counter.", ["CLK"], ["Q"], 2, undefined, { clocked: true, seq: (() => { const t = []; for (let i = 0; i < 6; i++) t.push({ pulse: true, in: {}, out: { Q: (i + 1) % 2 === 0 ? 1 : 0 } }); return t; })() }),
    // CPU basics
    C("alu-andor", "CPU basics", "45 · ALU: AND or OR", "When OP = 0, Y = A AND B. When OP = 1, Y = A OR B.", "Use a 2-to-1 mux to choose.", ["A", "B", "OP"], ["Y"], 3, allBits(["A", "B", "OP"], (v) => ({ Y: v.OP ? (v.A | v.B) : (v.A & v.B) }))),
    C("alu-addxor", "CPU basics", "46 · ALU: XOR or AND", "When OP = 0, Y = A XOR B. When OP = 1, Y = A AND B.", "Compute both, then select with a mux.", ["A", "B", "OP"], ["Y"], 3, allBits(["A", "B", "OP"], (v) => ({ Y: v.OP ? (v.A & v.B) : (v.A ^ v.B) }))),
    C("decoder", "CPU basics", "47 · Instruction decoder", "Decode I1I0: 00 → Y0, 01 → Y1, 10 → Y2, 11 → Y3.", "A 2-to-4 decoder.", ["I1", "I0"], ["Y0", "Y1", "Y2", "Y3"], 1, allBits(["I1", "I0"], (v) => { const n = v.I0 + 2 * v.I1; return { Y0: n === 0 ? 1 : 0, Y1: n === 1 ? 1 : 0, Y2: n === 2 ? 1 : 0, Y3: n === 3 ? 1 : 0 }; })),
    C("zero", "CPU basics", "48 · Zero flag", "Z = 1 when both B1 and B0 are 0.", "NOR the two bits.", ["B1", "B0"], ["Z"], 1, allBits(["B1", "B0"], (v) => ({ Z: (!v.B1 && !v.B0) ? 1 : 0 })))
  ];
  // first few of new set free so free users get more value
  NEW.slice(0, 4).forEach((c) => { c.free = true; });
  NEW.forEach((c) => { if (!A.CHALLENGES.some((x) => x.id === c.id)) A.CHALLENGES.push(c); });
  const TRACKS = { not: "Gates", and: "Gates", or: "Gates", xor: "Gates", halfadder: "Arithmetic", fulladder: "Arithmetic", mux2: "Gates", mux4: "Gates", cmp2: "Arithmetic", srlatch: "Memory", toggle: "Sequential", parity: "Gates", majority: "Gates", seg7: "CPU basics", traffic: "FSM", counter2: "Sequential" };
  A.CHALLENGES.forEach((c) => { if (!c.track) c.track = TRACKS[c.id] || "Gates"; });

  /* ================= examples 6 -> 20 ================= */
  function ex(id, name, desc, build) { return { id: "jx-" + id, name, desc, build }; }
  function simple(name, build) { return build; }
  const NEW_EX = [
    ex("half", "Half Adder", "XOR for sum, AND for carry", () => { const b = A.builder(); b.add("a", "switch", 1, 2, { on: true }, "A"); b.add("b", "switch", 1, 6, { on: true }, "B"); b.add("x", "xor", 8, 1); b.add("n", "and", 8, 6); b.add("s", "led", 16, 2, {}, "S"); b.add("c", "led", 16, 7, { color: "#ffd166" }, "C"); b.wire("a.Q", "x.A"); b.wire("b.Q", "x.B"); b.wire("a.Q", "n.A"); b.wire("b.Q", "n.B"); b.wire("x.Y", "s.A"); b.wire("n.Y", "c.A"); return b.cir; }),
    ex("mux", "2-to-1 Mux demo", "Switch S selects A or B", () => { const b = A.builder(); b.add("a", "switch", 1, 1, { on: true }, "A"); b.add("bb", "switch", 1, 5, {}, "B"); b.add("s", "switch", 1, 9, {}, "S"); b.add("m", "mux2", 8, 3); b.add("y", "led", 16, 4, {}, "Y"); b.wire("a.Q", "m.A"); b.wire("bb.Q", "m.B"); b.wire("s.Q", "m.S"); b.wire("m.Y", "y.A"); return b.cir; }),
    ex("dff", "D Flip-Flop demo", "Clock stores the D input", () => { const b = A.builder(); b.add("d", "switch", 1, 2, { on: true }, "D"); b.add("clk", "clock", 1, 7, {}, "CLK"); b.add("f", "dff", 8, 3); b.add("q", "led", 16, 3, {}, "Q"); b.wire("d.Q", "f.D"); b.wire("clk.CLK", "f.CLK"); b.wire("f.Q", "q.A"); return b.cir; }),
    ex("cnt", "Counter to display", "4-bit counter on a 7-segment display", () => { const b = A.builder(); b.add("clk", "clock", 1, 2, {}, "CLK"); b.add("c", "counter", 7, 1); b.add("seg", "seg7", 16, 1, {}, "HEX"); b.wire("clk.CLK", "c.CLK"); b.wire("c.Q", "seg.D"); return b.cir; }),
    ex("alu", "4-bit ALU demo", "Add, subtract, AND, OR on two hex inputs", () => { const b = A.builder(); b.add("a", "hex", 1, 1, { value: 5 }, "A"); b.add("bb", "hex", 1, 6, { value: 3 }, "B"); b.add("op0", "switch", 1, 11, {}, "OP0"); b.add("op1", "switch", 1, 14, {}, "OP1"); b.add("m", "merger", 6, 11); b.add("alu", "alu", 11, 3); b.add("y", "bin4", 19, 2, {}, "Y"); b.add("z", "led", 19, 6, {}, "Z"); b.add("c", "led", 19, 9, { color: "#ffd166" }, "C");
      b.wire("a.D", "alu.A"); b.wire("bb.D", "alu.B"); b.wire("op0.Q", "m.0"); b.wire("op1.Q", "m.1"); b.wire("m.D", "alu.OP"); b.wire("alu.Y", "y.D"); b.wire("alu.Z", "z.A"); b.wire("alu.C", "c.A"); return b.cir; }),
    ex("rom", "ROM lookup", "Address switches read stored nibbles", () => { const b = A.builder(); b.add("a0", "switch", 1, 2, { on: true }, "A0"); b.add("a1", "switch", 1, 5, {}, "A1"); b.add("m", "merger", 6, 3); b.add("rom", "rom", 10, 2); b.add("y", "bin4", 18, 3, {}, "Q"); b.wire("a0.Q", "m.0"); b.wire("a1.Q", "m.1"); b.wire("m.D", "rom.A"); b.wire("rom.Q", "y.D"); return b.cir; }),
    ex("ram", "RAM write & read", "Write D at address A on the clock, read it back", () => { const b = A.builder(); b.add("d", "hex", 1, 1, { value: 9 }, "D"); b.add("a0", "switch", 1, 6, {}, "A0"); b.add("a1", "switch", 1, 9, {}, "A1"); b.add("we", "switch", 1, 12, { on: true }, "WE"); b.add("clk", "clock", 1, 15, {}, "CLK"); b.add("m", "merger", 6, 7); b.add("ram", "ram", 11, 4); b.add("q", "bin4", 19, 5, {}, "Q");
      b.wire("d.D", "ram.D"); b.wire("a0.Q", "m.0"); b.wire("a1.Q", "m.1"); b.wire("m.D", "ram.A"); b.wire("we.Q", "ram.WE"); b.wire("clk.CLK", "ram.CLK"); b.wire("ram.Q", "q.D"); return b.cir; }),
    ex("tri", "Tri-state bus", "Two tri-state buffers share one wire", () => { const b = A.builder(); b.add("a", "switch", 1, 1, { on: true }, "A"); b.add("ea", "switch", 1, 4, { on: true }, "EA"); b.add("bb", "switch", 1, 8, {}, "B"); b.add("eb", "switch", 1, 11, {}, "EB"); b.add("t1", "tribuf", 7, 1); b.add("t2", "tribuf", 7, 8); b.add("y", "led", 15, 5, {}, "Y");
      b.wire("a.Q", "t1.A"); b.wire("ea.Q", "t1.EN"); b.wire("bb.Q", "t2.A"); b.wire("eb.Q", "t2.EN"); b.wire("t1.Y", "y.A"); b.wire("t2.Y", "y.A"); return b.cir; }),
    ex("seg2", "Two-digit display", "Two hex inputs shown side by side", () => { const b = A.builder(); b.add("lo", "hex", 1, 1, { value: 7 }, "LO"); b.add("hi", "hex", 1, 6, { value: 2 }, "HI"); b.add("s", "seg7x2", 8, 2, {}, "DIGITS"); b.wire("lo.D", "s.LO"); b.wire("hi.D", "s.HI"); return b.cir; }),
    ex("bus", "Bus buffer demo", "Enable passes a 4-bit bus through", () => { const b = A.builder(); b.add("d", "hex", 1, 2, { value: 11 }, "D"); b.add("en", "switch", 1, 7, { on: true }, "EN"); b.add("bf", "busbuf", 7, 3); b.add("y", "bin4", 15, 3, {}, "Q"); b.wire("d.D", "bf.D"); b.wire("en.Q", "bf.EN"); b.wire("bf.Q", "y.D"); return b.cir; }),
    ex("xor3", "3-input parity", "XOR chain for odd parity", () => { const b = A.builder(); b.add("a", "switch", 1, 1, { on: true }, "A"); b.add("bb", "switch", 1, 4, {}, "B"); b.add("c", "switch", 1, 7, { on: true }, "C"); b.add("x1", "xor", 7, 2); b.add("x2", "xor", 13, 4); b.add("y", "led", 20, 5, {}, "P"); b.wire("a.Q", "x1.A"); b.wire("bb.Q", "x1.B"); b.wire("x1.Y", "x2.A"); b.wire("c.Q", "x2.B"); b.wire("x2.Y", "y.A"); return b.cir; }),
    ex("dec", "2-to-4 decoder demo", "One of four LEDs lights", () => { const b = A.builder(); b.add("a0", "switch", 1, 2, { on: true }, "A0"); b.add("a1", "switch", 1, 5, {}, "A1"); b.add("en", "switch", 1, 9, { on: true }, "EN"); b.add("m", "merger", 5, 3); b.add("d", "dec24", 9, 2); for (let i = 0; i < 4; i++) b.add("l" + i, "led", 17, 1 + i * 3, {}, "Y" + i); b.wire("a0.Q", "m.0"); b.wire("a1.Q", "m.1"); b.wire("m.D", "d.A"); b.wire("en.Q", "d.EN"); for (let i = 0; i < 4; i++) b.wire("d.Y" + i, "l" + i + ".A"); return b.cir; }),
    ex("jk", "JK Flip-Flop toggle", "J = K = 1 toggles on each clock", () => { const b = A.builder(); b.add("j", "switch", 1, 1, { on: true }, "J"); b.add("k", "switch", 1, 9, { on: true }, "K"); b.add("clk", "clock", 1, 5, {}, "CLK"); b.add("f", "jkff", 8, 2); b.add("q", "led", 16, 3, {}, "Q"); b.wire("j.Q", "f.J"); b.wire("k.Q", "f.K"); b.wire("clk.CLK", "f.CLK"); b.wire("f.Q", "q.A"); return b.cir; }),
    ex("reg", "4-bit register demo", "Clock loads a hex value", () => { const b = A.builder(); b.add("d", "hex", 1, 2, { value: 6 }, "D"); b.add("clk", "clock", 1, 7, {}, "CLK"); b.add("r", "register", 8, 2); b.add("q", "bin4", 17, 3, {}, "Q"); b.wire("d.D", "r.D"); b.wire("clk.CLK", "r.CLK"); b.wire("r.Q", "q.D"); return b.cir; })
  ];
  NEW_EX.forEach((e) => { if (!A.EXAMPLES.some((x) => x.id === e.id)) A.EXAMPLES.push(e); });

  /* ================= waveform export ================= */
  function waveCSV() {
    const probes = A.Sim.probes || [];
    const hist = A.Sim.history || [];
    const lines = ["time," + probes.map((p) => '"' + String(p.name || "probe").replace(/"/g, "'") + '"').join(",")];
    hist.forEach((s) => { lines.push(s.t + "," + (s.vals || []).map((v) => Array.isArray(v) ? v.map((b) => (b === 2 ? "X" : b)).join("") : (v === 2 ? "X" : v)).join(",")); });
    return lines.join("\n");
  }
  function exportWaveCSV() { A.download(new Blob([waveCSV()], { type: "text/csv" }), "logicbench-waveform.csv"); toast("Waveform exported as CSV (" + (A.Sim.history || []).length + " samples)"); }
  function exportWavePNG() {
    const c = document.getElementById("waveCanvas");
    if (!c) { toast("Waveform not available"); return; }
    c.toBlob((b) => { if (b) { A.download(b, "logicbench-waveform.png"); toast("Waveform exported as PNG"); } });
  }

  /* ================= share ================= */
  function makeShareCode() { return A.encodeCode(); }
  function parseShareCode(input) {
    let s = String(input || "").trim();
    if (!s || s.length > 6000000) return null;
    const m = s.match(/[?&]challenge=([A-Za-z0-9_.%-]+)/); if (m) { try { s = decodeURIComponent(m[1]); } catch (e) { return null; } }
    try { const o = A.decodeCode(s); if (!o || typeof o !== "object" || !o.circuit || !Array.isArray(o.circuit.components)) return null; return o; } catch (e) { return null; }
  }

  /* ================= Friend Pack ================= */
  const FRIEND_ITEMS = ["Friend challenge: NAND tree", "Friend challenge: OR tree", "Friend example: blinker pair"];
  function friendUnlocked() { try { return localStorage.getItem(LS.friend) === "1" || localStorage.getItem("jonidge.invite.friendPack." + SLUG) === "1"; } catch (e) { return false; } }
  function syncFriend() {
    if (!friendUnlocked()) return;
    if (!A.CHALLENGES.some((c) => c.id === "jx-friend-nand")) {
      A.CHALLENGES.push(C("friend-nand", "Gates", "Friend · NAND tree", "Y = NOT (A AND B AND C) using NAND gates.", "One 3-input NAND.", ["A", "B", "C"], ["Y"], 1, allBits(["A", "B", "C"], (v) => ({ Y: v.A & v.B & v.C ? 0 : 1 })), { free: true }));
      A.CHALLENGES.push(C("friend-or", "Gates", "Friend · OR tree", "Y = A OR B OR C.", "Chain OR gates.", ["A", "B", "C"], ["Y"], 2, allBits(["A", "B", "C"], (v) => ({ Y: v.A | v.B | v.C })), { free: true }));
    }
    if (!A.EXAMPLES.some((e) => e.id === "jx-friend-blink")) A.EXAMPLES.push(ex("friend-blink", "Friend · Blinker pair", "Two LEDs alternate with a toggle flip-flop", () => { const b = A.builder(); b.add("clk", "clock", 1, 3, {}, "CLK"); b.add("f", "dff", 7, 2); b.add("q", "led", 15, 2, {}, "Q"); b.add("nq", "led", 15, 6, { color: "#ffd166" }, "Q̅"); b.wire("clk.CLK", "f.CLK"); b.wire("f.Q̅", "f.D"); b.wire("f.Q", "q.A"); b.wire("f.Q̅", "nq.A"); return b.cir; }));
  }
  syncFriend();

  /* ================= UI ================= */
  function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function button(label, fn, cls) { const b = el("button", "jx-btn" + (cls ? " " + cls : ""), label); b.type = "button"; b.addEventListener("click", fn); return b; }
  const overlay = el("div", "jx-overlay"); overlay.hidden = true; overlay.id = "jxOverlay";
  overlay.innerHTML = '<div class="jx-panel" role="dialog" aria-modal="true" aria-labelledby="jxTitle"><div class="jx-head"><h2 id="jxTitle">Studio tools</h2><button type="button" class="jx-close" aria-label="Close studio tools">✕</button></div><div class="jx-tabs" role="tablist"></div><div class="jx-body" id="jxBody"></div></div>';
  document.body.appendChild(overlay);
  const fab = el("button", "jx-fab", "✦ Studio"); fab.type = "button"; fab.id = "jxFab"; fab.title = "Studio tools: challenge tracks, examples, components, share, lessons";
  // Dock ✦ Studio in the top toolbar (before Settings) instead of a floating bottom-right pill.
  fab.classList.add("jx-fab-docked");
  fab.setAttribute("aria-label", "Studio tools");
  fab.innerHTML = '<span class="jx-fab-ico" aria-hidden="true">✦</span><span class="jx-fab-txt" aria-hidden="true"> Studio</span>';
  const fabHost = document.querySelector("header .top-actions");
  const fabBefore = document.getElementById("settingsBtn");
  if (fabHost) fabHost.insertBefore(fab, fabBefore && fabBefore.parentNode === fabHost ? fabBefore : null); else document.body.appendChild(fab);
  const TABS = [["challenges", "Challenges"], ["examples", "Examples"], ["parts", "Components"], ["wave", "Waveform"], ["share", "Share"], ["lessons", "Lessons"]];
  let tab = "challenges";
  const tabsEl = overlay.querySelector(".jx-tabs");
  TABS.forEach(([id, label]) => { const b = el("button", null, label); b.type = "button"; b.dataset.tab = id; b.setAttribute("role", "tab"); b.addEventListener("click", () => { tab = id; renderTab(); }); tabsEl.appendChild(b); });
  function openPanel(t) { if (t) tab = t; overlay.hidden = false; renderTab(); }
  function closePanel() { overlay.hidden = true; }
  fab.addEventListener("click", () => openPanel());
  overlay.querySelector(".jx-close").addEventListener("click", closePanel);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closePanel(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) closePanel(); });
  const settingsModal = document.getElementById("settingsModal");
  if (settingsModal) { const m = settingsModal.querySelector(".modal"); const b = button("✦ Studio tools, share codes & lessons", () => { A.closeModal("settingsModal"); openPanel(); }, "primary"); b.id = "jxSettingsOpen"; m.insertBefore(b, m.querySelector(".info-links")); }
  function sec(title) { const s = el("section", "jx-sec"); s.appendChild(el("h3", null, title)); return s; }
  function row(...kids) { const r = el("div", "jx-row"); kids.forEach((k) => r.appendChild(k)); return r; }
  function select(options, value, fn, label) { const s = el("select"); if (label) s.setAttribute("aria-label", label); options.forEach(([v, t]) => { const o = el("option", null, t); o.value = v; s.appendChild(o); }); s.value = value; s.addEventListener("change", () => fn(s.value)); return s; }
  function renderTab() {
    Array.from(overlay.querySelectorAll(".jx-tabs button")).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    const body = $("#jxBody"); body.innerHTML = "";
    ({ challenges: tabChallenges, examples: tabExamples, parts: tabParts, wave: tabWave, share: tabShare, lessons: tabLessons })[tab](body);
  }

  let track = "all";
  function tabChallenges(body) {
    const s = sec("Challenges (" + A.CHALLENGES.length + ") in 6 tracks");
    s.appendChild(row(el("label", null, "Track"), select([["all", "All tracks"], ["Gates", "Gates"], ["Arithmetic", "Arithmetic"], ["Sequential", "Sequential"], ["Memory", "Memory"], ["FSM", "FSM"], ["CPU basics", "CPU basics"]], track, (v) => { track = v; renderTab(); }, "Challenge track")));
    const prog = A.progress();
    const ul = el("ul", "jx-list");
    A.CHALLENGES.forEach((ch) => {
      if (track !== "all" && ch.track !== track) return;
      const li = el("li");
      const locked = !ch.free && !A.isPro();
      li.append(button((prog[ch.id] ? "★ " : "") + ch.title + " · " + ch.track + (locked ? " · Pro" : ""), () => {
        if (locked) { closePanel(); A.openPaywall(ch.title); return; }
        closePanel(); A.startChallenge(ch.id);
      }));
      ul.appendChild(li);
    });
    s.appendChild(ul);
    body.appendChild(s);
  }
  function tabExamples(body) {
    const s = sec("Example circuits (" + A.EXAMPLES.length + ")");
    const ul = el("ul", "jx-list");
    A.EXAMPLES.forEach((exm) => { const li = el("li"); li.append(button(exm.name, () => { closePanel(); window.LogicBench.loadExample(exm.id); }), document.createTextNode(" " + exm.desc)); ul.appendChild(li); });
    s.appendChild(ul);
    body.appendChild(s);
  }
  function tabParts(body) {
    const s = sec("New components");
    const parts = [["ram", "RAM 4×4", "Stores four 4-bit words. Set D, address A and WE, then pulse CLK."], ["rom", "ROM 4×4", "Reads one of four stored nibbles (1, 2, 4, 8) by address A."], ["alu", "4-bit ALU", "OP 00 add, 01 subtract, 10 AND, 11 OR. Outputs Y, zero flag Z and carry C."], ["busbuf", "4-bit Bus Buffer", "Passes a 4-bit bus when EN = 1, otherwise releases the bus."], ["seg7x2", "2-Digit 7-Segment", "Shows two hex digits from LO and HI."], ["tribuf", "Tri-state Buffer", "Drives Y from A when EN = 1, otherwise releases Y."]];
    const ul = el("ul", "jx-list");
    parts.forEach(([type, name, desc]) => { const li = el("li"); const d = A.libDef(type); const locked = d && !d.free && !A.isPro(); li.append(button("Place " + name + (locked ? " · Pro" : ""), () => { if (locked) { closePanel(); A.openPaywall(name); return; } const r = document.getElementById("circuitCanvas").getBoundingClientRect(); const z = window.LogicBench.view().zoom; const wx = (r.width / 2) / z - window.LogicBench.view().panX / z; const wy = (r.height / 2) / z - window.LogicBench.view().panY / z; closePanel(); A.placeComponent(type, wx, wy); }), document.createTextNode(" " + desc)); ul.appendChild(li); });
    s.appendChild(ul);
    s.appendChild(el("p", "jx-muted", "They also appear in the component palette under Sequential & MSI, Gates and Outputs."));
    body.appendChild(s);
  }
  function tabWave(body) {
    const s = sec("Waveform export");
    s.appendChild(el("p", "jx-muted", (A.Sim.probes || []).length + " probe(s) · " + (A.Sim.history || []).length + " recorded sample(s). Run or step the simulation to record."));
    s.appendChild(row(button("Export waveform CSV", exportWaveCSV, "primary"), button("Export waveform PNG", exportWavePNG)));
    body.appendChild(s);
  }
  let pendingImport = null, pendingImportText = "";
  function tabShare(body) {
    const s = sec("Share this circuit by code");
    const out = el("textarea", "jx-code"); out.rows = 3; out.readOnly = true; out.id = "jxShareOut"; out.placeholder = "Your share code appears here"; out.setAttribute("aria-label", "Share code");
    s.appendChild(row(button("Create share code", () => { out.value = makeShareCode(); toast("Share code created"); }, "primary"), button("Copy code", () => { if (!out.value) out.value = makeShareCode(); if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(() => toast("Share code copied"), () => { out.select(); toast("Select and copy the code"); }); else { out.select(); toast("Select and copy the code"); } })));
    s.appendChild(out);
    body.appendChild(s);
    const i = sec("Import a friend's circuit");
    const inp = el("textarea", "jx-code"); inp.rows = 2; inp.id = "jxShareIn"; inp.placeholder = "Paste a friend's code or link"; inp.setAttribute("aria-label", "Friend's code");
    const prev = el("p", "jx-muted"); prev.id = "jxSharePreview"; prev.setAttribute("aria-live", "polite");
    const preview = () => { pendingImport = parseShareCode(inp.value); prev.textContent = pendingImport ? "Preview: “" + (pendingImport.name || "Circuit") + "” · " + pendingImport.circuit.components.length + " component(s). Import opens it as a copy." : (inp.value.trim() ? "This code could not be read." : ""); };
    i.appendChild(inp);
    i.appendChild(row(button("Preview code", preview), button("Import as copy", () => { preview(); if (!pendingImport) return; try { const d = clone(pendingImport); d.name = ((d.name || "Circuit") + " (shared)").slice(0, 40); A.loadProjectData(d); toast("Imported “" + d.name + "”"); closePanel(); } catch (e) { prev.textContent = "This code could not be imported."; } }, "primary")));
    i.appendChild(prev);
    if (pendingImportText) { inp.value = pendingImportText; pendingImportText = ""; preview(); }
    body.appendChild(i);
    const f = sec("Friend Pack");
    f.appendChild(el("p", "jx-muted", friendUnlocked() ? "🎁 Friend Pack unlocked: " + FRIEND_ITEMS.join(", ") + "." : "Friend Pack: share an invite or redeem a friend code to unlock 3 bonus items: " + FRIEND_ITEMS.join(", ") + "."));
    body.appendChild(f);
  }
  const LESSONS = [
    ["Switches and LEDs", "Place a toggle switch and an LED, wire them with the wire tool, and tap the switch to light the LED."],
    ["Logic gates", "AND outputs 1 only if all inputs are 1. OR outputs 1 if any input is 1. NOT inverts."],
    ["Combining gates", "XOR is 1 when inputs differ. NAND and NOR are inverted AND and OR."],
    ["Truth tables", "Open the truth table to see every input combination and the minimized expression."],
    ["Adders", "A half adder uses XOR and AND. Full adders chain together for multi-bit addition."],
    ["Multiplexers", "A mux selects one input based on select lines."],
    ["Flip-flops", "Sequential parts store state and change on a clock edge. Use Step or Run."],
    ["Counters & displays", "Counters count clock pulses and can drive a 7-segment display."],
    ["Memory & ALU", "Try the new RAM, ROM and ALU components from Studio tools → Components."],
    ["Challenges & sharing", "Solve challenges in six tracks, then share your circuit by code."]
  ];
  let lessonIdx = 0;
  function tabLessons(body) {
    const done = lsGet(LS.lessons, []);
    const s = sec("Step-by-step lessons · lesson " + (lessonIdx + 1) + " of " + LESSONS.length);
    s.appendChild(el("h3", null, LESSONS[lessonIdx][0]));
    s.appendChild(el("p", "jx-lesson-step", LESSONS[lessonIdx][1]));
    s.appendChild(row(button("◀ Previous", () => { lessonIdx = Math.max(0, lessonIdx - 1); renderTab(); }), button(done.includes(lessonIdx) ? "✓ Done" : "Mark done", () => { if (!done.includes(lessonIdx)) done.push(lessonIdx); lsSet(LS.lessons, done); renderTab(); }), button("Next ▶", () => { lessonIdx = Math.min(LESSONS.length - 1, lessonIdx + 1); renderTab(); }, "primary")));
    const ul = el("ul", "jx-list");
    LESSONS.forEach((l, i) => { const li = el("li", null, (done.includes(i) ? "✓ " : "○ ") + (i + 1) + ". " + l[0]); li.style.cursor = "pointer"; li.addEventListener("click", () => { lessonIdx = i; renderTab(); }); ul.appendChild(li); });
    s.appendChild(ul);
    body.appendChild(s);
  }

/* LZSS: flag byte + 8 items; literal byte; match = 2 bytes [ (len-3)<<4 | (off-1)>>8 , (off-1)&255 ], len 3..18, off 1..4096 */
function lzCompress(src) {
  const out = []; const n = src.length;
  const head = new Map();
  const key = (i) => src[i] | (src[i+1] << 8) | (src[i+2] << 16);
  let i = 0;
  while (i < n) {
    const flagPos = out.length; out.push(0); let flags = 0;
    for (let bit = 0; bit < 8 && i < n; bit++) {
      let bestLen = 0, bestOff = 0;
      if (i + 2 < n) {
        const k = key(i); const list = head.get(k);
        if (list) {
          for (let c = list.length - 1, tries = 0; c >= 0 && tries < 64; c--, tries++) {
            const j = list[c]; const off = i - j; if (off > 4096) break;
            let l = 0; while (l < 18 && i + l < n && src[j + l] === src[i + l]) l++;
            if (l > bestLen) { bestLen = l; bestOff = off; if (l === 18) break; }
          }
        }
      }
      const adv = bestLen >= 3 ? bestLen : 1;
      if (bestLen >= 3) {
        flags |= 1 << bit;
        const o = bestOff - 1;
        out.push(((bestLen - 3) << 4) | (o >> 8), o & 255);
      } else out.push(src[i]);
      for (let a = 0; a < adv; a++) {
        if (i + a + 2 < n) { const k = key(i + a); let list = head.get(k); if (!list) { list = []; head.set(k, list); } list.push(i + a); if (list.length > 256) list.shift(); }
      }
      i += adv;
    }
    out[flagPos] = flags;
  }
  return Uint8Array.from(out);
}
function lzDecompress(src, maxOut) {
  const out = []; let i = 0;
  while (i < src.length) {
    const flags = src[i++];
    for (let bit = 0; bit < 8 && i < src.length; bit++) {
      if (flags & (1 << bit)) {
        if (i + 1 >= src.length) throw new Error('trunc');
        const b0 = src[i++], b1 = src[i++];
        const len = (b0 >> 4) + 3, off = (((b0 & 15) << 8) | b1) + 1;
        if (off > out.length) throw new Error('bad off');
        for (let k = 0; k < len; k++) out.push(out[out.length - off]);
      } else out.push(src[i++]);
      if (out.length > maxOut) throw new Error('too big');
    }
  }
  return Uint8Array.from(out);
}

  function bytesToB64url(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function b64urlToBytes(s) { if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad"); let b = s.replace(/-/g, "+").replace(/_/g, "/"); while (b.length % 4) b += "="; const bin = atob(b); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

  /* Invite links carry the project as compact LZ-compressed data (prefix LBZ1.) instead of a base64 share code, so the link stays short. */
  function packInviteData() { return "LBZ1." + bytesToB64url(lzCompress(new TextEncoder().encode(JSON.stringify(project())))); }
  function unpackInviteData(z) {
    if (typeof z !== "string" || !z.startsWith("LBZ1.") || z.length > 200000) return null;
    try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(lzDecompress(b64urlToBytes(z.slice(5)), 6000000))); } catch (e) { return null; }
  }
  window.JonidgeAppShare = {
    getSharePayload: () => ({ label: "Circuit: " + (project().name || "Untitled"), data: { z: packInviteData() } }),
    applyChallenge: (payload) => {
      try {
        let code = payload;
        if (payload && typeof payload === "object") {
          const d = payload.data && typeof payload.data === "object" ? payload.data : payload;
          if (typeof d.z === "string") { const o = unpackInviteData(d.z); if (!o) return false; code = JSON.stringify(o); }
          else if (d.project && typeof d.project === "object") code = JSON.stringify(d.project);
          else code = payload.code || (payload.data && payload.data.code) || payload.challenge || "";
        }
        if (typeof code === "string" && code.startsWith("LBZ1.")) { const o = unpackInviteData(code); if (!o) return false; code = JSON.stringify(o); }
        if (typeof code !== "string" || !parseShareCode(code)) return false;
        pendingImportText = code; openPanel("share"); return true;
      } catch (e) { return false; }
    },
    friendPackItems: FRIEND_ITEMS,
    onFriendPackUnlocked: () => { try { localStorage.setItem(LS.friend, "1"); } catch (e) { /* ignore */ } syncFriend(); if (!overlay.hidden) renderTab(); toast("Friend Pack unlocked: 3 bonus items."); }
  };
  try { const q = new URLSearchParams(location.search).get("challenge"); if (q && !window.JonidgeInvite && /^LB1\./.test(q)) window.JonidgeAppShare.applyChallenge(q); } catch (e) { /* ignore */ }
  window.LogicBenchExpand = { counts: () => ({ challenges: A.CHALLENGES.length, examples: A.EXAMPLES.length, components: Object.keys(A.LIB).length, lessons: LESSONS.length }), makeShareCode, parseShareCode, friendUnlocked, waveCSV };
})();
